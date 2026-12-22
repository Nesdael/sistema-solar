import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import type { QualityConfig } from '@/engine/quality'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { cutUniforms, updateCut } from './cut'
import { Eruption } from './Eruption'
import { sphereLod } from './geometry'
import { CORONA_FRAG, CORONA_VERT, PROM_FRAG, PROM_VERT, SPARK_FRAG, SPARK_VERT, SUN_FRAG, SUN_VERT } from './shaders/space'

const CORONA = 5.5
const view = new THREE.Vector3(), inv = new THREE.Quaternion()
const { smoothstep, lerp } = THREE.MathUtils

/** Arco magnético con los pies anclados a la superficie. */
function loopGeometry(k: number): THREE.TubeGeometry {
  const r = (n: number): number => { const x = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x) }
  const lat = (r(1) - 0.5) * 1.5, lon = r(2) * Math.PI * 2, w = 0.07 + r(3) * 0.17, h = 0.06 + r(4) * 0.2
  const c = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon))
  const side = new THREE.Vector3().crossVectors(c, new THREE.Vector3(r(5) - 0.5, 1, r(6) - 0.5)).normalize()
  const pts = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 23) * Math.PI
    const p = c.clone().addScaledVector(side, Math.cos(a) * w).normalize()
    return p.multiplyScalar(0.99 + Math.sin(a) ** 0.8 * h)
  })
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.012 + r(7) * 0.014, 8)
}

export function Sun({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const time = { value: 0 }, star = { value: 1 }, fade = { value: 0 }, one = { value: 1 }
    const eruption = new Eruption(q, time)
    const root = new THREE.Group()
    const cut = cutUniforms()
    const defines = { OCT: String(q.noiseOctaves) }
    const surface = new THREE.Mesh(sphereLod(Math.min(128, q.segments)), new THREE.ShaderMaterial({ vertexShader: SUN_VERT, fragmentShader: SUN_FRAG, defines, uniforms: { uTime: time, uDetail: { value: 0 }, uGran: { value: 0 }, uStar: star, uFlash: eruption.flash, uGain: { value: 1.9 }, ...cut } }))
    const corona = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: CORONA_VERT, fragmentShader: CORONA_FRAG, uniforms: { uTime: time, uSize: { value: CORONA }, uGain: { value: 0.9 }, uStar: star }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    corona.renderOrder = -5
    root.add(surface, corona)
    const spin = new THREE.Group()
    const n = q.noiseOctaves > 3 ? 14 : 7
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(loopGeometry(k + 1), new THREE.ShaderMaterial({ vertexShader: PROM_VERT, fragmentShader: PROM_FRAG, uniforms: { uTime: time, uSeed: { value: (k * 0.618) % 1 }, uGrow: one, uPower: one }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))
      m.renderOrder = -4
      spin.add(m)
    }
    const count = q.noiseOctaves > 3 ? 1600 : 500
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const p = new THREE.Vector3()
    for (let i = 0; i < count; i++) p.randomDirection().toArray(pos, i * 3)
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(count).map(() => Math.random()), 1))
    const sparks = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG, uniforms: { uTime: time, uPx: { value: 1.6 }, uFade: fade }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    sparks.renderOrder = -3
    spin.add(sparks, eruption.group)
    root.add(spin)
    root.traverse((o) => { o.frustumCulled = false })
    return { root, surface, corona, spin, time, star, fade, eruption, cut }
  }, [q])

  useEffect(() => () => v.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return
    ;(o.material as THREE.Material).dispose()
    if (o !== v.surface) o.geometry.dispose()
  }), [v])

  useFrame(() => {
    const s = world.get('sun')
    v.root.visible = s.visible
    if (!s.visible) return
    world.relative(s.pos, v.root.position)
    v.root.scale.setScalar(s.radius)
    v.surface.quaternion.copy(s.quat)
    v.spin.quaternion.copy(s.quat)
    v.time.value = clock.elapsed
    // El aspecto depende del tamaño aparente: estrella de lejos, plasma y gránulos de cerca.
    const h = Math.min(rig.height, rig.width * 1.2)
    const u = v.surface.material.uniforms
    v.star.value = 1 - smoothstep(s.px, h * 0.09, h * 0.3)
    u.uGran!.value = smoothstep(s.px, h * 0.25, h * 0.6)
    u.uDetail!.value = smoothstep(s.px, h * 0.8, h * 2)
    u.uGain!.value = lerp(1.05, 2.1, v.star.value)
    v.corona.material.uniforms.uGain!.value = world.mode === 'compare' ? 0.35 : lerp(0.72, 0.85, v.star.value)
    v.spin.visible = s.px > 60
    v.fade.value = smoothstep(s.px, 60, h * 0.4)
    view.copy(rig.camera.position).sub(v.root.position).normalize().applyQuaternion(inv.copy(s.quat).invert())
    v.eruption.update(clock.elapsed, s.px > h * 0.22 && !useApp.getState().reducedMotion && !useApp.getState().xray, s.px / h, view)
    updateCut(v.cut, s, null)
  })
  return <primitive object={v.root} />
}
