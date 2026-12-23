import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { apsides, helioElements } from '@/astronomy/apsides'
import type { Vec3 } from '@/astronomy/constants'
import { orbitEpoch, relativePosition } from '@/astronomy/ephemeris'
import { eccentricAnomaly, positionFromEccentric } from '@/astronomy/kepler'
import { probeSamples } from '@/astronomy/probes'
import { BODIES } from '@/data'
import { rig } from '@/engine/camera'
import { orbitMarks } from '@/engine/orbitMarks'
import { heliocentricToScene, satelliteToScene } from '@/engine/scale'
import { world, type BodyState } from '@/engine/world'
import { useApp, type OrbitView } from '@/store/useApp'
import { APSIS_FRAG, APSIS_VERT, ECLIPTIC_FRAG, ECLIPTIC_VERT, INCLINE_FRAG, INCLINE_VERT, ORBIT_FRAG, ORBIT_VERT } from './shaders/orbits'

const TAU = Math.PI * 2
const { smoothstep, lerp } = THREE.MathUtils
const turn = (x: number): number => ((x % 1) + 1) % 1
/** Concentra los puntos junto al perihelio en las órbitas muy alargadas, que allí se curvan de golpe. */
const SQUEEZE = 4
/** Hasta dónde se dibuja una órbita abierta, en UA. */
const OPEN_REACH = 60
/** Las sondas y los objetos interestelares no cierran una órbita: ese tramo equivale a diez años. */
const PROBE_ORBIT = 3652.5
const PROBE_POW = 1.6
/** Días que puede avanzar la fecha antes de recalcular la curva de una sonda. */
const PROBE_STALE = 40

interface Frame { dt: number; show: boolean; focus: string | null; hovered: string | null; view: OrbitView; pix: number; res: THREE.Vector2 }

/** Órbita de un cuerpo; se recalcula al cambiar de escala o al derivar los elementos. */
class OrbitLine {
  readonly group = new THREE.Group()
  readonly id: string
  readonly color: THREE.Color
  /** Relativos al centro de la órbita, en unidades de escena. */
  peri: Vec3 = [0, 0, 0]
  aph: Vec3 = [0, 0, 0]
  top: Vec3 = [0, 0, 0]
  hasApsides = false
  /** Hipérbola: tiene perihelio, pero no afelio. */
  readonly open: boolean
  private readonly squeeze: boolean
  /** Anomalía en los extremos de la curva dibujada. */
  private limit = Math.PI
  opacity = 0
  nearFade = 0
  readonly hasIncline: boolean
  private readonly line: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  private band: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null
  private bandOpacity = 0
  private bandBuilt = -1
  private readonly pts: Float32Array
  private readonly buffer: THREE.InterleavedBuffer
  private builtMode = ''
  private builtJd = Infinity
  private epoch = 0
  private builds = 0
  private span = 0
  private first = 0
  private end = 0
  private size = 1
  private readonly n: number
  private readonly kind: 'helio' | 'moon' | 'probe'

  constructor(private readonly s: BodyState) {
    const { data } = s
    this.id = data.id
    this.color = new THREE.Color(data.color)
    this.kind = data.kind === 'probe' ? 'probe' : data.parent === 'sun' ? 'helio' : 'moon'
    this.open = this.kind === 'helio' && data.ecc !== undefined && data.ecc >= 1
    this.squeeze = this.kind === 'helio' && data.ecc !== undefined && data.ecc > 0.9 && !this.open
    this.hasIncline = this.kind === 'helio' || data.id === 'moon'
    this.n = this.kind === 'probe' ? 700 : this.kind === 'moon' ? 256 : data.kind === 'comet' ? 900 : this.open ? 700 : 512
    const count = this.n + 1
    this.pts = new Float32Array(count * 3)
    // Un solo búfer sirve de punto anterior, actual y siguiente, leído con distinto desfase.
    this.buffer = new THREE.InterleavedBuffer(new Float32Array((count + 2) * 6), 3)
    const g = new THREE.BufferGeometry()
    g.setAttribute('aPrev', new THREE.InterleavedBufferAttribute(this.buffer, 3, 0))
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(this.buffer, 3, 6))
    g.setAttribute('aNext', new THREE.InterleavedBufferAttribute(this.buffer, 3, 12))
    // El desfase haría leer fuera del búfer al calcularla, y aquí no se usa para descartar.
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity)
    const t = new Float32Array(count * 2), side = new Float32Array(count * 2), index = new Uint16Array(this.n * 6)
    for (let i = 0; i < count; i++) {
      t[i * 2] = t[i * 2 + 1] = i / this.n
      side[i * 2] = -1
      side[i * 2 + 1] = 1
      if (i < this.n) index.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3], i * 6)
    }
    g.setAttribute('aT', new THREE.BufferAttribute(t, 1))
    g.setAttribute('aSide', new THREE.BufferAttribute(side, 1))
    g.setIndex(new THREE.BufferAttribute(index, 1))
    this.line = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: ORBIT_VERT, fragmentShader: ORBIT_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: this.color }, uHead: { value: 0 }, uOpacity: { value: 0 }, uNearFade: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uHalf: { value: 2 }, uWidth: { value: 0.6 }, uPix: { value: 1 },
        uBase: { value: 1 }, uPast: { value: 0 }, uFuture: { value: 0 }, uArrow: { value: 0 }, uArrows: { value: 4 }, uOpen: { value: this.kind === 'probe' ? 1 : this.open ? 2 : 0 },
      },
    }))
    this.line.frustumCulled = false
    this.line.renderOrder = -2
    this.group.add(this.line)
    this.group.visible = false
  }

  /** Fracción de la curva dibujada en la que está el cuerpo en una fecha. */
  private param(jd: number): number {
    if (this.kind === 'moon') return 0.5 + (jd - this.builtJd) / this.s.period
    if (this.kind === 'probe') return THREE.MathUtils.clamp((jd - this.first) / (this.end - this.first), 0, 1) ** (1 / PROBE_POW)
    const E = eccentricAnomaly(helioElements(this.id, jd)!)
    if (this.open) return THREE.MathUtils.clamp(0.5 + E / this.limit / 2, 0, 1)
    const x = turn(E / TAU + 0.5) * 2 - 1
    return (this.squeeze ? Math.asinh(x * Math.sinh(SQUEEZE)) / SQUEEZE : x) / 2 + 0.5
  }

  private rebuild(jd: number, span: number): void {
    const { pts, n } = this
    const { data } = this.s
    const mode = world.mode
    const put = (i: number, p: Vec3): void => { pts[i * 3] = p[0]; pts[i * 3 + 1] = p[1]; pts[i * 3 + 2] = p[2] }
    if (this.kind === 'helio') {
      const el = helioElements(this.id, jd)!
      const at = (E: number): Vec3 => heliocentricToScene(positionFromEccentric(el, E), mode)
      const reach = Math.max(OPEN_REACH, Math.hypot(...this.s.au) * 1.2)
      this.limit = this.open ? Math.acosh((1 - reach / el.a) / el.e) : Math.PI
      for (let i = 0; i <= n; i++) {
        const x = (i / n) * 2 - 1
        put(i, at(this.limit * (this.squeeze ? Math.sinh(x * SQUEEZE) / Math.sinh(SQUEEZE) : x)))
      }
      this.hasApsides = true
      this.peri = at(0)
      this.aph = this.open ? this.peri : at(Math.PI)
      this.size = Math.hypot(...heliocentricToScene([this.open ? reach : el.a, 0, 0], mode))
    } else if (this.kind === 'moon') {
      const at = (t: number): Vec3 => satelliteToScene(relativePosition(data.id, t)!, data, mode)
      for (let i = 0; i <= n; i++) put(i, at(jd + (i / n - 0.5) * this.s.period))
      const a = apsides(data.id, jd)
      this.hasApsides = a !== null
      if (a) {
        this.peri = at(a.peri.jd)
        this.aph = at(a.aph!.jd)
      }
      this.size = Math.hypot(pts[0]!, pts[1]!, pts[2]!)
    } else {
      this.first = probeSamples(data.id)[0]?.[0] ?? jd
      this.end = Math.max(jd, this.first) + PROBE_STALE * 2 + span
      for (let i = 0; i <= n; i++) put(i, heliocentricToScene(relativePosition(data.id, this.first + (this.end - this.first) * (i / n) ** PROBE_POW)!, mode))
      this.size = Infinity
    }
    let k = 0
    for (let i = 1; i <= n; i++) if (pts[i * 3 + 1]! > pts[k * 3 + 1]!) k = i
    this.top = [pts[k * 3]!, pts[k * 3 + 1]!, pts[k * 3 + 2]!]

    const out = this.buffer.array as Float32Array
    const closed = this.kind === 'helio' && !this.open
    for (let i = -1; i <= n + 1; i++) {
      const j = i < 0 ? (closed ? n - 1 : 0) : i > n ? (closed ? 1 : n) : i
      const o = (i + 1) * 6
      for (let c = 0; c < 3; c++) out[o + c] = out[o + 3 + c] = pts[j * 3 + c]!
    }
    this.buffer.needsUpdate = true
    this.builtMode = mode
    this.builtJd = jd
    this.epoch = orbitEpoch(data.id, jd)
    this.span = span
    this.builds++
  }

  /** Banda hasta la eclíptica; se crea la primera vez que hace falta. */
  private updateBand(dt: number, want: number): void {
    this.bandOpacity += (want - this.bandOpacity) * Math.min(1, dt * 4)
    const on = this.bandOpacity > 0.004
    if (this.band) this.band.visible = on
    if (!on) return
    if (!this.band) {
      const g = new THREE.BufferGeometry()
      const count = (this.n + 1) * 2
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
      g.setAttribute('aT', this.line.geometry.getAttribute('aT'))
      g.setAttribute('aFoot', new THREE.BufferAttribute(new Float32Array(count).map((_, i) => i % 2), 1))
      g.setIndex(this.line.geometry.getIndex())
      this.band = new THREE.Mesh(g, new THREE.ShaderMaterial({
        vertexShader: INCLINE_VERT, fragmentShader: INCLINE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: this.color }, uOpacity: { value: 0 }, uNearFade: { value: 1 } },
      }))
      this.band.frustumCulled = false
      this.band.renderOrder = -3
      this.group.add(this.band)
    }
    if (this.bandBuilt !== this.builds) {
      const p = this.band.geometry.getAttribute('position') as THREE.BufferAttribute
      const a = p.array as Float32Array
      for (let i = 0; i <= this.n; i++) for (let c = 0; c < 3; c++) a[i * 6 + c] = a[i * 6 + 3 + c] = this.pts[i * 3 + c]!
      p.needsUpdate = true
      this.bandBuilt = this.builds
    }
    this.band.material.uniforms.uOpacity!.value = this.bandOpacity * (1 - rig.warp)
    this.band.material.uniforms.uNearFade!.value = Math.max(this.nearFade, 1e-6)
  }

  update(f: Frame): void {
    const { data } = this.s
    const { focus, view } = f
    const target = focus === data.id
    const strong = target || f.hovered === data.id
    const parent = world.get(this.kind === 'moon' ? data.parent! : 'sun')
    // Tamaño aparente de la órbita: las que se ven diminutas se retiran para no amontonarse.
    const focal = rig.height / 2 / Math.tan((rig.camera.fov * Math.PI) / 360)
    const px = (this.size / Math.max(parent.camDist, 1e-9)) * focal
    // 0 junto al cuerpo enfocado, 1 al apartarse.
    const far = focus ? smoothstep(rig.cur.dist / rig.targetRadius(), 8, 45) : 1
    let want = 0
    if (f.show && this.s.visible && world.mode !== 'compare' && rig.mode !== 'intro') {
      if (this.kind === 'moon') {
        want = data.kind === 'station' ? smoothstep(parent.px, 150, 400) * 0.36 : smoothstep(parent.px, 8, 60) * 0.2
        if (strong) want = 0.75
      } else {
        const planet = data.kind === 'planet'
        if (target) want = lerp(0.55, 1, far)
        else if (focus) want = planet ? lerp(0.18, 0.32, far) : 0
        else want = planet ? 0.6 : data.kind === 'dwarf' ? (data.distAu! > 40 ? 0.1 : 0.2) : data.kind === 'tno' ? 0.08 : data.kind === 'probe' ? 0.17 : this.open ? 0.13 : 0.09
        if (f.hovered === data.id) want = Math.max(want, 0.95)
        want *= smoothstep(px, 4, 20)
      }
    }
    this.opacity += (want - this.opacity) * Math.min(1, f.dt * 4)
    this.group.visible = this.opacity > 0.004
    if (!this.group.visible) return

    const jd = this.s.orbitJd
    const P = this.kind === 'probe' || this.open ? PROBE_ORBIT : this.s.period
    // Con pasado y futuro a la vez, cada tramo ocupa como mucho media órbita.
    const days = Math.min(view.span || Infinity, P * (view.past && view.future && P !== PROBE_ORBIT ? 0.5 : 0.999))
    const probeSpan = this.kind === 'probe' && view.future ? days : 0
    const stale = this.kind === 'moon' ? P * 0.2 : this.kind === 'probe' ? PROBE_STALE : 3650
    if (this.builtMode !== world.mode || this.span !== probeSpan || Math.abs(jd - this.builtJd) > stale || orbitEpoch(data.id, jd) !== this.epoch) this.rebuild(jd, probeSpan)

    const head = this.param(jd)
    const arc = (dir: 1 | -1): number => {
      const d = dir * (this.param(jd + dir * days) - head)
      return this.kind === 'helio' && !this.open ? turn(d) : d
    }
    const u = this.line.material.uniforms
    u.uHead!.value = head
    u.uPast!.value = view.past ? arc(-1) : 0
    u.uFuture!.value = view.future ? arc(1) : 0
    u.uBase!.value = view.past || view.future ? 0.4 : 1
    // Las órbitas secundarias solo llevan flechas al señalarlas: juntas serían ruido.
    const arrows = view.direction && (strong || data.kind === 'planet' || (data.kind === 'moon' && focus === data.parent))
    u.uArrow!.value = arrows ? smoothstep(px, 60, 150) * 0.95 : 0
    u.uArrows!.value = strong ? 8 : 4
    u.uOpacity!.value = this.opacity * (1 - rig.warp)
    const width = Math.max(0.55, f.pix * (strong ? 0.95 : 0.6))
    u.uWidth!.value = width
    u.uPix!.value = f.pix
    u.uHalf!.value = arrows ? 5.2 * f.pix : width + f.pix
    ;(u.uRes!.value as THREE.Vector2).copy(f.res)
    // Cerca del cuerpo la línea se desvanece para no cruzar la imagen.
    this.nearFade = this.kind === 'moon' && rig.target !== this.s.data.id ? 0 : Math.max(this.s.radius * 9, rig.targetRadius() * 9)
    u.uNearFade!.value = this.nearFade
    world.relative(this.kind === 'moon' ? parent.pos : [0, 0, 0], this.group.position)

    const main = data.kind === 'planet' || data.kind === 'dwarf'
    const band = view.incline && this.hasIncline && (strong || (!focus && main))
    this.updateBand(f.dt, band ? (strong ? 1 : 0.55) * smoothstep(px, 30, 90) : 0)
  }

  dispose(): void {
    this.line.geometry.dispose()
    this.line.material.dispose()
    this.band?.geometry.dispose()
    this.band?.material.dispose()
  }
}

/** Marcas de perihelio y afelio de todas las órbitas, en una sola llamada de dibujo. */
class ApsisMarks {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>
  private readonly v = new THREE.Vector3()

  constructor(private readonly lines: readonly OrbitLine[]) {
    const n = lines.length * 2
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).map((_, i) => i % 2), 1))
    g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(lines.flatMap((l) => [...l.color.toArray(), ...l.color.toArray()])), 3))
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: APSIS_VERT, fragmentShader: APSIS_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPix: { value: 1 } } }))
    this.points.frustumCulled = false
    this.points.renderOrder = -1
  }

  update(f: Frame): void {
    this.points.visible = f.view.apsides && f.show && world.mode !== 'compare'
    if (!this.points.visible) return
    this.points.material.uniforms.uPix!.value = f.pix
    const pos = this.points.geometry.getAttribute('position') as THREE.BufferAttribute
    const alpha = this.points.geometry.getAttribute('aA') as THREE.BufferAttribute
    this.lines.forEach((l, i) => {
      const strong = l.id === f.focus || l.id === f.hovered
      const on = l.group.visible && l.hasApsides && (strong || (!f.focus && world.get(l.id).data.kind === 'planet'))
      for (const [k, p] of [l.peri, l.aph].entries()) {
        this.v.set(p[0], p[1], p[2]).add(l.group.position)
        pos.setXYZ(i * 2 + k, this.v.x, this.v.y, this.v.z)
        const near = l.nearFade > 0 ? smoothstep(this.v.distanceTo(rig.camera.position), l.nearFade * 0.12, l.nearFade) : 1
        alpha.setX(i * 2 + k, on && !(k === 1 && l.open) ? Math.min(1, l.opacity * 1.2) * near * (1 - rig.warp) : 0)
      }
    })
    pos.needsUpdate = true
    alpha.needsUpdate = true
  }

  dispose(): void {
    this.points.geometry.dispose()
    this.points.material.dispose()
  }
}

/** Plano de la eclíptica: el de la órbita terrestre, referencia de las inclinaciones. */
function makeEcliptic(): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2) as THREE.PlaneGeometry, new THREE.ShaderMaterial({
    vertexShader: ECLIPTIC_VERT, fragmentShader: ECLIPTIC_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uOpacity: { value: 0 } },
  }))
  m.frustumCulled = false
  m.renderOrder = -4
  m.visible = false
  return m
}

/** Deja a la interfaz las posiciones que tiene que rotular. */
function publish(lines: readonly OrbitLine[], f: Frame): void {
  const id = f.hovered ?? f.focus
  const l = id && f.show && world.mode !== 'compare' ? lines.find((x) => x.id === id) : undefined
  const on = l !== undefined && l.group.visible && l.opacity > 0.1
  orbitMarks.id = on ? l.id : null
  orbitMarks.show.peri = orbitMarks.show.aph = on && f.view.apsides && l.hasApsides
  if (on && l.open) orbitMarks.show.aph = false
  orbitMarks.show.incline = on && f.view.incline && l.hasIncline
  if (!on) return
  const g = l.group.position, o = world.origin
  const at = (p: Vec3): Vec3 => [p[0] + g.x + o[0], p[1] + g.y + o[1], p[2] + g.z + o[2]]
  orbitMarks.pos.peri = at(l.peri)
  orbitMarks.pos.aph = at(l.aph)
  orbitMarks.pos.incline = at(l.top)
}

export function Orbits() {
  const lines = useMemo(() => BODIES.filter((b) => b.id !== 'sun').map((b) => new OrbitLine(world.get(b.id))), [])
  const marks = useMemo(() => new ApsisMarks(lines), [lines])
  const plane = useMemo(makeEcliptic, [])
  const res = useMemo(() => new THREE.Vector2(), [])
  useEffect(() => () => {
    lines.forEach((l) => l.dispose())
    marks.dispose()
    plane.geometry.dispose()
    plane.material.dispose()
  }, [lines, marks, plane])
  useFrame(({ gl }, dt) => {
    const s = useApp.getState()
    const f: Frame = { dt, show: s.showOrbits, focus: s.selected, hovered: s.hovered, view: s.orbitView, pix: gl.getPixelRatio(), res: gl.getDrawingBufferSize(res) }
    for (const l of lines) l.update(f)
    marks.update(f)
    publish(lines, f)

    const u = plane.material.uniforms.uOpacity!
    const want = f.show && f.view.incline && world.mode !== 'compare' && rig.mode !== 'intro' ? 1 - rig.warp : 0
    u.value += (want - u.value) * Math.min(1, dt * 4)
    plane.visible = u.value > 0.004
    if (plane.visible) {
      world.relative([0, 0, 0], plane.position)
      plane.scale.setScalar(Math.hypot(...heliocentricToScene([31, 0, 0], world.mode)))
    }
  })
  return <>{lines.map((l) => <primitive key={l.id} object={l.group} />)}<primitive object={marks.points} /><primitive object={plane} /></>
}
