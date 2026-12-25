/** Reproductor de los eventos cósmicos. Lo avanza la escena y lo lee la ficha. */
import type { CosmicEvent } from '@/data/events'

export const stage = { id: null as string | null, /** De 0 a 1. */ at: 0, playing: false, slow: 1 }
export function openStage(id: string | null): void { Object.assign(stage, { id, at: 0, playing: id !== null, slow: 1 }) }
export function stepStage(e: CosmicEvent, dt: number): void {
  if (!stage.playing) return
  stage.at = Math.min(1, stage.at + (dt * stage.slow) / e.seconds)
  if (stage.at >= 1) stage.playing = false
}
/** Fase en la que se está. */
export const phaseAt = (e: CosmicEvent, at: number): number => { let i = 0; while (i + 1 < e.phases.length && e.phases[i + 1]!.at <= at + 1e-6) i++; return i }
/** Si ha terminado, vuelve a empezar; si no, pausa o sigue. */
export function togglePlay(): void { if (stage.at >= 1) { stage.at = 0; stage.playing = true } else stage.playing = !stage.playing }
export function seek(at: number, play = stage.playing): void { stage.at = Math.min(1, Math.max(0, at)); stage.playing = play && stage.at < 1 }
