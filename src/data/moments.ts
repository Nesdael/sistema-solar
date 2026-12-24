/** Piezas con las que se cuentan las misiones: tipos y ritmo de cada momento. */
import { jdFromMs } from '@/astronomy/time'
import type { SourceId } from './evidence'
import type { L } from './types'

export type DeepId = 'pioneer10' | 'pioneer11' | 'voyager1' | 'voyager2' | 'galileo' | 'cassini' | 'newhorizons' | 'juno' | 'parker'
export type NearId = 'sputnik1' | 'vostok1' | 'hubble' | 'iss' | 'webb' | 'apollo11' | 'apollo13' | 'artemis1' | 'artemis2' | 'curiosity' | 'perseverance' | 'ingenuity'
export type MissionId = DeepId | NearId
/** `craft`: junto a la nave. `back`: tras la nave, mirando al Sol. `system`: el sistema solar desde arriba. Si no, un cuerpo. */
export type MissionSight = 'craft' | 'back' | 'system' | (string & {})
export interface MissionMoment {
  name: L
  text: L
  /** Día juliano; sin él, hoy. */
  jd?: number
  see: MissionSight
  /** Índice en RATES y horas de adelanto con las que se empieza a ver. */
  rate: number
  lead: number
  /** Solo se conoce el día: la hora se elige para que haya luz. */
  anytime?: true
}
export type MissionStatus = 'active' | 'silent' | 'ended'
export interface DeepMission { id: MissionId; agency: L; launch: number; status: MissionStatus; /** Último año en activo, si no es el del final de su trayectoria. */ last?: string; /** Situación actual. */ state: L; goal: L; source: SourceId; moments: readonly MissionMoment[] }

export const at = (iso: string): number => jdFromMs(Date.parse(`${iso}${iso.length > 10 ? '' : 'T12:00'}Z`))
/** Ritmo y adelanto según lo rápido que se cruza cada sitio. */
const PACE: Record<string, readonly [number, number]> = { launch: [2, 0], earth: [2, 0.9], venus: [2, 0.9], pluto: [2, 0.8], neptune: [2, 1.1], uranus: [2, 1.3], sun: [3, 9], craft: [3, 0], back: [3, 0], system: [5, 0], io: [1, 0.06], europa: [1, 0.06], ganymede: [1, 0.09], titan: [2, 0.7], enceladus: [1, 0.05], low: [1, 0], moon: [2, 0.4], leave: [2, 0], home: [1, 0.4], rise: [1, 0.04], halo: [4, 48] }
export const m = (date: string | null, see: MissionSight, name: L, text: L, pace: string = see): MissionMoment => {
  const [rate, lead] = PACE[pace] ?? [3, 4]
  return { name, text, see, rate, lead, ...(date ? { jd: at(date) } : {}), ...(!date || date.length === 10 ? { anytime: true as const } : {}) }
}
export const launch = (date: string, text: L, pace = 'launch'): MissionMoment => m(date, 'earth', ['Lanzamiento', 'Launch'], text, pace)
export const today = (text: L, see: MissionSight = 'back'): MissionMoment => m(null, see, ['Hoy', 'Today'], text)
