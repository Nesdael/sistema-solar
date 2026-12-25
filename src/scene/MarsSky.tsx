import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { AU_KM } from '@/astronomy/constants'
import { rig } from '@/engine/camera'
import { toScene } from '@/engine/scale'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { defer } from './Warmup'
import { MARS_SKY_FRAG, MARS_SKY_VERT } from './shaders/mars-sky'

const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), v = new THREE.Vector3(), up = new THREE.Vector3()
const SEEN = ['earth', 'phobos', 'deimos'] as const

/**
 * Vista de pie en Marte: un cielo calculado a pantalla completa que tapa la escena y deja ver las
 * estrellas de `Sky`. Posición del Sol, la Tierra, Fobos y Deimos según la simulación, a escala real.
 */
export function MarsSky() {
  const mesh = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    const mat = new THREE.ShaderMaterial({
      vertexShader: MARS_SKY_VERT, fragmentShader: MARS_SKY_FRAG,
      // Premultiplicado y en la cola opaca: se dibuja tras las estrellas y antes que todo lo demás.
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      uniforms: { uInvProj: { value: new THREE.Matrix4() }, uToLocal: { value: new THREE.Matrix3() }, uSunL: { value: new THREE.Vector3(0, 1, 0) }, uSunR: { value: 0.003 }, uPixel: { value: 0.001 }, uTau: { value: 0.65 }, uSite: { value: new THREE.Vector2() }, uPts: { value: SEEN.map(() => new THREE.Vector4(0, -1, 0, 0)) } },
    })
    const q = new THREE.Mesh(g, mat)
    q.frustumCulled = false
    q.renderOrder = -90
    q.visible = false
    q.name = 'mars-sky'
    // Es el sombreador más lento de compilar y solo se usa de pie en Marte.
    return defer(q)
  }, [])
  useEffect(() => () => { mesh.geometry.dispose(); mesh.material.dispose() }, [mesh])
  useFrame(() => {
    mesh.visible = useApp.getState().sky !== null && rig.mode === 'sky'
    if (!mesh.visible) return
    const u = mesh.material.uniforms, cam = rig.camera, mars = world.get('mars')
    inv.copy(rig.skyFrame).invert()
    ;(u.uInvProj!.value as THREE.Matrix4).copy(cam.projectionMatrixInverse)
    ;(u.uToLocal!.value as THREE.Matrix3).setFromMatrix4(m.multiplyMatrices(inv, m.makeRotationFromQuaternion(cam.quaternion)))
    ;(u.uSunL!.value as THREE.Vector3).copy(mars.sunDir).transformDirection(inv)
    u.uSunR!.value = 695700 / (Math.hypot(...mars.au) * AU_KM)
    u.uPixel!.value = (rig.sky.fov * THREE.MathUtils.DEG2RAD) / (rig.height * Math.min(2, devicePixelRatio))
    ;(u.uSite!.value as THREE.Vector2).set(Math.round(rig.sky.lon) % 97, Math.round(rig.sky.lat) % 89)
    // Desde la superficie, no desde el centro: para Fobos la diferencia es grande.
    up.setFromMatrixColumn(rig.skyFrame, 1).multiplyScalar(mars.data.radiusKm)
    SEEN.forEach((id, i) => {
      const b = world.get(id), p = toScene([b.au[0] - mars.au[0], b.au[1] - mars.au[1], b.au[2] - mars.au[2]])
      v.set(...p).multiplyScalar(AU_KM).sub(up)
      const d = v.length()
      v.transformDirection(inv)
      ;(u.uPts!.value as THREE.Vector4[])[i]!.set(v.x, v.y, v.z, b.data.radiusKm / d)
    })
  })
  return <primitive object={mesh} />
}
