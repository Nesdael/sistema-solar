/**
 * Viajes: distancia y duración entre dos lugares cualesquiera, a una velocidad constante.
 * Entre mundos con órbita conocida se calcula además la ruta que seguiría una nave de verdad.
 */
import { AU_KM, LIGHT_KM_S, type Vec3 } from '@/astronomy/constants'
import { arrival, eclipticToGalactic, PC_AU, PC_KM } from '@/astronomy/cosmos'
import { findBody } from '@/data'
import { deepPlace } from '@/data/cosmos'
import { speedOf, type SpeedId } from '@/data/speeds'
import type { L } from '@/data/types'
import { world } from './world'

const DAY = 86400, YEAR = 365.25 * DAY
/** A partir de aquí la expansión del universo ya cuenta: fuera del Grupo Local. */
export const EXPANDING_PC = 3e6

/** Un extremo del viaje: un cuerpo del sistema solar o un lugar lejano, por su id. */
export const spotName = (id: string): L => findBody(id)?.name ?? deepPlace(id)?.name ?? ['—', '—']
export const spotExists = (id: string): boolean => (findBody(id) ? world.get(id).exists : deepPlace(id) !== undefined)
const spotPos = (id: string): Vec3 => {
  if (!findBody(id)) return deepPlace(id)!.pos
  const g = eclipticToGalactic(world.get(id).au)
  return [g[0] / PC_AU, g[1] / PC_AU, g[2] / PC_AU]
}
export function spotDistance(from: string, to: string): number {
  if (findBody(from) && findBody(to)) return world.distanceKm(from, to)
  const a = spotPos(from), b = spotPos(to)
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * PC_KM
}

/** Segundos de viaje, o nulo si la expansión del universo impide llegar. */
export function travelSeconds(km: number, kms: number): number | null {
  const pc = km / PC_KM
  if (pc <= EXPANDING_PC) return km / kms
  const gyr = arrival(pc / 1e6, kms / LIGHT_KM_S)
  return gyr === null ? null : gyr * 1e9 * YEAR
}
/** Tiempo que marcaría un reloj a bordo. */
export function shipSeconds(seconds: number, kms: number): number | null {
  const b = kms / LIGHT_KM_S
  return b >= 1 ? null : seconds * Math.sqrt(1 - b * b)
}

export interface Transfer { days: number; /** Días hasta la próxima ventana, si los dos giran alrededor del Sol. */ wait?: number; /** Radios de las dos órbitas, en UA. */ from: number; to: number; /** Alrededor de qué se vuela. */ around: 'sun' | 'planet' }
const TAU = 2 * Math.PI, turn = (x: number): number => ((x % TAU) + TAU) % TAU
/** Órbita de transferencia de Hohmann entre dos órbitas circulares alrededor del Sol. Radios en UA, longitudes en radianes. */
export function hohmann(r1: number, r2: number, lon1: number, lon2: number): Transfer {
  const days = 0.5 * ((r1 + r2) / 2) ** 1.5 * 365.25, n1 = TAU / (r1 ** 1.5 * 365.25), n2 = TAU / (r2 ** 1.5 * 365.25)
  // El destino debe estar a este ángulo por delante al salir, para que ambos coincidan al llegar.
  const lead = Math.PI - n2 * days, rate = n2 - n1, gap = turn(rate < 0 ? lon2 - lon1 - lead : lead - (lon2 - lon1))
  return { days, wait: gap / Math.abs(rate), from: r1, to: r2, around: 'sun' }
}
const orbiter = (id: string): boolean => { const b = findBody(id); return !!b && (!b.parent || b.parent === 'sun') && b.kind !== 'probe' && b.yearDays !== undefined && (b.ecc ?? 1) < 0.3 }
const lon = (id: string): number => { const p = world.get(id).au; return Math.atan2(p[1], p[0]) }
/** Ruta real con el mínimo combustible; solo entre mundos que giran alrededor del Sol, o entre un planeta y su luna. */
export function transferOf(from: string, to: string): Transfer | null {
  const a = findBody(from), b = findBody(to)
  if (!a || !b || from === to) return null
  const radius = (days: number): number => (days / 365.256) ** (2 / 3)
  if (orbiter(from) && orbiter(to)) return hohmann(radius(a.yearDays!), radius(b.yearDays!), lon(from), lon(to))
  const planet = b.parent === from ? a : a.parent === to ? b : null
  const moon = planet === a ? b : a
  if (!planet || moon.kind !== 'moon' || !planet.massKg) return null
  // Desde una órbita a 300 km del suelo.
  const low = planet.radiusKm + 300, high = world.distanceKm(from, to), half = (low + high) / 2
  const days = (Math.PI * Math.sqrt(half ** 3 / (6.6743e-20 * planet.massKg))) / DAY
  return { days, from: (planet === a ? low : high) / AU_KM, to: (planet === a ? high : low) / AU_KM, around: 'planet' }
}

export interface Plan { from: string; to: string; speed: SpeedId; km: number; /** Nulo: no se llegaría nunca. */ seconds: number | null; ship: number | null; light: number | null }
export function planTrip(from: string, to: string, speed: SpeedId): Plan {
  const km = spotDistance(from, to), { kms } = speedOf(speed), seconds = travelSeconds(km, kms)
  return { from, to, speed, km, seconds, ship: seconds === null ? null : shipSeconds(seconds, kms), light: travelSeconds(km, LIGHT_KM_S) }
}
