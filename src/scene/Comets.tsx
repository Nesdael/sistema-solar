import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { activity, COMET_MODELS, motion } from '@/astronomy/comets'
import { byKind } from '@/data'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import type { QualityConfig } from '@/engine/quality'
import { REAL_AU, toScene } from '@/engine/scale'
import { world, type BodyState } from '@/engine/world'
import { COMA_FRAG, DUST_VERT, ION_FRAG, ION_VERT, JET_VERT, TAIL_FRAG } from './shaders/comet'
import { CORONA_VERT } from './shaders/space'

/** GM del Sol en UA³/día². */
const GM = 2.9591e-4
/** Cola en su mejor momento, en unidades de escena, con la escala visual. */
const TAIL = 30
const COMA = 13
const { smoothstep } = THREE.MathUtils

/** Tono de la coma: el verde azulado del carbono, más o menos tapado por el polvo. */
const TINT: Record<string, string> = { halley: '#a8dccb', encke: '#8fe0c4', churyumov: '#d6cbb6', halebopp: '#dfe3e6', neowise: '#e8dcae', borisov: '#a9c8e8', atlas: '#8fdcc8' }
/** Cuánto polvo hay frente al gas. */
const DUST: Record<string, number> = { halley: 0.8, encke: 0.25, churyumov: 1, halebopp: 1.25, neowise: 1.3, borisov: 0.8, atlas: 0.7 }

/** Tira de cuadros: a lo largo de la cola y a los dos lados de su eje. */
function ribbon(): THREE.BufferGeometry {
  const n = 48, at = new Float32Array((n + 1) * 4), index: number[] = []
  for (let i = 0; i <= n; i++) {
    at.set([(i / n) ** 1.5, -1, (i / n) ** 1.5, 1], i * 4)
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3))
  g.setAttribute('aAt', new THREE.BufferAttribute(at, 2))
  g.setIndex(index)
  return g
}

type Uniform<T> = { value: T }

class CometView {
  readonly root = new THREE.Group()
  private readonly act: Uniform<number> = { value: 0 }
  private readonly time: Uniform<number> = { value: 0 }
  private readonly anti = { value: new THREE.Vector3(1, 0, 0) }
  private readonly back = { value: new THREE.Vector3(0, 0, 1) }
  private readonly len: Uniform<number> = { value: 1 }
  private readonly curve: Uniform<number> = { value: 0.3 }
  private readonly focal: Uniform<number> = { value: 1 }
  private readonly close: Uniform<number> = { value: 0 }
  private readonly size: Uniform<number> = { value: COMA }
  private readonly px: Uniform<number> = { value: 1 }
  private readonly jets: THREE.Points
  private readonly parts: (THREE.Mesh | THREE.Points)[]
  private motionJd = Infinity
  private omega = 0

  constructor(private readonly s: BodyState, amount: number) {
    const { id } = s.data, model = COMET_MODELS[id]!
    const mat = (vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform>): THREE.ShaderMaterial => new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uAct: this.act, uTime: this.time, uAnti: this.anti, uBack: this.back, uLen: this.len, uCurve: this.curve, uFocal: this.focal, uClose: this.close, uPx: this.px, ...own },
    })
    const cloud = (n: number, m: THREE.ShaderMaterial): THREE.Points => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
      g.setAttribute('aRnd', new THREE.BufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4))
      return new THREE.Points(g, m)
    }
    const coma = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(CORONA_VERT, COMA_FRAG, { uColor: { value: new THREE.Color(TINT[id]) }, uSize: this.size }))
    // Menos granos dan menos luz: se compensa para que la cola no cambie con la calidad.
    const dust = cloud(Math.round(5200 * amount), mat(DUST_VERT, TAIL_FRAG, { uColor: { value: new THREE.Color('#ffdfb0') }, uGain: { value: (0.011 / amount) * DUST[id]! } }))
    const straight = (color: string, gain: number, wide: number, rays: number): THREE.Mesh => new THREE.Mesh(ribbon(), mat(ION_VERT, ION_FRAG, { uColor: { value: new THREE.Color(color) }, uGain: { value: gain }, uWide: { value: wide }, uRays: { value: rays } }))
    const ion = straight('#4f8dff', 0.55, 0.1, 1)
    this.jets = cloud(Math.round(2200 * amount), mat(JET_VERT, TAIL_FRAG, { uColor: { value: new THREE.Color('#cfd6dc') }, uGain: { value: 0.3 / amount } }))
    this.parts = [coma, dust, ion, this.jets]
    if (model.sodium) this.parts.push(straight('#ff9d3c', 0.16, 0.022, 0))
    for (const p of this.parts) p.frustumCulled = false
    this.root.add(...this.parts)
  }

  update(dpr: number): void {
    const { s, root } = this, { id } = s.data, model = COMET_MODELS[id]!
    const r = Math.hypot(...s.au), a = activity(id, r)
    root.visible = s.visible && world.mode !== 'compare' && rig.mode !== 'sky' && a > 0.01
    if (!root.visible) return
    world.relative(s.pos, root.position)
    root.scale.setScalar(s.radius)
    this.act.value = a * (0.5 + 0.5 * model.strength)
    this.time.value = clock.elapsed
    this.px.value = dpr
    this.focal.value = (rig.height * dpr) / 2 / Math.tan((rig.camera.fov * Math.PI) / 360)
    this.jets.visible = s.px > 24
    this.anti.value.copy(s.sunDir).negate()
    if (Math.abs(clock.jd - this.motionJd) > 0.01) {
      const m = motion(id, clock.jd), v = toScene(m.v), b = this.back.value.set(-v[0], -v[1], -v[2])
      b.addScaledVector(s.sunDir, -b.dot(s.sunDir))
      if (b.lengthSq() < 1e-16) b.crossVectors(s.sunDir, new THREE.Vector3(0, 1, 0))
      b.normalize()
      this.omega = m.omega
      this.motionJd = clock.jd
    }
    // Lo que tarda la luz en empujar el polvo hasta el final de la cola decide cuánto se queda atrás.
    const au = Math.max(1e-4, model.tailAu * a), days = r * Math.sqrt((2 * au) / GM)
    this.curve.value = Math.min(1.3, (2 / 3) * this.omega * days)
    const real = world.mode === 'real', len = this.len.value = (real ? au * REAL_AU : TAIL * a * (0.4 + 0.6 * model.strength)) / s.radius
    // En escala real la coma mide cientos de miles de kilómetros: de cerca solo se ve su bruma.
    this.size.value = real ? Math.max(COMA, len * 0.035) : COMA
    this.close.value = smoothstep(s.px * this.size.value, 234, 1560)
  }

  dispose(): void {
    for (const p of this.parts) { p.geometry.dispose(); (p.material as THREE.Material).dispose() }
  }
}

/** Coma, chorros y colas. Los núcleos se dibujan con las demás rocas, en Asteroids.tsx. */
export function Comets({ q }: { q: QualityConfig }) {
  const amount = q.segments >= 96 ? 1 : q.segments >= 64 ? 0.65 : 0.35
  const views = useMemo(() => byKind('comet', 'interstellar').filter((b) => COMET_MODELS[b.id]!.strength > 0).map((b) => [b.id, new CometView(world.get(b.id), amount)] as const), [amount])
  useEffect(() => () => views.forEach(([, v]) => v.dispose()), [views])
  useFrame((st) => { for (const [, v] of views) v.update(st.viewport.dpr) })
  return <>{views.map(([id, v]) => <primitive key={id} object={v.root} />)}</>
}
