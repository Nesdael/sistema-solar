/**
 * Misiones de espacio profundo: qué buscaban, en qué estado están y sus momentos clave, que se pueden reproducir.
 * Las fechas son UTC en la nave. Las posiciones salen de astronomy/probes.ts. Estado consultado el 23-12-2026.
 */
import { jdFromMs, nowJd } from '@/astronomy/time'
import type { SourceId } from './evidence'
import type { L } from './types'

export type MissionId = 'pioneer10' | 'pioneer11' | 'voyager1' | 'voyager2' | 'galileo' | 'cassini' | 'newhorizons' | 'juno' | 'parker'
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
}
export type MissionStatus = 'active' | 'silent' | 'ended'
export interface DeepMission { id: MissionId; agency: L; launch: number; status: MissionStatus; /** Situación actual. */ state: L; goal: L; source: SourceId; moments: readonly MissionMoment[] }

const at = (iso: string): number => jdFromMs(Date.parse(`${iso}${iso.length > 10 ? '' : 'T12:00'}Z`))
/** Ritmo y adelanto según lo rápido que se cruza cada sitio. */
const PACE: Record<string, readonly [number, number]> = { launch: [2, 0], earth: [2, 0.9], venus: [2, 0.9], pluto: [2, 0.8], neptune: [2, 1.1], uranus: [2, 1.3], sun: [3, 9], craft: [3, 0], back: [3, 0], system: [5, 0], io: [1, 0.06], europa: [1, 0.06], ganymede: [1, 0.09], titan: [2, 0.7], enceladus: [1, 0.05] }
const m = (date: string | null, see: MissionSight, name: L, text: L, pace: string = see): MissionMoment => {
  const [rate, lead] = PACE[pace] ?? [3, 4]
  return { name, text, see, rate, lead, ...(date ? { jd: at(date) } : {}) }
}
const launch = (date: string, text: L): MissionMoment => m(date, 'earth', ['Lanzamiento', 'Launch'], text, 'launch')
const today = (text: L, see: MissionSight = 'back'): MissionMoment => m(null, see, ['Hoy', 'Today'], text)

export const MISSIONS: Record<MissionId, DeepMission> = {
  pioneer10: {
    id: 'pioneer10', agency: ['NASA (Ames)', 'NASA (Ames)'], launch: at('1972-03-03T01:49'), status: 'silent', source: 'nasaPioneer10',
    state: ['Sin contacto desde el 23 de enero de 2003. Su posición de hoy es un cálculo.', 'Out of contact since January 23, 2003. Its position today is a calculation.'],
    goal: ['Averiguar si se podía cruzar el cinturón de asteroides y ver Júpiter de cerca por primera vez.', 'Find out whether the asteroid belt could be crossed, and see Jupiter up close for the first time.'],
    moments: [
      launch('1972-03-03T02:14', ['Sale hacia Júpiter más rápido que ninguna nave hasta entonces.', 'It leaves for Jupiter faster than any spacecraft before it.']),
      m('1972-07-15', 'system', ['Cinturón de asteroides', 'Asteroid belt'], ['Es la primera nave que entra en él. Lo cruza en siete meses sin sufrir daños.', 'It is the first craft to enter it. It crosses in seven months without damage.']),
      m('1973-12-04T02:26', 'jupiter', ['Júpiter', 'Jupiter'], ['Primer encuentro con Júpiter, a 132 000 km de sus nubes. Mide su enorme radiación.', 'First encounter with Jupiter, 132,000 km from its clouds. It measures its enormous radiation.']),
      m('1983-06-13', 'system', ['Más allá de Neptuno', 'Beyond Neptune'], ['Cruza la órbita de Neptuno, entonces el planeta más lejano. Ninguna nave había ido más allá.', 'It crosses the orbit of Neptune, then the farthest planet. No craft had gone beyond.']),
      m('2003-01-23', 'back', ['Última señal', 'Last signal'], ['Llega a la Tierra su última señal, ya muy débil, tras más de 30 años de viaje.', 'Its last, very faint signal reaches Earth after more than 30 years of travel.']),
      today(['Sigue alejándose en silencio, en dirección a la estrella Aldebarán.', 'It keeps drifting away in silence, toward the star Aldebaran.']),
    ],
  },
  pioneer11: {
    id: 'pioneer11', agency: ['NASA (Ames)', 'NASA (Ames)'], launch: at('1973-04-06T02:11'), status: 'silent', source: 'nasaPioneer11',
    state: ['Sin contacto desde 1995. Su posición de hoy es un cálculo.', 'Out of contact since 1995. Its position today is a calculation.'],
    goal: ['Volver a Júpiter y llegar por primera vez a Saturno.', 'Return to Jupiter and reach Saturn for the first time.'],
    moments: [
      launch('1973-04-06T02:34', ['Sale un año después que su gemela, sin destino definitivo.', 'It leaves a year after its twin, with no final destination yet.']),
      m('1974-12-03T05:22', 'jupiter', ['Júpiter', 'Jupiter'], ['Pasa a unos 43 000 km de las nubes y fotografía sus polos. La gravedad de Júpiter la lanza hacia Saturno.', 'It passes about 43,000 km from the clouds and photographs the poles. Jupiter’s gravity flings it toward Saturn.']),
      m('1979-09-01T16:31', 'saturn', ['Saturno', 'Saturn'], ['Primera nave en Saturno, a 21 000 km de sus nubes. Descubre el anillo F.', 'The first craft at Saturn, 21,000 km from its clouds. It discovers the F ring.']),
      m('1995-09-30', 'back', ['Fin de la misión', 'End of mission'], ['Sin energía suficiente para sus instrumentos, la NASA deja de contactar con ella a diario.', 'With too little power for its instruments, NASA stops its daily contact.']),
      today(['Se aleja en silencio hacia la constelación del Águila.', 'It drifts in silence toward the constellation Aquila.']),
    ],
  },
  voyager1: {
    id: 'voyager1', agency: ['NASA (JPL)', 'NASA (JPL)'], launch: at('1977-09-05T12:56'), status: 'active', source: 'voyager',
    state: ['Activa, con dos instrumentos. Estuvo un mes sin enviar datos y el 19 de diciembre de 2026 volvió a mandar ciencia.', 'Active, with two instruments. It went a month without sending data and returned science again on December 19, 2026.'],
    goal: ['Estudiar de cerca Júpiter, Saturno y Titán. Ahora mide el espacio entre las estrellas.', 'Study Jupiter, Saturn and Titan up close. It now measures the space between the stars.'],
    moments: [
      launch('1977-09-05T14:09', ['Sale 16 días después que Voyager 2, pero por un camino más corto: la adelantará en diciembre.', 'It leaves 16 days after Voyager 2, but on a shorter path: it will overtake it in December.']),
      m('1979-03-05T12:05', 'jupiter', ['Júpiter', 'Jupiter'], ['Descubre volcanes en erupción en Ío, los primeros vistos fuera de la Tierra, y un anillo muy fino.', 'It discovers erupting volcanoes on Io, the first seen beyond Earth, and a very thin ring.']),
      m('1980-11-12T23:46', 'saturn', ['Saturno', 'Saturn'], ['Pasa antes junto a Titán y mide su densa atmósfera. Ese desvío la saca del plano de los planetas.', 'It first passes Titan and measures its thick atmosphere. That detour takes it out of the plane of the planets.']),
      m('1990-02-14T04:48', 'back', ['Un punto azul pálido', 'Pale Blue Dot'], ['Se gira y fotografía la Tierra a 6000 millones de km. Es menor que un píxel.', 'It turns around and photographs Earth from 6 billion km. It is smaller than a pixel.']),
      m('2012-08-25', 'system', ['Espacio interestelar', 'Interstellar space'], ['Cruza la heliopausa a 121,6 UA. Es la primera nave que sale de la burbuja del viento solar.', 'It crosses the heliopause at 121.6 AU. It is the first craft to leave the bubble of the solar wind.']),
      m('2026-11-18', 'back', ['A un día luz', 'One light-day away'], ['Sus señales tardan ya 24 horas en llegar a la Tierra: 25 900 millones de km.', 'Its signals now take 24 hours to reach Earth: 25.9 billion km.']),
      today(['La nave más lejana de la Tierra. Lleva un disco de oro con sonidos e imágenes nuestros.', 'The most distant spacecraft from Earth. It carries a golden record with our sounds and images.']),
    ],
  },
  voyager2: {
    id: 'voyager2', agency: ['NASA (JPL)', 'NASA (JPL)'], launch: at('1977-08-20T14:29'), status: 'active', source: 'voyager',
    state: ['Activa. Mide el campo magnético, el plasma y los rayos cósmicos del espacio interestelar.', 'Active. It measures the magnetic field, plasma and cosmic rays of interstellar space.'],
    goal: ['Recorrer los cuatro planetas gigantes aprovechando una alineación que se repite cada 175 años.', 'Tour the four giant planets using an alignment that repeats every 175 years.'],
    moments: [
      launch('1977-08-20T15:44', ['La primera de las dos Voyager en salir.', 'The first of the two Voyagers to leave.']),
      m('1979-07-09T22:29', 'jupiter', ['Júpiter', 'Jupiter'], ['Fotografía las grietas del hielo de Europa y vuelve a ver los volcanes de Ío.', 'It photographs the cracks in Europa’s ice and sees Io’s volcanoes again.']),
      m('1981-08-26T03:24', 'saturn', ['Saturno', 'Saturn'], ['Estudia los anillos y toma el impulso que la lleva a Urano.', 'It studies the rings and picks up the boost that takes it to Uranus.']),
      m('1986-01-24T17:59', 'uranus', ['Urano', 'Uranus'], ['La única visita a Urano hasta hoy. Descubre diez lunas y dos anillos.', 'The only visit to Uranus so far. It discovers ten moons and two rings.']),
      m('1989-08-25T03:56', 'neptune', ['Neptuno', 'Neptune'], ['La única visita a Neptuno. Pasa a 4950 km de sus nubes y ve géiseres en Tritón.', 'The only visit to Neptune. It passes 4,950 km from its clouds and sees geysers on Triton.']),
      m('2018-11-05', 'system', ['Espacio interestelar', 'Interstellar space'], ['Cruza la heliopausa a 119 UA, seis años después que su gemela y por otro lado.', 'It crosses the heliopause at 119 AU, six years after its twin and in a different place.']),
      today(['Se aleja hacia el sur del plano de los planetas. Solo la antena de Canberra puede enviarle órdenes.', 'It heads south of the plane of the planets. Only the Canberra antenna can send it commands.']),
    ],
  },
  galileo: {
    id: 'galileo', agency: ['NASA (JPL)', 'NASA (JPL)'], launch: at('1989-10-18T16:53'), status: 'ended', source: 'nasaGalileo',
    state: ['Terminó el 21 de septiembre de 2003, cuando la hicieron caer en Júpiter.', 'Ended on September 21, 2003, when it was made to plunge into Jupiter.'],
    goal: ['Quedarse en órbita de Júpiter, soltar una sonda en su atmósfera y estudiar sus grandes lunas.', 'Stay in orbit around Jupiter, drop a probe into its atmosphere and study its large moons.'],
    moments: [
      launch('1989-10-19T01:38', ['El transbordador Atlantis la suelta en órbita, y un cohete la envía primero hacia Venus.', 'The shuttle Atlantis releases it in orbit, and a rocket first sends it toward Venus.']),
      m('1990-12-08T20:34', 'earth', ['Impulso de la Tierra', 'Earth boost'], ['Pasa a 960 km. Sus instrumentos prueban a buscar señales de vida en nuestro planeta, y las encuentran.', 'It passes 960 km away. Its instruments try looking for signs of life on our planet, and find them.']),
      m('1991-10-29T22:37', 'craft', ['Asteroide Gaspra', 'Asteroid Gaspra'], ['Primera nave que visita un asteroide. Pasa a 1600 km.', 'The first craft to visit an asteroid. It passes 1,600 km away.']),
      m('1993-08-28T16:52', 'craft', ['Ida y su luna', 'Ida and its moon'], ['Junto al asteroide Ida descubre a Dactyl, la primera luna conocida de un asteroide.', 'Next to the asteroid Ida it discovers Dactyl, the first known moon of an asteroid.']),
      m('1995-12-07T22:04', 'jupiter', ['Llega a Júpiter', 'Arrives at Jupiter'], ['Su sonda desciende durante casi una hora por la atmósfera. La nave queda en órbita.', 'Its probe descends through the atmosphere for almost an hour. The craft enters orbit.']),
      m('1996-12-19T06:53', 'europa', ['Europa', 'Europa'], ['En sus pasos junto a esta luna reúne indicios de un océano salado bajo el hielo.', 'On its passes by this moon it gathers evidence of a salty ocean under the ice.']),
      m('2003-09-21T18:55', 'jupiter', ['El final', 'The end'], ['Casi sin combustible, cae en Júpiter a 48 km/s para no contaminar nunca Europa.', 'Almost out of fuel, it plunges into Jupiter at 48 km/s so it can never contaminate Europa.']),
    ],
  },
  cassini: {
    id: 'cassini', agency: ['NASA, ESA y ASI', 'NASA, ESA and ASI'], launch: at('1997-10-15T08:43'), status: 'ended', source: 'nasaCassini',
    state: ['Terminó el 15 de septiembre de 2017, cuando se hundió en Saturno.', 'Ended on September 15, 2017, when it plunged into Saturn.'],
    goal: ['Estudiar Saturno, sus anillos y sus lunas desde órbita, y posar la sonda europea Huygens en Titán.', 'Study Saturn, its rings and its moons from orbit, and land the European Huygens probe on Titan.'],
    moments: [
      launch('1997-10-15T09:39', ['Con casi seis toneladas, necesita impulsos de Venus, la Tierra y Júpiter para llegar.', 'At nearly six tons, it needs boosts from Venus, Earth and Jupiter to get there.']),
      m('1999-08-18T03:28', 'earth', ['Impulso de la Tierra', 'Earth boost'], ['Pasa a 1170 km y gana 5,5 km/s.', 'It passes 1,170 km away and gains 5.5 km/s.']),
      m('2000-12-30T10:05', 'jupiter', ['Júpiter', 'Jupiter'], ['Lo observa durante meses a la vez que Galileo: dos naves en el mismo planeta.', 'It observes it for months at the same time as Galileo: two craft at the same planet.']),
      m('2004-07-01T02:48', 'saturn', ['Llega a Saturno', 'Arrives at Saturn'], ['Cruza el hueco entre los anillos F y G y frena para quedarse en órbita.', 'It crosses the gap between the F and G rings and brakes to stay in orbit.']),
      m('2005-01-14T11:12', 'titan', ['Huygens en Titán', 'Huygens on Titan'], ['La sonda europea se posa en Titán y encuentra guijarros de hielo. Es el aterrizaje más lejano jamás hecho.', 'The European probe lands on Titan and finds pebbles of ice. It is the most distant landing ever made.']),
      m('2005-07-14T19:55', 'enceladus', ['Encélado', 'Enceladus'], ['Pasa a 170 km y halla calor en el polo sur. De ahí salen chorros de agua de un océano oculto.', 'It passes 170 km away and finds heat at the south pole. Jets of water from a hidden ocean come out there.']),
      m('2013-07-19T21:27', 'back', ['El día que la Tierra sonrió', 'The Day the Earth Smiled'], ['Desde la sombra de Saturno fotografía sus anillos a contraluz, con la Tierra al fondo.', 'From Saturn’s shadow it photographs its backlit rings, with Earth in the distance.']),
      m('2017-04-26T09:00', 'saturn', ['El gran final', 'The Grand Finale'], ['Primera de 22 vueltas entre el planeta y sus anillos, por donde nadie había pasado.', 'The first of 22 dives between the planet and its rings, where nothing had ever gone.']),
      m('2017-09-15T10:30', 'saturn', ['El final', 'The end'], ['Se deshace en Saturno para no contaminar nunca Titán ni Encélado. Envía datos hasta el último minuto.', 'It burns up in Saturn so it can never contaminate Titan or Enceladus. It sends data until the last minute.']),
    ],
  },
  newhorizons: {
    id: 'newhorizons', agency: ['NASA (JHUAPL y SwRI)', 'NASA (JHUAPL and SwRI)'], launch: at('2006-01-19T19:00'), status: 'active', source: 'nasaNewHorizons',
    state: ['Activa en el cinturón de Kuiper. En junio de 2026 despertó en buen estado tras 321 días de hibernación.', 'Active in the Kuiper belt. In June 2026 it woke up in good health after 321 days of hibernation.'],
    goal: ['Visitar Plutón por primera vez y, después, un objeto del cinturón de Kuiper.', 'Visit Pluto for the first time and then a Kuiper belt object.'],
    moments: [
      launch('2006-01-19T19:58', ['El despegue más rápido hasta hoy: 16,3 km/s. Pasa la órbita de la Luna en unas nueve horas.', 'The fastest launch to date: 16.3 km/s. It passes the Moon’s orbit in about nine hours.']),
      m('2007-02-28T05:43', 'jupiter', ['Júpiter', 'Jupiter'], ['Gana velocidad y ahorra tres años de viaje. De paso graba un volcán de Ío en erupción.', 'It gains speed and saves three years of travel. Along the way it films an erupting volcano on Io.']),
      m('2015-07-14T11:49', 'pluto', ['Plutón', 'Pluto'], ['Pasa a 12 500 km. Descubre montañas de hielo de agua y un glaciar de nitrógeno con forma de corazón.', 'It passes 12,500 km away. It discovers mountains of water ice and a heart-shaped nitrogen glacier.']),
      m('2019-01-01T05:33', 'craft', ['Arrokoth', 'Arrokoth'], ['El mundo más lejano visitado nunca: dos bloques unidos desde el origen del sistema solar.', 'The most distant world ever visited: two lobes joined since the origin of the solar system.']),
      m('2021-04-17T12:42', 'system', ['A 50 UA del Sol', '50 AU from the Sun'], ['Es la quinta nave que llega tan lejos, tras las dos Pioneer y las dos Voyager.', 'It is the fifth craft to go that far, after both Pioneers and both Voyagers.']),
      today(['Mide el polvo y el viento solar donde ya casi no llega la luz del Sol.', 'It measures dust and solar wind where sunlight barely reaches.']),
    ],
  },
  juno: {
    id: 'juno', agency: ['NASA (JPL y SwRI)', 'NASA (JPL and SwRI)'], launch: at('2011-08-05T16:25'), status: 'active', source: 'nasaJuno',
    state: ['Activa en órbita de Júpiter, según los datos de diciembre de 2026.', 'Active in orbit around Jupiter, according to December 2026 data.'],
    goal: ['Averiguar cómo es Júpiter por dentro, y con ello cómo se formó.', 'Find out what Jupiter is like inside, and from that how it formed.'],
    moments: [
      launch('2011-08-05T17:29', ['Sale con tres paneles solares de nueve metros.', 'It leaves with three nine-meter solar panels.']),
      m('2013-10-09T19:21', 'earth', ['Impulso de la Tierra', 'Earth boost'], ['Pasa a 560 km. Sin ese empujón no tendría velocidad para llegar a Júpiter.', 'It passes 560 km away. Without that push it would not be fast enough to reach Jupiter.']),
      m('2016-07-05T02:50', 'jupiter', ['Llega a Júpiter', 'Arrives at Jupiter'], ['Entra en una órbita que pasa sobre los polos y muy cerca de las nubes, para esquivar la peor radiación.', 'It enters an orbit that passes over the poles and very close to the clouds, to dodge the worst radiation.']),
      m('2017-07-11T01:55', 'jupiter', ['La Gran Mancha Roja', 'The Great Red Spot'], ['La sobrevuela a 9000 km. Sus medidas mostrarán que baja cientos de kilómetros.', 'It flies 9,000 km over it. Its measurements will show that it reaches hundreds of kilometers down.']),
      m('2021-06-07T16:56', 'ganymede', ['Ganimedes', 'Ganymede'], ['Pasa a 1040 km de la mayor luna del sistema solar, lo más cerca en 20 años.', 'It passes 1,040 km from the largest moon in the solar system, the closest in 20 years.']),
      m('2022-09-29T09:36', 'europa', ['Europa', 'Europa'], ['Pasa a 350 km de su corteza de hielo.', 'It passes 350 km from its icy crust.']),
      m('2023-12-30T08:36', 'io', ['Ío', 'Io'], ['Pasa a 1500 km del mundo con más volcanes y ve lagos de lava.', 'It passes 1,500 km from the most volcanic world and sees lava lakes.']),
      today(['Cada vuelta dura ya cerca de un mes. En cada una roza los polos de Júpiter.', 'Each orbit now takes about a month. On each one it skims Jupiter’s poles.'], 'jupiter'),
    ],
  },
  parker: {
    id: 'parker', agency: ['NASA (JHUAPL)', 'NASA (JHUAPL)'], launch: at('2018-08-12T07:31'), status: 'active', source: 'nasaParker',
    state: ['Activa. El 1 de diciembre de 2026 hizo su trigésimo paso junto al Sol.', 'Active. On December 1, 2026 it made its thirtieth pass by the Sun.'],
    goal: ['Entrar en la corona del Sol para saber por qué está tan caliente y cómo nace el viento solar.', 'Enter the Sun’s corona to learn why it is so hot and how the solar wind begins.'],
    moments: [
      launch('2018-08-12T08:24', ['Para caer hacia el Sol tiene que frenar respecto a la Tierra, y eso exige un cohete enorme.', 'To fall toward the Sun it must slow down relative to Earth, and that takes a huge rocket.']),
      m('2018-10-03T08:45', 'venus', ['Primer paso por Venus', 'First Venus pass'], ['La gravedad de Venus la frena un poco. Lo repetirá otras seis veces.', 'Venus’s gravity slows it a little. It will do so six more times.']),
      m('2018-11-06T03:27', 'sun', ['Primer paso junto al Sol', 'First pass by the Sun'], ['A 24,8 millones de km, ya es la nave que más se ha acercado.', 'At 24.8 million km, it is already the craft that has gone closest.']),
      m('2021-04-28T09:33', 'sun', ['Toca la corona', 'It touches the corona'], ['Entra por primera vez en la atmósfera del Sol, a 13 millones de km de la superficie.', 'It enters the Sun’s atmosphere for the first time, 13 million km from the surface.']),
      m('2024-11-06T18:45', 'venus', ['Último paso por Venus', 'Last Venus pass'], ['El séptimo impulso la deja en su órbita definitiva.', 'The seventh assist leaves it in its final orbit.']),
      m('2024-12-24T11:53', 'sun', ['Récord de cercanía', 'Closest ever'], ['A 6,1 millones de km de la superficie y a unos 690 000 km/h: nada humano ha ido tan rápido.', '6.1 million km from the surface at about 690,000 km/h: nothing made by humans has gone faster.']),
      today(['Vuelve a rozar el Sol cada 88 días, siempre a la misma distancia.', 'It skims the Sun every 88 days, always at the same distance.'], 'system'),
    ],
  },
}
export const MISSION_IDS = Object.keys(MISSIONS) as MissionId[]
export const missionOf = (id: string | null | undefined): DeepMission | undefined => (id && id in MISSIONS ? MISSIONS[id as MissionId] : undefined)
export const momentJd = (x: MissionMoment): number => x.jd ?? nowJd()
/** Último momento que ya ha empezado en esa fecha. */
export const momentAt = (id: MissionId, jd: number): number => Math.max(0, MISSIONS[id].moments.findLastIndex((x) => jd >= momentJd(x) - x.lead / 24 - 0.01))
export const yearOf = (jd: number): string => String(new Date((jd - 2440587.5) * 86400000).getUTCFullYear())
