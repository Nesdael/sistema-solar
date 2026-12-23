import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { DART_IMPACT, impactSite } from '@/astronomy/dart'
import { byKind } from '@/data'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { world, type BodyState } from '@/engine/world'
import { crater, loadShape, rockGeometry } from './geometry'
import { ROCK_FRAG, ROCK_VERT } from './shaders/rock'
import { defer } from './Warmup'

/** Material de cada asteroide: tonos según su brillo y su color medidos; el reparto es inventado. */
interface Rock { light: string; dark: string; boulders: number; craters: number; metal?: number }
const ROCKS: Record<string, Rock> = {
  vesta: { light: '#bdb7ad', dark: '#8b857c', boulders: 0, craters: 1 },
  pallas: { light: '#979ca6', dark: '#6c7078', boulders: 0, craters: 1.3 },
  psyche: { light: '#a8937f', dark: '#6d5c4e', boulders: 0, craters: 0.8, metal: 0.55 },
  eros: { light: '#b8936f', dark: '#8d6d50', boulders: 0.35, craters: 0.35 },
  itokawa: { light: '#a99a86', dark: '#7c6f5f', boulders: 0.8, craters: 0 },
  bennu: { light: '#5f5f64', dark: '#3b3b40', boulders: 1, craters: 0 },
  ryugu: { light: '#5a5653', dark: '#383534', boulders: 1, craters: 0 },
  apophis: { light: '#b09070', dark: '#80664e', boulders: 0.9, craters: 0.3 },
  didymos: { light: '#ab9c88', dark: '#7f7364', boulders: 0.8, craters: 0.1 },
  dimorphos: { light: '#b3a591', dark: '#887c6b', boulders: 0.9, craters: 0 },
}

const turn = new THREE.Matrix4()

class RockView {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  private readonly occ = { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }
  private readonly pen = { value: [0, 0, 0, 0] }
  private readonly occN = { value: 0 }
  private readonly ambient = { value: 0.006 }
  private readonly detail = { value: 0 }
  private readonly close = { value: 0 }
  private readonly turn = { value: new THREE.Matrix3() }
  private readonly rough: THREE.BufferGeometry
  private shape: THREE.BufferGeometry | null = null
  /** Dimorphos tras el impacto de DART. */
  private hit: THREE.BufferGeometry | null = null
  private asked = false
  private live = true

  constructor(private readonly s: BodyState, index: number) {
    const r = ROCKS[s.data.id]!
    this.rough = rockGeometry(s.data.id.length * 3, 2, 0.2)
    this.mesh = defer(new THREE.Mesh(this.rough, new THREE.ShaderMaterial({
      vertexShader: ROCK_VERT, fragmentShader: ROCK_FRAG,
      uniforms: {
        uLight: { value: new THREE.Color(r.light) }, uDark: { value: new THREE.Color(r.dark) }, uBoulders: { value: r.boulders }, uCraters: { value: r.craters }, uMetal: { value: r.metal ?? 0 }, uSeed: { value: index * 1.71 + 0.4 },
        uSun: { value: s.sunDir }, uAmbient: this.ambient, uDetail: this.detail, uClose: this.close, uTurn: this.turn, uOcc: this.occ, uPen: this.pen, uOccN: this.occN,
      },
    })))
    this.mesh.frustumCulled = false
  }

  private load(): void {
    this.asked = true
    const { id } = this.s.data
    loadShape(id).then((g) => {
      if (!this.live) { g.dispose(); return }
      this.shape = g
      if (id !== 'dimorphos') return
      const [x, y, z] = impactSite()
      this.hit = crater(g, new THREE.Vector3(x, z, -y))
    }).catch(() => undefined)
  }

  update(): void {
    const { s, mesh } = this
    mesh.visible = s.visible && s.px > 1 && rig.mode !== 'sky'
    if (!mesh.visible) return
    if (s.px > 6 && !this.asked) this.load()
    mesh.geometry = (this.hit && clock.jd >= DART_IMPACT ? this.hit : this.shape) ?? this.rough
    world.relative(s.pos, mesh.position)
    mesh.quaternion.copy(s.quat)
    mesh.scale.setScalar(s.radius)
    this.turn.value.setFromMatrix4(turn.makeRotationFromQuaternion(s.quat))
    this.detail.value = THREE.MathUtils.smoothstep(s.px, 20, 90)
    this.close.value = THREE.MathUtils.smoothstep(s.px, 220, 700)
    this.ambient.value = THREE.MathUtils.lerp(0.2, 0.008, THREE.MathUtils.smoothstep(s.px, 14, 50))
    this.occN.value = s.occluders.length
    s.occluders.forEach((o, i) => {
      this.occ.value[i]!.set(o.center.x, o.center.y, o.center.z, o.radius)
      this.pen.value[i] = o.penumbra
    })
  }

  dispose(): void {
    this.live = false
    this.rough.dispose()
    this.shape?.dispose()
    this.hit?.dispose()
    this.mesh.material.dispose()
  }
}

/** Asteroides con la forma medida por sondas o telescopios. */
export function Asteroids() {
  const views = useMemo(() => byKind('asteroid').map((b, i) => [b.id, new RockView(world.get(b.id), i)] as const), [])
  useEffect(() => () => views.forEach(([, v]) => v.dispose()), [views])
  useFrame(() => { for (const [, v] of views) v.update() })
  return <>{views.map(([id, v]) => <primitive key={id} object={v.mesh} />)}</>
}
