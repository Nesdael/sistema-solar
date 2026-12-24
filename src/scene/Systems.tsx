import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { PC_AU } from '@/astronomy/cosmos'
import { blackbody } from '@/astronomy/starPhysics'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { deep, GAL_TO_SCENE } from '@/engine/deep'
import { centreAt, companionAt, drawnAxis, exoNow, lookOf, orbitLine, planetAt, planetAU, starAU, systemOf, type System } from '@/engine/exo'
import type { QualityConfig } from '@/engine/quality'
import { regionMarks } from '@/engine/regionMarks'
import { useApp } from '@/store/useApp'
import { sphereLod } from './geometry'
import { BEACON_FRAG, BEACON_VERT } from './shaders/space'
import { DISC_FRAG, FLAT_VERT, STAR_BODY_FRAG, STAR_BODY_VERT, STAR_HALO_FRAG, STAR_HALO_VERT, WORLD_FRAG, WORLD_VERT, ZONE_FRAG } from './shaders/stars'
import { defer } from './Warmup'

const { smoothstep } = THREE.MathUtils
const MAX_PLANETS = 10, MAX_STARS = 3
/** Más lejos que esto, una estrella vuelve a ser un punto del cielo. */
const NEAR_PC = 0.02
const KIND = { rocky: 0, ocean: 1, lava: 2, frozen: 3, neptune: 4, giant: 5, hot: 6 } as const
/** Programa de cada aspecto. */
const GROUP = [0, 1, 2, 0, 3, 3, 3] as const
const kindOf = (id: string): number | null => { const p = exoNow()?.byId.get(id); return p ? KIND[lookOf(p).look] : null }
const heading = (): string | null => { const t = rig.mode === 'deep' ? rig.deepHeading : null; return t && /^(star|exo)-/.test(t.id) ? t.id : null }
const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const
/** Colores algo más vivos que los de un cuerpo negro, para distinguir unas de otras. */
const tintOf = (T: number, out: THREE.Color): THREE.Color => { const [r, g, b] = blackbody(T); const k = 3.1 - 1.5 * smoothstep(T, 3400, 6200); return out.setRGB(r ** (T > 8000 ? 2.6 : k), g ** (T > 8000 ? 2.4 : k), b ** k) }
/** Brasas y lava: más rojas de lo que marca la temperatura, porque el brillo de la pantalla las aclara. */
const emberOf = (T: number, out: THREE.Color): THREE.Color => { const [r, g, b] = blackbody(T); return out.setRGB(r, g ** 2.4 * 0.8, b ** 2.4 * 0.7) }
const a = new THREE.Vector3(), b = new THREE.Vector3(), inv = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0)

/** La estrella que se visita, sus compañeras y sus planetas, a escala real. */
export function Systems({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const root = new THREE.Group(), time = { value: 0 }, OCT = String(q.noiseOctaves), segments = Math.min(96, q.segments), sphere = sphereLod(segments)
    const put = <T extends THREE.Mesh | THREE.Points>(m: T, order: number, want = (): boolean => heading() !== null): T => { m.renderOrder = order; m.frustumCulled = false; root.add(defer(m, want)); return m }
    const stars = Array.from({ length: MAX_STARS }, () => {
      const tint = { value: new THREE.Color() }
      const body = put(new THREE.Mesh(sphere, new THREE.ShaderMaterial({ vertexShader: STAR_BODY_VERT, fragmentShader: STAR_BODY_FRAG, defines: { OCT }, uniforms: { uTime: time, uTint: tint, uCell: { value: 6 }, uSpot: { value: 0 }, uRough: { value: 1 }, uGlow: { value: 0 } } })), 0)
      const halo = put(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: STAR_HALO_VERT, fragmentShader: STAR_HALO_FRAG, uniforms: { uTime: time, uTint: tint, uR: { value: 0.3 }, uPoint: { value: 0 }, uGain: { value: 1 }, uWind: { value: 0 } }, ...add })), -5)
      // Órbita de una compañera respecto a la estrella principal.
      const line = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#fcd9a0', ...add }))
      line.frustumCulled = line.visible = false
      line.renderOrder = -6
      root.add(line)
      return { body, halo, line, tint: tint.value }
    })
    const worlds = Array.from({ length: MAX_PLANETS }, () => {
      const u = { uKind: { value: 0 }, uSeed: { value: 0 }, uTime: time, uHeat: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uSunL: { value: new THREE.Vector3(1, 0, 0) }, uLight: { value: new THREE.Color(1, 1, 1) }, uSun2: { value: new THREE.Vector3(1, 0, 0) }, uLight2: { value: new THREE.Color(0, 0, 0) }, uEmber: { value: new THREE.Color() } }
      const mats = [0, 1, 2, 3].map((GROUP) => new THREE.ShaderMaterial({ vertexShader: WORLD_VERT, fragmentShader: WORLD_FRAG, defines: { OCT, GROUP }, uniforms: u })), mesh = new THREE.Mesh(sphere, mats[0])
      mesh.frustumCulled = false
      root.add(mesh)
      const line = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#7dd3fc', ...add }))
      line.frustumCulled = false
      line.renderOrder = -6
      root.add(line)
      return { mesh, mats, line, u }
    })
    // Una muestra de cada programa, que nunca se ve, para compilarlos por separado: primero el del planeta al que se va.
    const samples = [0, 1, 2, 3].map((g) => { const m = put(new THREE.Mesh(sphere, worlds[0]!.mats[g]!.clone()), 0, () => { const k = kindOf(heading() ?? ''); return k !== null && GROUP[k] === g }); m.visible = false; return m })
    const dots = new THREE.BufferGeometry()
    for (const [name, n] of [['position', 3], ['aA', 1], ['aSize', 1], ['aColor', 3]] as const) dots.setAttribute(name, new THREE.BufferAttribute(new Float32Array(MAX_PLANETS * n), n))
    const points = put(new THREE.Points(dots, new THREE.ShaderMaterial({ vertexShader: BEACON_VERT, fragmentShader: BEACON_FRAG, uniforms: { uPx: { value: 1 } }, transparent: true, depthWrite: false })), 2)
    const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
    const zone = put(new THREE.Mesh(flat, new THREE.ShaderMaterial({ vertexShader: FLAT_VERT, fragmentShader: ZONE_FRAG, uniforms: { uIn: { value: new THREE.Vector2() }, uA: { value: 1 } }, side: THREE.DoubleSide, ...add })), -7)
    const disc = put(new THREE.Mesh(flat, new THREE.ShaderMaterial({ vertexShader: FLAT_VERT, fragmentShader: DISC_FRAG, uniforms: { uTime: time, uA: { value: 1 } }, side: THREE.DoubleSide, ...add })), -7)
    return { root, time, stars, worlds, samples, points, zone, disc, shown: null as System | null }
  }, [q])
  useEffect(() => () => {
    deep.near = false
    v.root.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineLoop) { (o.material as THREE.Material).dispose(); if (!(o instanceof THREE.Mesh) || o.geometry instanceof THREE.PlaneGeometry) o.geometry.dispose() } })
    for (const w of v.worlds) for (const m of w.mats) m.dispose()
  }, [v])

  /** Prepara lo que no cambia mientras se está en un sistema. */
  const enter = (s: System): void => {
    v.shown = s
    v.worlds.forEach(({ mesh, mats, line, u }, i) => {
      const p = s.planets[i]
      if (!p) { mesh.visible = line.visible = false; return }
      const { look, colors, seed } = lookOf(p)
      u.uKind.value = KIND[look]
      mesh.material = mats[GROUP[KIND[look]]]!
      u.uSeed.value = seed
      u.uA.value.set(colors[0])
      u.uB.value.set(colors[1])
      emberOf(Math.min(3200, Math.max(1350, p.temp ?? 1350)), u.uEmber.value)
      // Por debajo de unos 1000 K apenas brilla con luz propia.
      u.uHeat.value = p.host ? 0.25 + smoothstep(p.temp ?? 0, 1000, 2600) * 1.5 : 0.42
      line.geometry.dispose()
      line.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(orbitLine(p.id, p.a ?? 1, p.e), 3))
    })
    const list = [s.star, ...s.star.companions]
    v.stars.forEach((x, i) => { const st = list[i]; if (st) tintOf(st.temp, x.tint); const c = s.star.companions[i - 1]; if (c) { x.line.geometry.dispose(); x.line.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(orbitLine(`${s.place.id}${c.id}`, c.a, c.e), 3)) } })
  }

  // Después de `Regions`, que vacía las marcas en cada fotograma.
  const mark = (key: string, on: boolean, at: THREE.Vector3): void => { if (on) regionMarks.set(`sys:${key}`, [at.x, at.y, at.z]); else regionMarks.delete(`sys:${key}`) }
  useFrame((st) => {
    const t = rig.mode === 'deep' ? rig.deepTarget : null, s = t && deep.pc < NEAR_PC ? systemOf(t.id) : null
    // El Sol tiene su propio dibujo; aquí solo entran las demás.
    v.root.visible = deep.near = s !== null && Math.hypot(...deep.focus) > 0.5
    if (!s || !v.root.visible) { if (v.shown) { for (const k of [...regionMarks.keys()]) if (k.startsWith('sys:')) regionMarks.delete(k); v.shown = null } return }
    if (v.shown !== s) enter(s)
    v.time.value = clock.elapsed
    const unit = rig.cur.dist / (deep.pc * PC_AU), focal = rig.height / 2 / Math.tan(THREE.MathUtils.degToRad(rig.camera.fov) / 2), cam = deep.pc * PC_AU
    // Lo que se mira, en UA desde la estrella. Con la cámara quieta se usa su sitio exacto, sin restar números enormes.
    const own = !rig.flying && t ? s.planets.find((p) => p.id === t.id) : undefined
    let f: Vec3
    if (own) f = planetAt(s, own)
    else if (!rig.flying && t?.id === s.place.id) f = [0, 0, 0]
    else { a.set(deep.focus[0] - s.place.pos[0], deep.focus[1] - s.place.pos[1], deep.focus[2] - s.place.pos[2]).applyMatrix3(GAL_TO_SCENE).multiplyScalar(PC_AU); f = [a.x, a.y, a.z] }
    const place = (p: Vec3, out: THREE.Vector3): THREE.Vector3 => out.set((p[0] - f[0]) * unit, (p[1] - f[1]) * unit, (p[2] - f[2]) * unit)
    const px = (r: number, at: THREE.Vector3): number => (r / Math.max(1e-12, at.distanceTo(rig.camera.position))) * focal
    const moons = s.star.companions, starPos: Vec3[] = [[0, 0, 0], ...moons.map((c) => companionAt(s, c))], list = [s.star, ...moons]
    const o = useApp.getState()

    v.stars.forEach(({ body, halo, line }, i) => {
      const x = list[i], c = moons[i - 1]
      line.visible = c !== undefined && o.showOrbits
      if (c) { place([0, 0, 0], line.position); line.scale.setScalar(unit); line.material.opacity = 0.4 * smoothstep(cam, c.a * 0.4, c.a * 1.2) * smoothstep(c.a / cam, 0.012, 0.05) }
      body.visible = halo.visible = x !== undefined && x.radius > 0
      if (!x || !body.visible) return
      const r = starAU(x.radius) * unit, at = place(starPos[i]!, body.position), size = px(r, at), h = Math.min(rig.height, rig.width), u = body.material.uniforms, giant = x.radius > 80, compact = x.radius < 0.02
      body.scale.setScalar(r)
      body.rotation.y = clock.elapsed * 0.004
      u.uCell!.value = giant ? 2.2 : x.radius > 8 ? 4 : 9
      u.uRough!.value = compact || x.temp > 9000 ? 0.18 : x.temp > 7000 ? 0.45 : giant ? 1.25 : 0.8
      u.uSpot!.value = x.temp < 3900 && x.radius < 1 ? 1 : x.temp < 1600 ? 1 : x.temp < 6200 && !compact ? 0.35 : 0
      const point = 1 - smoothstep(size, 3, h * 0.08)
      u.uGlow!.value = 1 - smoothstep(size, h * 0.03, h * 0.16)
      // De cerca, la corona; de lejos, un punto con un tamaño mínimo en pantalla.
      const w = Math.max(r * 2.6, (r / Math.max(size, 1e-9)) * THREE.MathUtils.clamp(15 + 5 * Math.log10(Math.max(1e-4, x.radius ** 2 * (x.temp / 5772) ** 4)), 9, 46)), hu = halo.material.uniforms
      halo.position.copy(at)
      halo.scale.setScalar(w)
      hu.uR!.value = r / w
      hu.uPoint!.value = point
      hu.uWind!.value = x === s.star && (s.star.cls === 'wolfrayet' || s.star.cls === 'hyper') ? 1 : 0
      hu.uGain!.value = x.temp < 1600 ? 0.25 : x.temp < 5000 ? 0.62 : 0.8
      mark(i ? moons[i - 1]!.id : 'star', size < 40, at)
    })

    const pos = v.points.geometry.attributes.position as THREE.BufferAttribute, alpha = v.points.geometry.attributes.aA as THREE.BufferAttribute, sz = v.points.geometry.attributes.aSize as THREE.BufferAttribute, col = v.points.geometry.attributes.aColor as THREE.BufferAttribute
    v.points.material.uniforms.uPx!.value = st.viewport.dpr
    place(centreAt(s), b)
    const c0 = b.clone(), away = Math.hypot(f[0], f[2])
    v.worlds.forEach(({ mesh, line, u }, i) => {
      const p = s.planets[i]
      alpha.setX(i, 0)
      if (!p) return
      const at = place(planetAt(s, p), mesh.position), r = planetAU(p) * unit, size = px(r, at), axis = drawnAxis(p), mine = o.deep === p.id
      // Mientras su programa se compila, el planeta es un punto.
      const drawn = v.samples[GROUP[u.uKind.value]!]!.material.visible
      mesh.visible = drawn && size > 0.6
      mesh.scale.setScalar(r)
      if (p.host) {
        a.copy(v.stars[0]!.body.position).sub(at).normalize()
        u.uSun.value.copy(a)
        // Se supone que da siempre la misma cara a su estrella o, si está lejos, que gira en un día.
        mesh.quaternion.setFromAxisAngle(UP, p.tags.includes('locked') ? Math.atan2(-a.z, a.x) : clock.elapsed * 0.02)
        u.uSunL.value.copy(a).applyQuaternion(inv.copy(mesh.quaternion).invert())
        u.uLight.value.copy(v.stars[0]!.tint).lerp(WHITE, 0.45).multiplyScalar(1.15)
        if (moons.length && s.bary) { u.uSun2.value.copy(v.stars[1]!.body.position).sub(at).normalize(); u.uLight2.value.copy(v.stars[1]!.tint).multiplyScalar(0.3) } else u.uLight2.value.setRGB(0, 0, 0)
      } else {
        // Sin estrella: solo se ve su propio calor y la luz de la galaxia.
        u.uSunL.value.set(0, 1, 0)
        u.uLight.value.setRGB(0.05, 0.05, 0.06)
      }
      pos.setXYZ(i, at.x, at.y, at.z)
      alpha.setX(i, (drawn ? 1 - smoothstep(size, 1.5, 4) : 1) * smoothstep(axis / cam, 0.012, 0.04))
      sz.setX(i, mine ? 5 : 3.5)
      const { r: cr, g: cg, b: cb } = u.uB.value
      col.setXYZ(i, 0.35 + cr * 0.65, 0.35 + cg * 0.65, 0.35 + cb * 0.65)
      // Con el planeta delante, su nombre ya está en la ficha; muy lejos, los nombres se amontonarían.
      mark(p.id, size < 40 && axis / cam > 0.02 && (cam > axis * 0.3 || mine), at)
      line.visible = o.showOrbits && p.a !== null
      line.position.copy(c0)
      line.scale.setScalar(unit)
      // Muy cerca de un planeta, su órbita dibujada en tramos rectos se notaría.
      line.material.opacity = (mine ? 0.62 : 0.3) * smoothstep(cam, Math.max(away, axis) * 0.25, Math.max(away, axis) * 0.9) * smoothstep(axis / cam, 0.012, 0.05)
    })
    for (const x of [pos, alpha, sz, col]) x.needsUpdate = true

    const z = s.zone
    v.zone.visible = z !== null && s.planets.length > 0 && o.showOrbits
    if (z && v.zone.visible) {
      v.zone.position.copy(c0)
      v.zone.scale.setScalar(z[1] * unit)
      ;(v.zone.material.uniforms.uIn!.value as THREE.Vector2).set(z[0] / z[1], 1)
      v.zone.material.uniforms.uA!.value = smoothstep(cam, z[1] * 0.15, z[1] * 0.8) * smoothstep(z[1] / cam, 0.03, 0.12)
    }
    v.disc.visible = s.star.disc
    if (v.disc.visible) { v.disc.position.copy(v.stars[0]!.body.position); v.disc.scale.setScalar(110 * unit) }
  })
  return <primitive object={v.root} />
}
const WHITE = new THREE.Color(1, 1, 1)
