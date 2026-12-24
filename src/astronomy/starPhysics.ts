/** Física sencilla de estrellas y de sus planetas. Cálculo puro. */
import { AU_KM } from './constants'
import { PC_KM } from './cosmos'

export const SUN_KM = 695700
export const EARTH_KM = 6371
export const SUN_TEMP = 5772
export const RSUN_PC = SUN_KM / PC_KM
export const AU_PC = AU_KM / PC_KM

/** Temperatura a partir del índice de color B−V (Ballesteros 2012). */
export const temperatureOf = (bv: number): number => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62))
/** Corrección bolométrica (Flower 1996, con los coeficientes de Torres 2010). */
export function bolometric(T: number): number {
  const x = Math.log10(T)
  const c = x < 3.7 ? [-19053.7291496456, 15514.4866764412, -4212.78819301717, 381.476328422343] : x < 3.9 ? [-37051.0203809015, 38567.2629965804, -15065.1486316025, 2617.24637119416, -170.623810323864] : [-118115.450538963, 137145.973583929, -63623.3812100225, 14741.2923562646, -1705.87278406872, 78.873172180499]
  return c.reduce((s, k, i) => s + k * x ** i, 0)
}
/** Luminosidad solar total de una estrella con esa magnitud visual absoluta y temperatura. */
export const luminosityOf = (abs: number, T: number): number => 10 ** ((4.74 - (abs + bolometric(Math.min(40000, Math.max(3000, T))))) / 2.5)
/** Radio, en radios solares, por la ley de Stefan-Boltzmann. */
export const radiusOf = (L: number, T: number): number => Math.sqrt(L) * (SUN_TEMP / T) ** 2

/** Color aproximado de un cuerpo negro, de 0 a 1. */
export function blackbody(K: number): [number, number, number] {
  const T = Math.min(400, Math.max(8, K / 100)), c = (v: number): number => Math.min(1, Math.max(0, v))
  return [T <= 66 ? 1 : c(1.2929 * (T - 60) ** -0.1332), T <= 66 ? c(0.39 * Math.log(T) - 0.6318) : c(1.1299 * (T - 60) ** -0.0755), T >= 66 ? 1 : T <= 19 ? 0 : c(0.5432 * Math.log(T - 10) - 1.1963)]
}

/**
 * Zona habitable de Kopparapu et al. (2013), en UA: límites conservadores, de efecto invernadero desbocado
 * a efecto invernadero máximo. Válida entre 2600 y 7200 K.
 */
export function habitableZone(L: number, T: number): [inner: number, outer: number] | null {
  if (T < 2500 || T > 7300 || !(L > 0)) return null
  const t = T - 5780, s = (a: number, b: number, c: number, d: number, e: number): number => a + b * t + c * t ** 2 + d * t ** 3 + e * t ** 4
  return [Math.sqrt(L / s(1.0512, 1.3242e-4, 1.5418e-8, -7.9895e-12, -1.8328e-15)), Math.sqrt(L / s(0.3438, 5.8942e-5, 1.6558e-9, -3.0045e-12, -5.2983e-16))]
}
/** Semieje mayor en UA, por la tercera ley de Kepler. */
export const axisOf = (days: number, mass: number): number => Math.cbrt(mass * (days / 365.25) ** 2)
/** Temperatura de equilibrio con un albedo de 0,3, en kelvin. */
export const equilibrium = (L: number, au: number): number => 278.5 * 0.7 ** 0.25 * L ** 0.25 / Math.sqrt(au)
/** Radio aproximado en radios terrestres a partir de la masa (Chen y Kipping 2017). */
export const radiusFromMass = (m: number): number => (m < 2.04 ? 1.008 * m ** 0.279 : m < 132 ? 0.808 * m ** 0.589 : 17.74 * m ** -0.044)

export type WorldKind = 'rocky' | 'superearth' | 'neptune' | 'giant' | 'hot' | 'lava' | 'frozen'
/** Clase por tamaño y temperatura. Es una simplificación: del interior de casi todos no se sabe nada. */
export function worldKind(radius: number, temp: number | null): WorldKind {
  if (radius >= 6) return temp !== null && temp > 1000 ? 'hot' : 'giant'
  if (radius >= 1.9) return 'neptune'
  if (temp !== null && temp > 1300) return 'lava'
  if (temp !== null && temp < 190) return 'frozen'
  return radius > 1.25 ? 'superearth' : 'rocky'
}
/** Plazo en el que la estrella frena el giro de un planeta: por debajo de ~0,5 UA·M^(1/3) suele acabar mostrando siempre la misma cara. */
export const likelyLocked = (au: number, mass: number): boolean => au < 0.45 * Math.cbrt(mass)

export type StarClass = 'brown' | 'red' | 'main' | 'redgiant' | 'bluegiant' | 'super' | 'hyper' | 'wolfrayet' | 'white' | 'neutron' | 'pulsar' | 'magnetar' | 'proto'
/** Clase a partir del tipo espectral y del radio. */
export function starClass(sp: string | null | undefined, T: number, R: number): StarClass {
  const s = sp ?? ''
  if (/^W[NCO]/.test(s)) return 'wolfrayet'
  if (/^D[ABCOQZ]/.test(s)) return 'white'
  if (/^[LTY]\d/.test(s)) return 'brown'
  if (/Ia-0|0-Ia|Ia\+/.test(s)) return 'hyper'
  if (/I[ab]|I-II|\bI\b|\dI$|\dI[ab]/.test(s) || R > 100) return 'super'
  if (/II|\dIII/.test(s) || R > (T > 9000 ? 9 : 6)) return T > 9000 ? 'bluegiant' : 'redgiant'
  return T < 4000 && R < 0.75 ? 'red' : 'main'
}

/** Subclase contada desde O0 y temperatura de enana, gigante y supergigante (Pecaut y Mamajek 2013; Cox 2000). */
const SCALE: readonly (readonly [number, number, number, number])[] = [
  [3, 44900, 42900, 42200], [5, 41400, 39500, 38500], [9, 33300, 31800, 30500], [10, 31400, 29000, 26000], [12, 20600, 20000, 18500], [15, 15700, 15000, 13600], [18, 12500, 12000, 11200], [20, 9700, 9600, 9700], [25, 8080, 8100, 8500], [30, 7220, 7150, 7700], [35, 6550, 6500, 6600], [40, 5930, 5800, 5550], [45, 5660, 5050, 4850], [50, 5270, 4750, 4420], [55, 4440, 3950, 3850], [60, 3850, 3850, 3650], [62, 3560, 3700, 3500], [65, 3060, 3400, 3300], [68, 2570, 3100, 3000], [70, 2270, 2270, 2270], [75, 1550, 1550, 1550], [80, 1250, 1250, 1250], [85, 1000, 1000, 1000], [90, 450, 450, 450],
]
/** Temperatura típica de un tipo espectral, o nulo si no se entiende. */
export function temperatureOfType(sp: string | null | undefined): number | null {
  const s = sp ?? '', m = /([OBAFGKMLTY])\s*(\d(?:\.\d)?)?/.exec(s)
  if (!m || /^D[A-Z]|^W/.test(s)) return null
  const x = 'OBAFGKMLTY'.indexOf(m[1]!) * 10 + (m[2] ? +m[2] : 5), k = /I[ab]|\bI\b|\dI$/.test(s) ? 3 : /III|\bII\b|\dII/.test(s) ? 2 : 1
  let i = SCALE.findIndex((r) => r[0] >= x)
  if (i < 0) i = SCALE.length - 1
  if (i === 0) return SCALE[0]![k]
  const a = SCALE[i - 1]!, b = SCALE[i]!, t = Math.min(1, (x - a[0]) / (b[0] - a[0]))
  return Math.round(a[k] + (b[k] - a[k]) * t)
}
