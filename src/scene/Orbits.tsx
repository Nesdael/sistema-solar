import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { relativePosition, smallBodyElements } from '@/astronomy/ephemeris'
import { positionFromEccentric, propagate, solveKepler, type OrbitalElements } from '@/astronomy/kepler'
import { isPlanetId, planetElements } from '@/astronomy/planets'
import { probeSamples } from '@/astronomy/probes'
import { DEG } from '@/astronomy/constants'
import { BODIES } from '@/data'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { heliocentricToScene, satelliteToScene } from '@/engine/scale'
import { world, type BodyState } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { ORBIT_FRAG, ORBIT_VERT } from './shaders/space'

const TAU = Math.PI * 2

/** Línea orbital de un cuerpo; se recalcula al cambiar de escala o al derivar los elementos. */
class OrbitLine {
  readonly line: THREE.Line<THREE.BufferGeometry, THREE.ShaderMaterial>
  private builtMode = ''
  private builtJd = Infinity
  private readonly n: number
  private readonly kind: 'helio' | 'moon' | 'probe'
  private el: OrbitalElements | null = null
  private opacity = 0

  constructor(private readonly s: BodyState) {
    const { data } = s
    this.kind = data.kind === 'probe' ? 'probe' : data.parent === 'sun' ? 'helio' : 'moon'
    this.n = this.kind === 'probe' ? 700 : this.kind === 'moon' ? 160 : data.kind === 'comet' ? 900 : 512
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((this.n + 1) * 3), 3))
    g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(this.n + 1).map((_, i) => i / this.n), 1))
    this.line = new THREE.Line(g, new THREE.ShaderMaterial({
      vertexShader: ORBIT_VERT, fragmentShader: ORBIT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(data.color) }, uHead: { value: 0 }, uOpacity: { value: 0 }, uNearFade: { value: 0 } },
    }))
    this.line.frustumCulled = false
    this.line.renderOrder = -2
  }

  private elements(jd: number): OrbitalElements | null {
    const id = this.s.data.id
    if (isPlanetId(id)) return planetElements(id, jd)
    const sb = smallBodyElements(id)
    return sb ? propagate(sb, jd) : null
  }

  private rebuild(): void {
    const { data } = this.s
    const pos = this.line.geometry.getAttribute('position') as THREE.BufferAttribute
    const jd = this.kind === 'moon' ? this.s.orbitJd : clock.jd
    const put = (i: number, p: Vec3): void => { pos.setXYZ(i, p[0], p[1], p[2]) }
    if (this.kind === 'helio') {
      this.el = this.elements(jd)
      for (let i = 0; i <= this.n; i++) put(i, heliocentricToScene(positionFromEccentric(this.el!, (i / this.n) * TAU), world.mode))
    } else if (this.kind === 'moon') {
      const P = Math.abs(this.s.period)
      for (let i = 0; i <= this.n; i++) put(i, satelliteToScene(relativePosition(data.id, jd + (i / this.n - 0.5) * P)!, data, world.mode))
    } else {
      const first = probeSamples(data.id)[0]?.[0] ?? jd
      const end = Math.max(jd, first + 1)
      for (let i = 0; i <= this.n; i++) put(i, heliocentricToScene(relativePosition(data.id, first + (end - first) * (i / this.n) ** 1.6)!, world.mode))
    }
    pos.needsUpdate = true
    this.builtMode = world.mode
    this.builtJd = jd
  }

  update(dt: number, show: boolean, focus: string | null): void {
    const { data } = this.s
    const u = this.line.material.uniforms
    const target = focus === data.id
    let want = show && this.s.visible && world.mode !== 'compare' ? (data.kind === 'planet' ? 0.62 : data.kind === 'dwarf' ? 0.34 : 0.26) : 0
    if (this.kind === 'moon') {
      const p = world.get(data.parent!)
      want *= data.kind === 'station' ? THREE.MathUtils.smoothstep(p.px, 150, 400) * 1.4 : THREE.MathUtils.smoothstep(p.px, 8, 60)
    } else if (data.kind !== 'planet' && data.kind !== 'dwarf' && !target) want *= data.kind === 'probe' ? 0.8 : 0.45
    // En primer plano, las órbitas ajenas ceden el protagonismo al cuerpo enfocado.
    if (focus && this.kind !== 'moon') want *= target ? 0.6 : data.kind === 'planet' ? 0.22 : 0
    if (rig.mode === 'intro') want = 0
    this.opacity += (want - this.opacity) * Math.min(1, dt * 4)
    this.line.visible = this.opacity > 0.004
    if (!this.line.visible) return

    const jd = this.kind === 'moon' ? this.s.orbitJd : clock.jd
    const stale = this.kind === 'moon' ? Math.abs(this.s.period) * 0.2 : this.kind === 'probe' ? 40 : 3650
    if (this.builtMode !== world.mode || Math.abs(jd - this.builtJd) > stale) this.rebuild()
    if (this.kind === 'moon') u.uHead!.value = 0.5 + (jd - this.builtJd) / Math.abs(this.s.period)
    else if (this.kind === 'helio') {
      const el = this.elements(jd)!
      u.uHead!.value = (((solveKepler(el.M * DEG, el.e) / TAU) % 1) + 1) % 1
    } else u.uHead!.value = 0.9999
    u.uOpacity!.value = this.opacity * (1 - rig.warp)
    // Cerca del cuerpo la línea se desvanece para no cruzar la imagen.
    u.uNearFade!.value = this.kind === 'moon' ? 0 : Math.max(this.s.radius * 9, rig.targetRadius() * 9)
    world.relative(this.kind === 'moon' ? world.get(data.parent!).pos : [0, 0, 0], this.line.position)
  }
  dispose(): void {
    this.line.geometry.dispose()
    this.line.material.dispose()
  }
}

export function Orbits() {
  const lines = useMemo(() => BODIES.filter((b) => b.id !== 'sun').map((b) => ({ id: b.id, o: new OrbitLine(world.get(b.id)) })), [])
  useEffect(() => () => lines.forEach((l) => l.o.dispose()), [lines])
  useFrame((_, dt) => {
    const s = useApp.getState()
    for (const l of lines) l.o.update(dt, s.showOrbits, s.selected)
  })
  return <>{lines.map((l) => <primitive key={l.id} object={l.o.line} />)}</>
}
