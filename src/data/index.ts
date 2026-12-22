import { AU_KM } from '@/astronomy/constants'
import { CRAFT, MOONS, SMALL_BODIES } from './minor'
import { PLANETS } from './planets'
import type { BodyData, BodyKind } from './types'

export type { BodyData, BodyKind, L, Layer } from './types'

export const BODIES: readonly BodyData[] = [...PLANETS, ...MOONS, ...SMALL_BODIES, ...CRAFT]
const INDEX = new Map(BODIES.map((b) => [b.id, b]))

export const findBody = (id: string | null | undefined): BodyData | undefined => (id ? INDEX.get(id) : undefined)
export function getBody(id: string): BodyData {
  const b = INDEX.get(id)
  if (!b) throw new Error(`Cuerpo desconocido: ${id}`)
  return b
}
export const childrenOf = (id: string): BodyData[] => BODIES.filter((b) => b.parent === id && id !== 'sun')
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

/** Cuerpos con miniatura generada a partir de su mapa real. */
const NO_THUMB = new Set(['vesta', 'eros', 'bennu', 'itokawa', 'halley', 'encke', 'churyumov', 'halebopp', 'iss', 'voyager1', 'voyager2'])
export const thumbOf = (id: string): string | null => (NO_THUMB.has(id) ? null : `${import.meta.env.BASE_URL}thumbs/${id}.webp`)
