/** Estado de las experiencias con agujeros negros: caída, sonda y fusión. Lo avanza la escena y lo lee la ficha. */
import { clockRate, fallShift, fallSpeed, farFall, farRadius, inspiralSeconds, mergerAt, properFall, rsSeconds, type MergerState } from '@/astronomy/blackHole'
import type { BlackHole } from '@/data/blackHoles'

/** `fall`: caer uno mismo. `probe`: ver caer una sonda desde lejos. `merge`: la fusión. */
export type HoleShow = 'fall' | 'probe' | 'merge'
/** Segundos que dura cada una en pantalla. */
export const SHOW_SECONDS: Record<HoleShow, number> = { fall: 26, probe: 30, merge: 24 }
export const FALL_FROM = 14, PROBE_FROM = 9
/** Hasta dónde se enseña la caída: justo por fuera del horizonte. */
const FALL_TO = 1.0008

export const hole = {
  show: null as HoleShow | null,
  /** De 0 a 1. */
  at: 0,
  playing: false,
  /** Más lento que lo normal. */
  slow: 1,
  /** Distancia de la cámara, en rs. */
  dist: 30,
}
export function startShow(show: HoleShow): void { Object.assign(hole, { show, at: 0, playing: true, slow: 1 }) }
export function stopShow(): void { Object.assign(hole, { show: null, at: 0, playing: false }) }
export function stepShow(dt: number): void {
  if (!hole.show || !hole.playing) return
  hole.at = Math.min(1, hole.at + (dt * hole.slow) / SHOW_SECONDS[hole.show])
  if (hole.at >= 1) hole.playing = false
}

/** Altura de quien cae en cada momento de la animación: despacio al principio y al final. */
export const fallRadius = (s: number): number => FALL_TO + (FALL_FROM - FALL_TO) * (1 - Math.min(1, s / 0.94)) ** 1.9
/** La sonda, en el tiempo de quien la mira desde lejos: se frena junto al horizonte. */
export function probeRadius(s: number): number { return farRadius(PROBE_FROM, s * (farFall(PROBE_FROM, 1.02) + 9)) }

export interface Reading { r: number; /** Segundos en el reloj de quien cae y en uno lejano. */ own: number; far: number; speed: number; shift: number; rate: number }
export function readFall(h: BlackHole, show: 'fall' | 'probe', s: number): Reading {
  const from = show === 'fall' ? FALL_FROM : PROBE_FROM, r = show === 'fall' ? fallRadius(s) : probeRadius(s), unit = rsSeconds(h.mass)
  return { r, own: properFall(from, r) * unit, far: farFall(from, r) * unit, speed: fallSpeed(r), shift: fallShift(r), rate: clockRate(r) }
}
/** Desde dónde empieza la fusión: unas vueltas antes de juntarse. */
export function mergeRange(h: BlackHole): [from: number, to: number] {
  const g = h.merger!, t = inspiralSeconds(4.3, g) - inspiralSeconds(1.15, g)
  return [-t, t * 0.32]
}
/** Tiempo de la fuente para un punto de la animación; el final va más despacio, que es donde pasa todo. */
export function mergeTime(h: BlackHole, s: number): number {
  const [a, b] = mergeRange(h)
  return s < 0.8 ? a * (1 - s / 0.8) ** 1.7 : b * ((s - 0.8) / 0.2)
}
export const readMerge = (h: BlackHole, s: number): MergerState & { t: number } => { const t = mergeTime(h, s); return { ...mergerAt(t, h.merger!), t } }

/** Agujero menor en una órbita elíptica que gira poco a poco: posición en rs y fracción de vuelta. */
export function secondAt(h: BlackHole, turns: number): [number, number, number] {
  const { a, e } = h.second!, M = (turns % 1) * 2 * Math.PI
  let E = M
  for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
  // La órbita está muy inclinada respecto al disco y su eje avanza 39° por vuelta.
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), w = turns * 0.68 + 0.9, X = x * Math.cos(w) - y * Math.sin(w), Y = x * Math.sin(w) + y * Math.cos(w)
  return [X, Y * 0.94, Y * 0.34]
}
