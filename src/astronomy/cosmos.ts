/**
 * Marcos de referencia, distancias y cosmología más allá del sistema solar. Cálculo puro.
 *
 * Cada marco guarda sus posiciones en su propia unidad y respecto a su propio centro. Para comparar
 * dos lugares se sube solo hasta el marco común: así, lo que está cerca no pierde precisión.
 * Todos comparten ejes galácticos: X hacia el centro de la galaxia, Y según su giro, Z hacia su polo norte.
 */
import { AU_KM, DEG, type Vec3 } from './constants'

export const PC_KM = 3.0856775814913673e13
export const PC_AU = PC_KM / AU_KM
export const LY_PC = 0.30660139378555057
/** Distancia del Sol al centro de la galaxia (GRAVITY 2019) y su altura sobre el plano (Bennett y Bovy 2019). */
export const SUN_GC: Vec3 = [-8178, 0, 20.8]

export type FrameId = 'solar' | 'stars' | 'galaxy' | 'universe'
interface Frame { parent: FrameId | null; /** Pársecs por unidad. */ unit: number; /** Centro en el marco superior, en las unidades de ese marco. */ origin: Vec3 }
export const FRAMES: Record<FrameId, Frame> = {
  /** UA desde el Sol. */
  solar: { parent: 'stars', unit: 1 / PC_AU, origin: [0, 0, 0] },
  /** Pársecs desde el Sol. */
  stars: { parent: 'galaxy', unit: 1, origin: [SUN_GC[0] / 1000, SUN_GC[1] / 1000, SUN_GC[2] / 1000] },
  /** Kilopársecs desde el centro de la Vía Láctea. */
  galaxy: { parent: 'universe', unit: 1000, origin: [-SUN_GC[0] / 1e6, 0, -SUN_GC[2] / 1e6] },
  /** Megapársecs comóviles desde el Sol. */
  universe: { parent: null, unit: 1e6, origin: [0, 0, 0] },
}
const chain = (f: FrameId): FrameId[] => { const out: FrameId[] = []; for (let x: FrameId | null = f; x; x = FRAMES[x].parent) out.push(x); return out }
const up = (p: Vec3, f: FrameId): Vec3 => { const { unit, origin, parent } = FRAMES[f], k = unit / FRAMES[parent!].unit; return [origin[0] + p[0] * k, origin[1] + p[1] * k, origin[2] + p[2] * k] }
const down = (p: Vec3, f: FrameId): Vec3 => { const { unit, origin, parent } = FRAMES[f], k = FRAMES[parent!].unit / unit; return [(p[0] - origin[0]) * k, (p[1] - origin[1]) * k, (p[2] - origin[2]) * k] }
/** Pasa una posición de un marco a otro por el camino más corto. */
export function convert(p: Vec3, from: FrameId, to: FrameId): Vec3 {
  if (from === to) return p
  const a = chain(from), b = chain(to), top = a.find((x) => b.includes(x))!
  let q = p
  for (const f of a) { if (f === top) break; q = up(q, f) }
  for (const f of b.slice(0, b.indexOf(top)).reverse()) q = down(q, f)
  return q
}

/** Dirección galáctica (l, b en grados) → vector unitario. */
export const galacticDir = (l: number, b: number): Vec3 => [Math.cos(b * DEG) * Math.cos(l * DEG), Math.cos(b * DEG) * Math.sin(l * DEG), Math.sin(b * DEG)]
const EQ_GAL: readonly Vec3[] = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.44482963, 0.7469822445], [-0.867666149, -0.1980763734, 0.4559837762]]
/** Ascensión recta y declinación J2000 en grados → vector unitario galáctico. */
export function equatorialDir(ra: number, dec: number): Vec3 {
  const v = galacticDir(ra, dec)
  return EQ_GAL.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as unknown as Vec3
}
const EPS = 23.4392911 * DEG
/** Eclíptica J2000 → galáctica. */
export function eclipticToGalactic(v: Vec3): Vec3 {
  const c = Math.cos(EPS), s = Math.sin(EPS), q: Vec3 = [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]
  return EQ_GAL.map((r) => r[0] * q[0] + r[1] * q[1] + r[2] * q[2]) as unknown as Vec3
}

export const LEVELS = ['surface', 'orbit', 'moon', 'inner', 'outer', 'kuiper', 'heliosphere', 'oort', 'stars', 'arm', 'galaxy', 'local', 'virgo', 'laniakea', 'web', 'universe'] as const
export type Level = (typeof LEVELS)[number]
/** Distancia de la cámara, en pársecs, hasta la que se considera que se está en cada nivel fuera de la Tierra. */
const LIMITS: readonly [Level, number][] = [['inner', 14 / PC_AU], ['outer', 110 / PC_AU], ['kuiper', 260 / PC_AU], ['heliosphere', 1500 / PC_AU], ['oort', 1.6], ['stars', 260], ['arm', 9000], ['galaxy', 220e3], ['local', 6e6], ['virgo', 70e6], ['laniakea', 280e6], ['web', 6e9]]
export const levelAt = (pc: number): Level => LIMITS.find(([, max]) => pc < max)?.[0] ?? 'universe'
/** Encuadre de cada nivel profundo, en pársecs. */
export const LEVEL_PC: Partial<Record<Level, number>> = { stars: 16, arm: 5600, galaxy: 46e3, local: 1.15e6, virgo: 30e6, laniakea: 190e6, web: 900e6, universe: 36e9 }

/** Unidades de la escala, de menor a mayor. `pc`: cuántos pársecs vale cada una. */
export type Unit = 'm' | 'km' | 'AU' | 'ly' | 'pc' | 'kpc' | 'Mpc' | 'Gpc'
export const UNIT_PC: Record<Unit, number> = { m: 1 / (PC_KM * 1000), km: 1 / PC_KM, AU: 1 / PC_AU, ly: LY_PC, pc: 1, kpc: 1e3, Mpc: 1e6, Gpc: 1e9 }
/** Unidad en la que un tamaño se lee bien. */
export function unitFor(pc: number): Unit {
  const k = pc * PC_KM
  if (k < 1) return 'm'
  if (k < 0.1 * AU_KM) return 'km'
  if (k < 20000 * AU_KM) return 'AU'
  if (pc < 1000) return 'ly'
  if (pc < 1e6) return 'kpc'
  return pc < 1e9 ? 'Mpc' : 'Gpc'
}
/** Mayor longitud redonda (1, 2 o 5 por una potencia de diez) que cabe en `max` pársecs. */
export function roundLength(max: number): { value: number; unit: Unit; pc: number } {
  const unit = unitFor(max), x = max / UNIT_PC[unit], p = 10 ** Math.floor(Math.log10(x)), value = (x / p >= 5 ? 5 : x / p >= 2 ? 2 : 1) * p
  return { value, unit, pc: value * UNIT_PC[unit] }
}

/* Universo plano con los parámetros de Planck 2018. */
export const H0 = 67.4
const OM = 0.315, OR = 9.2e-5, C = 299792.458
const E = (z: number): number => Math.sqrt(OR * (1 + z) ** 4 + OM * (1 + z) ** 3 + 1 - OM - OR)
/** Distancia comóvil en Mpc hasta un corrimiento al rojo. */
export function comoving(z: number): number {
  // Con u = ln(1 + z) los pasos sirven igual para z = 0,1 que para z = 1090.
  const n = 600, h = Math.log1p(z) / n
  let s = 0
  for (let i = 0; i < n; i++) { const x = Math.exp((i + 0.5) * h); s += x / E(x - 1) }
  return (C / H0) * s * h
}
/** Tiempo que ha viajado la luz, en miles de millones de años. */
export function lookback(z: number): number {
  const n = 600, h = Math.log1p(z) / n
  let s = 0
  for (let i = 0; i < n; i++) s += 1 / E(Math.exp((i + 0.5) * h) - 1)
  return (977.792 / H0) * s * h
}
/** Corrimiento al rojo de una distancia comóvil en Mpc. */
export function redshiftAt(mpc: number): number {
  let a = 0, b = Math.log1p(2e4)
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (comoving(Math.expm1(m)) < mpc) a = m; else b = m }
  return Math.expm1((a + b) / 2)
}
/** Edad del universo cuando se emitió la luz que hoy llega con un corrimiento al rojo, en miles de millones de años. */
export function ageAt(z: number): number {
  // Con u = ln a, hasta un factor de escala de una milmillonésima.
  const n = 3000, top = -Math.log1p(z), low = -20.7, h = (top - low) / n
  let s = 0
  for (let i = 0; i < n; i++) s += 1 / E(Math.exp(-(low + (i + 0.5) * h)) - 1)
  return (977.792 / H0) * s * h
}
/** Edad actual. */
export const AGE = ageAt(0)
/** Tamaño del universo respecto al actual a una edad dada; vale también para el futuro. */
export function scaleAt(gyr: number): number {
  let a = -9, b = 5
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (ageAt(Math.expm1(-m)) < gyr) a = m; else b = m }
  return Math.exp((a + b) / 2)
}
/** Ritmo de expansión, en km/s por megapársec. */
export const hubble = (z: number): number => H0 * E(z)
/** Horizonte de sucesos: lo que emita hoy una galaxia más lejana nunca nos llegará. En Mpc. */
export function eventHorizon(): number {
  const n = 4000, h = 12 / n
  let s = 0
  for (let i = 0; i < n; i++) { const x = Math.exp((i + 0.5) * h); s += 1 / (x * E(1 / x - 1)) }
  return (C / H0) * s * h
}
/**
 * Años (en miles de millones) que se tarda en llegar a algo que hoy está a `mpc`, saliendo ahora a `beta` veces la luz.
 * Nulo si la expansión se lo lleva antes: es el horizonte de sucesos visto desde una nave.
 */
export function arrival(mpc: number, beta: number): number | null {
  const n = 4000, h = 12 / n
  let done = 0, t = 0
  for (let i = 0; i < n; i++) {
    const a = Math.exp((i + 0.5) * h), e = E(1 / a - 1), step = ((C * beta) / H0) * (h / (a * e)), dt = (977.792 / H0) * (h / e)
    if (done + step >= mpc) return t + dt * ((mpc - done) / step)
    done += step
    t += dt
  }
  return null
}
/** Cuánto han crecido los grumos de materia respecto a hoy (crecimiento lineal), para un corrimiento al rojo. */
export function growth(z: number): number {
  const f = (z: number): number => {
    const n = 800, top = 1 / (1 + z), h = top / n
    let s = 0
    for (let i = 0; i < n; i++) { const a = (i + 0.5) * h; s += 1 / (a * E(1 / a - 1)) ** 3 }
    return E(z) * s * h
  }
  return f(z) / f(0)
}
/** Radio del universo observable, en Mpc comóviles, y el del fondo cósmico de microondas. */
export const HORIZON_MPC = 14250
export const CMB_MPC = 13870
