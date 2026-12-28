import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { blackbody } from '@/astronomy/starPhysics'
import { deepPlace, swarmOf } from '@/data/cosmos'
import { clusterReach, STAR_CLUSTERS, type StarCluster } from '@/data/starClusters'
import { rig } from '@/engine/camera'
import { deep, GAL_TO_SCENE } from '@/engine/deep'
import type { QualityConfig } from '@/engine/quality'
import { clusterStars } from '@/engine/starClusterGen'
import { NEB_FAR_FRAG, NEB_FAR_VERT } from './shaders/nebula'
import { CLUSTER_FRAG, CLUSTER_VERT } from './shaders/starCluster'
import { defer } from './Warmup'

const smooth = (a: number, b: number, x: number): number => THREE.MathUtils.smoothstep(x, a, b)
const LIGHT = { depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const
const posOf = (c: StarCluster): readonly [number, number, number] => deepPlace(c.place ?? `sc-${c.id}`)!.pos

/** Un cúmulo de estrellas entero, el visitado o el más cercano; los demás, como manchas en su sitio. */
export function StarClusters({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const root = new THREE.Group(), px = { value: 1 }, focal = { value: 1000 }, toScene = { value: GAL_TO_SCENE }
    const u = { uRel: { value: new THREE.Vector3() }, uToScene: toScene, uPx: px, uFade: { value: 0 }, uView: { value: 1 }, uDense: { value: 0.1 } }
    const put = (m: THREE.Points, order: number): THREE.Points => { m.renderOrder = order; m.frustumCulled = false; m.visible = false; root.add(defer(m, () => rig.mode === 'deep' && swarmOf(rig.deepHeading?.id ?? null) !== undefined)); return m }
    const stars = put(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)), new THREE.ShaderMaterial({ vertexShader: CLUSTER_VERT, fragmentShader: CLUSTER_FRAG, uniforms: u, ...LIGHT })), -78)
    const far = new THREE.BufferGeometry()
    far.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STAR_CLUSTERS.flatMap((c) => [...posOf(c)])), 3))
    far.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(STAR_CLUSTERS.flatMap((c) => blackbody(c.globular ? 4600 : c.hot))), 3))
    far.setAttribute('aInfo', new THREE.BufferAttribute(new Float32Array(STAR_CLUSTERS.flatMap((c, i) => [c.half * 2, i])), 2))
    const spots = put(new THREE.Points(far, new THREE.ShaderMaterial({ vertexShader: NEB_FAR_VERT, fragmentShader: NEB_FAR_FRAG, uniforms: { uCam: { value: new THREE.Vector3() }, uToScene: toScene, uPx: px, uFocal: focal, uFade: { value: 0 }, uSkip: { value: new THREE.Vector2(-1, 0) } }, ...LIGHT })), -81)
    return { root, px, focal, u, stars, spots, shown: null as StarCluster | null, share: q.stars < 6000 ? 0.35 : q.stars < 12000 ? 0.6 : 1 }
  }, [q])
  useEffect(() => () => { v.root.traverse((o) => { if (o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } }) }, [v])

  useFrame((st, dt) => {
    const at = Math.hypot(...deep.cam)
    v.root.visible = rig.mode === 'deep' && at > 8 && (at < 3e5 || swarmOf(rig.deepHeading?.id ?? null) !== undefined) && !deep.near
    if (!v.root.visible) return
    v.px.value = st.viewport.dpr
    v.focal.value = rig.height / 2 / Math.tan(THREE.MathUtils.degToRad(rig.camera.fov) / 2)
    let c = swarmOf(rig.deepTarget?.id ?? null), best = 0.03
    if (!c) for (const x of STAR_CLUSTERS) {
      const p = posOf(x), k = x.half / Math.max(Math.hypot(p[0] - deep.cam[0], p[1] - deep.cam[1], p[2] - deep.cam[2]), 1e-6)
      if (k > best) { best = k; c = x }
    }
    if (c && c !== v.shown) {
      const d = clusterStars(c, Math.round(c.n * (c.globular ? v.share : 1)))
      v.stars.geometry.dispose()
      v.stars.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(d.pos, 3)).setAttribute('aCol', new THREE.BufferAttribute(d.col, 3)).setAttribute('aLum', new THREE.BufferAttribute(d.lum, 1))
      v.u.uDense.value = c.globular ? 0.075 / Math.sqrt(v.share) : c.place ? 0.22 : 0.6
      v.u.uFade.value = 0
      v.shown = c
    }
    const s = v.shown
    if (s) {
      const p = posOf(s), away = v.u.uRel.value.set(deep.cam[0] - p[0], deep.cam[1] - p[1], deep.cam[2] - p[2]).length()
      v.u.uView.value = clusterReach(s)
      v.u.uFade.value += ((c ? smooth(10, 40, (s.half / Math.max(away, 1e-6)) * v.focal.value) : 0) - v.u.uFade.value) * (1 - Math.exp(-dt * 3))
    }
    v.stars.visible = s !== null && v.u.uFade.value > 0.004
    const f = (v.spots.material as THREE.ShaderMaterial).uniforms
    f.uCam!.value.set(...deep.cam)
    f.uFade!.value = smooth(20, 90, at) * (1 - smooth(4.5, 5.2, Math.log10(at)))
    f.uSkip!.value.set(s ? STAR_CLUSTERS.indexOf(s) : -1, v.u.uFade.value)
    v.spots.visible = f.uFade!.value > 0.004
  }, -5)
  return <primitive object={v.root} />
}
