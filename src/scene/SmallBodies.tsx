import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { deferred } from '@/engine/deferred'
import { world, type BodyState } from '@/engine/world'
import { csm, orion, sputnik, vostok } from './handmade'

const BASE = import.meta.env.BASE_URL
useGLTF.setDecoderPath(`${BASE}draco/`)

/** Las posadas no se dibujan al mirar su mundo entero: allí basta su rótulo. */
const ON_GROUND = 60
const at = new THREE.Vector3(), eye = new THREE.Vector3()
/** Si se dibuja: con tamaño suficiente y, si está en el suelo, por encima del horizonte. */
function shown(s: BodyState, minPx: number): boolean {
  if (!s.visible || !s.host || rig.target === s.data.id) return s.visible && s.px > minPx
  // Desde la vista del suelo, una nave tan ampliada taparía el terreno.
  if (rig.mode === 'geo') return false
  const b = world.get(s.host)
  world.relative(b.pos, eye).negate().add(rig.camera.position)
  return s.px > ON_GROUND && eye.dot(at.set(s.pos[0] - b.pos[0], s.pos[1] - b.pos[1], s.pos[2] - b.pos[2]).normalize()) > b.radius * 0.98
}

/** Coloca un grupo según el estado del cuerpo y lo oculta si es subpíxel. */
function usePlacement(id: string, minPx: number, onFrame?: (g: THREE.Group, px: number) => void) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const s = world.get(id)
    g.visible = shown(s, minPx)
    if (!g.visible) return
    world.relative(s.pos, g.position)
    g.quaternion.copy(s.quat)
    g.scale.setScalar(s.radius)
    onFrame?.(g, s.px)
  })
  return ref
}

interface Craft {
  /** Modelo GLB, forma hecha a mano o las dos: entonces la segunda recibe al primero. */
  file?: string
  make?: (model?: THREE.Object3D) => THREE.Object3D
  /** Fechas entre las que se dibuja, si la misión cambia de nave. */
  from?: number
  to?: number
  boost: number; /** Giro del modelo para que su antena o su escudo miren al Sol (+Y). */ turn?: readonly [number, number, number]
}
const utc = (s: string): number => Date.parse(`${s}Z`) / 86400000 + 2440587.5
/** Llevan −Z o +Z, donde está la antena o el escudo, a +Y. */
const BACK = [Math.PI / 2, 0, 0] as const, FRONT = [-Math.PI / 2, 0, 0] as const
const UNDOCK = utc('1969-07-20T17:44'), ASCENT = utc('1969-07-21T17:54')
const CRAFT_MODELS: Record<string, Craft | readonly Craft[]> = {
  iss: { file: 'iss', boost: 1 }, hubble: { file: 'hubble', boost: 1 }, sputnik1: { make: sputnik, boost: 1.3 }, vostok1: { make: vostok, boost: 1 }, webb: { file: 'webb', boost: 1.3, turn: [Math.PI, 0, 0] },
  artemis1: { make: orion, boost: 1.3 }, artemis2: { make: orion, boost: 1.3 }, curiosity: { file: 'curiosity', boost: 1.3 }, perseverance: { file: 'perseverance', boost: 1.3 }, ingenuity: { file: 'ingenuity', boost: 1.1 },
  // El módulo lunar se acopla tras salir hacia la Luna; el Eagle baja solo y la Columbia vuelve sola.
  apollo11: [{ make: () => csm(), boost: 1.3, to: utc('1969-07-16T16:56') }, { file: 'lm', make: csm, boost: 1.3, from: utc('1969-07-16T16:56'), to: UNDOCK }, { file: 'lm', boost: 1.3, from: UNDOCK, to: ASCENT }, { make: () => csm(), boost: 1.3, from: ASCENT }],
  apollo13: [{ make: () => csm(), boost: 1.3, to: utc('1970-04-11T22:32') }, { file: 'lm', make: csm, boost: 1.3, from: utc('1970-04-11T22:32'), to: utc('1970-04-17T16:43') }, { make: () => csm(), boost: 1.3, from: utc('1970-04-17T16:43') }],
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

type One = Craft & { id: string }
function FileModel(p: One) {
  const { scene } = useGLTF(`${BASE}models/${p.file}.glb`)
  return <Model {...p} scene={scene} />
}

const inDate = ({ from = -Infinity, to = Infinity }: Craft): boolean => clock.jd >= from && clock.jd < to
function Model(p: One & { scene?: THREE.Object3D }) {
  const { id, make, boost, turn, scene } = p
  const model = useMemo(() => {
    const base = scene?.clone(true)
    // El archivo de la NASA trae siete discos sueltos lejos de la estación.
    if (id === 'iss') { const loose: THREE.Object3D[] = []; base?.traverse((o) => { if (/^(bendedtru|pCylinder)/.test(o.name)) loose.push(o) }); for (const o of loose) o.removeFromParent() }
    const m = make ? make(base) : base!
    fuse(m)
    m.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      o.frustumCulled = false
      const mats = (Array.isArray(o.material) ? o.material : [o.material]) as THREE.MeshStandardMaterial[]
      for (const x of mats) {
        // La transmisión haría dibujar la escena entera dos veces por el cristal de una cámara.
        if (x instanceof THREE.MeshPhysicalMaterial) { x.transmission = 0; x.clearcoat = 0; x.sheen = 0 }
        x.metalness = Math.min(x.metalness ?? 0, 0.35); x.roughness = Math.max(x.roughness ?? 0.6, 0.45)
      }
    })
    const s = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere())
    m.position.copy(s.center).multiplyScalar(-1)
    const w = new THREE.Group()
    w.add(m)
    w.scale.setScalar(boost / s.radius)
    if (turn) w.rotation.set(...turn)
    return w
  }, [scene, make, boost, turn])
  const ready = useRef(false)
  useEffect(() => {
    let live = true
    ready.current = false
    void Promise.resolve(deferred.warm?.(model)).catch(() => undefined).then(() => { if (live) ready.current = true })
    return () => { live = false }
  }, [model])
  const ref = usePlacement(id, 1.5, (g) => { g.visible = ready.current && inDate(p) })
  return <group ref={ref}><primitive object={model} /></group>
}

/** Los modelos se descargan solo cuando la nave llega a ocupar unos píxeles. */
function LazyModel(p: One) {
  const [on, setOn] = useState(false)
  useFrame(() => { if (!on && inDate(p) && shown(world.get(p.id), 2.5)) setOn(true) })
  return !on ? null : p.file ? <Suspense fallback={null}><FileModel {...p} /></Suspense> : <Model {...p} />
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
      // El espejo del Webb nunca recibe el Sol: sin más luz, su oro sería negro.
      fill.current.intensity = t?.data.id === 'webb' ? 1.8 : t?.host ? 1 + 0.7 * (1 - THREE.MathUtils.smoothstep(at.set(0, 1, 0).applyQuaternion(t.quat).dot(t.sunDir), -0.04, 0.12)) : t?.data.kind === 'probe' || t?.data.kind === 'station' ? 1.1 : 0
    }
    // En el suelo, de noche no le da el Sol.
    const high = t?.host ? THREE.MathUtils.smoothstep(at.set(0, 1, 0).applyQuaternion(t.quat).dot(t.sunDir), -0.04, 0.12) : 1
    if (light.current) light.current.intensity = 3.6 * high
    light.current?.position.copy(t && t.data.id !== 'sun' ? t.sunDir : new THREE.Vector3(0, 1, 0)).multiplyScalar(10)
  })
  return (
    <>
      <directionalLight ref={light} intensity={3.6} />
      <directionalLight ref={fill} intensity={0} />
      <ambientLight intensity={0.05} />
      {Object.entries(CRAFT_MODELS).flatMap(([id, p]) => ([p].flat() as Craft[]).map((c, i) => <LazyModel key={`${id}${i}`} id={id} {...c} />))}
    </>
  )
}
