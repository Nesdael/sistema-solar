import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { blackbody } from '@/astronomy/starPhysics'
import { deepPlace } from '@/data/cosmos'
import { NEBULAE, nebulaOf, paletteOf, type Nebula } from '@/data/nebulae'
import { rig } from '@/engine/camera'
import { loadDetail, loadNebula } from '@/engine/cosmosData'
import { rng } from '@/engine/cosmosGen'
import { deep, GAL_TO_SCENE, SCENE_TO_GAL } from '@/engine/deep'
import { nebulaAxes } from '@/engine/nebula'
import type { QualityConfig } from '@/engine/quality'
import { t } from '@/i18n'
import { useApp } from '@/store/useApp'
import { NEB_COPY_FRAG, NEB_COPY_VERT, NEB_FAR_FRAG, NEB_FAR_VERT, NEB_FRAG, NEB_STAR_FRAG, NEB_STAR_VERT, NEB_VERT } from './shaders/nebula'
import { defer } from './Warmup'

const smooth = (a: number, b: number, x: number): number => THREE.MathUtils.smoothstep(x, a, b)
const LIGHT = { depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const
const placeOf = (n: Nebula): string => `neb-${n.id}`

/** Estrellas de una nebulosa: las que la iluminan y un enjambre de jóvenes. */
function starsOf(n: Nebula): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], size: number[] = [], r = rng(n.ra * 97), g = (): number => (r() + r() + r() - 1.5) / 0.87
  const add = (at: readonly number[], temp: number, s: number): void => { const c = blackbody(temp); pos.push(...at); col.push(c[0] ** 1.8, c[1] ** 1.8, c[2] ** 1.8); size.push(s) }
  for (const s of n.stars) add(s.at, s.temp, s.size)
  const w = n.swarm
  if (w) for (let i = 0; i < w.n; i++) add([0, 1, 2].map((k) => THREE.MathUtils.clamp(w.at[k]! + g() * w.spread, -0.97, 0.97)), 3300 + 16000 * r() ** 3, 0.05 + 0.4 * r() ** 4)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.length ? pos : [9, 9, 9]), 3))
  geo.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(col.length ? col : [0, 0, 0]), 3))
  geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(size.length ? size : [0]), 1))
  return geo
}
function volume(data: Uint8Array<ArrayBuffer>, n: number, format: THREE.PixelFormat, repeat = false): THREE.Data3DTexture {
  const m = new THREE.Data3DTexture(data, n, n, n), wrap = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  Object.assign(m, { format, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: wrap, wrapT: wrap, wrapR: wrap, unpackAlignment: 1, needsUpdate: true })
  return m
}

/** Una nebulosa en volumen, la que se visita o la más cercana, y las demás como manchas en su sitio. */
export function Nebulae({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const o = q.noiseOctaves, root = new THREE.Group(), blank = volume(new Uint8Array([0, 0, 0, 255]), 1, THREE.RGBAFormat), flat = volume(new Uint8Array([128]), 1, THREE.RedFormat)
    const u = { uVol: { value: blank }, uFine: { value: flat }, uCam: { value: new THREE.Vector3() }, uDust: { value: 1 }, uFade: { value: 0 }, uToLocal: { value: new THREE.Matrix3() }, uInvProj: { value: new THREE.Matrix4() }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uGain: { value: 1 } }
    const toScene = { value: new THREE.Matrix3() }, px = { value: 1 }, focal = { value: 1000 }, plane = new THREE.PlaneGeometry(2, 2)
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })
    const put = <T extends THREE.Mesh | THREE.Points>(m: T, order: number): T => { m.renderOrder = order; m.frustumCulled = false; m.visible = false; root.add(defer(m, () => nebulaOf(rig.mode === 'deep' ? (rig.deepHeading?.id ?? null) : null) !== undefined)); return m }
    const march = new THREE.ShaderMaterial({ vertexShader: NEB_VERT, fragmentShader: NEB_FRAG, uniforms: u, defines: { STEPS: [28, 28, 28, 40, 56, 72, 96][o] ?? 56 }, depthWrite: false, depthTest: false, blending: THREE.NoBlending })
    // Se dibuja aparte, en `inner`; en la escena solo está para que se compile, y no se ve nunca.
    put(new THREE.Mesh(plane, march), -80)
    const inner = new THREE.Scene(), quad = new THREE.Mesh(plane, march)
    quad.frustumCulled = false
    inner.add(quad)
    const copy = put(new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: NEB_COPY_VERT, fragmentShader: NEB_COPY_FRAG, uniforms: { uMap: { value: target.texture } }, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })), -80)
    const stars = put(new THREE.Points(starsOf(NEBULAE[0]!), new THREE.ShaderMaterial({ vertexShader: NEB_STAR_VERT, fragmentShader: NEB_STAR_FRAG, uniforms: { uVol: u.uVol, uCam: u.uCam, uDust: u.uDust, uFade: u.uFade, uToScene: toScene, uPx: px }, ...LIGHT })), -79)
    const far = new THREE.BufferGeometry(), c = new THREE.Color()
    far.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NEBULAE.flatMap((n) => [...deepPlace(placeOf(n))!.pos])), 3))
    far.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(NEBULAE.flatMap((n) => { const [a, b] = paletteOf(n, true); return c.set(a).lerp(new THREE.Color(b), 0.3).toArray() })), 3))
    // Los Pilares están dentro del Águila: de lejos no se repiten.
    far.setAttribute('aInfo', new THREE.BufferAttribute(new Float32Array(NEBULAE.flatMap((n, i) => [n.id === 'pillars' ? 0 : n.radius, i])), 2))
    const spots = put(new THREE.Points(far, new THREE.ShaderMaterial({ vertexShader: NEB_FAR_VERT, fragmentShader: NEB_FAR_FRAG, uniforms: { uCam: { value: new THREE.Vector3() }, uToScene: { value: GAL_TO_SCENE }, uPx: px, uFocal: focal, uFade: { value: 0 }, uSkip: { value: new THREE.Vector2(-1, 0) } }, ...LIGHT })), -81)
    return { root, blank, flat, u, toScene, px, focal, target, march, inner, copy, stars, spots, size: [64, 64, 64, 72, 96, 128, 128][o] ?? 96, scale: o <= 3 ? 0.45 : 0.5, shown: null as Nebula | null, asked: '', ready: false, expose: 1, mode: -1, live: true, axes: new THREE.Matrix3(), draw: new THREE.Vector2() }
  }, [q])

  useEffect(() => {
    v.live = true
    return () => {
      v.live = false
      deep.veil = 0
      v.root.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })
      v.u.uVol.value.dispose(); v.u.uFine.value.dispose(); v.blank.dispose(); v.flat.dispose(); v.target.dispose()
    }
  }, [v])

  const load = (n: Nebula): void => {
    v.asked = n.id
    if (v.u.uFine.value === v.flat) loadDetail().then((d) => { if (v.live && v.u.uFine.value === v.flat) v.u.uFine.value = volume(d, 48, THREE.RedFormat, true) }).catch(() => undefined)
    loadNebula(n.id, v.size).then((d) => {
      if (!v.live || v.shown !== n) return
      if (v.u.uVol.value !== v.blank) v.u.uVol.value.dispose()
      v.u.uVol.value = volume(d.data, v.size, THREE.RGBAFormat)
      v.expose = d.exposure
      v.ready = true
    }).catch(() => { v.asked = ''; useApp.getState().notify(t('textureError')) })
  }

  useFrame((st, dt) => {
    const out = rig.mode === 'deep', at = Math.hypot(...deep.cam)
    v.root.visible = out && at > 20 && at < 4e5 && !deep.near
    if (!v.root.visible) deep.veil = 0
    if (!out) return
    // Se empieza a preparar en cuanto se decide el destino.
    const next = nebulaOf(rig.deepHeading?.id ?? null)
    if (next) void loadNebula(next.id, v.size).catch(() => undefined)
    if (!v.root.visible) return
    const focal = v.focal.value = rig.height / 2 / Math.tan(THREE.MathUtils.degToRad(rig.camera.fov) / 2)
    v.px.value = st.viewport.dpr
    let n = nebulaOf(rig.deepTarget?.id ?? null), best = 0.02
    if (!n) for (const x of NEBULAE) {
      if (x.id === 'pillars') continue
      const p = deepPlace(placeOf(x))!.pos, k = x.radius / Math.max(Math.hypot(p[0] - deep.cam[0], p[1] - deep.cam[1], p[2] - deep.cam[2]), 1e-9)
      if (k > best) { best = k; n = x }
    }
    if (n && n !== v.shown) {
      v.shown = n
      v.ready = false
      v.asked = ''
      v.u.uFade.value = 0
      v.mode = -1
      v.stars.geometry.dispose()
      v.stars.geometry = starsOf(n)
      v.axes.copy(nebulaAxes(n))
      v.toScene.value.copy(v.axes).premultiply(GAL_TO_SCENE)
      v.u.uToLocal.value.copy(v.axes).transpose().multiply(SCENE_TO_GAL)
      v.u.uDust.value = n.dust
    }
    let big = 0
    const s = v.shown
    if (s) {
      const p = deepPlace(placeOf(s))!.pos
      v.u.uCam.value.set((deep.cam[0] - p[0]) / s.radius, (deep.cam[1] - p[1]) / s.radius, (deep.cam[2] - p[2]) / s.radius).applyMatrix3(v.toScene.value.clone().premultiply(SCENE_TO_GAL).transpose())
      big = n ? smooth(6, 20, focal / Math.max(v.u.uCam.value.length(), 1e-6)) : 0
      if (big > 0 && v.asked !== s.id) load(s)
      const science = useApp.getState().nebulaScience ? 1 : 0, colours = paletteOf(s, science === 1), k = v.mode < 0 ? 1 : 1 - Math.exp(-dt * 4)
      v.mode = science
      ;[v.u.uA, v.u.uB, v.u.uC].forEach((x, i) => x.value.lerp(TINT.set(colours[i]!), k))
      v.u.uGain.value += (s.gain * v.expose * (science ? 0.55 : 1) - v.u.uGain.value) * (v.ready && v.u.uFade.value < 0.02 ? 1 : k)
      deep.veil = v.u.uFade.value * smooth(0.12, 0.35, 1 / Math.max(v.u.uCam.value.length(), 1))
      v.u.uFade.value += ((v.ready ? big : 0) - v.u.uFade.value) * (1 - Math.exp(-dt * 3))
    }
    const on = s !== null && v.ready && v.u.uFade.value > 0.004 && v.march.visible
    v.copy.visible = on
    v.stars.visible = on && s.stars.length > 0
    const f = v.spots.material as THREE.ShaderMaterial
    f.uniforms.uCam!.value.set(...deep.cam)
    f.uniforms.uFade!.value = smooth(30, 160, at) * (1 - smooth(4.4, 5.3, Math.log10(at)))
    f.uniforms.uSkip!.value.set(s ? NEBULAE.indexOf(s.id === 'pillars' ? NEBULAE.find((x) => x.id === 'eagle')! : s) : -1, s?.id === 'pillars' ? 1 : v.u.uFade.value)
    v.spots.visible = f.uniforms.uFade!.value > 0.004
    if (!on) return
    const gl = st.gl, before = gl.getRenderTarget()
    gl.getDrawingBufferSize(v.draw).multiplyScalar(v.scale).round()
    if (v.target.width !== v.draw.x || v.target.height !== v.draw.y) v.target.setSize(Math.max(1, v.draw.x), Math.max(1, v.draw.y))
    v.u.uInvProj.value.copy(rig.camera.projectionMatrixInverse)
    gl.setRenderTarget(v.target)
    gl.render(v.inner, rig.camera)
    gl.setRenderTarget(before)
  }, -5)
  return <primitive object={v.root} />
}
const TINT = new THREE.Color()
