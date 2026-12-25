/** El laboratorio en marcha: motor, estelas, predicción y cámara propia. Separado del reloj y de los cuerpos de la simulación principal. */
import { create } from 'zustand'
import { AU_KM, type Vec3 } from '@/astronomy/constants'
import { energy, Gravity, momentum } from '@/astronomy/gravity'
import { scenarioOf, SCENARIOS, type LabBody, type Scenario } from '@/data/whatIf'

/** Días por segundo. */
export const LAB_RATES = [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100, 300, 1000, 3000] as const
export interface LabRead { day: number; bodies: LabBody[]; energy: { kinetic: number; potential: number; total: number }; /** Desviación de la energía desde el principio, contando el calor de los choques. */ drift: number; angular: number }
export interface Saved { id: number; name: string; from: string; values: number[]; day: number; done: boolean; bodies: LabBody[] }
interface LabState {
  id: string
  values: number[]
  playing: boolean
  rate: number
  back: boolean
  focus: string
  selected: string | null
  trails: boolean
  vectors: boolean
  forces: boolean
  predict: boolean
  /** Ya ha llegado el cambio del escenario. */
  done: boolean
  /** El equipo no da para más: va más lento de lo pedido. */
  slow: boolean
  impacts: { into: string; gone: string; speed: number; day: number }[]
  read: LabRead
  energies: { kinetic: number; potential: number }[]
  /** Escenarios guardados por el usuario. */
  saved: Saved[]
}

const KEY = 'orbita:laboratorio'
const readSaved = (): Saved[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? (v as Saved[]).filter((s) => scenarioOf(s.from) && Array.isArray(s.bodies)) : []
  } catch { return [] }
}
const EMPTY: LabRead = { day: 0, bodies: [], energy: { kinetic: 0, potential: 0, total: 0 }, drift: 0, angular: 0 }
export const useLab = create<LabState>()(() => ({
  id: SCENARIOS[0]!.id, values: [], playing: true, rate: 10, back: false, focus: 'center', selected: null, trails: true, vectors: false, forces: false, predict: false,
  done: false, slow: false, impacts: [], read: EMPTY, energies: [], saved: readSaved(),
}))

const copy = (b: readonly LabBody[]): LabBody[] => b.map((x) => ({ ...x, p: [...x.p] as Vec3, v: [...x.v] as Vec3 }))
/** Puntos de una estela. */
export const TRAIL = 420
/** Lo que cambia en cada fotograma, fuera de React. */
export const lab = {
  g: new Gravity([]),
  scenario: SCENARIOS[0]! as Scenario,
  /** Posiciones pasadas: cada cierto tiempo, una foto de todos los cuerpos. */
  past: [] as { t: number; at: Map<string, Vec3> }[],
  future: null as Map<string, Float32Array> | null,
  /** Días que abarcan la estela y la predicción. */
  span: 300,
  /** Dirección del Sol en el fotograma anterior, si la cámara lo acompaña. */
  sunAt: null as number | null,
  cam: { yaw: 0.6, pitch: 0.7, dist: 5, goal: { yaw: 0.6, pitch: 0.7, dist: 5 } },
  /** Cambia con cada carga, para que la escena rehaga lo suyo. */
  version: 0,
  e0: 0,
}
export const bodies = (): LabBody[] => lab.g.bodies as LabBody[]
export const bodyOf = (id: string | null): LabBody | undefined => bodies().find((b) => b.id === id)
/** Punto que mira la cámara. */
export function focusAt(out: Vec3, id = useLab.getState().focus): Vec3 {
  const b = bodyOf(id)
  if (b) { out[0] = b.p[0]; out[1] = b.p[1]; out[2] = b.p[2] } else out.fill(0)
  return out
}

/** La energía de referencia: vuelve a contarse tras cada cambio hecho a mano. */
function rebase(): void { lab.e0 = energy(lab.g.bodies).total + lab.g.heat }
/** Copia para la interfaz, unas pocas veces por segundo. */
export function publish(): void {
  const e = energy(lab.g.bodies), drift = lab.e0 ? (e.total + lab.g.heat - lab.e0) / Math.abs(lab.e0) : 0
  useLab.setState((s) => ({
    read: { day: lab.g.t, bodies: copy(bodies()), energy: e, drift, angular: Math.hypot(...momentum(lab.g.bodies).angular) },
    energies: [...s.energies, { kinetic: e.kinetic, potential: e.potential }].slice(-120),
    impacts: lab.g.impacts.map((i) => ({ into: i.into, gone: i.gone, speed: i.speed, day: i.t })),
  }))
}
function begin(list: readonly LabBody[], day = 0): void {
  lab.g = new Gravity(copy(list))
  lab.g.t = day
  lab.past = []
  lab.future = null
  lab.version++
  rebase()
  useLab.setState({ impacts: [], energies: [], slow: false })
  publish()
}

export function openScenario(id: string, values?: readonly number[]): void {
  const s = scenarioOf(id) ?? SCENARIOS[0]!, v = (s.params ?? []).map((p, i) => Math.max(p.min, Math.min(p.max, values?.[i] ?? p.value))), changed = lab.scenario !== s || lab.version === 0, list = s.build(v)
  lab.scenario = s
  lab.span = s.trail
  useLab.setState((o) => ({ id: s.id, values: v, playing: true, back: false, done: false, ...(changed ? { rate: s.rate, focus: s.focus, selected: null } : list.some((b) => b.id === o.selected) ? {} : { selected: null }) }))
  if (changed) {
    // Un mundo visto de cerca se enseña por su lado iluminado.
    const f = list.find((b) => b.id === s.focus && b.world), sun = list.find((b) => b.lum > 0), full = 2 * Math.PI
    let yaw = f && sun ? Math.atan2(f.p[1] - sun.p[1], sun.p[0] - f.p[0]) + 0.75 : 0.6
    yaw += Math.round((lab.cam.yaw - yaw) / full) * full
    Object.assign(lab.cam.goal, { yaw, pitch: f?.world?.ring ? -0.12 : f ? 0.35 : 0.7, dist: s.dist * (f && innerWidth < innerHeight ? (f.world?.ring ? 1.9 : 1.4) : 1) })
    lab.sunAt = null
  }
  begin(list)
}
export const restart = (): void => openScenario(useLab.getState().id, useLab.getState().values)
/** Aplica un cambio a un cuerpo y sigue desde ahí. */
export function editBody(id: string, change: Partial<LabBody>): void {
  const b = bodyOf(id)
  if (!b) return
  Object.assign(b, change)
  lab.future = null
  rebase()
  publish()
}
export function removeBody(id: string): void {
  lab.g.bodies = lab.g.bodies.filter((b) => b.id !== id)
  lab.future = null
  tidy()
  rebase()
  publish()
}
/** Suelta lo elegido o lo mirado si ya no existe. */
function tidy(): void {
  // En el creador, lo elegido es una pieza del diseño: sigue ahí aunque su cuerpo haya chocado.
  useLab.setState((s) => ({ selected: bodyOf(s.selected) || s.id === 'creator' ? s.selected : null, focus: bodyOf(s.focus) ? s.focus : 'center' }))
}

function store(saved: Saved[]): void {
  useLab.setState({ saved })
  try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* almacenamiento no disponible */ }
}
export function saveLab(name: string): void {
  const s = useLab.getState()
  store([{ id: Date.now(), name, from: s.id, values: s.values, day: lab.g.t, done: s.done, bodies: copy(bodies()) }, ...s.saved].slice(0, 20))
}
export const dropSaved = (id: number): void => store(useLab.getState().saved.filter((s) => s.id !== id))
export function loadSaved(s: Saved): void {
  openScenario(s.from, s.values)
  begin(s.bodies, s.day)
  useLab.setState({ done: s.done, playing: false })
}

let sinceRead = 0, sinceFuture = 0
/** Avanza el laboratorio `dt` segundos reales. */
export function tickLab(dt: number): void {
  const s = useLab.getState(), c = lab.cam, k = 1 - Math.exp(-dt * 7)
  // Con las estaciones a la vista, la cámara gira con el Sol para no acabar mirando la noche.
  const f = bodyOf(useLab.getState().focus), sun = f?.world?.heat ? lab.g.bodies.find((b) => (b as LabBody).lum > 0) : undefined
  if (f && sun) {
    const a = Math.atan2(f.p[1] - sun.p[1], sun.p[0] - f.p[0]), d = lab.sunAt === null ? 0 : Math.atan2(Math.sin(a - lab.sunAt), Math.cos(a - lab.sunAt))
    lab.sunAt = a; c.yaw += d; c.goal.yaw += d
  } else lab.sunAt = null
  c.yaw += (c.goal.yaw - c.yaw) * k
  c.pitch += (c.goal.pitch - c.pitch) * k
  c.dist *= (c.goal.dist / c.dist) ** k
  if (s.playing) {
    const want = s.rate * dt * (s.back ? -1 : 1), t0 = performance.now(), ev = lab.scenario.event, hits = lab.g.impacts.length
    // Por tandas, para no pasar de unos 9 ms por fotograma.
    let left = want
    while (Math.abs(left) > 1e-12 && performance.now() - t0 < 9) left -= lab.g.advance(left, 60)
    const slow = Math.abs(left) > Math.abs(want) * 0.02
    if (slow !== s.slow) useLab.setState({ slow })
    if (ev && !s.done && lab.g.t >= ev.at) {
      lab.g.bodies = ev.apply(bodies())
      lab.future = null
      rebase()
      tidy()
      useLab.setState({ done: true })
    }
    const last = lab.past.at(-1)
    if (!last || Math.abs(lab.g.t - last.t) >= lab.span / TRAIL) {
      lab.past.push({ t: lab.g.t, at: new Map(lab.g.bodies.map((b) => [b.id, [...b.p] as Vec3])) })
      if (lab.past.length > TRAIL) lab.past.shift()
    }
    if (lab.g.impacts.length !== hits) { lab.future = null; tidy(); publish() }
  }
  sinceFuture += dt
  if (!s.predict) lab.future = null
  else if (!lab.future || (s.playing && sinceFuture > 0.7)) {
    sinceFuture = 0
    // Los asteroides de relleno no se predicen: son muchos y no mueven a nadie.
    const g = lab.g.clone()
    g.bodies = g.bodies.filter((b) => b.m > 0)
    lab.future = g.predict(lab.span * (s.back ? -1 : 1), 200, 3000)
  }
  if ((sinceRead += dt) > 0.2) { sinceRead = 0; if (s.playing) publish() }
}
/** Tamaño con el que se dibuja un cuerpo, en UA: el real o, si no se vería, uno mínimo que depende de la distancia. */
export function drawRadius(b: LabBody, dist: number): number {
  const least = b.look === 'star' ? 0.028 : b.look === 'hole' ? 0.012 : b.look === 'gas' ? 0.014 : b.look === 'asteroid' ? 0.0026 : b.m < 1e-7 ? 0.0065 : 0.0095
  return Math.max(b.r / AU_KM, dist * least)
}
