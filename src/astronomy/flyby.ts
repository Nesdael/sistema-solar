/** Paso de Apofis junto a la Tierra en 2029: vectores geocéntricos de JPL Horizons, interpolados. */
import type { Vec3 } from './constants'
import raw from './data/apophis-2029.json'

/** Fecha juliana, posición (UA) y velocidad (UA/día) respecto al centro de la Tierra. */
const ROWS = raw as unknown as readonly (readonly [number, number, number, number, number, number, number])[]
const FIRST = ROWS[0]![0], LAST = ROWS.at(-1)![0]
/** Días en los que se pasa gradualmente de la órbita solar a la tabla. */
const BLEND = 6

/** Posición de Apofis respecto a la Tierra; `null` fuera de los meses de marzo a mayo de 2029. */
export function apophisFromEarth(jd: number): Vec3 | null {
  if (!(jd >= FIRST && jd <= LAST)) return null
  let lo = 0, hi = ROWS.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (ROWS[mid]![0] <= jd) lo = mid
    else hi = mid
  }
  const a = ROWS[lo]!, b = ROWS[hi]!, h = b[0] - a[0], t = (jd - a[0]) / h, t2 = t * t, t3 = t2 * t
  const at = (k: 1 | 2 | 3): number => (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * a[k + 3]! + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * b[k + 3]!
  return [at(1), at(2), at(3)]
}

/** Peso de la tabla frente a la órbita solar: 1 durante el paso y 0 en los extremos. */
export function flybyWeight(jd: number): number {
  const t = Math.max(0, Math.min(1, Math.min(jd - FIRST, LAST - jd) / BLEND))
  return t * t * (3 - 2 * t)
}
