/** Agujeros negros que se pueden visitar. Fuentes en SCIENTIFIC_SOURCES.md. */
import type { Merger } from '@/astronomy/blackHole'
import type { L } from './types'

export type HoleClass = 'stellar' | 'intermediate' | 'super' | 'binary'
export interface BlackHole {
  id: string
  name: L
  also: readonly string[]
  cls: HoleClass
  /** Masas solares. */
  mass: number
  massNote: L
  /** Posición J2000 en grados y distancia actual en pársecs. */
  ra: number
  dec: number
  pc: number
  loose?: boolean
  text: L
  /** Lo que no se sabe con seguridad. */
  doubt?: L
  /** Temperatura con la que se colorea el disco; sin ella no hay disco. */
  disc?: number
  jets?: boolean
  /** Estrella compañera: distancia y radio en UA, y temperatura. */
  star?: { a: number; r: number; temp: number }
  /** Segundo agujero en órbita: masa, semieje en rs, excentricidad y años por vuelta. */
  second?: { mass: number; a: number; e: number; years: number }
  merger?: Merger
}
export const HOLE_CLASS: Record<HoleClass, { name: L; note: L }> = {
  stellar: { name: ['De masa estelar', 'Stellar mass'], note: ['Nacen al morir una estrella muy masiva.', 'Born when a very massive star dies.'] },
  intermediate: { name: ['De masa intermedia', 'Intermediate mass'], note: ['De cientos a cientos de miles de soles. Hay muy pocos candidatos.', 'Hundreds to hundreds of thousands of suns. There are very few candidates.'] },
  super: { name: ['Supermasivos', 'Supermassive'], note: ['Ocupan el centro de casi todas las galaxias grandes. No se sabe bien cómo crecieron tanto.', 'They sit at the centre of almost every large galaxy. How they grew so big is not well understood.'] },
  binary: { name: ['Parejas', 'Pairs'], note: ['Dos agujeros que giran uno alrededor del otro y acaban por juntarse.', 'Two holes orbiting each other that end up merging.'] },
}
export const BLACK_HOLES: readonly BlackHole[] = [
  { id: 'gaia-bh1', name: ['Gaia BH1', 'Gaia BH1'], also: ['agujero negro más cercano', 'nearest black hole'], cls: 'stellar', mass: 9.3, massNote: ['9,3 soles', '9.3 suns'], ra: 262.1713, dec: -0.5811, pc: 478, star: { a: 1.4, r: 0.0046, temp: 5850 },
    text: ['El agujero negro más cercano que se conoce. No traga nada, así que es invisible: se descubrió en 2022 por el vaivén de la estrella parecida al Sol que lo acompaña.', 'The nearest known black hole. It is swallowing nothing, so it is invisible: it was found in 2022 from the wobble of its Sun-like companion.'] },
  { id: 'cygnus-x1', name: ['Cygnus X-1', 'Cygnus X-1'], also: ['Cisne X-1', 'Cyg X-1'], cls: 'stellar', mass: 21.2, massNote: ['21,2 ± 2,2 soles', '21.2 ± 2.2 suns'], ra: 299.5903, dec: 35.2016, pc: 2220, disc: 14000, jets: true, star: { a: 0.244, r: 0.104, temp: 31000 },
    text: ['El primer candidato sólido a agujero negro. Le roba gas a una supergigante azul que gira a su alrededor cada 5,6 días; ese gas se calienta tanto que brilla en rayos X.', 'The first solid black hole candidate. It strips gas from a blue supergiant that circles it every 5.6 days; the gas gets so hot that it shines in X-rays.'] },
  { id: 'hlx-1', name: ['HLX-1', 'HLX-1'], also: ['ESO 243-49'], cls: 'intermediate', mass: 2e4, massNote: ['Unos 20 000 soles', 'About 20,000 suns'], ra: 17.6179, dec: -46.0728, pc: 95e6, loose: true, disc: 11000,
    text: ['Uno de los mejores candidatos a agujero de masa intermedia. Está en las afueras de otra galaxia, quizá porque era el centro de una más pequeña.', 'One of the best intermediate-mass candidates. It lies on the outskirts of another galaxy, perhaps because it was the centre of a smaller one.'], doubt: ['Es un candidato. Las estimaciones van de miles a cientos de miles de soles.', 'It is a candidate. Estimates range from thousands to hundreds of thousands of suns.'] },
  { id: 'sgr-a', name: ['Sagitario A*', 'Sagittarius A*'], also: ['Sgr A*', 'centro de la galaxia', 'galactic centre'], cls: 'super', mass: 4.3e6, massNote: ['4,3 millones de soles', '4.3 million suns'], ra: 266.4168, dec: -29.0078, pc: 8178, disc: 6200,
    text: ['El agujero negro del centro de la Vía Láctea. En 2022 se publicó su primera imagen. Traga muy poco gas, y por eso es tenue.', 'The black hole at the centre of the Milky Way. Its first image was published in 2022. It swallows very little gas, so it is faint.'] },
  { id: 'm87', name: ['M87*', 'M87*'], also: ['Pōwehi', 'Virgo A', 'primera imagen de un agujero negro', 'first black hole image'], cls: 'super', mass: 6.5e9, massNote: ['6500 millones de soles', '6.5 billion suns'], ra: 187.7059, dec: 12.3911, pc: 16.8e6, disc: 5200, jets: true,
    text: ['El primero del que se obtuvo una imagen, en 2019. Lanza un chorro de partículas casi a la velocidad de la luz, que se extiende miles de años luz.', 'The first ever imaged, in 2019. It launches a jet of particles at nearly the speed of light that stretches for thousands of light-years.'] },
  { id: 'ton-618', name: ['TON 618', 'TON 618'], also: ['Ton 618', 'cuásar', 'quasar'], cls: 'super', mass: 6.6e10, massNote: ['De 40 000 a 66 000 millones de soles', '40 to 66 billion suns'], ra: 187.1038, dec: 31.4772, pc: 5.59e9, disc: 9000,
    text: ['Uno de los más masivos que se han estimado. El gas que cae en él brilla más que galaxias enteras: es un cuásar. Su luz ha viajado unos 10 800 millones de años.', 'One of the most massive ever estimated. The gas falling into it outshines entire galaxies: it is a quasar. Its light has travelled for about 10.8 billion years.'], doubt: ['La masa se deduce del movimiento del gas y depende del método. Aquí se dibuja con 66 000 millones.', 'The mass is inferred from the motion of the gas and depends on the method. It is drawn here with 66 billion.'] },
  { id: 'oj-287', name: ['OJ 287', 'OJ 287'], also: ['blazar', 'blázar'], cls: 'binary', mass: 1.835e10, massNote: ['18 350 y 150 millones de soles', '18.35 billion and 150 million suns'], ra: 133.7036, dec: 20.1085, pc: 1.24e9, loose: true, disc: 7500, jets: true, second: { mass: 1.5e8, a: 32, e: 0.657, years: 12.06 },
    text: ['Da destellos que se repiten cada unos doce años. La explicación más estudiada es un agujero menor que atraviesa el disco del grande dos veces por vuelta.', 'It flares about every twelve years. The most studied explanation is a smaller hole that crosses the disc of the big one twice per orbit.'], doubt: ['No está confirmado que sean dos, y otros trabajos dan al grande unos 100 millones de soles, casi doscientas veces menos.', 'It is not confirmed that there are two, and other studies give the big one about 100 million suns, almost two hundred times less.'] },
  { id: 'gw150914', name: ['GW150914', 'GW150914'], also: ['fusión de agujeros negros', 'black hole merger', 'ondas gravitacionales', 'gravitational waves', 'LIGO'], cls: 'binary', mass: 65, massNote: ['36 y 29 soles', '36 and 29 suns'], ra: 120, dec: -70, pc: 376e6, loose: true, merger: { m1: 36, m2: 29, final: 62, z: 0.09 },
    text: ['La primera fusión de agujeros negros que se detectó, el 14 de septiembre de 2015, por las ondas gravitacionales que hizo llegar a los detectores LIGO.', 'The first black hole merger ever detected, on 14 September 2015, from the gravitational waves it sent to the LIGO detectors.'], doubt: ['Solo se conoce la zona del cielo de la que vino: el lugar dibujado es orientativo.', 'Only the region of sky it came from is known: the place drawn is a rough guide.'] },
]
const BY_PLACE = new Map(BLACK_HOLES.map((h) => [`bh-${h.id}`, h]))
export const holeOf = (place: string | null | undefined): BlackHole | undefined => BY_PLACE.get(place ?? '')

/** Lo que se puede quitar y poner para ver qué hace cada fenómeno. */
export const HOLE_PARTS = ['lens', 'disc', 'doppler', 'shift', 'jets', 'grid'] as const
export type HolePart = (typeof HOLE_PARTS)[number]
export const PART_INFO: Record<HolePart, { name: L; text: L }> = {
  lens: { name: ['Lente gravitacional', 'Gravitational lensing'], text: ['La gravedad curva la luz. Por eso se ve por encima la parte del disco que queda detrás, y las estrellas de alrededor se deforman en arcos. El aro fino pegado a la sombra es luz que ha dado media vuelta o más: el anillo de fotones.', 'Gravity bends light. That is why the part of the disc behind the hole appears above it, and nearby stars stretch into arcs. The thin ring hugging the shadow is light that has gone half a turn or more around: the photon ring.'] },
  disc: { name: ['Disco de acreción', 'Accretion disc'], text: ['Gas que gira cada vez más rápido y se calienta por el roce. Más cerca de tres veces el radio del horizonte ya no hay órbitas estables, y cae.', 'Gas that orbits ever faster and heats up by friction. Closer than three times the horizon radius there are no stable orbits, and it falls in.'] },
  doppler: { name: ['Efecto Doppler y luz concentrada', 'Doppler effect and beaming'], text: ['El gas llega a girar a la mitad de la velocidad de la luz. El lado que viene hacia ti se ve más brillante y azul; el que se aleja, más apagado y rojo.', 'The gas orbits at up to half the speed of light. The side coming towards you looks brighter and bluer; the receding side, dimmer and redder.'] },
  shift: { name: ['Corrimiento al rojo gravitacional', 'Gravitational redshift'], text: ['La luz pierde energía al salir de la gravedad: lo más cercano al agujero se ve más rojo y tenue.', 'Light loses energy climbing out of the gravity: what is closest to the hole looks redder and dimmer.'] },
  jets: { name: ['Chorros', 'Jets'], text: ['Algunos agujeros lanzan partículas por sus polos casi a la velocidad de la luz. No salen de dentro del horizonte: las empujan los campos magnéticos de alrededor.', 'Some holes shoot particles from their poles at almost the speed of light. They do not come from inside the horizon: the surrounding magnetic fields push them.'] },
  grid: { name: ['Cuadrícula de fondo', 'Background grid'], text: ['Una cuadrícula imaginaria muy lejana. Sirve para apreciar cuánto se deforma lo que hay detrás.', 'An imaginary grid far away. It helps to see how much the background is distorted.'] },
}
