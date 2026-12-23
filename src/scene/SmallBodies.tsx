import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { rig } from '@/engine/camera'
import { world } from '@/engine/world'

const BASE = import.meta.env.BASE_URL
useGLTF.setDecoderPath(`${BASE}draco/`)

/** Coloca un grupo según el estado del cuerpo y lo oculta si es subpíxel. */
function usePlacement(id: string, minPx: number, onFrame?: (g: THREE.Group, px: number) => void) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const s = world.get(id)
    g.visible = s.visible && s.px > minPx
    if (!g.visible) return
    world.relative(s.pos, g.position)
    g.quaternion.copy(s.quat)
    g.scale.setScalar(s.radius)
    onFrame?.(g, s.px)
  })
  return ref
}

function Model({ id, file, boost }: { id: string; file: string; boost: number }) {
  const { scene } = useGLTF(`${BASE}models/${file}.glb`)
  const model = useMemo(() => {
    const m = scene.clone(true)
    m.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      o.frustumCulled = false
      const mats = (Array.isArray(o.material) ? o.material : [o.material]) as THREE.MeshStandardMaterial[]
      for (const x of mats) { x.metalness = Math.min(x.metalness ?? 0, 0.35); x.roughness = Math.max(x.roughness ?? 0.6, 0.45) }
    })
    const s = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere())
    m.position.copy(s.center).multiplyScalar(-1)
    const w = new THREE.Group()
    w.add(m)
    w.scale.setScalar(boost / s.radius)
    return w
  }, [scene, boost])
  const ref = usePlacement(id, 1.5)
  return <group ref={ref}><primitive object={model} /></group>
}

/** Los modelos se descargan solo cuando la nave llega a ocupar unos píxeles. */
function LazyModel(p: { id: string; file: string; boost: number }) {
  const [on, setOn] = useState(false)
  useFrame(() => { if (!on && world.get(p.id).px > 2.5 && world.get(p.id).visible) setOn(true) })
  return on ? <Suspense fallback={null}><Model {...p} /></Suspense> : null
}

export function SmallBodies() {
  const light = useRef<THREE.DirectionalLight>(null)
  useFrame(() => {
    // Una sola luz dirigida desde el Sol hacia el objetivo de la cámara.
    const t = rig.target === 'center' ? null : world.get(rig.target)
    light.current?.position.copy(t && t.data.id !== 'sun' ? t.sunDir : new THREE.Vector3(0, 1, 0)).multiplyScalar(10)
  })
  return (
    <>
      <directionalLight ref={light} intensity={3.6} />
      <ambientLight intensity={0.05} />
      <LazyModel id="iss" file="iss" boost={1} />
      <LazyModel id="voyager1" file="voyager" boost={1.3} />
      <LazyModel id="voyager2" file="voyager" boost={1.3} />
    </>
  )
}
