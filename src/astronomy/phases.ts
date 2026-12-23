/** Fases de la Luna a partir de las posiciones de la Luna y la Tierra. */
import { DEG } from './constants'
import { moonGeocentric } from './moon'
import { planetPosition } from './planets'

export const SYNODIC = 29.530589
export type PhaseName = 'new' | 'waxingCrescent' | 'firstQuarter' | 'waxingGibbous' | 'full' | 'waningGibbous' | 'lastQuarter' | 'waningCrescent'
export interface MoonPhase {
  /** Longitud de la Luna respecto al Sol, de 0 (nueva) a 360. */
  angle: number
  /** Fracción iluminada del disco, de 0 a 1. */
  lit: number
  /** Días desde la luna nueva, a ritmo medio. */
  age: number
  name: PhaseName
}
const NAMES: PhaseName[] = ['new', 'waxingCrescent', 'firstQuarter', 'waxingGibbous', 'full', 'waningGibbous', 'lastQuarter', 'waningCrescent']

function elongation(jd: number): { angle: number; lit: number } {
  const m = moonGeocentric(jd), e = planetPosition('earth', jd)
  const angle = (Math.atan2(m[1], m[0]) - Math.atan2(-e[1], -e[0])) / DEG
  // Ángulo en la Luna entre el Sol y la Tierra.
  const s = [-e[0] - m[0], -e[1] - m[1], -e[2] - m[2]] as const
  const c = -(s[0] * m[0] + s[1] * m[1] + s[2] * m[2]) / (Math.hypot(...s) * Math.hypot(...m))
  return { angle: ((angle % 360) + 360) % 360, lit: (1 + c) / 2 }
}

export function moonPhase(jd: number): MoonPhase {
  const { angle, lit } = elongation(jd)
  // Las cuatro fases principales son un instante: se les da un margen de medio día a cada lado.
  const near = Math.round(angle / 90), exact = Math.abs(angle - near * 90) < 180 / SYNODIC
  return { angle, lit, age: (angle / 360) * SYNODIC, name: exact ? NAMES[(near * 2) % 8]! : NAMES[Math.floor(angle / 90) * 2 + 1]! }
}

/** Próximas `count` fases principales después de `jd`. */
export function nextPhases(jd: number, count = 4): { name: PhaseName; jd: number }[] {
  const out: { name: PhaseName; jd: number }[] = [], { angle } = elongation(jd)
  for (let k = Math.floor(angle / 90) + 1; out.length < count; k++) {
    let t = jd + ((k * 90 - angle) / 360) * SYNODIC
    for (let i = 0; i < 6; i++) t -= (((((elongation(t).angle - k * 90 + 180) % 360) + 360) % 360) - 180) / 360 * SYNODIC
    if (t > jd + 1e-3) out.push({ name: NAMES[((k % 4) * 2) % 8]!, jd: t })
  }
  return out
}
