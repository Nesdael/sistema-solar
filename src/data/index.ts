import { AU_KM } from '@/astronomy/constants'
import { ASTEROIDS } from './asteroids'
import { COMETS, INTERSTELLAR } from './comets'
import { DWARF_MOONS, DWARFS } from './dwarfs'
import { PROBES } from './craft'
import { NEAR_PROBES, STATIONS } from './craftNear'
import { MOONS, SMALL_BODIES } from './minor'
import { PLANETS } from './planets'
import type { BodyData, BodyKind } from './types'

export type { BodyData, BodyKind, L, Layer } from './types'

export const BODIES: readonly BodyData[] = [...PLANETS, ...DWARFS, ...MOONS, ...DWARF_MOONS, ...ASTEROIDS, ...SMALL_BODIES, ...COMETS, ...INTERSTELLAR, ...STATIONS, ...NEAR_PROBES, ...PROBES]
const INDEX = new Map(BODIES.map((b) => [b.id, b]))

export const findBody = (id: string | null | undefined): BodyData | undefined => (id ? INDEX.get(id) : undefined)
export function getBody(id: string): BodyData {
  const b = INDEX.get(id)
  if (!b) throw new Error(`Cuerpo desconocido: ${id}`)
  return b
}
/** Satélites de cada cuerpo, de dentro afuera. Se calcula una vez: la simulación lo consulta en cada fotograma. */
const CHILDREN = new Map<string, BodyData[]>()
for (const b of BODIES) if (b.parent && b.parent !== 'sun') CHILDREN.set(b.parent, [...(CHILDREN.get(b.parent) ?? []), b])
for (const list of CHILDREN.values()) list.sort((a, b) => (a.distKm ?? 0) - (b.distKm ?? 0))
export const childrenOf = (id: string): readonly BodyData[] => CHILDREN.get(id) ?? []
export const byKind = (...k: BodyKind[]): BodyData[] => BODIES.filter((b) => k.includes(b.kind))
export const MAJOR_IDS = PLANETS.filter((b) => b.kind === 'planet').map((b) => b.id)
export const DOCK_IDS = ['sun', ...MAJOR_IDS, 'pluto']

const G = 6.6743e-11
/** Valores publicados si existen; si no, derivados de la masa y el radio. */
export function physical(b: BodyData): { gravity?: number; density?: number; escape?: number } {
  const r = b.radiusKm * 1000, m = b.massKg
  if (!m || b.kind === 'probe' || b.kind === 'station') return {}
  return {
    gravity: b.gravity ?? (G * m) / (r * r),
    density: b.density ?? m / ((4 / 3) * Math.PI * r ** 3),
    escape: b.escape ?? Math.sqrt((2 * G * m) / r) / 1000,
  }
}

/** Rapidez orbital media en km/s. */
export function meanSpeed(b: BodyData): number | undefined {
  if (b.speedKms) return b.speedKms
  const a = b.distKm ?? (b.distAu ? b.distAu * AU_KM : undefined)
  return a && b.yearDays ? (2 * Math.PI * a) / (b.yearDays * 86400) : undefined
}

/** Cuánto sobresale el cuerpo de su radio medio: 1 en los esféricos. */
export const reachOf = (b: BodyData): number => (b.axesKm ? Math.max(...b.axesKm) / b.radiusKm : 1)

/** Tipos con aspecto de mundo, no de roca ni de nave. */
export const WORLD_KINDS = ['star', 'planet', 'dwarf', 'tno', 'moon'] as const satisfies readonly BodyKind[]
export const isWorld = (b: BodyData): boolean => (WORLD_KINDS as readonly BodyKind[]).includes(b.kind)
/** Miniatura generada a partir de su mapa real, si lo tiene. */
export function thumbOf(id: string): string | null {
  const b = INDEX.get(id)
  return b && isWorld(b) && !b.noMap ? `${import.meta.env.BASE_URL}thumbs/${id}.webp` : null
}
