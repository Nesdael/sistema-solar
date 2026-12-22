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
  return out.setRGB(r, g, b).lerp(new THREE.Color(1, 1, 1), 0.25)
}

export function Sky({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const root = new THREE.Group()
    const time = { value: 0 }, camWorld = { value: new THREE.Vector3() }, dim = { value: 1 }, dustCam = { value: new THREE.Vector3() }
    // Base galáctica J2000: polo norte y centro de la galaxia.
    const z = sceneDir(192.85948, 27.12825), x = sceneDir(266.40499, -28.93617)
    const y = new THREE.Vector3().crossVectors(z, x)
    const gal = new THREE.Matrix3().set(x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z)
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, defines: { OCT: String(Math.max(3, q.noiseOctaves - 1)) }, uniforms: { uMap: adaptive('milky_way').uniform, uGal: { value: gal }, uDim: dim }, side: THREE.BackSide, depthWrite: false, depthTest: false }))
    sky.renderOrder = -100

    const cat = shared.stars ?? new Float32Array()
    const nc = cat.length / 4, n = nc + q.stars
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), mag = new Float32Array(n), depth = new Float32Array(n)
    const c = new THREE.Color(), d = new THREE.Vector3(), gv = new THREE.Vector3()
    for (let i = 0; i < nc; i++) {
      sceneDir(cat[i * 4]!, cat[i * 4 + 1]!).toArray(pos, i * 3)
      mag[i] = cat[i * 4 + 2]!
      starColor(cat[i * 4 + 3]!, c).toArray(col, i * 3)
    }
    // Relleno tenue, más denso hacia el plano galáctico.
    for (let i = nc; i < n; i++) {
      do d.randomDirection()
      while (Math.random() > 0.3 + 0.7 * Math.exp(-((gv.copy(d).dot(z) * 3) ** 2)))
      d.toArray(pos, i * 3)
      mag[i] = 6.3 + Math.random() * 1.9
      starColor(-0.1 + Math.random() * 1.5, c).toArray(col, i * 3)
      depth[i] = 5000 + Math.random() * 30000
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.setAttribute('aMag', new THREE.BufferAttribute(mag, 1))
    g.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1))
    const add = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const
    const stars = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: { uCamWorld: camWorld, uPx: { value: 1 }, uTime: time, uDim: dim }, ...add }))
    stars.renderOrder = -99

    const dn = Math.round(q.stars / 14)
    const dg = new THREE.BufferGeometry()
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dn * 3).map(() => Math.random()), 3))
    dg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(dn).map(() => Math.random()), 1))
    const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, uniforms: { uCamWorld: dustCam, uSize: { value: 40 }, uPx: { value: 1 }, uTime: time, uOpacity: { value: 0.16 } }, ...add, depthTest: true }))
    dust.renderOrder = 6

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
    root.add(sky, stars, dust, warp)
    root.traverse((o) => { o.frustumCulled = false })
    return { root, sky, stars, dust, warp, time, camWorld, dustCam, dim }
  }, [q])

  useEffect(() => {
    // La Vía Láctea sube de resolución una vez dentro de la aplicación.
    const id = setTimeout(() => void adaptive('milky_way').load(q.maxTexture >= 8192 ? 2 : q.maxTexture >= 4096 ? 1 : 0), 2500)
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
    const k = world.mode === 'real' ? 0.004 : 1
    v.camWorld.value.set((o[0] + p.x) * k, (o[1] + p.y) * k, (o[2] + p.z) * k)
    const dpr = st.viewport.dpr
    v.stars.material.uniforms.uPx!.value = dpr
    const u = v.dust.material.uniforms
    // El tamaño del cubo se ajusta a la escala local en potencias de dos.
    const d = Math.max(rig.mode === 'free' ? rig.clearance : rig.cur.dist, 1e-4)
    const size = 2 ** Math.round(Math.log2(d * 1.6))
    u.uSize!.value = size
    v.dustCam.value.set((o[0] + p.x) % size, (o[1] + p.y) % size, (o[2] + p.z) % size)
    u.uPx!.value = dpr
    v.dust.visible = world.mode !== 'compare'
    v.warp.visible = rig.warp > 0.01
    v.warp.material.uniforms.uWarp!.value = rig.warp
    v.dim.value = 1 - rig.warp * 0.35
  })
  return <primitive object={v.root} />
}
