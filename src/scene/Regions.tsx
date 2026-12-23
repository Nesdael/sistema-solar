import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { AU_KM, DEG, type Vec3 } from '@/astronomy/constants'
import { relativePosition } from '@/astronomy/ephemeris'
import { positionFromElements } from '@/astronomy/kepler'
import { heliopause, lagrangePoints, MAGNETS, MASS_RATIO, NOSE, PAUSE_AU, streamline, terminationShock, type LPoint } from '@/astronomy/regions'
import { getBody } from '@/data'
import { FAR_ORBITS, NINE_ORBITS, REGIONS, type RegionId } from '@/data/regions'
import meta from '@/data/regions.json'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { localDirection } from '@/engine/cyclones'
import type { QualityConfig } from '@/engine/quality'
import { regionMarks } from '@/engine/regionMarks'
import { bodyRadius, BELT_SCALE, heliocentricToScene, satelliteToScene, squeeze, toScene } from '@/engine/scale'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { ORBIT_VERT } from './shaders/orbits'
import { BELTS_FRAG, BELTS_VERT, CATALOG_VERT, FIELD_FRAG, FIELD_VERT, FLOW_FRAG, MARKER_FRAG, MARKER_VERT, OORT_VERT, PAUSE_VERT, SHELL_FRAG, SHELL_VERT, WIND_VERT } from './shaders/regions'
import { BELT_POINT_FRAG } from './shaders/space'
import { defer } from './Warmup'

type U = Record<string, THREE.IUniform>
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const
const color = (c: string): { value: THREE.Color } => ({ value: new THREE.Color(c) })
const { smoothstep, damp } = THREE.MathUtils
/** Avance medio de Júpiter, en radianes por día. */
const JUPITER_RATE = (3034.74612775 / 36525) * DEG
const NOSE_SCENE = new THREE.Vector3(...toScene(NOSE))

const mesh = (g: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, uniforms: U, extra: Partial<THREE.ShaderMaterialParameters> = {}): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> =>
  defer(new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...ADD, ...extra })))
const cloud = (g: THREE.BufferGeometry, vertexShader: string, uniforms: U, a: string, b: string): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> =>
  defer(new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader, fragmentShader: BELT_POINT_FRAG, uniforms: { ...uniforms, uPx: { value: 1.5 }, uAlpha: { value: 0 }, uColA: color(a), uColB: color(b) }, ...ADD })))
const attr = (g: THREE.BufferGeometry, name: string, data: Float32Array, size: number): void => { g.setAttribute(name, new THREE.BufferAttribute(data, size)) }

/** Une varias curvas en una sola geometría de cintas para el sombreador de las órbitas. */
function ribbons(lines: readonly (readonly Vec3[])[], closed = false): THREE.BufferGeometry {
  const total = lines.reduce((s, l) => s + l.length, 0), pos = new Float32Array(total * 6), prev = new Float32Array(total * 6), next = new Float32Array(total * 6), at = new Float32Array(total * 2), side = new Float32Array(total * 2), index: number[] = []
  let v = 0
  for (const l of lines) {
    const n = l.length
    l.forEach((p, i) => {
      const a = l[i ? i - 1 : closed ? n - 2 : 0]!, b = l[i < n - 1 ? i + 1 : closed ? 1 : n - 1]!
      for (const s of [0, 1]) {
        pos.set(p, (v + s) * 3); prev.set(a, (v + s) * 3); next.set(b, (v + s) * 3)
        at[v + s] = i / (n - 1); side[v + s] = s ? 1 : -1
      }
      if (i < n - 1) index.push(v, v + 1, v + 2, v + 2, v + 1, v + 3)
      v += 2
    })
  }
  const g = new THREE.BufferGeometry()
  attr(g, 'position', pos, 3); attr(g, 'aPrev', prev, 3); attr(g, 'aNext', next, 3); attr(g, 'aT', at, 1); attr(g, 'aSide', side, 1)
  g.setIndex(index)
  return g
}
const lineUniforms = (c: string, dash = 0, speed = 0): U => ({ uRes: { value: new THREE.Vector2() }, uHalf: { value: 2 }, uWidth: { value: 1 }, uNearFade: { value: 0 }, uColor: color(c), uOpacity: { value: 0 }, uTime: { value: 0 }, uDash: { value: dash }, uSpeed: { value: speed } })

/** Superficie de revolución en torno a la proa; `r` en UA según el coseno del ángulo. */
function shell(r: (c: number) => number, fade: (c: number, r: number) => number): THREE.BufferGeometry {
  const T = 72, F = 96, g = new THREE.BufferGeometry(), pos = new Float32Array((T + 1) * (F + 1) * 3), alpha = new Float32Array((T + 1) * (F + 1)), index: number[] = []
  const x = NOSE_SCENE, e = new THREE.Vector3(0, 1, 0).cross(x).normalize(), f = new THREE.Vector3().crossVectors(x, e), p = new THREE.Vector3()
  for (let i = 0, k = 0; i <= T; i++) for (let j = 0; j <= F; j++, k++) {
    const t = Math.min(Math.PI * 0.999, (i / T) * Math.PI), a = (j / F) * Math.PI * 2, d = Math.min(900, r(Math.cos(t)))
    p.copy(x).multiplyScalar(Math.cos(t)).addScaledVector(e, Math.sin(t) * Math.cos(a)).addScaledVector(f, Math.sin(t) * Math.sin(a)).multiplyScalar(d)
    pos.set(heliocentricToScene([p.x, -p.z, p.y], world.mode), k * 3)
    alpha[k] = fade(Math.cos(t), d)
    if (i < T && j < F) index.push(k, k + 1, k + F + 1, k + F + 1, k + 1, k + F + 2)
  }
  attr(g, 'position', pos, 3); attr(g, 'aFade', alpha, 1)
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Muestra de la nube de Oort: interior aplastada (2000–20 000 UA) y exterior esférica (hasta 100 000 UA). */
function oort(n: number): THREE.BufferGeometry {
  const pos = new Float32Array(n * 3), rnd = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const inner = i % 5 < 2, z = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, d = inner ? 2000 * 10 ** Math.random() : 16000 * 6 ** Math.random()
    const lat = inner ? (Math.asin(z) * (0.18 + 0.55 * (d / 20000))) : Math.asin(z)
    pos.set(heliocentricToScene([d * Math.cos(lat) * Math.cos(a), d * Math.cos(lat) * Math.sin(a), d * Math.sin(lat)], world.mode), i * 3)
    rnd[i] = Math.random()
  }
  const g = new THREE.BufferGeometry()
  attr(g, 'position', pos, 3); attr(g, 'aRnd', rnd, 1)
  return g
}

function fieldLines(): THREE.BufferGeometry {
  const N = 72, K = 7, F = 12, line: number[] = [], side: number[] = [], index: number[] = []
  let v = 0
  for (let k = 0; k < K; k++) for (let f = 0; f < F; f++) for (let i = 0; i <= N; i++) {
    for (const s of [-1, 1]) { line.push((i / N) * 2 - 1, k / (K - 1), ((f + (k % 2) / 2) / F) * Math.PI * 2, 1); side.push(s) }
    if (i < N) index.push(v, v + 1, v + 2, v + 2, v + 1, v + 3)
    v += 2
  }
  const g = new THREE.BufferGeometry()
  attr(g, 'position', new Float32Array(v * 3), 3); attr(g, 'aLine', new Float32Array(line), 4); attr(g, 'aSide', new Float32Array(side), 1)
  g.setIndex(index)
  return g
}
function polar(): THREE.BufferGeometry {
  const T = 64, F = 96, pos = new Float32Array((T + 1) * (F + 1) * 3), index: number[] = []
  for (let i = 0, k = 0; i <= T; i++) for (let j = 0; j <= F; j++, k++) {
    pos.set([(i / T) * 2.6, (j / F) * Math.PI * 2, 0], k * 3)
    if (i < T && j < F) index.push(k, k + 1, k + F + 1, k + F + 1, k + 1, k + F + 2)
  }
  const g = new THREE.BufferGeometry()
  attr(g, 'position', pos, 3)
  g.setIndex(index)
  return g
}

/** Catálogo de JPL: troyanos primero y disco disperso después, seis números de 16 bits por objeto. */
let catalog: Promise<Uint16Array> | null = null
const loadCatalog = (): Promise<Uint16Array> => catalog ??= fetch(`${import.meta.env.BASE_URL}data/regions.bin`).then(async (r) => {
  if (!r.ok) throw new Error(String(r.status))
  return new Uint16Array(await r.arrayBuffer())
}).catch((e: unknown) => { catalog = null; throw e })

function fill(g: THREE.BufferGeometry, raw: Uint16Array, from: number, n: number, au: (x: number) => number, copies = 1): void {
  const el = new Float32Array(n * copies * 3), ang = new Float32Array(n * copies * 3), rnd = new Float32Array(n * copies), T = Math.PI * 2
  for (let i = 0; i < n * copies; i++) {
    const at = (from + (i % n)) * 6, v = (k: number): number => raw[at + k]! / 65535
    el.set([au(v(0)), v(1), v(2) * Math.PI], i * 3)
    // Las copias conservan forma e inclinación y se reparten al azar por el resto de posiciones.
    ang.set(copies > 1 ? [Math.random() * T, Math.random() * T, Math.random() * T] : [v(3) * T, v(4) * T, v(5) * T], i * 3)
    rnd[i] = Math.random()
  }
  attr(g, 'position', new Float32Array(n * copies * 3), 3); attr(g, 'aEl', el, 3); attr(g, 'aAng', ang, 3); attr(g, 'aRnd', rnd, 1)
}

const LP: readonly LPoint[] = ['L1', 'L2', 'L3', 'L4', 'L5']
const MAGNET_IDS = Object.keys(MAGNETS)
const TINT: Record<string, [string, string]> = { mercury: ['#d9c7a5', '#8f7bd0'], earth: ['#8fd4ff', '#5a6cff'], jupiter: ['#ffc58a', '#a06bff'], saturn: ['#ffe3a8', '#7f8cff'], uranus: ['#a8f0ea', '#4f8dff'], neptune: ['#8fb4ff', '#6a5bff'] }

function build(q: QualityConfig) {
  const root = new THREE.Group()
  const helio = { uDays: { value: 0 }, uLead: { value: 0 }, uScale: { value: new THREE.Vector2(60, 0.55) }, uSunRel: { value: new THREE.Vector3() } }
  const empty = (): THREE.BufferGeometry => { const g = new THREE.BufferGeometry(); fill(g, new Uint16Array(6), 0, 1, () => 5); return g }
  const trojans = cloud(empty(), CATALOG_VERT, { ...helio, uTrojan: { value: 1 } }, '#b9764c', '#d6a37c')
  const real = cloud(empty(), CATALOG_VERT, { ...helio, uTrojan: { value: 0 } }, '#c9a4f0', '#f0dcff')
  const rest = cloud(empty(), CATALOG_VERT, { ...helio, uTrojan: { value: 0 } }, '#7b68a8', '#a892c8')
  const ice = cloud(oort(Math.round(q.kuiper * 1.6)), OORT_VERT, { uSunRel: helio.uSunRel, uNear: { value: 1 } }, '#8fb6dc', '#e2ecf6')
  const seeds = new Float32Array(Math.round(q.kuiper * 0.5) * 4).map(() => Math.random()), wg = new THREE.BufferGeometry()
  attr(wg, 'position', new Float32Array((seeds.length / 4) * 3), 3); attr(wg, 'aRnd', seeds, 4)
  const wind = cloud(wg, WIND_VERT, { uSunRel: helio.uSunRel, uScale: helio.uScale, uTime: { value: 0 }, uPause: { value: PAUSE_AU }, uNose: { value: new THREE.Vector3(...NOSE) } }, '#ffd9a0', '#6f9dff')

  const skin = (c: string, grain: number, flat: number): U => ({ uColor: color(c), uOpacity: { value: 0 }, uTime: { value: 0 }, uGrain: { value: grain }, uFlat: { value: flat } })
  const pause = mesh(shell(heliopause, (_, r) => smoothstep(560 - r, 0, 420)), SHELL_VERT, SHELL_FRAG, skin('#8d7dff', 0.004, 0.02))
  const shock = mesh(shell(terminationShock, () => 1), SHELL_VERT, SHELL_FRAG, skin('#4f9dff', 0.006, 0.012))
  const flow = mesh(new THREE.BufferGeometry(), ORBIT_VERT, FLOW_FRAG, lineUniforms('#e6a56a', 5, 0.12))

  const triangle = mesh(new THREE.BufferGeometry(), ORBIT_VERT, FLOW_FRAG, lineUniforms('#7ee0c0'))
  const markers = defer(new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: MARKER_VERT, fragmentShader: MARKER_FRAG, uniforms: { uPx: { value: 20 }, uColor: color('#8ff0d0'), uOpacity: { value: 0 } }, ...ADD, depthTest: false })))
  attr(markers.geometry, 'position', new Float32Array(15), 3)

  const nine = mesh(new THREE.BufferGeometry(), ORBIT_VERT, FLOW_FRAG, lineUniforms('#ff9a62', 36, 0))
  const far = mesh(new THREE.BufferGeometry(), ORBIT_VERT, FLOW_FRAG, lineUniforms('#6fa8dc'))

  const lines = fieldLines(), cap = polar()
  const magnets = MAGNET_IDS.map((id) => {
    const m = MAGNETS[id]!, sun = { value: new THREE.Vector3(1, 0, 0) }, radius = { value: 1 }, visual = { value: 1 }, [a, b] = TINT[id]!
    const field = mesh(lines, FIELD_VERT, FIELD_FRAG, { uAxis: { value: new THREE.Vector3(0, 1, 0) }, uEast: { value: new THREE.Vector3(1, 0, 0) }, uShift: { value: new THREE.Vector3() }, uSun: sun, uRadius: radius, uVisual: visual, uPause: { value: m.pause }, uRes: { value: new THREE.Vector2() }, uHalf: { value: 2 }, uWidth: { value: 1 }, uColor: color(a), uColorB: color(b), uOpacity: { value: 0 } })
    const wall = (r: number, flare: number, c: string): ReturnType<typeof mesh> => mesh(cap, PAUSE_VERT, SHELL_FRAG, { ...skin(c, 0.09, 0.01), uSun: sun, uRadius: radius, uVisual: visual, uPause: { value: r }, uFlare: { value: flare } })
    const inner = wall(m.pause, 0.58, b), outer = wall(m.shock, 0.72, '#ff9e70'), group = new THREE.Group()
    group.add(field, inner, outer)
    group.visible = false
    root.add(group)
    return { id, m, group, field, inner, outer, sun: sun.value, radius, visual, k: 0 }
  })
  const belts = mesh(new THREE.SphereGeometry(1, 48, 32), BELTS_VERT, BELTS_FRAG, { uCam: { value: new THREE.Vector3() }, uAxis: { value: new THREE.Vector3(0, 1, 0) }, uOuter: { value: 4 }, uOpacity: { value: 0 }, uTime: { value: 0 }, uVisual: { value: 1 }, uSteps: { value: q.maxTexture < 2048 ? 16 : q.maxTexture < 4096 ? 26 : 40 } }, { side: THREE.BackSide, depthTest: false })

  root.add(trojans, real, rest, ice, wind, pause, shock, flow, triangle, markers, nine, far, belts)
  root.traverse((o) => { o.frustumCulled = false })
  return { root, helio, trojans, real, rest, ice, wind, pause, shock, flow, triangle, markers, nine, far, magnets, belts, mode: '', lines: '', filled: false, asked: false, k: Object.fromEntries(Object.keys(REGIONS).map((r) => [r, 0])) as Record<RegionId, number> }
}

const a = new THREE.Vector3(), b = new THREE.Vector3(), quat = new THREE.Quaternion()
const swap = (m: THREE.Mesh, g: THREE.BufferGeometry): void => { m.geometry.dispose(); m.geometry = g }

/** Capas de las regiones. Se encienden desde el menú o al visitarlas, y aparecen y desaparecen poco a poco. */
export function Regions({ q }: { q: QualityConfig }) {
  const v = useMemo(() => build(q), [q])
  useEffect(() => () => v.root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose() }
  }), [v])

  /** Lo que depende de la escala se rehace solo al cambiarla. */
  const rescale = (): void => {
    v.mode = world.mode
    const at = (l: readonly Vec3[]): Vec3[] => l.map((p) => heliocentricToScene(p, world.mode))
    swap(v.pause, shell(heliopause, (_, r) => 1 - smoothstep(r, 170, 560)))
    swap(v.shock, shell(terminationShock, (c) => 0.55 + 0.45 * smoothstep(c, -1, 0.2)))
    const g = oort(v.ice.geometry.getAttribute('aRnd').count)
    v.ice.geometry.dispose()
    v.ice.geometry = g
    const x = new THREE.Vector3(...NOSE), e = new THREE.Vector3(0, 0, 1).cross(x).normalize(), f = new THREE.Vector3().crossVectors(x, e), lines: Vec3[][] = []
    for (const [n, r] of [[8, 18], [12, 70], [14, 140], [16, 230], [18, 330]] as const) for (let i = 0; i < n; i++) {
      const t = ((i + r / 100) / n) * Math.PI * 2
      a.copy(x).multiplyScalar(430).addScaledVector(e, Math.cos(t) * r).addScaledVector(f, Math.sin(t) * r)
      lines.push(at(streamline([a.x, a.y, a.z], 9)))
    }
    swap(v.flow, ribbons(lines))
    const orbit = (o: { a: number; e: number; i: number; node: number; peri: number }): Vec3[] => at(Array.from({ length: 257 }, (_, i) => {
      // Más puntos cerca del Sol, donde la curva es más cerrada.
      const E = (i / 256) * 360
      return positionFromElements({ ...o, M: E - (o.e * Math.sin(E * DEG)) / DEG })
    }))
    swap(v.nine, ribbons(NINE_ORBITS.map(orbit), true))
    swap(v.far, ribbons(FAR_ORBITS.map(orbit), true))
  }

  useFrame((st, raw) => {
    const s = useApp.getState(), dt = Math.min(raw, 0.1)
    regionMarks.clear()
    v.root.visible = world.mode !== 'compare' && s.phase === 'explore' && !s.sky
    if (!v.root.visible) return
    if (v.mode !== world.mode) rescale()
    const real = world.mode === 'real', time = clock.elapsed, dpr = st.viewport.dpr, still = s.reducedMotion
    for (const id of Object.keys(v.k) as RegionId[]) {
      const on = !s.xray && !s.travel && (s.region === id || s.regionView.includes(id))
      v.k[id] = damp(v.k[id], on ? 1 : 0, 4, dt)
      if (v.k[id] < 0.004) v.k[id] = 0
    }
    const k = v.k, sun = world.relative([0, 0, 0], v.helio.uSunRel.value), away = world.get('sun').camDist
    const unit = (au: number): number => Math.hypot(...heliocentricToScene([au, 0, 0], world.mode))

    if (!v.filled && !v.asked && (k.trojans || k.scattered)) {
      v.asked = true
      loadCatalog().then((raw) => {
        fill(v.trojans.geometry, raw, 0, Math.min(meta.trojans, Math.max(1500, q.asteroids)), (x) => 4.9 + x * 0.6)
        fill(v.real.geometry, raw, meta.trojans, meta.scattered, (x) => 50 * 40 ** x)
        fill(v.rest.geometry, raw, meta.trojans, meta.scattered, (x) => 50 * 40 ** x, q.kuiper > 3000 ? 6 : 3)
        v.filled = true
      }).catch(() => { setTimeout(() => { v.asked = false }, 8000) })
    }
    const belt = BELT_SCALE[real ? 'real' : 'visual']
    v.helio.uScale.value.set(belt[0], belt[1])
    v.helio.uDays.value = clock.jd - meta.epoch
    v.helio.uLead.value = ((clock.jd - meta.epoch) * JUPITER_RATE) % (Math.PI * 2)
    // Lo que rodea al Sol se aparta cuando se mira un mundo de cerca.
    const near = rig.target === 'center' || rig.target === 'sun' ? 1 : smoothstep(rig.cur.dist, unit(1) * 0.12, unit(1) * 0.9)
    const dots = (p: typeof v.ice, alpha: number, px: number): void => {
      p.visible = alpha > 0.003
      p.material.uniforms.uAlpha!.value = alpha
      p.material.uniforms.uPx!.value = px * dpr
    }
    const thin = Math.min(1, Math.max(0.12, (unit(5.2) * rig.height) / (0.83 * Math.max(away, 1e-6)) / 170))
    dots(v.trojans, v.filled ? k.trojans * near * thin * (s.region === 'trojans' ? 0.85 : 0.42) : 0, s.region === 'trojans' ? 1.9 : 1.4)
    dots(v.real, v.filled ? k.scattered * near * 0.95 : 0, 2.3)
    dots(v.rest, v.filled ? k.scattered * near * 0.3 : 0, 1.5)
    dots(v.ice, k.oort * smoothstep(away, unit(500), unit(3500)) * 0.75, 1.7)
    v.ice.material.uniforms.uNear!.value = unit(6000)
    dots(v.wind, k.heliosphere * near * (0.25 + 0.5 * smoothstep(away, unit(20), unit(110))), 1.6)
    v.wind.material.uniforms.uTime!.value = still ? 3 : time

    const place = (m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, alpha: number, at: THREE.Vector3 = sun): boolean => {
      m.visible = alpha > 0.003
      if (!m.visible) return false
      m.position.copy(at)
      m.material.uniforms.uOpacity!.value = alpha
      if (m.material.uniforms.uTime) m.material.uniforms.uTime.value = still ? 0 : time
      if (m.material.uniforms.uRes) {
        ;(m.material.uniforms.uRes.value as THREE.Vector2).set(rig.width * dpr, rig.height * dpr)
        m.material.uniforms.uWidth!.value = 0.65 * dpr
        m.material.uniforms.uHalf!.value = 0.65 * dpr + 1
      }
      return true
    }
    // Desde dentro, las envolturas taparían el cielo: solo se insinúan.
    const outside = 0.12 + 0.88 * smoothstep(away, unit(30), unit(170))
    place(v.pause, Math.max(k.heliopause, k.heliosphere * 0.8, k.ism * 0.6) * near * outside * 0.9)
    place(v.shock, k.heliosphere * near * outside * 0.8)
    place(v.flow, k.ism * near * outside * 0.75)
    place(v.nine, k.nine * near * 0.95)
    place(v.far, k.nine * near * 0.32)

    // Puntos de Lagrange.
    const step = s.region === 'lagrange' ? s.regionStep : 0, pair = step === 3 ? 'jupiter' : step === 2 ? 'moon' : 'earth'
    v.markers.visible = v.triangle.visible = k.lagrange > 0
    if (k.lagrange) {
      const jd = pair === 'moon' ? world.get('moon').orbitJd : clock.jd, dj = pair === 'moon' ? 0.3 : 5
      const rel = relativePosition(pair, jd)!, pts = lagrangePoints(rel, relativePosition(pair, jd + dj)!, MASS_RATIO[pair]), pos = v.markers.geometry.getAttribute('position') as THREE.BufferAttribute
      const earth = world.get('earth').pos
      const where = LP.map((p): Vec3 => {
        if (pair === 'moon') { const o = satelliteToScene(pts[p], getBody('moon'), world.mode); return [earth[0] + o[0], earth[1] + o[1], earth[2] + o[2]] }
        if (pair === 'earth' && (p === 'L1' || p === 'L2') && !real) {
          // Con las distancias comprimidas quedarían dentro de la Tierra: se usa la escala de los satélites.
          const d: Vec3 = [pts[p][0] - rel[0], pts[p][1] - rel[1], pts[p][2] - rel[2]], r = Math.hypot(...d), l = (1.7 * ((r * AU_KM) / 6371) ** 0.35 * bodyRadius(getBody('earth'), 'visual')) / r, o = toScene(d)
          return [earth[0] + o[0] * l, earth[1] + o[1] * l, earth[2] + o[2] * l]
        }
        return heliocentricToScene(pts[p], world.mode)
      })
      const hub: Vec3 = pair === 'moon' ? earth : [0, 0, 0], body = world.get(pair).pos
      where.forEach((p, i) => { world.relative(p, a); pos.setXYZ(i, a.x, a.y, a.z); if (s.region === 'lagrange') regionMarks.set(`${pair}-${LP[i]}`, p) })
      pos.needsUpdate = true
      v.markers.material.uniforms.uOpacity!.value = k.lagrange * (step === 1 || step === 2 ? 1 : near)
      v.markers.material.uniforms.uPx!.value = 19 * dpr
      const off = (p: Vec3): Vec3 => [p[0] - hub[0], p[1] - hub[1], p[2] - hub[2]]
      const [l1, l2, l3, l4, l5] = where as [Vec3, Vec3, Vec3, Vec3, Vec3]
      // Las líneas solo se rehacen cuando el movimiento se nota.
      const key = `${pair}|${world.mode}|${Math.round(jd * (pair === 'moon' ? 200 : 20))}`
      if (key !== v.lines) { v.lines = key; swap(v.triangle, ribbons([[off(l3), [0, 0, 0], off(l1), off(body), off(l2)], [[0, 0, 0], off(l4), off(body), off(l5), [0, 0, 0]]])) }
      place(v.triangle, k.lagrange * 0.3 * (step === 1 || step === 2 ? 1 : near), world.relative(hub, b))
    }

    // Magnetosferas: solo las de los mundos que se ven con cierto tamaño.
    for (const m of v.magnets) {
      const w = world.get(m.id), show = k.magneto > 0 && w.visible && w.px > (rig.target === m.id ? 5 : 40) && (s.region !== 'magneto' || rig.target === m.id)
      m.k = damp(m.k, show ? 1 : 0, 5, dt)
      m.group.visible = m.k > 0.004 && k.magneto > 0
      if (!m.group.visible) continue
      const at = world.relative(w.pos, a), alpha = k.magneto * m.k * smoothstep(w.px, 5, 24) * (0.1 + 0.9 * smoothstep(w.camDist / w.radius, 2.5, 7))
      m.sun.copy(w.sunDir)
      m.radius.value = w.radius
      m.visual.value = real ? 0 : 1
      const u = m.field.material.uniforms, axis = (u.uAxis!.value as THREE.Vector3).set(...localDirection(m.m.lon, 90 - m.m.tilt)).applyQuaternion(w.quat).normalize()
      const east = (u.uEast!.value as THREE.Vector3).set(...localDirection(m.m.lon + 90, 0)).applyQuaternion(w.quat)
      east.addScaledVector(axis, -east.dot(axis)).normalize()
      ;(u.uShift!.value as THREE.Vector3).set(m.m.offset[0], m.m.offset[2], -m.m.offset[1]).applyQuaternion(w.quat)
      place(m.field, alpha * 0.62, at)
      place(m.inner, alpha * 0.5, at)
      place(m.outer, alpha * 0.3, at)
      if (s.region === 'magneto' && rig.target === m.id) {
        const mark = (key: string, r: number, x: number, y: number): void => {
          b.copy(w.sunDir).multiplyScalar(x).addScaledVector(quat.copy(rig.camera.quaternion) && new THREE.Vector3(0, 1, 0).applyQuaternion(quat), y).normalize().multiplyScalar((real ? r : squeeze(r)) * w.radius)
          regionMarks.set(key, [w.pos[0] + b.x, w.pos[1] + b.y, w.pos[2] + b.z])
        }
        mark('mg-pause', m.m.pause, 1, 0)
        mark('mg-shock', m.m.shock * 1.16, 0.72, -0.7)
        mark('mg-tail', m.m.pause * 2.6, -1, 0)
      }
    }

    // Cinturones de Van Allen.
    // De cerca, dentro de ellos, teñirían toda la imagen.
    const e = world.get('earth'), alpha = k.vanallen * smoothstep(e.camDist / e.radius, 3, 8) * (rig.mode === 'geo' ? 0 : 1) * smoothstep(e.px, 14, 60)
    v.belts.visible = alpha > 0.003 && e.visible
    if (v.belts.visible) {
      const u = v.belts.material.uniforms, outer = (real ? 7.6 : squeeze(7.6)) * 1.01
      v.belts.position.copy(world.relative(e.pos, a))
      v.belts.scale.setScalar(e.radius)
      if (u.uOuter!.value !== outer) { u.uOuter!.value = outer; const g = new THREE.SphereGeometry(outer * 1.02, 48, 32); swap(v.belts, g) }
      ;(u.uCam!.value as THREE.Vector3).copy(rig.camera.position).sub(v.belts.position).divideScalar(e.radius)
      ;(u.uAxis!.value as THREE.Vector3).set(...localDirection(MAGNETS.earth!.lon, 90 - MAGNETS.earth!.tilt)).applyQuaternion(e.quat)
      u.uVisual!.value = real ? 0 : 1
      u.uOpacity!.value = alpha * (real ? 0.05 : 0.11)
      if (s.region === 'vanallen') {
        // En el ecuador magnético, a los lados según se mira.
        b.set(1, 0, 0).applyQuaternion(rig.camera.quaternion)
        const m = u.uAxis!.value as THREE.Vector3
        b.addScaledVector(m, -b.dot(m)).normalize()
        for (const [key, r, side] of [['va-in', 1.75, -1], ['va-out', 5, 1]] as const) {
          const l = (real ? r : squeeze(r)) * e.radius * side
          regionMarks.set(key, [e.pos[0] + b.x * l, e.pos[1] + b.y * l, e.pos[2] + b.z * l])
        }
      }
    }

    // Rótulos de las demás regiones.
    const au = (key: string, p: Vec3): void => { regionMarks.set(key, heliocentricToScene(p, world.mode)) }
    const along = (c: number, up: number, r: number): Vec3 => { a.set(...NOSE).multiplyScalar(c).add(b.set(0, 0, up)).normalize().multiplyScalar(r); return [a.x, a.y, a.z] }
    if (s.region === 'trojans') {
      const p = relativePosition('jupiter', clock.jd)!, l = lagrangePoints(p, relativePosition('jupiter', clock.jd + 5)!, MASS_RATIO.jupiter)
      au('tr-greek', l.L4)
      au('tr-trojan', l.L5)
    } else if (s.region === 'heliosphere') {
      au('he-shock', along(0.35, 1, terminationShock(0.33)))
      au('he-pause', along(0.6, -1, heliopause(0.5)))
      au('he-tail', along(-1, 0, 260))
    } else if (s.region === 'heliopause') {
      for (const [key, id, jd] of [['hp-v1', 'voyager1', 2456164.5], ['hp-v2', 'voyager2', 2458427.5]] as const) au(key, relativePosition(id, jd)!)
    } else if (s.region === 'ism') {
      au('is-flow', along(1, 0.25, 260))
      au('he-pause', along(0.6, -1, heliopause(0.5)))
    } else if (s.region === 'oort') {
      au('oo-in', [6000, 0, 0])
      if (s.regionStep === 0) au('oo-out', [0, 20000, 32000])
    } else if (s.region === 'nine') au('ni-orbit', positionFromElements({ ...NINE_ORBITS[0], M: 180 }))
  })
  return <primitive object={v.root} />
}
