/** Reloj y elección de la vida de una estrella. */
import { create } from 'zustand'
import { life, placeAt, stateAt, SUN_AGE, sunLife, type Now, type Stage } from '@/astronomy/stellarLife'
import { STAGES } from '@/data/stellarLife'

interface LifeState { mass: number; sun: boolean; stages: Stage[]; stage: number; f: number; playing: boolean; speed: number; /** Escala fija en la que caben las órbitas de los planetas. */ planets: boolean }
export const useLife = create<LifeState>(() => ({ mass: 1, sun: true, stages: sunLife(), stage: 0, f: 0, playing: true, speed: 1, planets: false }))
const S = useLife

export const nowOf = (s: LifeState = S.getState()): Now => stateAt(s.stages[s.stage]!, s.f)
/** Cambia de estrella y vuelve al principio. */
export function choose(mass: number, sun = false): void {
  S.setState({ mass, sun, stages: sun ? sunLife() : life(mass), stage: 0, f: 0, playing: true, planets: false })
}
export function goStage(stage: number, f = 0): void {
  const n = S.getState().stages.length
  S.setState({ stage: Math.max(0, Math.min(n - 1, stage)), f })
}
/** El futuro del Sol empieza hoy, no en la nube. */
export function sunToday(): void {
  const stages = sunLife(), p = placeAt(stages, SUN_AGE)
  S.setState({ mass: 1, sun: true, stages, stage: p.stage, f: p.f, playing: true, planets: true })
}
export function tickLife(dt: number): void {
  const s = S.getState()
  if (!s.playing) return
  const f = s.f + (dt * s.speed) / STAGES[s.stages[s.stage]!.id].seconds
  if (f < 1) S.setState({ f })
  else if (s.stage < s.stages.length - 1) S.setState({ stage: s.stage + 1, f: 0 })
  else S.setState({ f: 1, playing: false })
}
/** Avance de toda la vida, de 0 a 1, repartido como la barra: según lo que tarda cada etapa. */
export function span(stages: readonly Stage[]): number[] {
  const w = stages.map((s) => STAGES[s.id].seconds), total = w.reduce((a, b) => a + b, 0)
  return w.map((x) => x / total)
}
