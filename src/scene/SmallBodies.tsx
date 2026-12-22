import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { byKind } from '@/data'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { world } from '@/engine/world'
import { loadShape, rockGeometry } from './geometry'
import { COMA_FRAG, CORONA_VERT, TAIL_FRAG, TAIL_VERT } from './shaders/space'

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

/** Asteroide con la forma real medida por la sonda que lo visitó. */
function Asteroid({ id, color }: { id: string; color: string }) {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null)
  const requested = useRef(false)
  const ref = usePlacement(id, 1, (_, px) => {
    if (px < 6 || requested.current) return
    requested.current = true
    loadShape(id).then(setGeo).catch(() => setGeo(rockGeometry(id.length, 3)))
  })
  useEffect(() => () => geo?.dispose(), [geo])
  const placeholder = useMemo(() => rockGeometry(id.length * 3, 2), [id])
  return (
    <group ref={ref}>
      <mesh geometry={geo ?? placeholder} frustumCulled={false}>
        <meshStandardMaterial color={color} roughness={1} metalness={0} />
      </mesh>
    </group>
  )
}

function Comet({ id, color }: { id: string; color: string }) {
  const v = useMemo(() => {
    const time = { value: 0 }, act = { value: 0 }, anti = { value: new THREE.Vector3(1, 0, 0) }, back = { value: new THREE.Vector3() }
    const root = new THREE.Group()
    const nucleus = new THREE.Mesh(rockGeometry(id.length * 7.3, 4, 0.38), new THREE.MeshStandardMaterial({ color: '#4a4540', roughness: 1 }))
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const
    const coma = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: CORONA_VERT, fragmentShader: COMA_FRAG, uniforms: { uColor: { value: new THREE.Color(color) }, uAct: act, uSize: { value: 9 } }, ...add }))
    const tails = [0, 1].map((dust) => {
      const n = 1500
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
      g.setAttribute('aRnd', new THREE.BufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4))
      const m = new THREE.ShaderMaterial({ vertexShader: TAIL_VERT, fragmentShader: TAIL_FRAG, uniforms: { uAnti: anti, uBack: back, uLen: { value: 60 }, uFade: { value: 0.1 }, uDust: { value: dust }, uTime: time, uPx: { value: 1.5 }, uAct: act, uColor: { value: new THREE.Color(dust ? '#ffe2b8' : '#7fb8ff') } }, ...add })
      return new THREE.Points(g, m)
    })
    root.add(nucleus, coma, ...tails)
    root.traverse((o) => { o.frustumCulled = false })
    return { root, nucleus, coma, tails, time, act, anti, back }
  }, [id, color])
  useEffect(() => () => v.root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose() }
  }), [v])
  const prev = useRef<{ jd: number; p: THREE.Vector3 } | null>(null)
  useFrame((st) => {
    const s = world.get(id)
    v.root.visible = s.visible && world.mode !== 'compare'
    if (!v.root.visible) return
    world.relative(s.pos, v.root.position)
    v.root.scale.setScalar(s.radius)
    v.nucleus.visible = s.px > 1
    v.nucleus.quaternion.copy(s.quat)
    // Actividad por sublimación: aparece dentro de ~4 UA y crece hacia el perihelio.
    const r = Math.hypot(...s.au)
    v.act.value = THREE.MathUtils.clamp(1.25 * (1 - THREE.MathUtils.smoothstep(r, 0.7, 4.2)), 0, 1.25)
    v.coma.visible = v.act.value > 0.005
    v.time.value = clock.elapsed
    v.anti.value.copy(s.sunDir).negate()
    if (!prev.current) prev.current = { jd: clock.jd, p: new THREE.Vector3(...s.pos) }
    const d = clock.jd - prev.current.jd
    if (Math.abs(d) > 0.02) {
      v.back.value.set(...s.pos).sub(prev.current.p).multiplyScalar(-Math.sign(d))
      if (v.back.value.lengthSq() > 0) v.back.value.normalize()
      prev.current.p.set(...s.pos)
      prev.current.jd = clock.jd
    } else if (v.back.value.lengthSq() === 0) v.back.value.crossVectors(v.anti.value, new THREE.Vector3(0, 1, 0)).normalize()
    // La longitud se expresa en radios del núcleo mostrado; en modo real es de ~0,1 UA.
    const len = (world.mode === 'real' ? 1100 : 26 * v.act.value) / s.radius
    for (const t of v.tails) {
      t.visible = v.act.value > 0.005
      t.material.uniforms.uLen!.value = len
      // De lejos los granos se solapan: se atenúan para que la cola siga siendo un velo.
      t.material.uniforms.uFade!.value = 0.16 * THREE.MathUtils.clamp((len * s.radius) / s.camDist, 0.12, 1)
      t.material.uniforms.uPx!.value = st.viewport.dpr
    }
  })
  return <primitive object={v.root} />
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
      {byKind('asteroid').map((b) => <Asteroid key={b.id} id={b.id} color={b.color} />)}
      {byKind('comet').map((b) => <Comet key={b.id} id={b.id} color={b.color} />)}
      <LazyModel id="iss" file="iss" boost={1} />
      <LazyModel id="voyager1" file="voyager" boost={1.3} />
      <LazyModel id="voyager2" file="voyager" boost={1.3} />
    </>
  )
}
