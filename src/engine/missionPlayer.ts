/**
 * Reproduce una misión: coloca el reloj y la cámara en cada momento y, al reproducir, adelanta el tiempo
 * de uno al siguiente viendo el sistema solar desde arriba. `tickMission` se llama antes de avanzar el reloj.
 */
import { Vector3 } from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { loadOrbits, orbitsReady, planetAt, probeEnd, probeLaunch, probeLeg, probeState } from '@/astronomy/probes'
import { getBody } from '@/data'
import { MISSIONS, momentJd, type MissionId, type MissionMoment } from '@/data/missions'
import { useApp } from '@/store/useApp'
import { CENTER, rig } from './camera'
import { clock } from './clock'
import { heliocentricToScene, squeeze, toScene } from './scale'
import { world } from './world'

const S = useApp
/** Segundos que se deja ver cada momento. */
const DWELL = 8
const EPS = 2e-4
type Stage = { kind: 'dwell'; t: number } | { kind: 'lift' | 'cruise'; t: number; from: number; to: number; seconds: number }
let stage: Stage = { kind: 'dwell', t: 0 }

/** Años en órbita de Galileo, Cassini y Juno. Se piden al empezar a explorar. */
export async function readyOrbits(): Promise<void> {
  if (orbitsReady()) return
  await loadOrbits(`${import.meta.env.BASE_URL}data/missions.bin`)
  world.update(0)
  S.setState({ orbits: true })
}

const startOf = (id: MissionId, m: MissionMoment): number => Math.max(probeLaunch(id) + EPS, Math.min(probeEnd(id) - EPS, momentJd(m) - m.lead / 24))
const v3 = (p: Vec3): Vector3 => new Vector3(...toScene(p))
const UP = new Vector3(0, 1, 0)

/** Dirección perpendicular al plano en el que se mueve la nave respecto a un cuerpo, por el lado iluminado. */
function facing(id: MissionId, center: string, sun: Vector3): Vector3 {
  const jd = clock.jd, h = center === 'sun' ? 0.2 : 0.02
  const rel = (t: number): Vector3 => {
    const p = probeState(id, t), c = center === 'sun' ? ([0, 0, 0] as const) : planetAt(center, t)
    return p ? v3([p.au[0] - c[0], p.au[1] - c[1], p.au[2] - c[2]]) : new Vector3()
  }
  const n = rel(jd).cross(rel(Math.min(jd + h, probeEnd(id) - 1e-6)))
  if (n.lengthSq() < 1e-30) n.copy(UP)
  n.normalize()
  if (center === 'sun' ? n.y < 0 : n.dot(sun) < 0) n.negate()
  return n
}
const visualReach = (au: number): number => Math.hypot(...heliocentricToScene([au, 0, 0], world.mode)) / rig.targetRadius(CENTER)

/** El sistema solar desde arriba, con la nave dentro del cuadro. */
function wide(au: number): void {
  const { yaw } = rig.cur
  rig.flyToView(CENTER, new Vector3(Math.cos(yaw), 1.15, -Math.sin(yaw)), visualReach(Math.max(1.35, au * 1.15)) * 2.7)
}

function frame(id: MissionId, m: MissionMoment): void {
  const s = world.get(id), jd = clock.jd, sun = s.sunDir.clone(), real = world.mode === 'real'
  if (m.see === 'craft') { rig.flyTo(id, { zoom: 1.5 }); return }
  if (m.see === 'back') {
    // Tras la nave y algo por encima: el Sol queda al fondo, a un lado.
    // En órbita se mira al planeta, que es lo que la nave tiene delante.
    const at = probeState(id, jd)?.near, away = at?.stay ? v3(at.rel).normalize() : sun.clone().negate()
    rig.flyToView(id, away.addScaledVector(new Vector3().crossVectors(sun, UP).normalize(), 0.24).addScaledVector(UP, 0.26), 6)
    return
  }
  const r = Math.hypot(...s.au)
  if (m.see === 'system') { wide(r); return }
  const c = world.get(m.see), d = Math.hypot(s.pos[0] - c.pos[0], s.pos[1] - c.pos[1], s.pos[2] - c.pos[2]) / c.radius
  if (m.see === 'sun') {
    rig.flyToView('sun', facing(id, 'sun', sun).addScaledVector(sun, -0.7), Math.min(real ? 90 : 14, Math.max(5.5, d * 3.6)))
    return
  }
  const planet = c.data.parent && c.data.parent !== 'sun' ? c.data.parent : m.see
  const dir = facing(id, planet, c.sunDir).addScaledVector(c.sunDir, 0.75)
  if (planet !== m.see) {
    // Junto a una luna, además, del lado de la nave: si no, podría quedar oculta detrás.
    const side = new Vector3(s.pos[0] - c.pos[0], s.pos[1] - c.pos[1], s.pos[2] - c.pos[2]).normalize()
    dir.normalize().addScaledVector(side, Math.max(0, 0.1 - dir.dot(side)))
  }
  // Lo más lejos que llega mientras se mira, para que no se salga del cuadro.
  const later = probeState(id, Math.min(probeEnd(id) - 1e-6, jd + (m.lead * 2) / 24)), at = later?.near
  const far = planet === m.see && at ? (Math.hypot(...at.rel) * 149597870.7) / getBody(planet).radiusKm : 0
  const reach = planet === m.see ? Math.max(d, real ? far : squeeze(Math.min(far, 30))) : Math.min(d, real ? 40 : 6)
  rig.flyToView(m.see, dir, Math.min(real ? 700 : 24, Math.max(planet === m.see ? 7.5 : 6, reach * 2.9)))
}

/** Coloca reloj y cámara en un momento. Con `keep` se respeta la fecha: solo vuelve a encuadrar. */
export function showMoment(id: MissionId, step: number, keep = false): void {
  const m = MISSIONS[id].moments[step]
  if (!m) return
  if (!keep) {
    if (m.jd) clock.set(startOf(id, m))
    else clock.goLive()
    world.update(0)
    S.getState().setRate(m.jd ? m.rate : 0, false)
    S.setState({ jd: clock.jd, live: clock.live })
  }
  stage = { kind: 'dwell', t: 0 }
  frame(id, m)
}

/** Adelanta el tiempo hasta otro momento. */
function travel(id: MissionId, step: number): void {
  const m = MISSIONS[id].moments[step]!, to = startOf(id, m), from = clock.jd
  S.setState({ missionStep: step })
  if (rig.reduced || to <= from) { showMoment(id, step); return }
  const a = probeLeg(id, from), b = probeLeg(id, to), stay = a?.stay && b?.stay
  S.getState().setRate(0, false)
  if (stay) {
    // En órbita no se vuelve a alejar: se ven las últimas vueltas.
    const near = Math.max(from, to - 12)
    if (near > from) clock.set(near)
    rig.flyTo(a.planet, { from: { dir: facing(id, a.planet, world.get(a.planet).sunDir).addScaledVector(world.get(a.planet).sunDir, 0.6), dist: 24 } })
    stage = { kind: 'lift', t: 0, from: near, to, seconds: 5 }
    return
  }
  wide(Math.max(Math.hypot(...probeState(id, from)!.au), Math.hypot(...probeState(id, to)!.au)))
  stage = { kind: 'lift', t: 0, from, to, seconds: Math.max(4, Math.min(8, 4 + (to - from) / 700)) }
}

/** `true` mientras se adelanta el tiempo entre dos momentos. */
export const missionMoving = (): boolean => stage.kind !== 'dwell'

export function tickMission(dt: number): void {
  const s = S.getState(), id = s.mission
  if (!id) { stage = { kind: 'dwell', t: 0 }; return }
  if (stage.kind === 'dwell') {
    // El último dato es el final de la misión: el reloj se detiene ahí en vez de perder la nave.
    const end = probeEnd(id), next = clock.jd + (clock.rate * dt) / 86400
    if (!clock.paused && clock.jd <= end && next > end) s.togglePause()
    if (clock.paused || rig.flying || !s.missionPlay) return
    if ((stage.t += dt) < DWELL) return
    if (s.missionStep + 1 < MISSIONS[id].moments.length) travel(id, s.missionStep + 1)
    else S.setState({ missionPlay: false })
    return
  }
  if (clock.paused || !s.missionPlay) return
  if (stage.kind === 'lift') {
    if (!rig.flying) stage = { ...stage, kind: 'cruise', t: 0 }
    return
  }
  const x = Math.min(1, (stage.t += dt / stage.seconds)), e = x * x * x * (x * (6 * x - 15) + 10)
  clock.live = false
  clock.jd = stage.from + (stage.to - stage.from) * e
  if (x === 1) showMoment(id, s.missionStep)
}
