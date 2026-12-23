/** Sucesos que se pueden revivir o adelantar, con sus momentos clave (días julianos, UTC). */
import { DART_IMPACT } from '@/astronomy/dart'
import type { L } from './types'

export type CometEvent = 'halley' | 'encke' | 'churyumov' | 'halebopp' | 'neowise' | 'oumuamua' | 'borisov' | 'atlas'
export type EncounterId = 'apophis' | 'dart' | CometEvent
export interface Moment { name: L; jd: number; /** Índice en RATES. */ rate: number; /** Muestra de frente la cara del cráter. */ crater?: true }
export interface Encounter { id: EncounterId; body: string; name: L; short: L; text: L; note: L; moments: readonly [Moment, ...Moment[]] }

/** Máximo acercamiento de Apofis: 13 de abril de 2029, 21:46 UTC (JPL Horizons). */
export const APOPHIS_CLOSEST = 2462240.40694
/** Órbita geoestacionaria, desde el centro de la Tierra. */
export const GEO_KM = 42164
const HOUR = 1 / 24

const COMET_NOTE: L = ['Las distancias y el brillo se calculan para cada fecha; la coma y las colas son una recreación.', 'Distances and brightness are calculated for each date; the coma and tails are a recreation.']
/** Paso de un cometa: sus momentos se ven a una hora por segundo. */
function comet(id: CometEvent, name: L, short: L, text: L, ...moments: [[L, number], ...[L, number][]]): Encounter {
  const m = ([n, jd]: [L, number]): Moment => ({ name: n, jd, rate: 3 })
  return { id, body: id, name, short, text, note: COMET_NOTE, moments: [m(moments[0]), ...moments.slice(1).map((x) => m(x as [L, number]))] }
}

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
  halley: comet('halley', ['El paso del cometa Halley', 'Halley’s Comet passes'], ['Ver sus pasos', 'See its passes'],
    ['En 1986 lo recibió una flota de sondas. Volverá en julio de 2061, y entonces estará mucho mejor situado para verlo.', 'In 1986 a fleet of probes met it. It will return in July 2061, much better placed for viewing.'],
    [['Junto al Sol, 1986', 'By the Sun, 1986'], 2446470.96], [['Llega Giotto', 'Giotto arrives'], 2446503.5], [['Cerca de la Tierra', 'Near Earth'], 2446531.5], [['El regreso, 2061', 'The return, 2061'], 2474034.2]),
  encke: comet('encke', ['El paso del cometa Encke', 'Comet Encke passes'], ['Ver sus pasos', 'See its passes'],
    ['Se acerca al Sol cada 3,3 años, más que Mercurio. La próxima vez, en febrero de 2027.', 'It nears the Sun every 3.3 years, closer than Mercury. The next time is in February 2027.'],
    [['Pierde la cola, 2007', 'Loses its tail, 2007'], 2454211.2], [['Paso de 2023', '2023 pass'], 2460240.02], [['Más cerca, 2027', 'Closest, 2027'], 2461440.25], [['Junto al Sol, 2027', 'By the Sun, 2027'], 2461446.73]),
  churyumov: comet('churyumov', ['Rosetta en el cometa 67P', 'Rosetta at comet 67P'], ['Ver la misión Rosetta', 'See the Rosetta mission'],
    ['La sonda Rosetta acompañó a este cometa durante dos años y vio cómo despertaba al acercarse al Sol. La nave no se dibuja.', 'The Rosetta probe escorted this comet for two years and watched it awaken as it neared the Sun. The spacecraft is not drawn.'],
    [['Llega Rosetta', 'Rosetta arrives'], 2456875.88], [['Aterriza Philae', 'Philae lands'], 2456974.15], [['Junto al Sol, 2015', 'By the Sun, 2015'], 2457247.59], [['Fin de la misión', 'End of mission'], 2457661.94]),
  halebopp: comet('halebopp', ['El gran cometa de 1997', 'The great comet of 1997'], ['Ver el paso de 1997', 'See the 1997 pass'],
    ['Se vio a simple vista durante 18 meses. Tardará unos 2400 años en volver.', 'It was visible to the naked eye for 18 months. It will take about 2,400 years to return.'],
    [['Descubrimiento, 1995', 'Discovery, 1995'], 2449921.8], [['Cerca de la Tierra', 'Near Earth'], 2450530], [['Junto al Sol', 'By the Sun'], 2450539.63], [['Un año después', 'One year later'], 2450904.6]),
  neowise: comet('neowise', ['El cometa del verano de 2020', 'The comet of summer 2020'], ['Ver el paso de 2020', 'See the 2020 pass'],
    ['Pasó más cerca del Sol que Mercurio, sobrevivió y se vio a simple vista en medio mundo.', 'It passed closer to the Sun than Mercury, survived, and was visible to the naked eye across half the world.'],
    [['Descubrimiento', 'Discovery'], 2458935.5], [['Junto al Sol', 'By the Sun'], 2459034.18], [['Cerca de la Tierra', 'Near Earth'], 2459053.55], [['Dos meses después', 'Two months later'], 2459095]),
  oumuamua: comet('oumuamua', ['El primer visitante interestelar', 'The first interstellar visitor'], ['Ver el paso de 2017', 'See the 2017 pass'],
    ['Cuando lo descubrieron ya había pasado junto al Sol y junto a la Tierra, y se alejaba para siempre.', 'By the time it was discovered it had already passed the Sun and Earth and was leaving for good.'],
    [['Junto al Sol', 'By the Sun'], 2458005.99], [['Cerca de la Tierra', 'Near Earth'], 2458041.25], [['Descubrimiento', 'Discovery'], 2458045.9], [['Un año después', 'One year later'], 2458410.9]),
  borisov: comet('borisov', ['El primer cometa interestelar', 'The first interstellar comet'], ['Ver el paso de 2019', 'See the 2019 pass'],
    ['Un aficionado lo encontró tres meses antes de su paso junto al Sol, a tiempo para que todos los grandes telescopios lo siguieran.', 'An amateur found it three months before it passed the Sun, in time for every major telescope to follow it.'],
    [['Descubrimiento', 'Discovery'], 2458725.5], [['Junto al Sol', 'By the Sun'], 2458826.05], [['Cerca de la Tierra', 'Near Earth'], 2458845.75], [['Se rompe un trozo', 'A piece breaks off'], 2458916.5]),
  atlas: comet('atlas', ['El paso de 3I/ATLAS', '3I/ATLAS passes'], ['Ver el paso de 2025', 'See the 2025 pass'],
    ['Cruzó el sistema solar casi en el plano de los planetas, pasó cerca de Marte y de Júpiter y ya no volverá.', 'It crossed the solar system almost in the plane of the planets, passed near Mars and Jupiter, and will never return.'],
    [['Descubrimiento', 'Discovery'], 2460857.7], [['Junto a Marte', 'By Mars'], 2460951.7], [['Junto al Sol', 'By the Sun'], 2460977.98], [['Junto a Júpiter', 'By Jupiter'], 2461115.9]),
}
/** Suceso relacionado con cada cuerpo. */
export const ENCOUNTER_OF: Record<string, EncounterId> = { apophis: 'apophis', didymos: 'dart', dimorphos: 'dart', halley: 'halley', encke: 'encke', churyumov: 'churyumov', halebopp: 'halebopp', neowise: 'neowise', oumuamua: 'oumuamua', borisov: 'borisov', atlas: 'atlas' }
