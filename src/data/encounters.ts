/** Sucesos que se pueden revivir o adelantar, con sus momentos clave (días julianos, UTC). */
import { DART_IMPACT } from '@/astronomy/dart'
import type { L } from './types'

export type EncounterId = 'apophis' | 'dart'
export interface Moment { name: L; jd: number; /** Índice en RATES. */ rate: number; /** Muestra de frente la cara del cráter. */ crater?: true }
export interface Encounter { id: EncounterId; body: string; name: L; short: L; text: L; note: L; moments: readonly [Moment, ...Moment[]] }

/** Máximo acercamiento de Apofis: 13 de abril de 2029, 21:46 UTC (JPL Horizons). */
export const APOPHIS_CLOSEST = 2462240.40694
/** Órbita geoestacionaria, desde el centro de la Tierra. */
export const GEO_KM = 42164
const HOUR = 1 / 24

export const ENCOUNTERS: Record<EncounterId, Encounter> = {
  apophis: {
    id: 'apophis', body: 'apophis', name: ['El paso de Apofis', 'The Apophis flyby'], short: ['Ver el paso de 2029', 'See the 2029 flyby'],
    text: ['El 13 de abril de 2029 este asteroide de unos 340 metros pasará más cerca que los satélites de televisión. No chocará.', 'On April 13, 2029 this roughly 340-meter asteroid will pass closer than TV satellites. It will not hit Earth.'],
    note: ['La distancia y la velocidad son las reales. En la escala visual, el asteroide está muy ampliado y las distancias, acortadas.', 'Distance and speed are real. In the visual scale the asteroid is greatly enlarged and distances are shortened.'],
    moments: [
      { name: ['6 horas antes', '6 hours before'], jd: APOPHIS_CLOSEST - 6 * HOUR, rate: 2 },
      { name: ['Cruza el anillo', 'Crosses the ring'], jd: 2462240.3757 - 0.25 * HOUR, rate: 1 },
      { name: ['Lo más cerca', 'Closest'], jd: APOPHIS_CLOSEST, rate: 0 },
      { name: ['6 horas después', '6 hours after'], jd: APOPHIS_CLOSEST + 6 * HOUR, rate: 2 },
    ],
  },
  dart: {
    id: 'dart', body: 'dimorphos', name: ['El impacto de DART', 'The DART impact'], short: ['Ver el impacto de DART', 'See the DART impact'],
    text: ['El 26 de septiembre de 2022 una nave de la NASA chocó a propósito contra Dimorphos para ensayar cómo desviar un asteroide. Funcionó.', 'On September 26, 2022 a NASA spacecraft deliberately crashed into Dimorphos to rehearse deflecting an asteroid. It worked.'],
    note: ['La nave se dibuja diez veces más grande y más cerca de lo que estaba. Los escombros y el cráter son una recreación.', 'The spacecraft is drawn ten times larger and closer than it was. The debris and crater are a recreation.'],
    moments: [
      { name: ['30 s antes', '30 s before'], jd: DART_IMPACT - 30 / 86400, rate: 0 },
      { name: ['Choque', 'Impact'], jd: DART_IMPACT - 4 / 86400, rate: 0 },
      { name: ['1 hora después', '1 hour after'], jd: DART_IMPACT + HOUR, rate: 1 },
      { name: ['El cráter, hoy', 'The crater today'], jd: 2461369.5, rate: 0, crater: true },
    ],
  },
}
/** Suceso relacionado con cada cuerpo. */
export const ENCOUNTER_OF: Record<string, EncounterId> = { apophis: 'apophis', didymos: 'dart', dimorphos: 'dart' }
