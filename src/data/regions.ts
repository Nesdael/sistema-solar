/** Regiones del sistema solar (CLAUDE2.md, §5): qué son, qué se sabe de ellas y desde dónde mirarlas. */
import type { Certainty, SourceId } from './evidence'
import known from './regions.json'
import type { L } from './types'

export type RegionId = 'mainbelt' | 'trojans' | 'kuiper' | 'scattered' | 'lagrange' | 'magneto' | 'vanallen' | 'heliosphere' | 'heliopause' | 'ism' | 'oort' | 'nine'
/** Hacia dónde mirar: por encima, a un lado de la corriente interestelar o a un lado del Sol. */
export type ViewFrom = 'above' | 'tilt' | 'nose' | 'side'
export interface RegionView {
  name: L
  /** Mundo en el centro; sin él, el Sol. */
  body?: string
  /** Lo que debe caber desde el centro: UA o radios del mundo. */
  span: number
  from: ViewFrom
}
export interface Region {
  id: RegionId
  name: L
  certainty: Certainty
  color: string
  text: L
  rows: readonly (readonly [L, L])[]
  note: L
  sources: readonly SourceId[]
  views: readonly [RegionView, ...RegionView[]]
}

const n = (x: number): L => [x.toLocaleString('es-ES').replace(/\./g, ' '), x.toLocaleString('en-US')]
const WHOLE: L = ['Vista completa', 'Full view'], ABOVE: L = ['Desde arriba', 'From above']
const greeks = n(known.known.greeks), others = n(known.known.trojansL5), disc = n(known.known.scattered)
const planet = (body: string, name: L, span: number): RegionView => ({ name, body, span, from: 'side' })

export const REGIONS: Record<RegionId, Region> = {
  mainbelt: {
    id: 'mainbelt', name: ['Cinturón principal', 'Main asteroid belt'], certainty: 'estimated', color: '#a8927c',
    text: ['Millones de rocas entre Marte y Júpiter, restos de un planeta que nunca llegó a formarse. Los huecos están donde la gravedad de Júpiter las expulsa.', 'Millions of rocks between Mars and Jupiter, leftovers of a planet that never formed. The gaps are where Jupiter’s gravity ejects them.'],
    rows: [[['Distancia al Sol', 'Distance from the Sun'], ['2,1–3,3 UA', '2.1–3.3 AU']], [['Asteroides conocidos', 'Known asteroids'], ['Más de 1,4 millones', 'Over 1.4 million']], [['Masa total', 'Total mass'], ['Menos que la Luna', 'Less than the Moon']]],
    note: ['Los puntos son una muestra repartida como las órbitas reales; no son asteroides concretos. En realidad hay casi un millón de kilómetros entre uno y otro.', 'The dots are a sample spread like the real orbits; they are not specific asteroids. In reality they are about a million kilometers apart.'],
    sources: ['sbdb', 'nasa'], views: [{ name: WHOLE, span: 3.6, from: 'tilt' }, { name: ABOVE, span: 3.6, from: 'above' }],
  },
  trojans: {
    id: 'trojans', name: ['Troyanos de Júpiter', 'Jupiter trojans'], certainty: 'observed', color: '#d08a5e',
    text: ['Dos enjambres que comparten la órbita de Júpiter: los griegos van unos 60° por delante y los troyanos, 60° por detrás. La sonda Lucy llegará a los primeros en agosto de 2027.', 'Two swarms that share Jupiter’s orbit: the Greeks run about 60° ahead and the Trojans 60° behind. The Lucy spacecraft will reach the first ones in August 2027.'],
    rows: [[['Griegos (L4), conocidos', 'Known Greeks (L4)'], greeks], [['Troyanos (L5), conocidos', 'Known Trojans (L5)'], others], [['Distancia al Sol', 'Distance from the Sun'], ['Unas 5,2 UA', 'About 5.2 AU']]],
    note: ['Cada punto es un asteroide real con su órbita medida; se muestran los más brillantes. Se mueven a la par de Júpiter, sin su vaivén lento de unos 150 años.', 'Each dot is a real asteroid with its measured orbit; the brightest are shown. They move in step with Jupiter, without their slow swing of about 150 years.'],
    sources: ['sbdb'], views: [{ name: ABOVE, span: 6.2, from: 'above' }, { name: ['De lado', 'Edge-on'], span: 6.2, from: 'tilt' }],
  },
  kuiper: {
    id: 'kuiper', name: ['Cinturón de Kuiper', 'Kuiper belt'], certainty: 'estimated', color: '#7fa3c4',
    text: ['Un anillo ancho de mundos helados más allá de Neptuno. Aquí están Plutón, Haumea y Makemake.', 'A broad ring of icy worlds beyond Neptune. Pluto, Haumea and Makemake live here.'],
    rows: [[['Distancia al Sol', 'Distance from the Sun'], ['30–50 UA', '30–50 AU']], [['Primero hallado, tras Plutón', 'First found after Pluto'], ['Albion, 1992', 'Albion, 1992']], [['Visitados por una sonda', 'Visited by a spacecraft'], ['Plutón y Arrokoth', 'Pluto and Arrokoth']]],
    note: ['Los puntos son una muestra repartida como las órbitas conocidas; no son objetos concretos.', 'The dots are a sample spread like the known orbits; they are not specific objects.'],
    sources: ['nasaKuiper'], views: [{ name: WHOLE, span: 50, from: 'tilt' }, { name: ABOVE, span: 50, from: 'above' }],
  },
  scattered: {
    id: 'scattered', name: ['Disco disperso', 'Scattered disc'], certainty: 'observed', color: '#c7a6e8',
    text: ['Mundos helados que Neptuno lanzó a órbitas muy alargadas e inclinadas. Eris es uno de ellos. De aquí salen muchos cometas de periodo corto.', 'Icy worlds that Neptune flung onto long, tilted orbits. Eris is one of them. Many short-period comets come from here.'],
    rows: [[['Se extiende hasta', 'Extends to'], ['Casi 1000 UA', 'Nearly 1,000 AU']], [['Conocidos', 'Known'], disc], [['Lo más cerca del Sol', 'Closest to the Sun'], ['30–40 UA', '30–40 AU']]],
    note: ['Los puntos vivos son objetos reales. Casi todos aparecen cerca del Sol porque más lejos no se ven con telescopio. Los tenues repiten sus órbitas en otras posiciones, para mostrar dónde estaría el resto.', 'Bright dots are real objects. Nearly all appear close to the Sun because telescopes cannot see them farther out. Faint dots repeat their orbits in other positions, to show where the rest would be.'],
    sources: ['sbdb', 'nasaKuiper'], views: [{ name: WHOLE, span: 130, from: 'tilt' }, { name: ['De cerca', 'Up close'], span: 60, from: 'tilt' }],
  },
  lagrange: {
    id: 'lagrange', name: ['Puntos de Lagrange', 'Lagrange points'], certainty: 'calculated', color: '#7ee0c0',
    text: ['Cinco lugares donde la gravedad de dos cuerpos y el giro se equilibran. Una nave puede acompañarlos allí con muy poco combustible.', 'Five places where the gravity of two bodies and their orbital motion balance out. A spacecraft can keep pace there with very little fuel.'],
    rows: [[['L1, hacia el Sol', 'L1, toward the Sun'], ['SOHO e IMAP', 'SOHO and IMAP']], [['L2, en la cara nocturna', 'L2, on the night side'], ['Webb y Euclid', 'Webb and Euclid']], [['L1 y L2 a la Tierra', 'L1 and L2 from Earth'], ['1,5 millones de km', '1.5 million km']], [['L4 y L5', 'L4 and L5'], ['Estables: allí se juntan asteroides', 'Stable: asteroids gather there']]],
    note: ['Las posiciones se calculan para cada fecha. En la escala visual, L1 y L2 se alejan de la Tierra para que se distingan. Las naves no están en el punto exacto: dan vueltas a su alrededor.', 'Positions are calculated for each date. In the visual scale, L1 and L2 are moved away from Earth so you can see them. Spacecraft are not at the exact point: they circle around it.'],
    sources: ['nasaLagrange', 'imap'],
    views: [{ name: ['Sol y Tierra', 'Sun and Earth'], span: 1.15, from: 'above' }, { name: ['Cerca de la Tierra', 'Near Earth'], body: 'earth', span: 250, from: 'above' }, { name: ['Tierra y Luna', 'Earth and Moon'], body: 'earth', span: 75, from: 'above' }, { name: ['Sol y Júpiter', 'Sun and Jupiter'], span: 6, from: 'above' }],
  },
  magneto: {
    id: 'magneto', name: ['Magnetosferas', 'Magnetospheres'], certainty: 'estimated', color: '#6fb8ff',
    text: ['La burbuja magnética que protege a un planeta del viento solar. El Sol la aplasta por delante y la estira por detrás en una cola enorme.', 'The magnetic bubble that shields a planet from the solar wind. The Sun squashes it in front and stretches it into a huge tail behind.'],
    rows: [],
    note: ['El tamaño y la inclinación son los medidos; crecen y menguan con el viento solar. Las líneas siguen un modelo sencillo, y el campo real es invisible. Venus y Marte no tienen campo magnético global.', 'Size and tilt are as measured; they grow and shrink with the solar wind. The lines follow a simple model, and the real field is invisible. Venus and Mars have no global magnetic field.'],
    sources: ['bagenal', 'shue97'],
    views: [planet('earth', ['Tierra', 'Earth'], 34), planet('jupiter', ['Júpiter', 'Jupiter'], 250), planet('saturn', ['Saturno', 'Saturn'], 72), planet('uranus', ['Urano', 'Uranus'], 60), planet('neptune', ['Neptuno', 'Neptune'], 84), planet('mercury', ['Mercurio', 'Mercury'], 4.6)],
  },
  vanallen: {
    id: 'vanallen', name: ['Cinturones de Van Allen', 'Van Allen belts'], certainty: 'estimated', color: '#ff8a4a',
    text: ['Dos anillos de partículas muy rápidas que el campo magnético de la Tierra mantiene atrapadas. Dañan la electrónica de los satélites y son un riesgo para los astronautas.', 'Two rings of very fast particles trapped by Earth’s magnetic field. They damage satellite electronics and are a hazard for astronauts.'],
    rows: [[['Cinturón interior', 'Inner belt'], ['1000–12 000 km, sobre todo protones', '1,000–12,000 km, mostly protons']], [['Cinturón exterior', 'Outer belt'], ['13 000–60 000 km, sobre todo electrones', '13,000–60,000 km, mostly electrons']], [['Descubiertos', 'Discovered'], ['Explorer 1 y 3, 1958', 'Explorer 1 and 3, 1958']]],
    note: ['Son invisibles: el color solo los distingue. Su forma es una media, porque cambian con cada tormenta solar. La Estación Espacial vuela por debajo casi siempre.', 'They are invisible: color only tells them apart. Their shape is an average, because they change with each solar storm. The Space Station flies below them almost all the time.'],
    sources: ['nasaVanAllen'], views: [{ name: ['De lado', 'Edge-on'], body: 'earth', span: 7.4, from: 'side' }, { name: ABOVE, body: 'earth', span: 7.4, from: 'above' }],
  },
  heliosphere: {
    id: 'heliosphere', name: ['Heliosfera', 'Heliosphere'], certainty: 'estimated', color: '#6aa8ff',
    text: ['La burbuja que infla el viento solar. Encierra todos los planetas y frena buena parte de los rayos cósmicos que llegan de la galaxia.', 'The bubble inflated by the solar wind. It holds every planet and blocks much of the cosmic radiation arriving from the galaxy.'],
    rows: [[['Choque de terminación', 'Termination shock'], ['94 UA (Voyager 1, 2004) y 84 UA (Voyager 2, 2007)', '94 AU (Voyager 1, 2004) and 84 AU (Voyager 2, 2007)']], [['Viento solar', 'Solar wind'], ['Unos 400 km/s', 'About 400 km/s']], [['Longitud de la cola', 'Tail length'], ['Desconocida', 'Unknown']]],
    note: ['Solo dos naves la han cruzado. El resto de la forma sale de un modelo sencillo de 1961, y hoy se discute si la cola es larga o corta. El viento se muestra millones de veces más rápido.', 'Only two spacecraft have crossed it. The rest of the shape comes from a simple 1961 model, and whether the tail is long or short is still debated. The wind is shown millions of times faster.'],
    sources: ['voyager', 'parker61', 'mccomas15'], views: [{ name: ['De lado', 'Edge-on'], span: 230, from: 'nose' }, { name: ABOVE, span: 230, from: 'above' }],
  },
  heliopause: {
    id: 'heliopause', name: ['Heliopausa', 'Heliopause'], certainty: 'observed', color: '#9b8cff',
    text: ['La frontera donde el viento solar deja de empujar y empieza el espacio entre las estrellas. Las dos Voyager son las únicas naves que la han cruzado.', 'The border where the solar wind stops pushing and the space between the stars begins. The two Voyagers are the only spacecraft to have crossed it.'],
    rows: [[['Voyager 1 la cruzó', 'Voyager 1 crossed it'], ['25 ago 2012, a 121,6 UA', 'Aug 25, 2012, at 121.6 AU']], [['Voyager 2 la cruzó', 'Voyager 2 crossed it'], ['5 nov 2018, a 119 UA', 'Nov 5, 2018, at 119 AU']]],
    note: ['Los dos cruces son medidas reales. El resto es un modelo que pasa a menos del 6 % de ambos; la frontera se mueve con la actividad del Sol.', 'Both crossings are real measurements. The rest is a model that passes within 6% of them; the border moves with solar activity.'],
    sources: ['voyager', 'horizons', 'parker61'], views: [{ name: ['Los dos cruces', 'Both crossings'], span: 170, from: 'nose' }, { name: WHOLE, span: 230, from: 'tilt' }],
  },
  ism: {
    id: 'ism', name: ['Medio interestelar', 'Interstellar medium'], certainty: 'estimated', color: '#e6a56a',
    text: ['El gas muy tenue que hay entre las estrellas. El Sol atraviesa una nube de unos 30 años luz, y por eso nos llega como un viento desde Ofiuco y Escorpio.', 'The very thin gas between the stars. The Sun is crossing a cloud about 30 light-years wide, so it reaches us as a wind from Ophiuchus and Scorpius.'],
    rows: [[['Velocidad', 'Speed'], ['25,4 km/s', '25.4 km/s']], [['Temperatura', 'Temperature'], ['Unos 7500 K', 'About 7,500 K']], [['Densidad', 'Density'], ['Unos 0,3 átomos por cm³', 'About 0.3 atoms per cm³']]],
    note: ['La dirección, la velocidad y la temperatura las midió el satélite IBEX. Las líneas rodean la heliosfera según un modelo sencillo. A esa velocidad quizá no haya un choque delante, sino una onda suave.', 'The IBEX satellite measured the direction, speed and temperature. The lines flow around the heliosphere following a simple model. At that speed there may be no shock ahead, only a gentle wave.'],
    sources: ['mccomas15', 'mccomas12', 'parker61'], views: [{ name: ['De lado', 'Edge-on'], span: 330, from: 'nose' }, { name: ABOVE, span: 330, from: 'above' }],
  },
  oort: {
    id: 'oort', name: ['Nube de Oort', 'Oort cloud'], certainty: 'hypothesis', color: '#9fc4e6',
    text: ['Una cáscara inmensa de cuerpos helados que rodearía todo el sistema solar. Nadie ha visto uno allí: se deduce de los cometas que llegan desde todas las direcciones.', 'A vast shell of icy bodies thought to surround the whole solar system. No one has seen one there: it is inferred from comets that arrive from every direction.'],
    rows: [[['Empieza a', 'Begins at'], ['2000–5000 UA', '2,000–5,000 AU']], [['Termina a', 'Ends at'], ['10 000–100 000 UA', '10,000–100,000 AU']], [['Cuerpos helados', 'Icy bodies'], ['Cientos de miles de millones o más', 'Hundreds of billions or more']], [['La Voyager 1 llegará en', 'Voyager 1 will arrive in'], ['Unos 300 años', 'About 300 years']]],
    note: ['Todos los puntos son inventados según los modelos: una nube interior aplastada y otra exterior redonda. En la escala visual está muchísimo más cerca de lo real.', 'Every dot is invented from the models: a flattened inner cloud and a round outer one. In the visual scale it is far, far closer than in reality.'],
    sources: ['nasaOort'], views: [{ name: WHOLE, span: 60000, from: 'tilt' }, { name: ['Nube interior', 'Inner cloud'], span: 11000, from: 'tilt' }],
  },
  nine: {
    id: 'nine', name: ['Planeta Nueve', 'Planet Nine'], certainty: 'hypothesis', color: '#ff9f6b',
    text: ['Un planeta que quizá no exista. Algunos astrónomos lo proponen porque las órbitas de varios mundos lejanos, como Sedna, parecen agrupadas. Otros creen que es un efecto de dónde se ha buscado.', 'A planet that may not exist. Some astronomers propose it because the orbits of several distant worlds, such as Sedna, seem clustered. Others think it is an effect of where we have searched.'],
    rows: [[['Masa propuesta', 'Proposed mass'], ['4–8 veces la Tierra', '4–8 times Earth']], [['Distancia media', 'Mean distance'], ['Unas 260–520 UA', 'About 260–520 AU']], [['Dónde estaría hoy', 'Where it would be today'], ['Se desconoce', 'Unknown']], [['Ya descartado', 'Already ruled out'], ['El 78 % de las opciones de 2021', '78% of the 2021 options']]],
    note: ['En naranja, tres órbitas propuestas en 2021 y 2025. No se dibuja ningún planeta, porque nadie lo ha visto. En azul, órbitas reales de seis mundos muy lejanos.', 'In orange, three orbits proposed in 2021 and 2025. No planet is drawn, because no one has seen it. In blue, the real orbits of six very distant worlds.'],
    sources: ['brown21', 'siraj25', 'brown24', 'sbdb'], views: [{ name: ABOVE, span: 560, from: 'above' }, { name: ['De lado', 'Edge-on'], span: 560, from: 'tilt' }],
  },
}
export const REGION_IDS = Object.keys(REGIONS) as RegionId[]
/** Orden en el menú. El Planeta Nueve va aparte: es solo una hipótesis. */
export const REGION_GROUPS: readonly (readonly RegionId[])[] = [['mainbelt', 'trojans', 'kuiper', 'scattered'], ['lagrange', 'magneto', 'vanallen'], ['heliosphere', 'heliopause', 'ism', 'oort']]

/** Datos de cada magnetosfera, por planeta. */
export const MAGNETO_ROWS: Record<string, readonly (readonly [L, L])[]> = Object.fromEntries((
  [
    ['earth', ['Unas 10 veces el radio terrestre', 'About 10 Earth radii'], ['Unos 9°', 'About 9°'], ['Nos protege y crea las auroras', 'It shields us and creates the auroras']],
    ['jupiter', ['45–100 radios de Júpiter', '45–100 Jupiter radii'], ['Unos 10°', 'About 10°'], ['La mayor: su cola llega a la órbita de Saturno', 'The largest: its tail reaches Saturn’s orbit']],
    ['saturn', ['16–27 radios de Saturno', '16–27 Saturn radii'], ['Menos de 0,5°', 'Less than 0.5°'], ['Casi alineada con el eje de giro', 'Almost aligned with the spin axis']],
    ['uranus', ['Unos 18 radios de Urano', 'About 18 Uranus radii'], ['59°', '59°'], ['Torcida y descentrada; solo la midió la Voyager 2', 'Tilted and off-center; only Voyager 2 measured it']],
    ['neptune', ['23–26 radios de Neptuno', '23–26 Neptune radii'], ['47°', '47°'], ['Torcida y descentrada; solo la midió la Voyager 2', 'Tilted and off-center; only Voyager 2 measured it']],
    ['mercury', ['1,4 radios de Mercurio', '1.4 Mercury radii'], ['Casi 0°', 'Almost 0°'], ['Tan débil que a veces el viento solar toca el suelo', 'So weak that the solar wind sometimes hits the ground']],
  ] as const).map(([id, size, tilt, fact]) => [id, [[['Llega hacia el Sol hasta', 'Extends sunward to'], size], [['Inclinación del campo', 'Field tilt'], tilt], [['Destaca por', 'Known for'], fact]]]))

/** Órbitas propuestas para el Planeta Nueve: Brown y Batygin 2021 (mediana y mejor modelo) y Siraj et al. 2025. */
export const NINE_ORBITS = [
  { a: 380, e: 0.21, i: 16, node: 97, peri: 254 - 97 },
  { a: 300, e: 0.15, i: 17, node: 108, peri: 254 - 108 },
  { a: 290, e: 0.29, i: 6.8, node: 97, peri: 246 - 97 },
] as const
/** Mundos muy lejanos cuya agrupación motiva la hipótesis (JPL SBDB, época 2461200.5). */
export const FAR_ORBITS = [
  { a: 544, e: 0.86, i: 11.9, node: 145, peri: 311 }, { a: 268, e: 0.699, i: 24, node: 91, peri: 294 }, { a: 342, e: 0.862, i: 25.5, node: 66, peri: 327 },
  { a: 304, e: 0.844, i: 18, node: 35, peri: 342 }, { a: 480, e: 0.904, i: 12.4, node: 105, peri: 263 }, { a: 360, e: 0.865, i: 21.5, node: 131, peri: 347 },
] as const
