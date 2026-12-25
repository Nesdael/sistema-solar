/** Reloj de la historia del universo: etapa, avance y ritmo de lectura. */
import { create } from 'zustand'
import { ERAS } from '@/data/history'

export type ScaleKind = 'auto' | 'start' | 'back' | 'real'
interface HistoryState { era: number; t: number; playing: boolean; captions: boolean; scale: ScaleKind; /** La voz sigue leyendo: no se pasa de etapa. */ voice: boolean }
export const useHistory = create<HistoryState>(() => ({ era: 0, t: 0, playing: true, captions: true, scale: 'auto', voice: false }))
const S = useHistory

/** Segundos de cada etapa, según lo que se tarda en leerla. */
export const lasts = (era: number, i: 0 | 1): number => { const e = ERAS[era]!; return 6 + (e.text[i].length + e.fact[i].length) * 0.05 }
export const goEra = (era: number, t = 0): void => S.setState({ era: Math.max(0, Math.min(ERAS.length - 1, era)), t })
export function tickHistory(dt: number, i: 0 | 1): void {
  const s = S.getState()
  if (!s.playing) return
  const t = s.t + dt, end = lasts(s.era, i)
  // Si la voz falla sin avisar, se sigue adelante de todos modos.
  if (t < end || (s.voice && t < end * 2.2)) S.setState({ t })
  else if (s.era < ERAS.length - 1) S.setState({ era: s.era + 1, t: 0 })
  else S.setState({ t: end, playing: false })
}
export const progress = (i: 0 | 1, s: HistoryState = S.getState()): number => Math.min(1, s.t / lasts(s.era, i))
/** Años desde el Big Bang en este momento. Se avanza en proporción, porque las etapas son muy desiguales. */
export function ageNow(i: 0 | 1, s: HistoryState = S.getState()): number {
  const e = ERAS[s.era]!, f = progress(i, s)
  // En las etapas recientes la proporción se toma mirando hacia atrás desde hoy.
  return e.from > 1e9 && e.to <= 13.8e9 && e.to - e.from < 9e9 ? e.from + (e.to - e.from) * f : e.from * (e.to / e.from) ** f
}
