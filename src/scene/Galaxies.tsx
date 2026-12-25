import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { deepPlace } from '@/data/cosmos'
import { GALAXIES, galaxyOf, type GalaxyInfo } from '@/data/galaxies'
import { rig } from '@/engine/camera'
import { loadDetail, loadIsland } from '@/engine/cosmosData'
import { rng } from '@/engine/cosmosGen'
import { deep, GAL_TO_SCENE, SCENE_TO_GAL } from '@/engine/deep'
import { galaxyAxes, lapOf, spin, SPIN_RATE } from '@/engine/galaxy'
import { GALAXY_SHAPES, type GalaxyId, type GalaxyVolume } from '@/engine/galaxyGen'
import type { QualityConfig } from '@/engine/quality'
import { t } from '@/i18n'
import { useApp } from '@/store/useApp'
import { ISLAND_DOT_FRAG, ISLAND_FRAG, ISLAND_NEAR_VERT, ISLAND_STAR_VERT } from './shaders/galaxy'
import { NEB_COPY_FRAG, NEB_COPY_VERT, NEB_VERT } from './shaders/nebula'
import { volume } from './volume'
import { defer } from './Warmup'

type Island = GalaxyInfo & { id: GalaxyId }
/** La Vía Láctea la dibuja `Cosmos`, con sus brazos medidos. */
const ISLANDS = GALAXIES.filter((g): g is Island => g.id !== 'milkyway')
const smooth = (a: number, b: number, x: number): number => THREE.MathUtils.smoothstep(x, a, b)
const LIGHT = { depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const
const posOf = (g: GalaxyInfo): Vec3 => deepPlace(g.place)!.pos
const pick = (id: string | null | undefined): Island | undefined => { const g = galaxyOf(id ?? null); return g && g.id !== 'milkyway' ? (g as Island) : undefined }

function starsOf(d: GalaxyVolume, id: GalaxyId, globulars: number): THREE.BufferGeometry {
  const n = d.size.length, info = new Float32Array(n * 2)
  // La compañera del Remolino se mueve entera, como los brazos.
  for (let i = 0; i < n; i++) { info[i * 2] = d.size[i]!; info[i * 2 + 1] = i >= n - globulars ? 2 : d.col[i * 3]! < 0.8 || d.col[i * 3 + 1]! < 0.4 || (id === 'whirlpool' && Math.hypot(d.pos[i * 3]! + 0.1, d.pos[i * 3 + 1]! - 0.78) < 0.22) ? 1 : 0 }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(d.pos, 3)).setAttribute('aCol', new THREE.BufferAttribute(d.col, 3)).setAttribute('aInfo', new THREE.BufferAttribute(info, 2))
}
/** Semillas de las estrellas que rodean a la cámara cuando está dentro. */
function seeds(n: number): THREE.BufferGeometry {
  const r = rng(77), pos = new Float32Array(n * 3).map(r), seed = new Float32Array(n * 4).map(r)
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
}

/** Una galaxia en volumen: la que se visita o la más cercana. De lejos son los puntos y discos de `Cosmos`. */
export function Galaxies({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const o = q.noiseOctaves, root = new THREE.Group(), blank = volume(new Uint8Array(4), [1, 1, 1], THREE.RGBAFormat), flat = volume(new Uint8Array([128]), [1, 1, 1], THREE.RedFormat)
    const u = { uVol: { value: blank }, uFine: { value: flat }, uCam: { value: new THREE.Vector3() }, uDust: { value: 1 }, uFlat: { value: 1 }, uTurn: { value: new THREE.Vector2(1, 0) }, uTime: { value: 0 }, uFade: { value: 0 }, uToLocal: { value: new THREE.Matrix3() }, uToScene: { value: new THREE.Matrix3() }, uInvProj: { value: new THREE.Matrix4() }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uGain: { value: 1 }, uPx: { value: 1 } }
    const plane = new THREE.PlaneGeometry(2, 2), target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })
    const put = <T extends THREE.Mesh | THREE.Points>(m: T, order: number): T => { m.renderOrder = order; m.frustumCulled = false; m.visible = false; root.add(defer(m, () => rig.mode === 'deep' && pick(rig.deepHeading?.id) !== undefined)); return m }
    const march = new THREE.ShaderMaterial({ vertexShader: NEB_VERT, fragmentShader: ISLAND_FRAG, uniforms: u, defines: { STEPS: [30, 30, 30, 44, 60, 76, 100][o] ?? 60 }, depthWrite: false, depthTest: false, blending: THREE.NoBlending })
    // Como en las nebulosas: se dibuja aparte y en la escena solo está para compilarse.
    put(new THREE.Mesh(plane, march), -80)
    const inner = new THREE.Scene(), quad = new THREE.Mesh(plane, march)
    quad.frustumCulled = false
    inner.add(quad)
    const copy = put(new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: NEB_COPY_VERT, fragmentShader: NEB_COPY_FRAG, uniforms: { uMap: { value: target.texture } }, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })), -80)
    const dots = (vertexShader: string): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader, fragmentShader: ISLAND_DOT_FRAG, uniforms: u, ...LIGHT })
    const stars = put(new THREE.Points(seeds(1), dots(ISLAND_STAR_VERT)), -79), near = put(new THREE.Points(seeds([3000, 3000, 3000, 5000, 9000, 14000, 20000][o] ?? 9000), dots(ISLAND_NEAR_VERT)), -78)
    return { root, blank, flat, u, target, march, inner, copy, stars, near, size: [64, 64, 64, 76, 96, 112, 128][o] ?? 96, count: [9000, 9000, 9000, 16000, 30000, 45000, 60000][o] ?? 30000, scale: o <= 3 ? 0.45 : 0.55, shown: null as Island | null, asked: '', ready: false, gain: 1, live: true, draw: new THREE.Vector2(), back: new THREE.Matrix3() }
  }, [q])

  useEffect(() => {
    v.live = true
    return () => {
      v.live = false
      deep.galaxyFade = 0
      v.root.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })
      v.u.uVol.value.dispose(); v.u.uFine.value.dispose(); v.blank.dispose(); v.flat.dispose(); v.target.dispose()
    }
  }, [v])

  const get = (g: Island): Promise<GalaxyVolume> => loadIsland(g.id, v.size, v.count, g.globulars)
  const load = (g: Island): void => {
    v.asked = g.id
    if (v.u.uFine.value === v.flat) loadDetail().then((d) => { if (v.live && v.u.uFine.value === v.flat) v.u.uFine.value = volume(d, [48, 48, 48], THREE.RedFormat, true) }).catch(() => undefined)
    get(g).then((d) => {
      if (!v.live || v.shown !== g) return
      if (v.u.uVol.value !== v.blank) v.u.uVol.value.dispose()
      v.u.uVol.value = volume(d.data, d.dims, THREE.RGBAFormat)
      v.gain = g.gain * d.exposure
      v.stars.geometry.dispose()
      v.stars.geometry = starsOf(d, g.id, g.globulars)
      v.ready = true
    }).catch(() => { v.asked = ''; useApp.getState().notify(t('textureError')) })
  }

  useFrame((st, dt) => {
    const out = rig.mode === 'deep', at = Math.hypot(...deep.cam)
    v.root.visible = out && at > 2.4e4 && at < 1e9 && deep.hole < 0.995
    if (!v.root.visible) deep.galaxyFade = 0
    if (!out) return
    const next = pick(rig.deepHeading?.id)
    if (next) void get(next).catch(() => undefined)
    if (!v.root.visible) return
    const focal = rig.height / 2 / Math.tan(THREE.MathUtils.degToRad(rig.camera.fov) / 2)
    v.u.uPx.value = st.viewport.dpr
    let g = pick(rig.deepTarget?.id), best = 0.08
    if (!g) for (const x of ISLANDS) {
      const p = posOf(x), k = x.radius / Math.max(Math.hypot(p[0] - deep.cam[0], p[1] - deep.cam[1], p[2] - deep.cam[2]), 1)
      if (k > best) { best = k; g = x }
    }
    if (g && g !== v.shown) {
      v.shown = g
      v.ready = false
      v.asked = ''
      v.u.uFade.value = 0
      const axes = galaxyAxes(g)
      v.u.uToScene.value.copy(axes).premultiply(GAL_TO_SCENE)
      v.back.copy(axes).transpose()
      v.u.uToLocal.value.copy(v.back).multiply(SCENE_TO_GAL)
      v.u.uDust.value = g.dust
      v.u.uFlat.value = GALAXY_SHAPES[g.id].flat
      ;[v.u.uA, v.u.uB, v.u.uC].forEach((x, i) => x.value.set(g.colours[i]!))
    }
    const s = v.shown
    if (!s) return
    const p = posOf(s), cam = v.u.uCam.value.set((deep.cam[0] - p[0]) / s.radius, (deep.cam[1] - p[1]) / s.radius, (deep.cam[2] - p[2]) / s.radius).applyMatrix3(v.back), away = cam.length()
    const big = g ? smooth(12, 45, focal / Math.max(away, 1e-6)) : 0
    if (big > 0 && v.asked !== s.id) load(s)
    v.u.uFade.value += ((v.ready ? big : 0) - v.u.uFade.value) * (1 - Math.exp(-dt * 3))
    deep.galaxy = s.place
    deep.galaxyFade = v.u.uFade.value
    deep.galaxyAt = p
    if (useApp.getState().galaxySpin) spin.myr += Math.min(dt, 0.1) * SPIN_RATE
    // Los brazos giran todos a la vez, como una onda; las estrellas viejas, cada una a su ritmo.
    const w = (s.clockwise ? -1 : 1) * (spin.myr / lapOf(s)) * 2 * Math.PI
    v.u.uTime.value = w
    v.u.uTurn.value.set(Math.cos(w), Math.sin(w))
    // Dentro, los ojos se acostumbran: menos exposición para que destaquen las estrellas.
    v.u.uGain.value = v.gain * (1 - 0.45 * (1 - smooth(0.35, 1.3, away))) * (1 - 0.6 * (1 - smooth(0.12, 0.55, away)))
    const on = v.ready && v.u.uFade.value > 0.004 && v.march.visible
    v.copy.visible = on
    v.stars.visible = on
    v.near.visible = on && Math.max(Math.abs(cam.x), Math.abs(cam.y)) < 1.1 && Math.abs(cam.z) < v.u.uFlat.value + 0.1
    if (!on) return
    const gl = st.gl, before = gl.getRenderTarget()
    gl.getDrawingBufferSize(v.draw).multiplyScalar(v.scale).round()
    if (v.target.width !== v.draw.x || v.target.height !== v.draw.y) v.target.setSize(Math.max(1, v.draw.x), Math.max(1, v.draw.y))
    v.u.uInvProj.value.copy(rig.camera.projectionMatrixInverse)
    gl.setRenderTarget(v.target)
    gl.render(v.inner, rig.camera)
    gl.setRenderTarget(before)
  }, -6)
  return <primitive object={v.root} />
}
