import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { cruiseEnd, hasCruise, moonRel, moonSpan, orbitRel, orbitsReady, planetAt, probeArrival, probeEnd, probeLaunch, probeLeg, probeNodes, probeState } from '@/astronomy/probes'
import { byKind } from '@/data'
import { rig } from '@/engine/camera'
import { heliocentricToScene, moonToScene, orbitToScene, probeToScene } from '@/engine/scale'
import { isMinorCraft, world, type BodyState } from '@/engine/world'
import { useApp, type AppState } from '@/store/useApp'
import { Ribbon, trace } from './ribbon'

const PROBES = byKind('probe')
const { smoothstep } = THREE.MathUtils
/** Hasta cuándo se dibuja el futuro de las que se alejan sin fin. */
const FAR_END = 2469807.5
/** Días de la última vuelta que se realzan en una órbita con cientos de ellas. */
const RECENT: Record<string, number> = { galileo: 45, cassini: 22, juno: 40, webb: 185 }

interface Frame { dt: number; s: AppState; pix: number; res: THREE.Vector2; /** Como mucho una trayectoria nueva por fotograma. */ budget: number }

/** Trayectoria de una sonda: respecto al Sol y, junto a un planeta, respecto a él. */
class Trajectory {
  readonly group = new THREE.Group()
  private readonly sun: Ribbon
  private readonly local: Ribbon
  /** Vueltas a la Luna, respecto a ella. */
  private readonly lunar: Ribbon | null
  private lunarMode = ''
  private byMoon = 0
  private sunMode = ''
  private localKey = ''
  private opacity = 0
  private near = 0

  constructor(private readonly s: BodyState) {
    this.sun = new Ribbon(s.data.color)
    this.local = new Ribbon(s.data.color)
    this.group.add(this.sun.mesh, this.local.mesh)
    this.lunar = moonSpan(s.data.id) ? new Ribbon(s.data.color) : null
    if (this.lunar) this.group.add(this.lunar.mesh)
  }
  private get id(): string { return this.s.data.id }

  private buildSun(): void {
    const { id } = this, mode = world.mode, a = probeLaunch(id), b = probeArrival(id) ? cruiseEnd(id) - 1e-6 : Math.min(probeEnd(id), FAR_END)
    const { pts, jd } = trace(probeNodes(id, a, b), (t) => probeToScene(probeState(id, t)!, t, mode), mode === 'real' ? 11 : 6, mode === 'real' ? 3000 : 12, mode === 'real' ? 0 : 2)
    this.sun.set(pts, jd)
    this.sunMode = mode
  }
  private buildLocal(leg: NonNullable<ReturnType<typeof probeLeg>>): void {
    const { id } = this, mode = world.mode
    // Solo la parte en la que manda el planeta: el resto ya lo cuenta la trayectoria alrededor del Sol.
    const close = leg.stay && leg.planet === 'earth', a = close ? leg.from + 1e-6 : leg.stay ? probeArrival(id)!.jd - 60 : leg.from, b = close ? leg.to - 1e-6 : leg.to
    const at = leg.stay && !close
      ? (t: number): Vec3 => orbitToScene(orbitRel(id, t), leg.planet, mode)
      : (t: number): Vec3 => {
        const p = probeToScene(probeState(id, t)!, t, mode), c = heliocentricToScene(planetAt(leg.planet, t), mode)
        return [p[0] - c[0], p[1] - c[1], p[2] - c[2]]
      }
    const { pts, jd } = trace(probeNodes(id, a, b), at, leg.stay && !close ? 4 : close ? 8 : 13, Infinity, leg.stay && !close ? 0 : close ? 2 : 4)
    this.local.set(pts, jd)
  }
  private buildLunar(): void {
    const { id } = this, { from, to } = moonSpan(id)!, mode = world.mode, near = (t: number): number => Math.hypot(...moonRel(id, t))
    // Solo la parte cercana: lejos manda la Tierra.
    const nodes = probeNodes(id, from + 1e-6, to - 1e-6).filter((t) => near(t) < 3.4e-4)
    const { pts, jd } = trace(nodes, (t) => moonToScene(moonRel(id, t), mode), 7, Infinity, 1)
    this.lunar!.set(pts, jd)
    this.lunarMode = mode
  }

  private paint(r: Ribbon, f: Frame, jd: number, opacity: number, strong: boolean): void {
    const { u } = r
    r.mesh.visible = opacity > 0.004
    if (!r.mesh.visible) return
    u.uHead!.value = r.at(jd)
    u.uOpacity!.value = opacity * (1 - rig.warp)
    u.uPix!.value = f.pix
    const width = Math.max(0.55, f.pix * (strong ? 0.95 : 0.6))
    u.uWidth!.value = width
    ;(u.uRes!.value as THREE.Vector2).copy(f.res)
    const arrows = strong && f.s.orbitView.direction
    u.uArrow!.value = arrows ? 0.95 : 0
    u.uHalf!.value = arrows ? 5.2 * f.pix : width + f.pix
  }

  update(f: Frame): void {
    const { s, id } = this, st = f.s, jd = s.orbitJd, focus = st.selected
    const strong = focus === id || st.hovered === id
    let want = 0
    if (s.visible && world.mode !== 'compare' && rig.mode !== 'intro') {
      if (st.mission === id) want = 0.95
      else if (st.showOrbits && !st.mission) want = strong ? 0.9 : focus ? 0 : st.drawer === 'missions' ? 0.34 : isMinorCraft(id) ? 0 : 0.17
    }
    this.opacity += (want - this.opacity) * Math.min(1, f.dt * 4)
    this.group.visible = this.opacity > 0.004
    if (!this.group.visible) return
    const leg = probeLeg(id, jd), planet = leg ? world.get(leg.planet) : null, state = probeState(id, jd)?.near, w = state?.w ?? 0, cruise = hasCruise(id)
    // Junto a la Luna se ve la vuelta que se le da, no la espiral que dibuja respecto a la Tierra.
    const moon = this.lunar ? world.get('moon') : null
    const lunar = moon && state?.moon && leg ? smoothstep(state.moon.w, 0.2, 0.8) * (1 - smoothstep(moon.camDist / moon.radius, world.mode === 'real' ? 90 : 12, world.mode === 'real' ? 180 : 24)) : 0
    this.byMoon += (lunar - this.byMoon) * Math.min(1, f.dt * 5)
    // De cerca, la curva que importa es la que describe alrededor del planeta.
    const close = leg?.ground ? 0 : leg && !cruise ? 1 : planet && (strong || st.mission === id) ? smoothstep(w, 0.15, 0.7) * (1 - smoothstep(planet.camDist / planet.radius, world.mode === 'real' ? 700 : 45, world.mode === 'real' ? 2500 : 110)) : 0
    this.near += (close - this.near) * Math.min(1, f.dt * 5)

    if (cruise && this.sunMode !== world.mode) {
      if (f.budget > 0 && (orbitsReady() || !probeArrival(id))) { f.budget--; this.buildSun() }
      else { this.sun.mesh.visible = false; this.local.mesh.visible = false; return }
    }
    const open = st.mission === id || st.orbitView.future ? 2 : 1, own = s.radius * 9
    // Ya posada, el viaje no se dibuja: solo estorbaría sobre el suelo.
    const landed = leg?.ground && rig.target !== 'center' && rig.target !== 'sun'
    this.paint(this.sun, f, jd, cruise && !landed ? this.opacity * (1 - this.near) : 0, strong)
    const { past, future, span } = st.orbitView, head = this.sun.u.uHead!.value as number, days = span || 3652.5
    this.sun.u.uPast!.value = past ? head - this.sun.at(jd - days) : 0
    this.sun.u.uFuture!.value = future ? this.sun.at(jd + days) - head : 0
    this.sun.u.uBase!.value = past || future ? 0.4 : 1
    this.sun.u.uOpen!.value = open
    // En la escala real la nave es un punto junto a una línea de millones de km: a su lado no se puede trazar bien.
    // Junto a un planeta la línea se retira para no cruzarlo; junto al Sol no, que es lo que se quiere ver.
    this.sun.u.uNearFade!.value = rig.target === id && world.mode === 'real' ? Math.max(own, 6000) : rig.target === id || rig.target === 'sun' || rig.target === 'center' ? own : Math.max(own, rig.targetRadius() * 9)
    world.relative([0, 0, 0], this.sun.mesh.position)

    if (leg && !leg.ground && planet && this.near > 0.004) {
      const key = `${leg.planet}|${leg.from}|${world.mode}`
      if (key !== this.localKey) {
        if (f.budget <= 0) { this.local.mesh.visible = false; return }
        f.budget--
        this.localKey = key
        this.buildLocal(leg)
      }
      this.paint(this.local, f, jd, this.opacity * this.near * (1 - this.byMoon), strong)
      const { u } = this.local
      u.uOpen!.value = open
      u.uNearFade!.value = Math.max(own, (rig.target === id ? (leg.stay && RECENT[id] && id !== 'webb' ? planet.radius * 0.4 : 0) : rig.targetRadius()) * 5)
      // Con cientos de vueltas, solo destaca la última.
      const many = RECENT[id]
      u.uBase!.value = many ? (id === 'webb' ? 0.16 : 0.035) : 1
      u.uPast!.value = many ? Math.max(1e-6, (u.uHead!.value as number) - this.local.at(jd - many)) : 0
      if (many) u.uArrow!.value = 0
      world.relative(planet.pos, this.local.mesh.position)
    } else this.local.mesh.visible = false

    if (!this.lunar) return
    if (moon && this.byMoon > 0.004) {
      if (this.lunarMode !== world.mode) {
        if (f.budget <= 0) { this.lunar.mesh.visible = false; return }
        f.budget--
        this.buildLunar()
      }
      this.paint(this.lunar, f, jd, this.opacity * this.byMoon, strong)
      const { u } = this.lunar
      u.uOpen!.value = open
      u.uNearFade!.value = rig.target === id ? own : 1e-6
      // Apolo 11 dio treinta vueltas: destaca la última.
      const turns = id === 'apollo11'
      u.uBase!.value = turns ? 0.12 : 1
      u.uPast!.value = turns ? Math.max(1e-6, (u.uHead!.value as number) - this.lunar.at(jd - 0.082)) : 0
      if (turns) u.uArrow!.value = 0
      world.relative(moon.pos, this.lunar.mesh.position)
    } else this.lunar.mesh.visible = false
  }
  dispose(): void {
    this.sun.dispose()
    this.local.dispose()
    this.lunar?.dispose()
  }
}

/** Trayectorias de las naves. Las que dan vueltas bajas a la Tierra llevan su órbita en Orbits.tsx. */
export function Missions() {
  const list = useMemo(() => PROBES.map((b) => new Trajectory(world.get(b.id))), [])
  const res = useMemo(() => new THREE.Vector2(), [])
  useEffect(() => () => list.forEach((t) => t.dispose()), [list])
  useFrame(({ gl }, dt) => {
    const f: Frame = { dt, s: useApp.getState(), pix: gl.getPixelRatio(), res: gl.getDrawingBufferSize(res), budget: 1 }
    for (const t of list) t.update(f)
  })
  return <>{list.map((t, i) => <primitive key={PROBES[i]!.id} object={t.group} />)}</>
}
