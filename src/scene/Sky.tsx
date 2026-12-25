import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { equatorialDir } from '@/astronomy/cosmos'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { deep, GAL_TO_SCENE, SCENE_TO_GAL } from '@/engine/deep'
import type { QualityConfig } from '@/engine/quality'
import { adaptive, shared } from '@/engine/textures'
import { world } from '@/engine/world'
import { DUST_FRAG, DUST_VERT, SKY_FRAG, SKY_VERT, STAR_FRAG, STAR_VERT, WARP_FRAG, WARP_VERT } from './shaders/space'

/** Magnitud absoluta del Sol en el visible. */
const SUN_MAG = 4.83
const step = THREE.MathUtils.smoothstep

/** Índice B−V → color aproximado de cuerpo negro (Ballesteros 2012), poco saturado. */
function starColor(bv: number, out: THREE.Color): THREE.Color {
  const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)) / 100
  const r = T <= 66 ? 1 : Math.min(1, 1.2929 * (T - 60) ** -0.1332)
  const g = T <= 66 ? Math.min(1, 0.39 * Math.log(T) - 0.6318) : Math.min(1, 1.1299 * (T - 60) ** -0.0755)
  const b = T >= 66 ? 1 : T <= 19 ? 0 : Math.min(1, 0.5432 * Math.log(T - 10) - 1.1963)
  return out.setRGB(r, g, b).lerp(new THREE.Color(1, 1, 1), 0.12)
}

type Shaded<T extends THREE.Object3D> = T & { material: THREE.ShaderMaterial; geometry: THREE.BufferGeometry }
/** El cielo que está montado, para que un agujero negro pueda deformar una copia. */
export const skyParts: { current: { sky: Shaded<THREE.Mesh>; stars: Shaded<THREE.Points> } | null } = { current: null }

export function Sky({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const root = new THREE.Group()
    const time = { value: 0 }, px = { value: 1 }, dim = { value: 1 }, focus = { value: new THREE.Vector4() }
    const pano = { value: 1 }, cam = { value: new THREE.Vector3() }, near = { value: 0 }, fade = { value: 1 }, sun = { value: 0 }, hide = { value: 0 }
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: { uMap: adaptive('milky_way').uniform, uGal: { value: SCENE_TO_GAL }, uDim: pano }, side: THREE.BackSide, depthWrite: false, depthTest: false }))
    sky.renderOrder = -100

    // Ocho bytes por estrella (ver scripts/build-cosmos.mjs): las brillantes por magnitud y luego las más cercanas al Sol.
    const cat = shared.stars, bright = cat?.getUint32(0, true) ?? 0, close = cat?.getUint32(4, true) ?? 0
    const nb = Math.min(q.stars, bright), nn = cat ? Math.min(Math.round(q.stars / 5), close) : 0, n = 1 + nb + nn
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), mag = new Float32Array(n), kind = new Float32Array(n)
    const c = new THREE.Color()
    // La primera es el Sol: desde fuera es una estrella más.
    mag[0] = SUN_MAG
    kind[0] = 2
    starColor(0.65, c).toArray(col, 0)
    for (let i = 1; i < n; i++) {
      const o = 8 + (i <= nb ? i - 1 : bright + i - 1 - nb) * 8, pc = 10 ** ((cat!.getUint16(o + 4, true) / 65535) * 4), d = equatorialDir((cat!.getUint16(o, true) / 65535) * 360, (cat!.getInt16(o + 2, true) / 32767) * 90)
      pos.set([d[0] * pc, d[1] * pc, d[2] * pc], i * 3)
      mag[i] = cat!.getUint8(o + 6) / 11 - 2 - 5 * Math.log10(pc / 10)
      kind[i] = i <= nb ? 0 : 1
      starColor((cat!.getUint8(o + 7) - 40) / 80, c).toArray(col, i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.setAttribute('aMag', new THREE.BufferAttribute(mag, 1))
    g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1))
    const add = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const
    const stars = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: { uPx: px, uDim: dim, uCam: cam, uOut: near, uFade: fade, uSun: sun, uHide: hide, uToScene: { value: GAL_TO_SCENE } }, ...add, transparent: false }))
    // Sin `transparent` van en la cola opaca, antes que los planetas: si no, se verían a través de ellos.
    stars.renderOrder = -99

    const dg = new THREE.BufferGeometry()
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.dust * 3).map(() => Math.random()), 3))
    dg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(q.dust).map(() => Math.random()), 1))
    // Dos capas de distinto tamaño: una releva a la otra al alejarse, sin saltos.
    const dust = [0, 1].map(() => {
      const m = new THREE.Points(dg, new THREE.ShaderMaterial({ vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, uniforms: { uCamWorld: { value: new THREE.Vector3() }, uSize: { value: 40 }, uPx: px, uTime: time, uFocus: focus, uOpacity: { value: 0 } }, ...add, depthTest: true }))
      m.renderOrder = 6
      return m
    })

    const wn = 1100
    const wp = new Float32Array(wn * 6), we = new Float32Array(wn * 2), ws = new Float32Array(wn * 2)
    for (let i = 0; i < wn; i++) {
      const a = Math.random() * Math.PI * 2, r = 2.5 + Math.random() ** 0.7 * 46, zz = Math.random() * 100, s = Math.random()
      for (const e of [0, 1]) {
        wp.set([Math.cos(a) * r, Math.sin(a) * r, zz], (i * 2 + e) * 3)
        we[i * 2 + e] = e
        ws[i * 2 + e] = s
      }
    }
    const wg = new THREE.BufferGeometry()
    wg.setAttribute('position', new THREE.BufferAttribute(wp, 3))
    wg.setAttribute('aEnd', new THREE.BufferAttribute(we, 1))
    wg.setAttribute('aSeed', new THREE.BufferAttribute(ws, 1))
    const warp = new THREE.LineSegments(wg, new THREE.ShaderMaterial({ vertexShader: WARP_VERT, fragmentShader: WARP_FRAG, uniforms: { uTime: time, uWarp: { value: 0 } }, ...add }))
    warp.renderOrder = 20
    root.add(sky, stars, ...dust, warp)
    root.traverse((o) => { o.frustumCulled = false })
    return { root, sky, stars, dust, warp, time, px, dim, focus, pano, cam, near, fade, sun, hide }
  }, [q])

  useEffect(() => {
    // La Vía Láctea sube de resolución una vez dentro de la aplicación.
    const id = setTimeout(() => void adaptive('milky_way').load(q.maxTexture >= 8192 ? 2 : q.maxTexture >= 2048 ? 1 : 0), 2500)
    return () => {
      clearTimeout(id)
      v.root.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments) {
          o.geometry.dispose()
          ;(o.material as THREE.Material).dispose()
        }
      })
    }
  }, [v, q])

  skyParts.current = v
  useFrame((st) => {
    const p = rig.camera.position, o = world.origin
    v.time.value = clock.elapsed
    v.px.value = st.viewport.dpr
    const at = rig.targetPos()
    v.focus.value.set(at[0] - o[0] - p.x, at[1] - o[1] - p.y, at[2] - o[2] - p.z, rig.targetRadius())
    // El cubo de polvo sigue la escala local, en potencias de dos.
    const lod = Math.log2(Math.max(rig.mode === 'free' ? rig.clearance : rig.cur.dist, 1e-4) * 1.2)
    const near = world.mode === 'compare' || rig.mode === 'deep' ? 0 : 0.34
    for (const [i, m] of v.dust.entries()) {
      const level = Math.floor(lod) + i, size = 2 ** level
      const u = m.material.uniforms
      u.uSize!.value = size
      u.uOpacity!.value = near * (i ? lod - level + 1 : level + 1 - lod)
      ;(u.uCamWorld!.value as THREE.Vector3).set((o[0] + p.x) % size, (o[1] + p.y) % size, (o[2] + p.z) % size)
      m.visible = near > 0
    }
    v.warp.visible = rig.warp > 0.01
    v.warp.material.uniforms.uWarp!.value = rig.warp
    v.dim.value = 1 - rig.warp * 0.35
    // Fuera del sistema solar las estrellas se ven desde donde está la cámara; más lejos las releva la galaxia entera.
    const far = Math.hypot(...deep.cam)
    v.cam.value.set(...deep.cam)
    v.near.value = step(Math.log10(Math.max(far, 1e-9)), -0.3, 0.7)
    v.fade.value = (1 - 0.75 * step(Math.log10(Math.max(far, 1e-9)), 2, 3)) * (1 - step(Math.log10(Math.max(far, 1e-9)), 3.1, 3.8))
    v.sun.value = step(far, 0.02, 0.2)
    v.hide.value = deep.near ? 1 : 0
    v.stars.visible = v.fade.value > 0
    v.pano.value = v.dim.value * (1 - 0.6 * deep.veil) * (1 - (deep.ready ? 1 : 0) * step(Math.log10(Math.max(far, 1e-9)), 2.5, 3.3))
    v.sky.visible = v.pano.value > 0
    if (deep.hole > 0.995) v.sky.visible = v.stars.visible = false
  })
  return <primitive object={v.root} />
}
