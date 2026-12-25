import type { Level } from '@/astronomy/cosmos'
import type { RegionId } from './regions'
import type { L } from './types'

/** Movimiento de la cámara mientras se mira: rodear, subir, acercarse o alejarse. */
export type Glide = 'orbit' | 'rise' | 'push' | 'pull'
export interface Stop { body?: string; /** Lugar más allá del sistema solar. */ deep?: string; level?: Level; region?: RegionId; /** Vista guardada: ruta y parámetros. */ link?: string; seconds: number; glide?: Glide; /** Distancia respecto a la habitual. */ zoom?: number; /** Ángulo entre el Sol y la cámara, en radianes. */ phase?: number; text?: L }
export interface CineTour { id: string; name: L; note: L; stops: readonly Stop[] }

const s = (body: string, seconds: number, glide: Glide, text?: L, more: Partial<Stop> = {}): Stop => ({ body, seconds, glide, ...(text ? { text } : {}), ...more })
const d = (deep: string, seconds: number, glide: Glide, text: L): Stop => ({ deep, seconds, glide, text })
const v = (level: Level, seconds: number, text: L): Stop => ({ level, seconds, glide: 'orbit', text })

export const CINE_TOURS: readonly CineTour[] = [
  { id: 'planets', name: ['Los ocho planetas', 'The eight planets'], note: ['Del más cercano al Sol al más lejano', 'From the closest to the Sun to the farthest'], stops: [
    s('mercury', 9, 'orbit', ['El más pequeño y el más rápido', 'The smallest and the fastest']), s('venus', 9, 'push', ['Un horno bajo las nubes', 'A furnace under the clouds']), s('earth', 12, 'orbit', ['El único con océanos a la vista', 'The only one with visible oceans'], { phase: 1.3 }), s('mars', 9, 'rise', ['Un desierto con hielo en los polos', 'A desert with ice at its poles']),
    s('jupiter', 12, 'orbit', ['Cabrían en él unas 1300 Tierras', 'About 1300 Earths would fit inside']), s('saturn', 13, 'rise', ['Anillos de hielo de unos metros de grosor', 'Rings of ice just meters thick'], { zoom: 0.85 }), s('uranus', 9, 'pull', ['Gira tumbado sobre su órbita', 'It spins lying on its side']), s('neptune', 10, 'push', ['Los vientos más rápidos del sistema solar', 'The fastest winds in the solar system']),
  ] },
  { id: 'moons', name: ['Las lunas más interesantes', 'The most interesting moons'], note: ['Volcanes, océanos ocultos y lagos de metano', 'Volcanoes, hidden oceans and methane lakes'], stops: [
    s('moon', 9, 'orbit', ['La única que hemos pisado', 'The only one we have walked on']), s('io', 10, 'push', ['El mundo con más volcanes activos', 'The world with the most active volcanoes']), s('europa', 10, 'orbit', ['Un océano bajo el hielo', 'An ocean beneath the ice']), s('ganymede', 8, 'rise', ['La luna más grande', 'The largest moon']),
    s('enceladus', 11, 'push', ['Géiseres de agua que salen al espacio', 'Water geysers reaching into space']), s('titan', 10, 'orbit', ['Ríos y mares de metano', 'Rivers and seas of methane']), s('iapetus', 8, 'orbit', ['Una cara oscura y otra clara', 'One dark side and one bright side']), s('miranda', 8, 'rise', ['Acantilados de hasta 20 km', 'Cliffs up to 20 km high']), s('triton', 10, 'pull', ['Gira al revés que Neptuno', 'It orbits backwards around Neptune']),
  ] },
  { id: 'extremes', name: ['Los mundos más extremos', 'The most extreme worlds'], note: ['Los récords del sistema solar', 'The records of the solar system'], stops: [
    s('sun', 11, 'orbit', ['El 99,8 % de toda la masa', '99.8 % of all the mass']), s('venus', 9, 'orbit', ['El más caliente: unos 465 °C', 'The hottest: about 465 °C']), s('mars', 9, 'push', ['El volcán más alto: el monte Olimpo', 'The tallest volcano: Olympus Mons']), s('io', 9, 'orbit', ['El más volcánico', 'The most volcanic']),
    s('jupiter', 10, 'push', ['El más grande', 'The largest']), s('haumea', 9, 'orbit', ['Gira en menos de cuatro horas y está achatado', 'It spins in under four hours and is flattened']), s('neptune', 9, 'orbit', ['El más ventoso', 'The windiest']), s('sedna', 9, 'pull', ['Tarda más de diez mil años en dar una vuelta al Sol', 'It takes over ten thousand years to orbit the Sun']),
  ] },
  { id: 'centre', name: ['Viaje al centro de la galaxia', 'Journey to the centre of the galaxy'], note: ['Del Sol a Sagitario A*', 'From the Sun to Sagittarius A*'], stops: [
    s('sun', 8, 'pull', ['Nuestro punto de partida', 'Our starting point']), v('stars', 9, ['Las estrellas vecinas; la mayoría no se ven a simple vista', 'The neighbouring stars; most are invisible to the naked eye']), d('neb-trifid', 10, 'orbit', ['Una nube en la dirección del centro', 'A cloud in the direction of the centre']),
    d('sc-m4', 10, 'orbit', ['Un cúmulo de estrellas casi tan viejo como la galaxia', 'A star cluster almost as old as the galaxy']), v('galaxy', 12, ['La Vía Láctea desde fuera, como nadie la ha visto', 'The Milky Way from outside, as nobody has seen it']), d('centre', 14, 'push', ['En el centro, un agujero negro de unos 4,3 millones de soles', 'At the centre, a black hole of about 4.3 million suns']),
  ] },
  { id: 'birth', name: ['El nacimiento de las estrellas', 'The birth of the stars'], note: ['De la nube fría al cúmulo joven', 'From the cold cloud to the young cluster'], stops: [
    d('neb-horsehead', 11, 'orbit', ['Todo empieza en una nube fría y oscura de gas y polvo', 'It all begins in a cold, dark cloud of gas and dust']), d('neb-pillars', 12, 'orbit', ['La gravedad aprieta el gas; dentro de estas columnas se forman estrellas', 'Gravity squeezes the gas; stars are forming inside these columns']), d('neb-orion', 12, 'push', ['Las recién nacidas iluminan la nube. Algunas tienen discos de los que pueden salir planetas', 'The newborns light up the cloud. Some have discs that may form planets']),
    d('neb-carina', 11, 'orbit', ['Las más masivas brillan mucho y viven poco', 'The most massive ones shine brightly and live briefly']), d('sc-pleiades', 11, 'orbit', ['La nube desaparece y queda un cúmulo de estrellas jóvenes', 'The cloud disappears, leaving a cluster of young stars']), s('sun', 11, 'orbit', ['El Sol también nació así, hace unos 4600 millones de años', 'The Sun was born this way too, about 4.6 billion years ago']),
  ] },
  { id: 'andromeda', name: ['Un viaje hasta Andrómeda', 'A journey to Andromeda'], note: ['2,5 millones de años luz', '2.5 million light-years'], stops: [
    s('earth', 8, 'pull', ['Salimos de casa', 'We leave home'], { phase: 1.3 }), v('stars', 9, ['El vecindario del Sol', 'The Sun’s neighbourhood']), v('galaxy', 11, ['Dejamos atrás la Vía Láctea', 'We leave the Milky Way behind']), d('gal-lmc', 10, 'orbit', ['La Gran Nube de Magallanes, una galaxia que acompaña a la nuestra', 'The Large Magellanic Cloud, a galaxy that accompanies ours']),
    v('local', 10, ['El Grupo Local: dos grandes espirales y muchas galaxias pequeñas', 'The Local Group: two great spirals and many small galaxies']), d('gal-andromeda', 16, 'push', ['La luz que vemos hoy salió de aquí hace 2,5 millones de años', 'The light we see today left here 2.5 million years ago']),
  ] },
  { id: 'universe', name: ['De la Tierra al universo observable', 'From Earth to the observable universe'], note: ['Cada paso, mucho más lejos que el anterior', 'Each step, much farther than the last'], stops: [
    s('earth', 8, 'pull', ['Nuestra casa', 'Our home'], { phase: 1.2 }), v('outer', 8, ['Los planetas del Sol', 'The Sun’s planets']), v('oort', 9, ['La nube de Oort, deducida de las órbitas de los cometas', 'The Oort cloud, inferred from the orbits of comets']), v('stars', 9, ['Las estrellas más cercanas', 'The nearest stars']), v('galaxy', 10, ['Una galaxia de al menos cien mil millones de estrellas', 'A galaxy of at least a hundred billion stars']),
    v('local', 9, ['El Grupo Local', 'The Local Group']), v('virgo', 9, ['Cada punto es una galaxia', 'Each point is a galaxy']), v('laniakea', 10, ['Laniakea, la cuenca de galaxias en la que vivimos', 'Laniakea, the basin of galaxies we live in']), v('web', 11, ['La red cósmica: filamentos y vacíos. Fuera del centro es una simulación', 'The cosmic web: filaments and voids. Beyond the centre it is a simulation']), v('universe', 15, ['Lo más lejos que podemos ver, no el final del universo', 'The farthest we can see, not the end of the universe']),
  ] },
]

/** Escenas del protector de pantalla, en orden aleatorio. */
export const SAVER: readonly Stop[] = [
  s('earth', 22, 'orbit', undefined, { phase: 1.6 }), s('saturn', 24, 'rise', undefined, { zoom: 0.8 }), s('jupiter', 22, 'orbit'), s('moon', 18, 'orbit', undefined, { phase: 1.4 }), s('mars', 20, 'push'), s('sun', 18, 'orbit'),
  s('neptune', 18, 'pull'), s('europa', 18, 'orbit'), s('titan', 18, 'rise'), s('uranus', 18, 'orbit'), s('io', 18, 'orbit'), s('pluto', 18, 'push'), s('enceladus', 18, 'orbit', undefined, { phase: 2 }), s('iss', 18, 'orbit'),
]
