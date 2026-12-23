/** Cometas y objetos llegados de otras estrellas. Fuentes: JPL SBDB y Horizons, NASA, ESA y los artículos de SCIENTIFIC_SOURCES.md. */
import type { BodyData, L } from './types'

const SHAPED: L = ['La coma y las colas se dibujan según la distancia al Sol; su aspecto y el del núcleo son una recreación.', 'The coma and tails are drawn according to the distance from the Sun; their look and that of the nucleus are a recreation.']

export const COMETS: readonly BodyData[] = [
  {
    id: 'halley', kind: 'comet', parent: 'sun', name: ['Cometa Halley', 'Halley’s Comet'], subtitle: ['Cometa 1P', 'Comet 1P'], color: '#A9D8F0',
    radiusKm: 5.5, axesKm: [7.45, 4.1, 4.1], massKg: 2.2e14, distAu: 17.9, yearDays: 27700, ecc: 0.967, rotationH: 52.8,
    discovery: ['Observado desde al menos 240 a. C.; Halley predijo su regreso en 1705', 'Observed since at least 240 BC; Halley predicted its return in 1705'],
    desc: ['El cometa más famoso. Vuelve cada 75 o 76 años; pasó por el punto más lejano de su órbita en diciembre de 2023.', 'The most famous comet. It returns every 75 or 76 years and passed the far point of its orbit in December 2023.'],
    features: [['Gira alrededor del Sol en sentido contrario a los planetas', 'It circles the Sun in the opposite direction to the planets'], ['Núcleo de unos 15 km de largo, más oscuro que el carbón', 'A nucleus about 15 km long, darker than coal']],
    missions: [{ year: '1986', name: 'Vega 1 / 2', note: ['Primeras imágenes de un núcleo cometario (URSS)', 'First images of a comet nucleus (USSR)'] }, { year: '1986', name: 'Giotto', note: ['Pasó a menos de 600 km del núcleo (ESA)', 'Passed within 600 km of the nucleus (ESA)'] }],
    facts: [['Volverá al interior del sistema solar en julio de 2061.', 'It will return to the inner solar system in July 2061.'], ['Aparece bordado en el tapiz de Bayeux (1066).', 'It is embroidered on the Bayeux Tapestry (1066).'], ['Origina las lluvias de meteoros Eta Acuáridas y Oriónidas.', 'It causes the Eta Aquariid and Orionid meteor showers.'], ['En 2061 pasará mucho más cerca de nosotros que en 1986 y se verá bastante más brillante.', 'In 2061 it will pass in a much better position for us than in 1986 and look considerably brighter.']],
    caveat: SHAPED,
  },
  {
    id: 'encke', kind: 'comet', parent: 'sun', name: ['Cometa Encke', 'Comet Encke'], subtitle: ['Cometa 2P', 'Comet 2P'], color: '#A9E8DC',
    radiusKm: 2.4, distAu: 2.22, yearDays: 1206, ecc: 0.847, rotationH: 11,
    discovery: ['1786, Pierre Méchain; órbita calculada por Encke en 1819', '1786, Pierre Méchain; orbit computed by Encke in 1819'],
    desc: ['Tiene el período más corto entre los cometas brillantes: apenas 3,3 años por vuelta.', 'It has the shortest period of any bright comet: just 3.3 years per orbit.'],
    facts: [['Está asociado con las lluvias de meteoros Táuridas.', 'It is linked to the Taurid meteor showers.'], ['Fue el segundo cometa cuyo regreso se predijo.', 'It was the second comet whose return was predicted.'], ['En 2007 una eyección solar le arrancó la cola.', 'In 2007 a solar eruption tore off its tail.'], ['Su próximo paso junto al Sol es el 10 de febrero de 2027.', 'Its next pass by the Sun is on February 10, 2027.']],
    photos: [{ id: 'PIA07222', caption: ['Encke y su rastro de escombros, en infrarrojo (Spitzer, 2004)', 'Encke and its debris trail, in infrared (Spitzer, 2004)'], credit: 'NASA/JPL-Caltech/Univ. of Minnesota' }],
    caveat: SHAPED,
  },
  {
    id: 'churyumov', kind: 'comet', parent: 'sun', name: ['67P/Churiúmov-Guerasimenko', '67P/Churyumov–Gerasimenko'], subtitle: ['Cometa 67P', 'Comet 67P'], color: '#C7C9D9',
    radiusKm: 1.65, axesKm: [2.52, 1.85, 1.63], massKg: 9.98e12, distAu: 3.46, yearDays: 2350, ecc: 0.641, rotationH: 12.4,
    discovery: ['1969, Klim Churiúmov y Svetlana Guerasimenko', '1969, Klim Churyumov and Svetlana Gerasimenko'],
    desc: ['El cometa con forma de patito de goma que la sonda Rosetta acompañó durante dos años.', 'The rubber-duck-shaped comet that the Rosetta probe escorted for two years.'],
    features: [['Dos lóbulos de 4,1 y 2,6 km unidos por un cuello', 'Two lobes, 4.1 and 2.6 km long, joined by a neck'], ['Tan poroso que flotaría en el agua', 'So porous it would float on water']],
    missions: [{ year: '2014', name: 'Rosetta', note: ['Primera nave en orbitar un cometa (ESA)', 'First spacecraft to orbit a comet (ESA)'] }, { year: '2014', name: 'Philae', note: ['Primer aterrizaje en un cometa, el 12 de noviembre (ESA)', 'First landing on a comet, on November 12 (ESA)'] }, { year: '2016', name: 'Rosetta', note: ['Se posó sobre el cometa el 30 de septiembre y terminó la misión', 'Set down on the comet on September 30, ending the mission'] }],
    facts: [['Rosetta detectó en él el aminoácido glicina.', 'Rosetta detected the amino acid glycine there.'], ['Philae rebotó dos veces antes de detenerse.', 'Philae bounced twice before coming to rest.'], ['Sus dos lóbulos fueron cuerpos separados que se unieron lentamente.', 'Its two lobes were separate bodies that gently merged.'], ['Los chorros de gas acortaron su día unos 20 minutos durante el paso de 2015.', 'Its gas jets shortened its day by about 20 minutes during the 2015 pass.']],
    caveat: ['Forma real medida por Rosetta. El detalle fino, el color, la coma y las colas son una recreación.', 'Real shape measured by Rosetta. The fine detail, color, coma and tails are a recreation.'],
  },
  {
    id: 'halebopp', kind: 'comet', parent: 'sun', name: ['Hale-Bopp', 'Hale–Bopp'], subtitle: ['Cometa C/1995 O1', 'Comet C/1995 O1'], color: '#D8E6FF',
    radiusKm: 30, distAu: 177, yearDays: 862000, ecc: 0.995, rotationH: 11.35,
    discovery: ['1995, Alan Hale y Thomas Bopp', '1995, Alan Hale and Thomas Bopp'],
    desc: ['El gran cometa de 1997, visible a simple vista durante un récord de 18 meses.', 'The great comet of 1997, visible to the naked eye for a record 18 months.'],
    features: [['Ya estaba activo más allá de la órbita de Júpiter', 'It was already active beyond Jupiter’s orbit'], ['Su órbita es casi perpendicular a la de los planetas', 'Its orbit is almost perpendicular to those of the planets']],
    facts: [['Volverá hacia el año 4385.', 'It will return around the year 4385.'], ['Su núcleo mide unos 60 km, enorme para un cometa.', 'Its nucleus is about 60 km across, huge for a comet.'], ['Mostró una tercera cola formada por átomos de sodio.', 'It showed a third tail made of sodium atoms.']],
    photos: [{ id: 'KSC-97pc472', caption: ['Hale-Bopp desde el Centro Espacial Kennedy, marzo de 1997', 'Hale–Bopp from Kennedy Space Center, March 1997'], credit: 'NASA/KSC' }, { id: 'sts083-507-023', caption: ['Hale-Bopp sobre el horizonte de la Tierra (Columbia, abril de 1997)', 'Hale–Bopp above Earth’s horizon (Columbia, April 1997)'], credit: 'NASA/JSC' }],
    caveat: SHAPED,
  },
  {
    id: 'neowise', kind: 'comet', parent: 'sun', name: ['NEOWISE', 'NEOWISE'], subtitle: ['Cometa C/2020 F3', 'Comet C/2020 F3'], color: '#FFDDB0',
    radiusKm: 2.5, distAu: 358, yearDays: 2480000, ecc: 0.9992, rotationH: 7.58,
    origin: ['Lleva el nombre del telescopio espacial de la NASA que lo descubrió.', 'It is named after the NASA space telescope that discovered it.'],
    discovery: ['27 de marzo de 2020, telescopio espacial NEOWISE', 'March 27, 2020, NEOWISE space telescope'],
    desc: ['El cometa del verano de 2020: el más brillante visto desde el hemisferio norte en más de veinte años.', 'The comet of summer 2020: the brightest seen from the northern hemisphere in more than twenty years.'],
    features: [['Pasó a 0,29 UA del Sol, más cerca que Mercurio', 'It passed 0.29 AU from the Sun, closer than Mercury'], ['Cola de polvo ancha y con franjas', 'A broad, banded dust tail']],
    facts: [['Vino de una órbita de unos 4500 años y se marchó en otra de unos 6800: los planetas la alargaron.', 'It arrived on an orbit of about 4,500 years and left on one of about 6,800: the planets stretched it.'], ['Además de las de polvo y gas, se le vio una cola de sodio.', 'Besides its dust and gas tails, it showed a sodium tail.'], ['Los astronautas de la Estación Espacial lo fotografiaron saliendo por el horizonte.', 'Astronauts on the Space Station photographed it rising over the horizon.'], ['Pasó a 103 millones de km de la Tierra el 23 de julio de 2020.', 'It passed 103 million km from Earth on July 23, 2020.']],
    photos: [{ id: 'iss063e040094', caption: ['NEOWISE desde la Estación Espacial, 5 de julio de 2020', 'NEOWISE from the Space Station, July 5, 2020'], credit: 'NASA/JSC' }, { id: 'AFRC2020-0073-1', caption: ['NEOWISE al amanecer sobre un lago de California, julio de 2020', 'NEOWISE at dawn over a California lake, July 2020'], credit: 'NASA/Lauren Hughes' }],
    caveat: SHAPED,
  },
]

export const INTERSTELLAR: readonly BodyData[] = [
  {
    id: 'oumuamua', kind: 'interstellar', parent: 'sun', name: ['ʻOumuamua', 'ʻOumuamua'], subtitle: ['Objeto interestelar 1I', 'Interstellar object 1I'], color: '#E0907A',
    radiusKm: 0.0312, axesKm: [0.0575, 0.0555, 0.0095], ecc: 1.1995, rotationH: 8.1,
    origin: ['En hawaiano, algo así como «el primer mensajero que llega de lejos».', 'In Hawaiian, roughly “the first messenger to arrive from afar”.'],
    discovery: ['19 de octubre de 2017, Robert Weryk con el telescopio Pan-STARRS 1', 'October 19, 2017, Robert Weryk with the Pan-STARRS 1 telescope'],
    desc: ['El primer objeto conocido llegado de otra estrella. Se descubrió cuando ya se marchaba y solo pudo estudiarse unas semanas.', 'The first known object from another star. It was found on its way out and could be studied for only a few weeks.'],
    features: [['Nunca se le vio coma ni cola', 'It never showed a coma or tail'], ['Rojizo y muy alargado o muy aplanado', 'Reddish, and either very elongated or very flat'], ['Gira dando tumbos', 'It tumbles as it spins']],
    facts: [['Al alejarse se movía algo más deprisa de lo que explica la gravedad. La causa sigue en discusión; pudo ser gas que no se llegó a ver.', 'As it left, it moved slightly faster than gravity alone explains. The cause is still debated; it may have been gas that went unseen.'], ['Su brillo cambiaba hasta diez veces en pocas horas, señal de una forma extrema.', 'Its brightness changed by up to ten times within hours, a sign of an extreme shape.'], ['No existe ninguna foto en la que se vea su forma: siempre fue un punto de luz.', 'No photo shows its shape: it was always just a point of light.'], ['Llegó desde la dirección de la constelación de Lira.', 'It came from the direction of the constellation Lyra.'], ['Pasó a 24 millones de km de la Tierra cinco días antes de que nadie lo viera.', 'It passed 24 million km from Earth five days before anyone saw it.']],
    photos: [{ id: 'PIA22357', drawing: true, caption: ['ʻOumuamua imaginado con forma alargada y soltando gas', 'ʻOumuamua imagined as elongated and venting gas'], credit: 'NASA/ESA/STScI' }],
    caveat: ['Se dibuja como un disco de unos 115 m, la forma más probable según un estudio de 2019. También pudo ser alargado como un puro. El color y el giro son aproximados.', 'Drawn as a disk about 115 m wide, the likeliest shape in a 2019 study. It may also have been cigar-shaped. Color and spin are approximate.'],
  },
  {
    id: 'borisov', kind: 'interstellar', parent: 'sun', name: ['Borisov', 'Borisov'], subtitle: ['Cometa interestelar 2I', 'Interstellar comet 2I'], color: '#8FC4FF',
    radiusKm: 0.4, ecc: 3.3565,
    origin: ['Lleva el apellido de su descubridor.', 'It bears the surname of its discoverer.'],
    discovery: ['30 de agosto de 2019, Guennadi Borísov, con un telescopio que construyó él mismo', 'August 30, 2019, Gennadiy Borisov, with a telescope he built himself'],
    desc: ['El primer cometa llegado de otra estrella: con coma y cola, muy parecido a los nuestros.', 'The first comet from another star: with a coma and a tail, much like our own.'],
    features: [['Núcleo pequeño, de menos de 1 km', 'A small nucleus, less than 1 km across'], ['Muy rico en monóxido de carbono', 'Very rich in carbon monoxide']],
    facts: [['Tenía mucho más monóxido de carbono que un cometa corriente: quizá nació en un lugar muy frío, lejos de su estrella.', 'It had far more carbon monoxide than an ordinary comet: it may have formed somewhere very cold, far from its star.'], ['En marzo de 2020 tuvo estallidos y soltó al menos un fragmento.', 'In March 2020 it had outbursts and shed at least one fragment.'], ['Pasó a unas 2 UA del Sol el 8 de diciembre de 2019.', 'It passed about 2 AU from the Sun on December 8, 2019.'], ['Llegó desde la dirección de la constelación de Casiopea.', 'It came from the direction of the constellation Cassiopeia.']],
    photos: [{ id: 'hubble-borisov', caption: ['Borisov visto por el Hubble en noviembre y diciembre de 2019. Junto a él, una galaxia lejana', 'Borisov seen by Hubble in November and December 2019. Beside it, a distant galaxy'], credit: 'NASA, ESA, D. Jewitt (UCLA)' }],
    caveat: ['El tamaño es un límite máximo. Nadie ha visto el núcleo: su forma, el giro, la coma y la cola son una recreación.', 'The size is an upper limit. Nobody has seen the nucleus: its shape, spin, coma and tail are a recreation.'],
  },
  {
    id: 'atlas', kind: 'interstellar', parent: 'sun', name: ['3I/ATLAS', '3I/ATLAS'], subtitle: ['Cometa interestelar 3I', 'Interstellar comet 3I'], color: '#7FE3D0',
    radiusKm: 1.3, ecc: 6.139, rotationH: 16,
    origin: ['Es el tercer objeto interestelar (3I), hallado por la red de telescopios ATLAS.', 'It is the third interstellar object (3I), found by the ATLAS telescope network.'],
    discovery: ['1 de julio de 2025, telescopio ATLAS de Río Hurtado (Chile)', 'July 1, 2025, ATLAS telescope at Río Hurtado, Chile'],
    desc: ['El tercer visitante de otra estrella y el más rápido: el Sol apenas dobló su camino.', 'The third visitor from another star, and the fastest: the Sun barely bent its path.'],
    features: [['Se acercaba a 58 km/s antes de que el Sol lo acelerara', 'It was approaching at 58 km/s before the Sun sped it up'], ['Mucho más dióxido de carbono que agua', 'Much more carbon dioxide than water'], ['Viaja casi en el plano de los planetas, en sentido contrario', 'It travels almost in the plane of the planets, in the opposite direction']],
    facts: [['Puede ser más viejo que el Sol: los cálculos van de 3000 a 14 000 millones de años.', 'It may be older than the Sun: estimates range from 3 to 14 billion years.'], ['Pasó a 29 millones de km de Marte el 3 de octubre de 2025, y las naves que orbitan el planeta lo fotografiaron.', 'It passed 29 million km from Mars on October 3, 2025, and spacecraft orbiting the planet photographed it.'], ['El 16 de marzo de 2026 pasó a 54 millones de km de Júpiter.', 'On March 16, 2026 it passed 54 million km from Jupiter.'], ['Nunca fue un peligro: no se acercó a menos de 1,8 UA de la Tierra.', 'It was never a danger: it came no closer than 1.8 AU to Earth.'], ['Llegó desde la dirección de la constelación de Sagitario.', 'It came from the direction of the constellation Sagittarius.']],
    photos: [{ id: 'hubble-atlas', caption: ['3I/ATLAS visto por el Hubble, 30 de noviembre de 2025', '3I/ATLAS seen by Hubble, November 30, 2025'], credit: 'NASA, ESA, STScI, D. Jewitt (UCLA), M.-T. Hui (Shanghai Astronomical Observatory)' }],
    caveat: ['El tamaño, de unos 2,6 km, y la duración del giro son estimaciones. La forma, la coma y la cola son una recreación.', 'The size, about 2.6 km, and the spin period are estimates. The shape, coma and tail are a recreation.'],
  },
]
