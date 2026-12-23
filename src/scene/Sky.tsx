import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { radecToEcliptic } from '@/astronomy/rotation'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import type { QualityConfig } from '@/engine/quality'
import { toScene } from '@/engine/scale'
import { adaptive, shared } from '@/engine/textures'
import { world } from '@/engine/world'
import { DUST_FRAG, DUST_VERT, SKY_FRAG, SKY_VERT, STAR_FRAG, STAR_VERT, WARP_FRAG, WARP_VERT } from './shaders/space'

const sceneDir = (ra: number, dec: number): THREE.Vector3 => new THREE.Vector3(...toScene(radecToEcliptic(ra, dec) as Vec3))

/** Índice B−V → color aproximado de cuerpo negro (Ballesteros 2012), poco saturado. */
function starColor(bv: number, out: THREE.Color): THREE.Color {
  const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)) / 100
  const r = T <= 66 ? 1 : Math.min(1, 1.2929 * (T - 60) ** -0.1332)
  const g = T <= 66 ? Math.min(1, 0.39 * Math.log(T) - 0.6318) : Math.min(1, 1.1299 * (T - 60) ** -0.0755)
  const b = T >= 66 ? 1 : T <= 19 ? 0 : Math.min(1, 0.5432 * Math.log(T - 10) - 1.1963)
  return out.setRGB(r, g, b).lerp(new THREE.Color(1, 1, 1), 0.12)
}

export function Sky({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const root = new THREE.Group()
    const time = { value: 0 }, px = { value: 1 }, dim = { value: 1 }, focus = { value: new THREE.Vector4() }
    // Base galáctica J2000: polo norte y centro de la galaxia.
    const z = sceneDir(192.85948, 27.12825), x = sceneDir(266.40499, -28.93617)
    const y = new THREE.Vector3().crossVectors(z, x)
    const gal = new THREE.Matrix3().set(x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z)
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: { uMap: adaptive('milky_way').uniform, uGal: { value: gal }, uDim: dim }, side: THREE.BackSide, depthWrite: false, depthTest: false }))
    sky.renderOrder = -100

    // Seis bytes por estrella (ver scripts/build-sky.mjs), de la más brillante a la más débil.
    const cat = shared.stars
    const n = Math.min(q.stars, cat ? Math.floor(cat.byteLength / 6) : 0)
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), mag = new Float32Array(n)
    const c = new THREE.Color()
    for (let i = 0; i < n; i++) {
      sceneDir((cat!.getUint16(i * 6, true) / 65535) * 360, (cat!.getInt16(i * 6 + 2, true) / 32767) * 90).toArray(pos, i * 3)
      mag[i] = cat!.getUint8(i * 6 + 4) / 20 - 2
      starColor((cat!.getUint8(i * 6 + 5) - 40) / 80, c).toArray(col, i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.setAttribute('aMag', new THREE.BufferAttribute(mag, 1))
    const add = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const
    const stars = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: { uPx: px, uDim: dim }, ...add, transparent: false }))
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
    return { root, dust, warp, time, px, dim, focus }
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

  useFrame((st) => {
    const p = rig.camera.position, o = world.origin
    v.time.value = clock.elapsed
    v.px.value = st.viewport.dpr
    const at = rig.targetPos()
    v.focus.value.set(at[0] - o[0] - p.x, at[1] - o[1] - p.y, at[2] - o[2] - p.z, rig.targetRadius())
    // El cubo de polvo sigue la escala local, en potencias de dos.
    const lod = Math.log2(Math.max(rig.mode === 'free' ? rig.clearance : rig.cur.dist, 1e-4) * 1.2)
    const near = world.mode === 'compare' ? 0 : 0.34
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
  })
  return <primitive object={v.root} />
}
