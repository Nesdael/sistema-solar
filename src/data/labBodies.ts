/** Piezas comunes del laboratorio: tipos, cuerpos reales y formato de sus datos. */
import { AU_KM, type Vec3 } from '@/astronomy/constants'
import { EARTH_SUN, KMS, recenter, starLum, starRadius, starTemp, SUN_KG, type Mass } from '@/astronomy/gravity'
import { moonGeocentric } from '@/astronomy/moon'
import { planetPosition, type PlanetId } from '@/astronomy/planets'
import { getBody } from '@/data'
import type { L } from './types'

export type Look = 'star' | 'hole' | 'rock' | 'gas' | 'comet' | 'asteroid'
/** Cuerpo del laboratorio: lo que necesita el motor y lo que se dibuja. */
export interface LabBody extends Mass {
  name: L
  look: Look
  color: string
  /** Mapa real, si lo tiene. */
  map?: string
  /** Horas por vuelta (negativo: al revés) e inclinación del eje, en grados. */
  spin: number
  tilt: number
  /** Solo las estrellas: luminosidad en soles y temperatura en K. */
  lum: number
  temp: number
  /** Cambios que se ven en el propio mundo. */
  world?: World
}
/** Aspecto de un mundo visto de cerca. */
export interface World {
  /** Bordes del anillo, en radios del planeta. */
  ring?: readonly [number, number]
  /** Nivel del mar sobre el relieve real, en km. */
  sea?: number
  /** Forma del mar con otra rotación: cuánto sube del ecuador al polo y desplazamiento, en km. */
  still?: readonly [number, number]
  /** Altura de la atmósfera, comparada con la real. */
  air?: number
  /** Colorea la luz que recibe cada latitud. */
  heat?: boolean
  /** Mundo inventado: todo su aspecto se genera. */
  made?: { gas: boolean; sea: number; seaColor: string; seed: number; /** Cuánto hielo: 0, nada; 1, entero. */ ice: number }
}
export interface Param { name: L; min: number; max: number; step: number; value: number; unit: L; /** Barra logarítmica. */ log?: boolean }
export interface Fact { label: L; value: L; /** Aviso. */ hot?: boolean }
export interface Scenario {
  id: string
  name: L
  /** Qué ocurre y por qué. */
  text: L
  params?: readonly Param[]
  build: (v: readonly number[]) => LabBody[]
  /** Cambio que llega a los tantos días: antes se ve todo como es. */
  event?: { at: number; name: L; apply: (b: LabBody[]) => LabBody[] }
  /** Lo que la cámara mira, a qué distancia (UA), días por segundo y días de estela. */
  focus: string
  dist: number
  rate: number
  trail: number
  /** Datos calculados con el estado de cada momento. */
  facts: (b: readonly LabBody[], v: readonly number[]) => Fact[]
  /** Qué no tiene en cuenta. */
  limits: L
}

/** Fecha de las posiciones de partida: 1 de enero de 2026. */
const START = 2461041.5
export const same = (s: string): L => [s, s]
export const n2 = (v: number, d = 2): L => {
  const s = Math.abs(v) >= 1000 ? Math.round(v).toString().replace(/\B(?=(\d{3})+$)/g, ' ') : String(+v.toPrecision(d + 1))
  return [s.replace('.', ','), s.replace(/ /g, ',')]
}
/** Singular de las unidades que lo tienen: «1 sol», no «1 soles». */
const ONE: Record<string, string> = { soles: 'sol', suns: 'sun', días: 'día', days: 'day', años: 'año', years: 'year', veces: 'vez', times: 'time' }
const some = (n: string, u: string): string => `${n} ${n === '1' ? (ONE[u] ?? u) : u}`
export const unit = (v: L, u: L | string): L => [some(v[0], typeof u === 'string' ? u : u[0]), some(v[1], typeof u === 'string' ? u : u[1])]
export const AU: L = ['UA', 'AU'], DAYS: L = ['días', 'days'], YEARS: L = ['años', 'years'], SUNS: L = ['soles', 'suns']
export const gap = (a: Mass, b: Mass): number => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2])
export const speed = (a: Mass): number => Math.hypot(...a.v) * KMS
export const time = (days: number): L => (!Number.isFinite(days) ? ['No vuelve', 'Never returns'] : days < 3 ? unit(n2(days * 24), 'h') : days < 800 ? unit(n2(days), DAYS) : unit(n2(days / 365.25), YEARS))

/** Cuerpo real, con los datos de la aplicación. */
export function real(id: string, p: Vec3 = [0, 0, 0], v: Vec3 = [0, 0, 0]): LabBody {
  const b = getBody(id), sun = id === 'sun'
  return { id, m: sun ? 1 : (b.massKg ?? 0) / SUN_KG, r: b.radiusKm, p, v, name: b.name, look: sun ? 'star' : ['jupiter', 'saturn', 'uranus', 'neptune'].includes(id) ? 'gas' : 'rock', color: b.color, map: id === 'venus' ? 'venus_atmosphere' : id, spin: b.rotationH ?? 24, tilt: b.tilt ?? 0, lum: sun ? 1 : 0, temp: sun ? 5772 : 0 }
}
export function star(id: string, name: L, m: number, p: Vec3 = [0, 0, 0], v: Vec3 = [0, 0, 0]): LabBody {
  const lum = starLum(m), r = starRadius(m)
  return { id, m, r: r * 695700, p, v, name, look: 'star', color: '#ffd9a0', spin: 600, tilt: 0, lum, temp: starTemp(lum, r) }
}
const slope = (f: (t: number) => Vec3): Vec3 => { const h = 0.02, a = f(START - h), b = f(START + h); return [0, 1, 2].map((i) => (b[i]! - a[i]!) / (2 * h)) as Vec3 }
const planet = (id: PlanetId): LabBody => real(id, planetPosition(id, START), slope((t) => planetPosition(id, t)))
export const sum = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const INNER = ['mercury', 'venus', 'earth', 'mars'] as const, OUTER = ['jupiter', 'saturn', 'uranus', 'neptune'] as const
/** El sistema solar, con la Luna si se pide. */
export function solar(ids: readonly PlanetId[] = [...INNER, ...OUTER], withMoon = false): LabBody[] {
  const all = [real('sun'), ...ids.map(planet)], e = all.find((b) => b.id === 'earth')
  if (withMoon && e) {
    // Las tablas dan el centro de la pareja Tierra-Luna.
    const geo = (t: number): Vec3 => moonGeocentric(t), moon = real('moon'), d = geo(START), w = slope(geo), k = moon.m / (e.m + moon.m)
    moon.p = sum(e.p, d, 1 - k); moon.v = sum(e.v, w, 1 - k)
    e.p = sum(e.p, d, -k); e.v = sum(e.v, w, -k)
    all.push(moon)
  }
  recenter(all)
  return all
}
export const get = (b: readonly LabBody[], id: string): LabBody | undefined => b.find((x) => x.id === id)
/** Marea que levanta `b` en la Tierra a `d` UA, comparada con la media de la Luna de hoy. */
export const tide = (b: Mass, d: number): number => (b.m / (EARTH_SUN * 0.0123)) * (384400 / (d * AU_KM)) ** 3
