/** Doce galaxias para visitar: datos y textos. La forma en volumen la crea `engine/galaxyGen.ts`. */
import type { GalaxyId } from '@/engine/galaxyGen'
import type { L } from './types'

export type GalaxyClass = 'spiral' | 'barred' | 'elliptical' | 'lenticular' | 'irregular' | 'starburst' | 'interacting' | 'ring'
export interface GalaxyInfo {
  id: GalaxyId | 'milkyway'
  /** Lugar en el mapa: las del Grupo Local ya están en el catálogo. */
  place: string
  name: L
  also: readonly string[]
  /** Posición, si no está en el Grupo Local: ascensión recta, declinación y distancia en pársecs. */
  at?: readonly [ra: number, dec: number, pc: number]
  /** Mitad del cubo que la contiene, en pársecs. */
  radius: number
  /** Ángulo de posición del eje mayor e inclinación, en grados. `near`: signo del lado más cercano. */
  pa: number
  tilt: number
  near: 1 | -1
  cls: GalaxyClass
  active?: boolean
  /** Clasificación de los astrónomos. */
  type: string
  /** Diámetro aproximado, en años luz. */
  span: number
  stars?: L
  /** Agujero negro central, en masas solares. */
  hole?: number
  noHole?: boolean
  text: L
  /** Velocidad de giro de las estrellas, en km/s; sin ella no se puede ver girar. */
  speed?: number
  /** Sentido de giro visto desde la Tierra; por defecto, contrario a las agujas del reloj. */
  clockwise?: boolean
  /** Cúmulos globulares que se dibujan. */
  globulars: number
  loose?: boolean
  gain: number
  dust: number
  /** Estrellas viejas, jóvenes, y nebulosas o chorro. */
  colours: readonly [string, string, string]
}
const WARM = '#ffcf95', BLUE = '#8fb6ff', PINK = '#ff4d70'
const trillion: L = ['Alrededor de un billón', 'About a trillion']

export const GALAXIES: readonly GalaxyInfo[] = [
  { id: 'milkyway', place: 'gal-milky-way', name: ['Vía Láctea', 'Milky Way'], also: ['nuestra galaxia', 'our galaxy', 'Milky Way'], radius: 17000, pa: 0, tilt: 0, near: 1, cls: 'barred', type: 'SBbc', span: 100000, stars: ['De 100 000 a 400 000 millones', '100 to 400 billion'], hole: 4.3e6, speed: 230, globulars: 0, text: ['Nuestra galaxia. El Sol está a unos 26 700 años luz del centro y tarda unos 230 millones de años en dar una vuelta. Nadie la ha visto desde fuera.', 'Our galaxy. The Sun is about 26,700 light-years from the centre and takes some 230 million years to go around. Nobody has ever seen it from outside.'], gain: 1, dust: 1, colours: [WARM, BLUE, PINK] },
  { id: 'andromeda', place: 'gal-andromeda', name: ['Andrómeda', 'Andromeda'], also: ['M31', 'NGC 224'], radius: 30000, pa: 38, tilt: 77, near: -1, cls: 'spiral', type: 'SA(s)b', span: 152000, stars: trillion, hole: 1.4e8, speed: 230, globulars: 260, text: ['La mayor galaxia del Grupo Local y lo más lejano que se ve a simple vista con facilidad. Se acerca a la Vía Láctea; los últimos cálculos dan cerca de un 50 % de probabilidad de que se fusionen en los próximos 10 000 millones de años.', 'The largest galaxy in the Local Group and the farthest thing easily seen with the naked eye. It is approaching the Milky Way; recent calculations give about a 50% chance that they merge within the next 10 billion years.'], gain: 1.02, dust: 75, colours: [WARM, BLUE, PINK] },
  { id: 'triangulum', place: 'gal-triangulum', name: ['Galaxia del Triángulo', 'Triangulum Galaxy'], also: ['M33', 'NGC 598'], radius: 10500, pa: 23, tilt: 54, near: -1, cls: 'spiral', type: 'SA(s)cd', span: 60000, stars: ['Unos 40 000 millones', 'About 40 billion'], noHole: true, speed: 110, globulars: 40, text: ['Tercera galaxia del Grupo Local por tamaño. Apenas tiene bulbo y no se ha encontrado un agujero negro gigante en su centro. Su nebulosa NGC 604 es una de las mayores que se conocen.', 'Third largest galaxy in the Local Group. It has almost no bulge, and no giant black hole has been found at its centre. Its nebula NGC 604 is one of the largest known.'], gain: 0.95, dust: 40, colours: ['#ffd9ae', BLUE, PINK] },
  { id: 'sombrero', place: 'gal-sombrero', name: ['Galaxia del Sombrero', 'Sombrero Galaxy'], also: ['M104', 'NGC 4594'], at: [189.998, -11.623, 9.55e6], radius: 14500, pa: 90, tilt: 84, near: 1, cls: 'spiral', type: 'SA(s)a', span: 100000, stars: ['Cientos de miles de millones', 'Hundreds of billions'], hole: 6.6e8, speed: 340, globulars: 900, text: ['La vemos casi de canto. Tiene un bulbo enorme, un anillo de polvo y unos 2000 cúmulos globulares, diez veces más que la Vía Láctea.', 'We see it almost edge-on. It has a huge bulge, a ring of dust and about 2,000 globular clusters, ten times as many as the Milky Way.'], gain: 1.02, dust: 110, colours: ['#ffd9ac', '#cfd8ff', PINK] },
  { id: 'whirlpool', place: 'gal-whirlpool', name: ['Galaxia del Remolino', 'Whirlpool Galaxy'], also: ['M51', 'NGC 5194', 'NGC 5195'], at: [202.47, 47.195, 8.6e6], radius: 15500, pa: -78, tilt: 22, near: 1, cls: 'interacting', type: 'SA(s)bc pec', span: 77000, stars: ['Más de 100 000 millones', 'More than 100 billion'], hole: 1e6, speed: 200, globulars: 90, text: ['La primera en la que se vio la forma espiral, en 1845. Una galaxia vecina más pequeña, NGC 5195, pasa junto a ella y realza sus brazos.', 'The first galaxy seen to have a spiral shape, in 1845. A smaller neighbour, NGC 5195, is passing by and strengthens its arms.'], gain: 1.02, dust: 70, colours: [WARM, BLUE, PINK] },
  { id: 'lmc', place: 'gal-lmc', name: ['Gran Nube de Magallanes', 'Large Magellanic Cloud'], also: ['LMC', 'GNM'], radius: 5600, pa: 140, tilt: 34, near: 1, cls: 'irregular', type: 'SB(s)m', span: 32000, stars: ['Unos 30 000 millones', 'About 30 billion'], speed: 80, clockwise: true, globulars: 16, text: ['Galaxia satélite que se ve a simple vista desde el hemisferio sur. En ella están la nebulosa de la Tarántula y los restos de la supernova de 1987.', 'Satellite galaxy visible to the naked eye from the southern hemisphere. It is home to the Tarantula Nebula and the remains of the 1987 supernova.'], gain: 0.88, dust: 20, colours: ['#ffdcb0', '#9cbcff', PINK] },
  { id: 'smc', place: 'gal-smc', name: ['Pequeña Nube de Magallanes', 'Small Magellanic Cloud'], also: ['SMC', 'PNM'], radius: 2900, pa: 45, tilt: 55, near: 1, cls: 'irregular', type: 'SB(s)m pec', span: 19000, stars: ['Unos 3000 millones', 'About 3 billion'], globulars: 8, text: ['Galaxia enana irregular. Sus estrellas variables sirvieron a Henrietta Leavitt para descubrir, en 1912, cómo medir distancias en el universo.', 'Irregular dwarf galaxy. In 1912 its variable stars let Henrietta Leavitt discover how to measure distances in the universe.'], gain: 0.82, dust: 14, colours: ['#ffdcb8', '#a4c2ff', PINK] },
  { id: 'm87', place: 'gal-m87', name: ['M87', 'M87'], also: ['Virgo A', 'NGC 4486', 'Messier 87', 'agujero negro', 'black hole', 'EHT'], at: [187.706, 12.391, 16.4e6], radius: 24000, pa: 0, tilt: 0, near: 1, cls: 'elliptical', active: true, type: 'E0-1 pec', span: 130000, stars: ['Varios billones', 'Several trillion'], hole: 6.5e9, globulars: 1500, text: ['Elíptica gigante en el centro del cúmulo de Virgo. Su agujero negro fue el primero del que se obtuvo una imagen, en 2019, y lanza un chorro de al menos 5000 años luz.', 'Giant elliptical at the centre of the Virgo Cluster. Its black hole was the first ever imaged, in 2019, and it fires a jet at least 5,000 light-years long.'], gain: 0.88, dust: 0, colours: ['#ffcd96', '#ffd8b0', '#7fb0ff'] },
  { id: 'cena', place: 'gal-cena', name: ['Centaurus A', 'Centaurus A'], also: ['NGC 5128', 'radiogalaxia', 'radio galaxy'], at: [201.365, -43.019, 3.8e6], radius: 10500, pa: 122, tilt: 73, near: 1, cls: 'lenticular', active: true, type: 'S0 pec', span: 60000, stars: ['Cientos de miles de millones', 'Hundreds of billions'], hole: 5.5e7, globulars: 420, text: ['La galaxia activa más cercana entre las grandes. La banda de polvo es lo que queda de una galaxia espiral que se tragó. Sus chorros no se ven a simple vista: brillan en radio y en rayos X.', 'The nearest large active galaxy. The band of dust is what remains of a spiral galaxy it swallowed. Its jets are invisible to the eye: they shine in radio and X-rays.'], gain: 0.95, dust: 75, colours: ['#ffd2a0', '#a8c4ff', '#8f7bff'] },
  { id: 'cigar', place: 'gal-cigar', name: ['Galaxia del Cigarro', 'Cigar Galaxy'], also: ['M82', 'NGC 3034'], at: [148.97, 69.68, 3.5e6], radius: 6500, pa: 65, tilt: 80, near: 1, cls: 'starburst', type: 'I0', span: 40000, stars: ['Unos 30 000 millones', 'About 30 billion'], hole: 3e7, globulars: 60, text: ['En su centro nacen estrellas unas diez veces más deprisa que en toda la Vía Láctea. Sus vientos expulsan hidrógeno caliente por encima y por debajo del disco. La causa fue el paso cercano de M81.', 'At its centre stars are born some ten times faster than in the whole Milky Way. Their winds blow hot hydrogen above and below the disc. A close passage of M81 triggered it.'], gain: 1.02, dust: 55, colours: ['#ffdcb4', '#b4cdff', '#ff4a4a'] },
  { id: 'antennae', place: 'gal-antennae', name: ['Galaxias de las Antenas', 'Antennae Galaxies'], also: ['NGC 4038', 'NGC 4039', 'choque', 'collision'], at: [180.471, -18.877, 22e6], radius: 42000, pa: 0, tilt: 0, near: 1, cls: 'interacting', type: 'SB(s)m pec', span: 500000, text: ['Dos espirales que empezaron a chocar hace unos cientos de millones de años. La gravedad ha lanzado dos colas larguísimas de estrellas, y donde se cruzan nacen miles de cúmulos.', 'Two spirals that began to collide a few hundred million years ago. Gravity has flung out two very long tails of stars, and thousands of clusters are being born where they overlap.'], globulars: 60, loose: true, gain: 1.09, dust: 70, colours: ['#ffcf9c', '#93b6ff', PINK] },
  { id: 'cartwheel', place: 'gal-cartwheel', name: ['Galaxia Rueda de Carro', 'Cartwheel Galaxy'], also: ['ESO 350-40', 'anillo', 'ring'], at: [9.421, -33.716, 150e6], radius: 27000, pa: 110, tilt: 41, near: 1, cls: 'ring', type: 'S pec', span: 145000, stars: ['Sin una cifra fiable', 'No reliable figure'], speed: 220, globulars: 0, loose: true, text: ['Otra galaxia la atravesó por el centro hace entre 200 y 400 millones de años. El golpe creó una onda que se expande, como en un estanque, y en el anillo nacen estrellas sin parar.', 'Another galaxy plunged through its centre 200 to 400 million years ago. The hit made an expanding wave, as in a pond, and stars are constantly being born in the ring.'], gain: 1.02, dust: 30, colours: ['#ffc58c', '#8fb4ff', PINK] },
]
const BY_PLACE = new Map(GALAXIES.map((g) => [g.place, g]))
export const galaxyOf = (place: string | null): GalaxyInfo | undefined => (place ? BY_PLACE.get(place) : undefined)
export const GALAXY_CLASS: Record<GalaxyClass, L> = { spiral: ['Galaxia espiral', 'Spiral galaxy'], barred: ['Galaxia espiral barrada', 'Barred spiral galaxy'], elliptical: ['Galaxia elíptica', 'Elliptical galaxy'], lenticular: ['Galaxia lenticular', 'Lenticular galaxy'], irregular: ['Galaxia irregular', 'Irregular galaxy'], starburst: ['Galaxia con brote de estrellas', 'Starburst galaxy'], interacting: ['Galaxias en interacción', 'Interacting galaxies'], ring: ['Galaxia de anillo', 'Ring galaxy'] }
