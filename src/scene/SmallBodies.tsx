import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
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

interface Craft { file: string; boost: number; /** Giro del modelo para que su antena o su escudo miren al Sol (+Y). */ turn?: readonly [number, number, number] }
/** Llevan −Z o +Z, donde está la antena o el escudo, a +Y. */
const BACK = [Math.PI / 2, 0, 0] as const, FRONT = [-Math.PI / 2, 0, 0] as const
const CRAFT_MODELS: Record<string, Craft> = {
  pioneer10: { file: 'pioneer', boost: 1.3, turn: BACK }, pioneer11: { file: 'pioneer', boost: 1.3, turn: BACK }, voyager1: { file: 'voyager', boost: 1.3 }, voyager2: { file: 'voyager', boost: 1.3 },
  galileo: { file: 'galileo', boost: 1.3, turn: FRONT }, cassini: { file: 'cassini', boost: 1.3, turn: FRONT }, newhorizons: { file: 'newhorizons', boost: 1.3 }, juno: { file: 'juno', boost: 1.3 }, parker: { file: 'parker', boost: 1.3, turn: BACK },
}

/** Une las piezas sin textura en una sola malla con su color en los vértices: Cassini trae 306. */
function fuse(root: THREE.Object3D): void {
  root.updateMatrixWorld(true)
  const plain: THREE.Mesh[] = []
  root.traverse((o) => { if (o instanceof THREE.Mesh && !Array.isArray(o.material) && !(o.material as THREE.MeshStandardMaterial).map && !(o.material as THREE.MeshStandardMaterial).normalMap && !(o.material as THREE.Material).transparent) plain.push(o) })
  if (plain.length < 4) return
  const parts = plain.map((o) => {
    const src = o.geometry as THREE.BufferGeometry, g = new THREE.BufferGeometry(), n = src.getAttribute('position').count, c = (o.material as THREE.MeshStandardMaterial).color
    // Copias en coma flotante: las piezas pueden venir comprimidas con distinto formato.
    for (const k of ['position', 'normal'] as const) {
      const a = src.getAttribute(k), out = new Float32Array(n * 3)
      if (a) for (let i = 0; i < n; i++) { out[i * 3] = a.getX(i); out[i * 3 + 1] = a.getY(i); out[i * 3 + 2] = a.getZ(i) }
      g.setAttribute(k, new THREE.BufferAttribute(out, 3))
    }
    g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c.toArray()[i % 3]!), 3))
    g.setIndex(src.index ? [...src.index.array] : [...Array(n).keys()])
    return g.applyMatrix4(o.matrixWorld)
  })
  const whole = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  if (!whole) return
  plain.forEach((o) => o.removeFromParent())
  root.add(new THREE.Mesh(whole, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide })))
}

function Model({ id, file, boost, turn }: Craft & { id: string }) {
  const { scene } = useGLTF(`${BASE}models/${file}.glb`)
  const model = useMemo(() => {
    const m = scene.clone(true)
    fuse(m)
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
    if (turn) w.rotation.set(...turn)
    return w
  }, [scene, boost, turn])
  const ref = usePlacement(id, 1.5)
  return <group ref={ref}><primitive object={model} /></group>
}

/** Los modelos se descargan solo cuando la nave llega a ocupar unos píxeles. */
function LazyModel(p: Craft & { id: string }) {
  const [on, setOn] = useState(false)
  useFrame(() => { if (!on && world.get(p.id).px > 2.5 && world.get(p.id).visible) setOn(true) })
  return on ? <Suspense fallback={null}><Model {...p} /></Suspense> : null
}

export function SmallBodies() {
  const light = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  useFrame(() => {
    // Una sola luz dirigida desde el Sol hacia el objetivo de la cámara.
    const t = rig.target === 'center' ? null : world.get(rig.target)
    if (fill.current) {
      // De espaldas al Sol no se vería la nave: una luz muy tenue desde la cámara.
      fill.current.position.copy(rig.camera.position).normalize()
      fill.current.intensity = t?.data.kind === 'probe' ? 0.45 : 0
    }
    light.current?.position.copy(t && t.data.id !== 'sun' ? t.sunDir : new THREE.Vector3(0, 1, 0)).multiplyScalar(10)
  })
  return (
    <>
      <directionalLight ref={light} intensity={3.6} />
      <directionalLight ref={fill} intensity={0} />
      <ambientLight intensity={0.05} />
      <LazyModel id="iss" file="iss" boost={1} />
      {Object.entries(CRAFT_MODELS).map(([id, p]) => <LazyModel key={id} id={id} {...p} />)}
    </>
  )
}
