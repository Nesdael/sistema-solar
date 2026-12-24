/** Relieve medido: escala de los mapas de scripts/build-relief.mjs. */
import data from '@/data/relief.json'

export interface Relief {
  /** Alturas mínima y máxima respecto al radio medio, en radios del cuerpo. */
  low: number
  high: number
  /** Pendiente (metros por metro) que corresponde al valor extremo del mapa. */
  slope: number
  /** Veces que se aumenta la altura real para que se aprecie. */
  exaggeration: number
}

/** Aumento que se está dibujando en cada mundo; 0 si es liso. Lo escribe scene/BodyView.ts. */
export const reliefNow: Record<string, number> = {}

/** A escala real el terreno apenas se distingue: el Monte Olimpo es un 0,6 % del radio de Marte. */
const EXAGGERATION: Record<keyof typeof data, number> = { earth: 3, moon: 1.5, mercury: 2, mars: 3, venus: 4 }

export const RELIEF: Record<string, Relief> = Object.fromEntries(
  Object.entries(data).map(([id, d]) => [id, { ...d, exaggeration: EXAGGERATION[id as keyof typeof data] }]),
)
