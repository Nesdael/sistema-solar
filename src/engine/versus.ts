/** Comparador del universo: qué se compara, dónde queda cada cosa y cómo se mueve la cámara entre tamaños muy distintos. */
import { create } from 'zustand'
import { AU_KM } from '@/astronomy/constants'
import { PC_KM } from '@/astronomy/cosmos'
import { EARTH_KG } from '@/astronomy/gravity'
import { EARTH_KM } from '@/astronomy/starPhysics'
import type { SpeedId } from '@/data/speeds'
import { derived, QUESTS, some, THINGS, type Quest, type Thing } from '@/data/versus'
import { exoNow, lookOf, type ExoPlanet } from './exo'

export const MAX_THINGS = 9
export type Metric = 'size' | 'mass' | 'volume' | 'gravity' | 'density' | 'temp' | 'lum' | 'speed' | 'escape' | 'dist'
export interface VersusState { ids: string[]; /** Lo que se mira; nulo: todo a la vez. */ focus: string | null; metric: Metric; mode: 'none' | 'fill' | 'cross' | 'tour'; speed: SpeedId; quest: string | null }
export const useVersus = create<VersusState>()(() => ({ ids: ['earth', 'neptune', 'jupiter', 'sun'], focus: null, metric: 'size', mode: 'none', speed: 'light', quest: null }))

function exoThing(p: ExoPlanet): Thing {
  const look = lookOf(p), mass = p.mass === null ? undefined : p.mass * EARTH_KG, radius = p.size * EARTH_KM, gas = look.look === 'giant' || look.look === 'hot' || look.look === 'neptune'
  return some({
    id: `exo-${p.id}`, group: 'exo', name: [p.name, p.name], color: look.colors[0], second: look.colors[1], shape: gas ? 'gas' : 'world', radius, mass, ...(p.sizeGuess ? {} : derived(mass, radius)), temp: p.temp ?? undefined, speed: p.a && p.period ? (2 * Math.PI * p.a * AU_KM) / (p.period * 86400) : undefined, dist: p.pc * PC_KM,
    note: p.sizeGuess ? ['Su tamaño se deduce de su masa: no se ha medido. El aspecto es una recreación.', 'Its size is inferred from its mass: it has not been measured. Its look is a recreation.'] : ['Nadie ha visto su superficie: el aspecto es una recreación.', 'Nobody has seen its surface: its look is a recreation.'],
  } as Thing)
}
const INDEX = new Map(THINGS.map((t) => [t.id, t]))
let exo: Thing[] = []
/** Los exoplanetas se añaden cuando se carga su catálogo. */
export function exoThings(): readonly Thing[] {
  const d = exoNow()
  if (!exo.length && d) { exo = d.planets.map(exoThing); for (const t of exo) INDEX.set(t.id, t) }
  return exo
}
export const thingOf = (id: string): Thing | undefined => INDEX.get(id) ?? (id.startsWith('exo-') && exoThings().length ? INDEX.get(id) : undefined)
/** Lo elegido, de menor a mayor. */
export const chosen = (ids: readonly string[]): Thing[] => ids.map(thingOf).filter((t) => t !== undefined).sort((a, b) => a.radius - b.radius)

export const volume = (t: Thing): number | undefined => (t.shape === 'person' ? 7.1e-11 : t.group === 'galaxy' || t.shape === 'orbits' ? undefined : (4 / 3) * Math.PI * t.radius ** 3)
export const VALUE: Record<Metric, (t: Thing) => number | undefined> = { size: (t) => t.radius * 2, mass: (t) => t.mass, volume, gravity: (t) => t.gravity, density: (t) => t.density, temp: (t) => t.temp, lum: (t) => t.lum, speed: (t) => t.speed, escape: (t) => t.escape, dist: (t) => t.dist }

export function toggleThing(id: string): void {
  const s = useVersus.getState(), on = s.ids.includes(id)
  if (on ? s.ids.length === 1 : s.ids.length >= MAX_THINGS) return
  useVersus.setState({ ids: on ? s.ids.filter((x) => x !== id) : [...s.ids, id], focus: null, mode: 'none', quest: null })
}
export function focusOn(id: string | null): void { useVersus.setState((s) => ({ focus: id, mode: s.mode === 'tour' || (s.mode === 'fill' && !fillPair(s.ids, id)) || !id ? 'none' : s.mode })) }
export function ask(q: Quest): void { useVersus.setState({ ids: [...q.ids], focus: q.focus ?? (q.show === 'tour' ? chosen(q.ids)[0]!.id : null), mode: q.show ?? 'none', quest: q.id, speed: 'light', metric: 'size' }) }
export const questOf = (id: string | null): Quest | undefined => QUESTS.find((q) => q.id === id)
const ball = (t: Thing): boolean => !['person', 'orbits', 'spiral', 'barred', 'smooth', 'messy'].includes(t.shape)
/** Lo que se puede rellenar con lo que le precede en tamaño: dos bolas distintas. */
export function fillPair(ids: readonly string[], focus: string | null): { big: Thing; small: Thing } | null {
  const list = chosen(ids), big = focus ? thingOf(focus) : undefined, small = big && list.filter((t) => t.radius < big.radius && ball(t)).pop()
  return big && small && ball(big) && big.radius / small.radius > 1.15 ? { big, small } : null
}

/* ---------- Colocación ---------- */
export interface Placed { t: Thing; /** Centro, en km desde el primero. */ x: number }
/** Lo que sobresale de su radio cada cosa: anillos, disco. */
export const reach = (t: Thing): number => (t.id === 'saturn' ? 2.3 : t.shape === 'hole' ? 2.1 : t.shape === 'person' ? 0.42 : t.axes ? t.axes[0] : 1)
/** Uno al lado de otro, de menor a mayor. La separación la marca el menor, para que el grande asome junto a él. */
export function place(list: readonly Thing[]): Placed[] {
  let edge = 0
  return list.map((t, i) => {
    const half = t.radius * reach(t), gap = i ? Math.min(list[i - 1]!.radius, t.radius) * 0.55 : 0, x = i ? edge + gap + half : 0
    edge = x + half
    return { t, x }
  })
}

/* ---------- Cámara ---------- */
/** `km`: kilómetros por píxel. `x`, `y`: centro de la vista, en km. */
export interface Cam { km: number; x: number; y: number }
export function frameOf(p: readonly Placed[], focus: string | null, w: number, h: number): Cam {
  const one = p.find((q) => q.t.id === focus)
  if (one) return { km: Math.max((one.t.radius * 2) / (h * 0.62), (one.t.radius * reach(one.t) * 2) / (w * 0.72)), x: one.x, y: 0 }
  const a = p[0], b = p.at(-1)
  if (!a || !b) return { km: 1, x: 0, y: 0 }
  const from = a.x - a.t.radius * reach(a.t), to = b.x + b.t.radius * reach(b.t)
  return { km: Math.max((to - from) / (w * 0.88), (b.t.radius * 2) / (h * 0.66)), x: (from + to) / 2, y: 0 }
}
/** Punto intermedio entre dos vistas: el tamaño cambia a ritmo constante y el recorrido se ve recto y sin sacudidas. */
export function between(a: Cam, b: Cam, f: number): Cam {
  const km = a.km * (b.km / a.km) ** f, k = Math.abs(Math.log(b.km / a.km)) < 0.02 ? f : (km - a.km) / (b.km - a.km)
  // Cerca del final se cuenta desde el destino: con tamaños tan distintos, restar desde el origen pierde toda la precisión.
  const m = 1 - k, near = Math.abs(Math.log(b.km / a.km)) < 0.02 ? 1 - f : (b.km - km) / (b.km - a.km)
  return k < 0.5 ? { km, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k } : { km, x: b.x + (a.x - b.x) * (near || m), y: b.y + (a.y - b.y) * (near || m) }
}
export const flightSeconds = (a: Cam, b: Cam): number => Math.min(4.5, 1.1 + Math.abs(Math.log10(b.km / a.km)) * 0.42)
