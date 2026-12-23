/** Mes de los mapas estacionales de la Tierra que corresponde a una fecha. */
import { dateFromJd } from '@/astronomy/time'

export interface Season {
  /** Meses entre los que se interpola (0 = enero). */
  from: number
  to: number
  /** Mezcla, de 0 a 1. */
  t: number
}

/** Cada mapa representa la mitad de su mes; entre dos mitades se pasa de uno a otro. */
export function seasonAt(jd: number): Season {
  const d = dateFromJd(jd)
  const m = d.getUTCMonth()
  const middle = (k: number): number => (Date.UTC(2001, m + k, 1) + Date.UTC(2001, m + k + 1, 1)) / 2
  // El año solo cuenta por su día: los mapas son los mismos todos los años.
  const now = Date.UTC(2001, m, d.getUTCDate(), d.getUTCHours())
  const k = now < middle(0) ? -1 : 0
  return { from: (m + k + 12) % 12, to: (m + k + 13) % 12, t: Math.min(1, Math.max(0, (now - middle(k)) / (middle(k + 1) - middle(k)))) }
}

export const monthMap = (m: number): string => `earth_m${String(m + 1).padStart(2, '0')}`
