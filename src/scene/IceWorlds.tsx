import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { BODIES } from '@/data'
import { rig } from '@/engine/camera'
import type { QualityConfig } from '@/engine/quality'
import { world, type BodyState } from '@/engine/world'
import { bodySegments, rockGeometry, sphereLod } from './geometry'
import { BODY_VERT } from './shaders/common'
import { ICE_FRAG } from './shaders/ice'
import { NARROW_RING_FRAG, RING_VERT } from './shaders/planet'
import { defer } from './Warmup'

interface Look {
  light: string
  dark: string
  /** Mancha de otro tono: color, dirección local y tamaño en radianes. */
  spot?: [color: string, x: number, y: number, z: number, size: number]
  craters: number
  /** Relieve: los mundos grandes se ven más lisos. */
  rough?: number
  /** Forma irregular; `waist` estrecha el centro, como en Kerberos. */
  rock?: number
  waist?: number
}
/** Tonos según el brillo y el color medidos; el dibujo es inventado. */
const LOOKS: Record<string, Look> = {
  eris: { light: '#f4f1ea', dark: '#d6cfc3', craters: 0.1, rough: 0.3 },
  haumea: { light: '#eef0f2', dark: '#c3c8ce', spot: ['#a07a6c', 0.35, 0.3, 0.9, 0.5], craters: 0.2, rough: 0.5 },
  makemake: { light: '#d9b496', dark: '#bd8c69', craters: 0.1, rough: 0.3 },
  sedna: { light: '#9c5038', dark: '#6b3426', craters: 0.35, rough: 0.5 },
  dysnomia: { light: '#55504b', dark: '#37332f', craters: 1, rough: 0.7 },
  hiiaka: { light: '#e8ecf0', dark: '#c2c8ce', craters: 0.8 },
  namaka: { light: '#e4e8ec', dark: '#bcc2c8', craters: 0.8, rock: 0.16 },
  mk2: { light: '#38332f', dark: '#231f1d', craters: 1, rock: 0.1 },
  styx: { light: '#bdb9b3', dark: '#938e87', craters: 0.7, rock: 0.22 },
  nix: { light: '#c2bdb5', dark: '#9b958c', spot: ['#8f5f4c', 0.5, 0.25, 0.83, 0.5], craters: 1, rock: 0.16 },
  kerberos: { light: '#b3aea7', dark: '#8a857e', craters: 0.7, rock: 0.16, waist: 0.4 },
  hydra: { light: '#d6d9dc', dark: '#a8acb0', craters: 1, rock: 0.22 },
}
/** Anillo de Haumea, en km (Ortiz y otros 2017). */
const HAUMEA_RING = { radius: 2287, width: 70, opacity: 0.42 }

function lumpy(seed: number, rough: number, waist = 0): THREE.BufferGeometry {
  const g = rockGeometry(seed, 18, rough)
  if (waist) {
    const p = g.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const k = 1 - waist * Math.exp(-(((p.getX(i) - 0.15) / 0.24) ** 2))
      p.setY(i, p.getY(i) * k)
      p.setZ(i, p.getZ(i) * k)
    }
    g.computeVertexNormals()
  }
  return g
}

const inv = new THREE.Matrix4()
const bounds = new THREE.Sphere()

class IceView {
  readonly root = new THREE.Group()
  private readonly surface: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  private readonly ring: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null
  private readonly occ = { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }
  private readonly pen = { value: [0, 0, 0, 0] }
  private readonly occN = { value: 0 }
  private readonly ambient = { value: 0.006 }
  private readonly detail = { value: 0 }
  private readonly sunLocal = { value: new THREE.Vector3(1, 0, 0) }
  private readonly own: boolean

  constructor(private readonly s: BodyState, private readonly q: QualityConfig, index: number) {
    const { data } = s, look = LOOKS[data.id]!
    this.own = look.rock !== undefined
    const [color, x, y, z, size] = look.spot ?? ['#000000', 0, 1, 0, 0]
    this.surface = defer(new THREE.Mesh(this.own ? lumpy(index + 3, look.rock!, look.waist) : sphereLod(24), new THREE.ShaderMaterial({
      vertexShader: BODY_VERT, fragmentShader: ICE_FRAG,
      uniforms: {
        uLight: { value: new THREE.Color(look.light) }, uDark: { value: new THREE.Color(look.dark) }, uSpot: { value: new THREE.Color(color) }, uSpotAt: { value: new THREE.Vector4(x, y, z, size) },
        uCraters: { value: look.craters }, uRough: { value: look.rough ?? 1 }, uSeed: { value: index * 1.37 + 0.6 }, uSun: { value: s.sunDir }, uAmbient: this.ambient, uDetail: this.detail, uOcc: this.occ, uPen: this.pen, uOccN: this.occN,
      },
    })))
    // Ejes en radios medios: el polar es Y, como en el resto de cuerpos.
    if (data.axesKm) this.surface.scale.set(data.axesKm[0], data.axesKm[2], data.axesKm[1]).divideScalar(data.radiusKm)
    this.root.add(this.surface)
    if (data.id === 'haumea') this.root.add((this.ring = this.makeRing(data.radiusKm)))
    this.root.traverse((o) => { o.frustumCulled = false })
  }

  private makeRing(R: number): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const { radius, width, opacity } = HAUMEA_RING, fill = (v: number): number[] => Array.from({ length: 10 }, (_, i) => (i ? 0 : v))
    const g = new THREE.RingGeometry(radius / R - 0.12, radius / R + 0.12, 192, 1).rotateX(-Math.PI / 2)
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: RING_VERT, fragmentShader: NARROW_RING_FRAG, transparent: true, side: THREE.DoubleSide, depthWrite: false,
      uniforms: { uSunLocal: this.sunLocal, uRad: { value: fill(radius / R) }, uWid: { value: fill(width / 2 / R) }, uAl: { value: fill(opacity) }, uN: { value: 1 }, uColor: { value: new THREE.Vector3(0.5, 0.52, 0.55) }, uPx: { value: 1 } },
    }))
    m.renderOrder = 4
    return m
  }

  update(): void {
    const { s } = this
    world.relative(s.pos, this.root.position)
    bounds.set(this.root.position, s.radius * (this.ring ? 3.1 : s.reach * 1.2))
    this.root.visible = s.visible && s.px * (this.ring ? 2.9 : 1) > 0.6 && rig.mode !== 'sky' && rig.frustum.intersectsSphere(bounds)
    if (!this.root.visible) return
    this.root.quaternion.copy(s.quat)
    this.root.scale.setScalar(s.radius)
    if (!this.own) this.surface.geometry = sphereLod(bodySegments(s.px, this.q.segments))
    this.detail.value = THREE.MathUtils.smoothstep(s.px, 12, 60)
    // Igual que en los demás mundos: de lejos se aclara la cara nocturna.
    this.ambient.value = world.mode === 'compare' ? 0.006 : THREE.MathUtils.lerp(0.2, 0.006, THREE.MathUtils.smoothstep(s.px, 14, 50))
    this.occN.value = s.occluders.length
    s.occluders.forEach((o, i) => {
      this.occ.value[i]!.set(o.center.x, o.center.y, o.center.z, o.radius)
      this.pen.value[i] = o.penumbra
    })
    if (!this.ring) return
    this.ring.visible = world.mode !== 'compare' && s.px > 5
    this.root.updateMatrixWorld(true)
    this.sunLocal.value.copy(s.sunDir).transformDirection(inv.copy(this.root.matrixWorld).invert())
  }

  dispose(): void {
    if (this.own) this.surface.geometry.dispose()
    this.surface.material.dispose()
    this.ring?.geometry.dispose()
    this.ring?.material.dispose()
  }
}

/** Mundos que ninguna nave ha cartografiado: tamaño, forma y tono medidos, superficie inventada. */
export function IceWorlds({ q }: { q: QualityConfig }) {
  const views = useMemo(() => BODIES.filter((b) => b.noMap).map((b, i) => [b.id, new IceView(world.get(b.id), q, i)] as const), [q])
  useEffect(() => () => views.forEach(([, v]) => v.dispose()), [views])
  useFrame(() => { for (const [, v] of views) v.update() })
  return <>{views.map(([id, v]) => <primitive key={id} object={v.root} />)}</>
}
