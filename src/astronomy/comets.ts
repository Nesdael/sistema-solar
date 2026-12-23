/**
 * Actividad y brillo de los cometas. El brillo sigue las leyes empíricas con las que se ajustan las
 * observaciones, m = H + 5·log Δ + K·log r, y puede fallar en una magnitud o más.
 */
import type { Vec3 } from './constants'
import { relativePosition, smallBodyElements } from './ephemeris'

export interface CometModel {
  /** Ley de brillo por tramos: días desde el perihelio en los que empieza cada uno, H y K. */
  light: readonly (readonly [from: number, h: number, k: number])[]
  /** Días que tarda la actividad en responder al calor del Sol. */
  lag?: number
  /** Distancia al Sol (UA) a partir de la cual sus hielos apenas subliman: 2,8 para el agua, más para el CO y el CO₂. */
  ices: number
  /** Cuánto gas y polvo suelta frente a un cometa brillante; 0 si nunca se le vio coma. */
  strength: number
  /** Longitud de la cola en su mejor momento, en UA. Orden de magnitud. */
  tailAu: number
  /** Se le observó además una cola recta de sodio. */
  sodium?: true
}

const START = -Infinity
export const COMET_MODELS: Record<string, CometModel> = {
  // Halley: ajuste propio al máximo de magnitud 2,1 de 1986. El resto, Seiichi Yoshida (aerith.net).
  halley: { light: [[START, 3.8, 8]], ices: 2.808, strength: 1, tailAu: 0.25 },
  encke: { light: [[START, 9.8, 25], [-45, 10.3, 7], [20, 12.3, 15.7]], ices: 2.808, strength: 0.4, tailAu: 0.05 },
  churyumov: { light: [[START, 9.5, 14]], lag: 40, ices: 2.808, strength: 0.35, tailAu: 0.05 },
  halebopp: { light: [[START, -2, 10], [-215, -0.3, 7.5], [-35, -0.7, 16.9], [0, -1, 7.9]], ices: 8, strength: 1.35, tailAu: 0.6, sodium: true },
  neowise: { light: [[START, 7, 12], [0, 6, 10], [68, 5, 15], [95, 9, 15]], ices: 2.808, strength: 1.1, tailAu: 0.3, sodium: true },
  borisov: { light: [[START, 10.5, 10]], ices: 5, strength: 0.4, tailAu: 0.03 },
  atlas: { light: [[START, 5.5, 15], [15, 6, 10]], lag: 5, ices: 5, strength: 0.55, tailAu: 0.04 },
  // ʻOumuamua solo reflejaba la luz del Sol: H medida y la ley de un cuerpo sin coma.
  oumuamua: { light: [[START, 22.08, 5]], ices: 2.808, strength: 0, tailAu: 0 },
}

const WATER = 2.808
/** Ley de Marsden, Sekanina y Yeomans (1973): `x` es la distancia al Sol medida en la que frena la sublimación. */
const evaporation = (x: number): number => x ** -2.15 * (1 + x ** 5.093) ** -4.6142
/** Sublimación del hielo de agua, relativa a la que hay a 1 UA. */
export const sublimation = (r: number): number => evaporation(r / WATER) / evaporation(1 / WATER)

/** Actividad visible, de 0 (dormido) a algo más de 1 (cerca del Sol). La escala es logarítmica, como la percibe el ojo. */
export function activity(id: string, r: number): number {
  const m = COMET_MODELS[id]
  return m && m.strength > 0 ? Math.max(0, Math.min(1.25, 0.8 + 0.36 * Math.log10(evaporation(r / m.ices) / evaporation(1 / WATER)))) : 0
}

/** Fecha del perihelio de la vuelta en curso. */
export function perihelionJd(id: string, jd: number): number {
  let t = jd
  // Lejos del Sol rigen otros elementos que en el perihelio: se repite con los suyos.
  for (let k = 0; k < 2; k++) {
    const el = smallBodyElements(id, t)!
    t = el.epoch - (el.e < 1 ? ((((el.M + 180) % 360) + 360) % 360) - 180 : el.M) / el.n
  }
  return t
}

const far = (a: Vec3, b?: Vec3): number => Math.hypot(a[0] - (b?.[0] ?? 0), a[1] - (b?.[1] ?? 0), a[2] - (b?.[2] ?? 0))

/** Magnitud total aproximada vista desde la Tierra: cuanto menor, más brillante. */
export function magnitude(id: string, jd: number): number {
  const m = COMET_MODELS[id]!, p = relativePosition(id, jd)!, delta = far(p, relativePosition('earth', jd)!)
  const r = m.lag ? far(relativePosition(id, jd - m.lag)!) : far(p), day = jd - perihelionJd(id, jd)
  const law = (i: number): number => m.light[i]![1] + m.light[i]![2] * Math.log10(r)
  const i = m.light.findLastIndex((x) => day >= x[0])
  // Los tramos se ajustaron por separado: se enlazan en un mes para que no haya escalones.
  const next = m.light[i + 1], prev = i > 0 ? m.light[i]![0] : START
  let v = law(i)
  if (next && next[0] - day < 15) v += (law(i + 1) - v) * (0.5 - (next[0] - day) / 30)
  else if (day - prev < 15) v += (law(i - 1) - v) * (0.5 - (day - prev) / 30)
  return v + 5 * Math.log10(delta)
}

/** Con qué se vería en un cielo oscuro. */
export type Seen = 'eye' | 'binoculars' | 'telescope' | 'large' | 'none'
export const seenWith = (mag: number): Seen => (mag < 6 ? 'eye' : mag < 10 ? 'binoculars' : mag < 15 ? 'telescope' : mag < 23 ? 'large' : 'none')

/** Movimiento alrededor del Sol: velocidad (UA/día) y velocidad angular (rad/día), que es la que curva la cola de polvo. */
export function motion(id: string, jd: number): { v: Vec3; omega: number } {
  const p = relativePosition(id, jd)!, a = relativePosition(id, jd - 0.05)!, b = relativePosition(id, jd + 0.05)!
  const v: Vec3 = [(b[0] - a[0]) * 10, (b[1] - a[1]) * 10, (b[2] - a[2]) * 10]
  const r2 = p[0] ** 2 + p[1] ** 2 + p[2] ** 2
  return { v, omega: Math.hypot(p[1] * v[2] - p[2] * v[1], p[2] * v[0] - p[0] * v[2], p[0] * v[1] - p[1] * v[0]) / r2 }
}
