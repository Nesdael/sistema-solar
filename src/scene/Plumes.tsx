import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { HOT_SPOTS, PLUMES, type PlumeKind } from '@/data/plumes'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { localDirection } from '@/engine/cyclones'
import { cameraOver, groundOf } from '@/engine/ground'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { HOT_FRAG, HOT_VERT, PLUME_FRAG, PLUME_VERT } from './shaders/giants'

const KIND: Record<PlumeKind, number> = { umbrella: 0, jet: 1, wind: 2 }
const inv = new THREE.Matrix4(), ball = new THREE.Sphere()

/** Un rectángulo repetido con los datos de cada elemento. */
function sheet(n: number, attrs: Record<string, [number, number[]]>): THREE.InstancedBufferGeometry {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry()
  g.index = q.index
  g.setAttribute('position', q.getAttribute('position'))
  for (const [k, [size, list]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list), size))
  g.instanceCount = n
  return g
}

/** Volcanes de Ío, géiseres de Encélado y penachos de Tritón. */
export function Plumes() {
  const views = useMemo(() => Object.entries(PLUMES).map(([id, list]) => {
    const R = world.get(id).data.radiusKm
    const uniforms = { uCam: { value: new THREE.Vector3() }, uSunLocal: { value: new THREE.Vector3(1, 0, 0) }, uTime: { value: 0 }, uSize: { value: 0.055 } }
    const root = new THREE.Group()
    const add = (geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, order: number): void => {
      const m = new THREE.Mesh(geometry, material)
      m.frustumCulled = false
      m.renderOrder = order
      root.add(m)
    }
    add(sheet(list.length, {
      aDir: [3, list.flatMap((p) => [...localDirection(p.lon, p.lat)])], aSize: [4, list.flatMap((p, i) => [p.h / R, p.w / (p.kind === 'wind' ? 1 : 2) / R, p.k, i * 3.7])],
      aColor: [3, list.flatMap((p) => p.color)], aKind: [1, list.map((p) => KIND[p.kind])],
    }), new THREE.ShaderMaterial({
      vertexShader: PLUME_VERT, fragmentShader: PLUME_FRAG, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    }), 3)
    if (id === 'io') add(sheet(HOT_SPOTS.length, { aDir: [3, HOT_SPOTS.flatMap(([lon, lat]) => [...localDirection(lon, lat)])], aHeat: [1, HOT_SPOTS.map((h) => h[2])] }),
      new THREE.ShaderMaterial({ vertexShader: HOT_VERT, fragmentShader: HOT_FRAG, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0.6)
    root.visible = false
    return { id, root, uniforms }
  }), [])
  useEffect(() => () => { for (const v of views) v.root.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } }) }, [views])
  useFrame(() => {
    const xray = useApp.getState().xray?.body
    for (const v of views) {
      const e = world.get(v.id)
      world.relative(e.pos, v.root.position)
      // El penacho de Encélado sobresale casi dos radios.
      v.root.visible = e.visible && e.px > 24 && xray !== v.id && rig.mode !== 'sky' && world.mode !== 'compare' && groundOf(v.id).lamp < 0.5 && rig.frustum.intersectsSphere(ball.set(v.root.position, e.radius * 3))
      if (!v.root.visible) continue
      v.root.quaternion.copy(e.quat)
      v.root.scale.setScalar(e.radius)
      v.root.updateMatrixWorld(true)
      cameraOver(v.id, v.uniforms.uCam.value)
      v.uniforms.uSunLocal.value.copy(e.sunDir).transformDirection(inv.copy(v.root.matrixWorld).invert())
      v.uniforms.uTime.value = clock.elapsed
    }
  })
  return <>{views.map((v) => <primitive key={v.id} object={v.root} />)}</>
}
