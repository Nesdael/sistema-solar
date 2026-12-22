import type { Vec3 } from './constants'
import raw from './data/probes.json'

type Sample = readonly number[]
const PROBES = raw as unknown as Record<string, readonly Sample[]>

export const probeSamples = (id: string): readonly Sample[] => PROBES[id] ?? []
export const probeLaunch = (id: string): number => PROBES[id]?.[0]?.[0] ?? 0

/**
 * Interpolación cúbica de Hermite sobre vectores de estado de JPL Horizons.
 * Tras la última muestra (2030) se extrapola en línea recta. `null` antes del lanzamiento.
 */
export function probePosition(id: string, jd: number): Vec3 | null {
  const s = PROBES[id]
  const first = s?.[0], last = s?.[s.length - 1]
  if (!s || !first || !last || jd < first[0]!) return null
  if (jd >= last[0]!) {
    const dt = jd - last[0]!
    return [last[1]! + last[4]! * dt, last[2]! + last[5]! * dt, last[3]! + last[6]! * dt]
  }
  let lo = 0, hi = s.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (s[mid]![0]! <= jd) lo = mid
    else hi = mid
  }
  const p = s[lo]!, q = s[hi]!
  const h = q[0]! - p[0]!, t = (jd - p[0]!) / h, t2 = t * t, t3 = t2 * t
  const at = (k: number): number =>
    (2 * t3 - 3 * t2 + 1) * p[k]! + (t3 - 2 * t2 + t) * h * p[k + 3]! + (-2 * t3 + 3 * t2) * q[k]! + (t3 - t2) * h * q[k + 3]!
  return [at(1), at(2), at(3)]
}
