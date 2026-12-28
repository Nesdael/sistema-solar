/** Ocho cúmulos de estrellas de la Vía Láctea: cuatro abiertos y cuatro globulares. */
import type { L } from './types'

export interface StarCluster {
  id: string
  name: L
  also: readonly string[]
  ra: number
  dec: number
  /** Distancia, en pársecs. */
  pc: number
  /** Radio que contiene la mitad de las estrellas, aproximado, en pársecs. */
  half: number
  globular: boolean
  /** Estrellas viejas aunque no sea globular, achatamiento y sitio propio: así se dibujan también las galaxias enanas. */
  old?: boolean
  flat?: number
  place?: string
  loose?: boolean
  stars: L
  age: L
  text: L
  /** Estrellas que se dibujan. */
  n: number
  /** Temperatura de las más calientes que quedan, en kelvins. */
  hot: number
  /** Son dos, separados este vector en pársecs. */
  twin?: readonly [number, number, number]
}
export const STAR_CLUSTERS: readonly StarCluster[] = [
  { id: 'pleiades', name: ['Pléyades', 'Pleiades'], also: ['M45', 'Las Siete Hermanas', 'Seven Sisters', 'Subaru'], ra: 56.75, dec: 24.117, pc: 135, half: 2.6, globular: false, stars: ['Más de 1000', 'More than 1,000'], age: ['De 75 a 150 millones de años', '75 to 150 million years'], text: ['El cúmulo más fácil de ver a simple vista. Sus estrellas azules son jóvenes: cuando nacieron, ya había dinosaurios en la Tierra.', 'The easiest cluster to see with the naked eye. Its blue stars are young: when they were born, dinosaurs already walked the Earth.'], n: 1100, hot: 13500 },
  { id: 'hyades', name: ['Híades', 'Hyades'], also: ['Melotte 25'], ra: 66.73, dec: 15.87, pc: 47, half: 3.6, globular: false, stars: ['Varios centenares', 'Several hundred'], age: ['Unos 625 millones de años', 'About 625 million years'], text: ['El cúmulo abierto más cercano. Dibuja la V de la cara de Tauro; Aldebarán, la estrella brillante que parece formar parte, está en realidad mucho más cerca.', 'The nearest open cluster. It traces the V of the face of Taurus; Aldebaran, the bright star that seems to belong to it, is actually much closer.'], n: 500, hot: 8200 },
  { id: 'beehive', name: ['Cúmulo del Pesebre', 'Beehive Cluster'], also: ['M44', 'Praesepe', 'Colmena'], ra: 130.1, dec: 19.67, pc: 182, half: 3.9, globular: false, stars: ['Alrededor de 1000', 'About 1,000'], age: ['De 600 a 700 millones de años', '600 to 700 million years'], text: ['Una mancha en Cáncer que Galileo separó en estrellas con su telescopio. Tiene casi la misma edad que las Híades.', 'A patch in Cancer that Galileo split into stars with his telescope. It is almost the same age as the Hyades.'], n: 1000, hot: 8000 },
  { id: 'double', name: ['Cúmulo Doble de Perseo', 'Double Cluster in Perseus'], also: ['NGC 869', 'NGC 884', 'h y chi Persei'], ra: 35.15, dec: 57.14, pc: 2310, half: 5, globular: false, stars: ['Miles', 'Thousands'], age: ['Unos 14 millones de años', 'About 14 million years'], text: ['Dos cúmulos vecinos y muy jóvenes, separados por unos cientos de años luz como mucho. Brillan en ellos cientos de estrellas azules y algunas supergigantes rojas.', 'Two very young neighbouring clusters, a few hundred light-years apart at most. Hundreds of blue stars and a few red supergiants shine in them.'], n: 2600, hot: 26000, twin: [18, 0, 25] },
  { id: 'omegacen', name: ['Omega Centauri', 'Omega Centauri'], also: ['NGC 5139'], ra: 201.697, dec: -47.479, pc: 5430, half: 7, globular: true, stars: ['Unos 10 millones', 'About 10 million'], age: ['Unos 12 000 millones de años', 'About 12 billion years'], text: ['El mayor globular de la Vía Láctea; puede ser el núcleo de una galaxia que la nuestra se tragó. En 2024 se hallaron indicios de un agujero negro de al menos 8200 masas solares en su centro.', 'The largest globular of the Milky Way; it may be the core of a galaxy that ours swallowed. In 2024 signs of a black hole of at least 8,200 solar masses were found at its centre.'], n: 42000, hot: 9500 },
  { id: '47tuc', name: ['47 Tucanae', '47 Tucanae'], also: ['NGC 104'], ra: 6.024, dec: -72.081, pc: 4450, half: 4.5, globular: true, stars: ['Cientos de miles', 'Hundreds of thousands'], age: ['Unos 12 000 millones de años', 'About 12 billion years'], text: ['El segundo globular más brillante del cielo. Su centro está tan lleno que algunas estrellas se han acercado hasta fundirse en una.', 'The second brightest globular in the sky. Its centre is so crowded that some stars have come close enough to merge into one.'], n: 34000, hot: 6500 },
  { id: 'm13', name: ['Cúmulo de Hércules', 'Hercules Cluster'], also: ['M13', 'NGC 6205', 'Arecibo'], ra: 250.42, dec: 36.46, pc: 6800, half: 3.6, globular: true, loose: true, stars: ['Cientos de miles', 'Hundreds of thousands'], age: ['Unos 11 700 millones de años', 'About 11.7 billion years'], text: ['El globular más conocido del hemisferio norte. Hacia él se envió en 1974 el mensaje de Arecibo, que tardará más de 20 000 años en llegar.', 'The best-known globular of the northern sky. The Arecibo message was sent towards it in 1974 and will take more than 20,000 years to arrive.'], n: 26000, hot: 10500 },
  { id: 'm4', name: ['Cúmulo globular M4', 'Globular cluster M4'], also: ['NGC 6121', 'Messier 4'], ra: 245.897, dec: -26.526, pc: 1700, half: 2.6, globular: true, loose: true, stars: ['Decenas de miles', 'Tens of thousands'], age: ['De 12 000 a 13 000 millones de años', '12 to 13 billion years'], text: ['Uno de los globulares más cercanos, junto a Antares en el cielo. En él hay un planeta que gira alrededor de un púlsar y una enana blanca.', 'One of the nearest globulars, next to Antares in the sky. It holds a planet orbiting a pulsar and a white dwarf.'], n: 15000, hot: 8500 },
]
/** El cúmulo entero, en radios de media masa. */
export const clusterReach = (c: StarCluster): number => c.half * (c.globular ? 7 : 4) + (c.twin ? c.twin[0] : 0)
const BY_ID = new Map(STAR_CLUSTERS.map((c) => [`sc-${c.id}`, c]))
export const starClusterOf = (place: string | null): StarCluster | undefined => (place ? BY_ID.get(place) : undefined)
