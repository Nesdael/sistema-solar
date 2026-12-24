/** Fichas de las naves de la Tierra, la Luna y Marte. Su cronología es la de data/missionsNear.ts. */
import { MISSIONS, yearOf, type MissionId } from './missions'
import type { BodyData, L } from './types'

type Craft = Pick<BodyData, 'id' | 'name' | 'subtitle' | 'color' | 'radiusKm' | 'massKg' | 'desc' | 'facts' | 'photos'> & Partial<Pick<BodyData, 'distKm' | 'yearDays' | 'speedKms' | 'features'>> & { findings: readonly L[]; caveat: L }
const history = (id: string): BodyData['missions'] => MISSIONS[id as MissionId].moments.filter((x) => x.jd).map((x) => ({ year: yearOf(x.jd!), name: x.name, note: x.text }))
const station = (c: Craft): BodyData => ({ ...c, kind: 'station', parent: 'earth', missions: history(c.id) })
const probe = (c: Craft): BodyData => ({ ...c, kind: 'probe', parent: 'sun', missions: history(c.id) })
const JPL = 'NASA/JPL-Caltech', MSSS = 'NASA/JPL-Caltech/MSSS'
const HORIZONS: L = ['Trayectoria de JPL Horizons; modelo de la NASA muy ampliado.', 'Trajectory from JPL Horizons; NASA model, greatly enlarged.']
const APOLLO: L = ['Trayectoria reconstruida: se calcula con la gravedad entre los puntos y horas que publicó la NASA. Modelo muy ampliado.', 'Reconstructed trajectory: gravity is computed between the points and times NASA published. Greatly enlarged model.']
const ORION: L = ['Trayectoria de JPL Horizons, desde que la nave se separa del cohete. El modelo es propio, a partir de sus medidas, y está muy ampliado.', 'Trajectory from JPL Horizons, starting when the craft leaves the rocket. The model is our own, built from its dimensions and greatly enlarged.']
const ROVER: L = ['Viaje de JPL Horizons y recorrido publicado por la NASA. Modelo de la NASA muy ampliado; en el viaje iba dentro de una cápsula.', 'Journey from JPL Horizons and route published by NASA. NASA model, greatly enlarged; it made the journey inside a capsule.']

/** Dan vueltas a la Tierra sin salir de una órbita baja. */
export const STATIONS: readonly BodyData[] = [
  station({
    id: 'sputnik1', name: ['Sputnik 1', 'Sputnik 1'], subtitle: ['Primer satélite artificial', 'First artificial satellite'], color: '#E8E2D0',
    radiusKm: 0.00029, massKg: 83.6, distKm: 6955, yearDays: 0.0668, speedKms: 7.6,
    desc: ['Una esfera de aluminio pulido con cuatro antenas. Solo emitía un pitido, pero cambió la historia.', 'A sphere of polished aluminum with four antennas. All it did was beep, but it changed history.'],
    features: [['Órbita entre 215 y 939 km de altura', 'Orbit between 215 and 939 km up'], ['Inclinación de 65,1°', 'Inclination of 65.1°']],
    findings: [['Su frenado mostró cómo de densa es la atmósfera a gran altura.', 'The way it slowed showed how dense the atmosphere is at great height.'], ['Su señal ayudó a estudiar la ionosfera.', 'Its signal helped study the ionosphere.']],
    facts: [['«Sputnik» significa «compañero de viaje» en ruso.', '“Sputnik” means “traveling companion” in Russian.'], ['Lo que se veía a simple vista era sobre todo el cohete que iba detrás, mucho mayor.', 'What people saw with the naked eye was mostly the much larger rocket trailing it.'], ['Dio unas 1400 vueltas a la Tierra.', 'It circled the Earth about 1,400 times.']],
    photos: [{ id: 'sputnik_replica', caption: ['Réplica de Sputnik 1', 'Replica of Sputnik 1'], credit: 'NSSDC, NASA' }],
    caveat: ['Órbita con la forma y la inclinación publicadas; el punto exacto es ilustrativo y la caída, aproximada. Modelo propio, a partir de sus medidas y muy ampliado.', 'Orbit with the published shape and inclination; the exact position is illustrative and its descent approximate. Our own model, built from its dimensions and greatly enlarged.'],
  }),
  station({
    id: 'hubble', name: ['Telescopio Hubble', 'Hubble Space Telescope'], subtitle: ['Telescopio espacial', 'Space telescope'], color: '#B9C7E8',
    radiusKm: 0.0066, massKg: 12200, distKm: 6845, yearDays: 0.0653, speedKms: 7.6,
    desc: ['Un telescopio del tamaño de un autobús, con un espejo de 2,4 metros. Lleva más de tres décadas enseñando el universo.', 'A telescope the size of a bus, with a 2.4-meter mirror. It has been showing us the universe for more than three decades.'],
    features: [['Inclinación de 28,47°', 'Inclination of 28.47°'], ['La única gran nave científica reparada por astronautas en órbita', 'The only great science craft repaired by astronauts in orbit']],
    findings: [['Ayudó a fijar la edad del universo: unos 13 800 millones de años.', 'It helped pin down the age of the universe: about 13.8 billion years.'], ['Contribuyó a descubrir que el universo se expande cada vez más deprisa.', 'It helped discover that the expansion of the universe is speeding up.'], ['Descubrió cuatro lunas de Plutón: Nix, Hidra, Cerbero y Estigia.', 'It discovered four moons of Pluto: Nix, Hydra, Kerberos and Styx.']],
    facts: [['El borde de su espejo se pulió con un error cincuenta veces más fino que un cabello, y bastó para ver borroso.', 'The edge of its mirror was off by a fiftieth of the width of a hair, and that was enough to blur its view.'], ['No tiene motores: solo pierde altura.', 'It has no engines: it can only lose altitude.'], ['Cinco misiones del transbordador lo visitaron.', 'Five shuttle missions visited it.']],
    photos: [{ id: 's125e011768', caption: ['El Hubble visto desde el Atlantis, 2009', 'Hubble seen from Atlantis, 2009'], credit: 'NASA' }, { id: 'PIA12110', caption: ['Campo Profundo del Hubble, 1995', 'Hubble Deep Field, 1995'], credit: 'NASA/STScI' }],
    caveat: ['La altura de cada año es la medida; el punto exacto de la órbita es ilustrativo. Modelo de la NASA muy ampliado.', 'Each year’s altitude is as measured; the exact position along the orbit is illustrative. NASA model, greatly enlarged.'],
  }),
  station({
    id: 'iss', name: ['Estación Espacial Internacional', 'International Space Station'], subtitle: ['Estación orbital', 'Orbital station'], color: '#CFE3FF',
    radiusKm: 0.0545, massKg: 420000, distKm: 6791, yearDays: 0.0645, speedKms: 7.66,
    desc: ['Un laboratorio del tamaño de un campo de fútbol, habitado de forma continua desde el 2 de noviembre de 2000.', 'A laboratory the size of a football field, continuously inhabited since 2 November 2000.'],
    features: [['Órbita a unos 415 km de altitud', 'Orbits about 415 km up'], ['Inclinación de 51,64°', 'Inclination of 51.64°']],
    findings: [['Cómo cambian los huesos, los músculos y la vista en estancias largas.', 'How bones, muscles and eyesight change on long stays.'], ['Se puede reciclar casi toda el agua, incluida la orina y el sudor.', 'Almost all water can be recycled, including urine and sweat.']],
    facts: [['Da unas 15,5 vueltas a la Tierra cada día.', 'It circles Earth about 15.5 times a day.'], ['Su tripulación ve unos 16 amaneceres diarios.', 'Its crew sees about 16 sunrises a day.'], ['En ella participan cinco agencias espaciales.', 'Five space agencies take part in it.']],
    photos: [{ id: 's132e013215', caption: ['La ISS vista desde el Atlantis, 2010', 'The ISS from Atlantis, 2010'], credit: 'NASA' }, { id: 'iss066e080651', caption: ['La ISS desde una Crew Dragon, 2021', 'The ISS from a Crew Dragon, 2021'], credit: 'NASA' }],
    caveat: ['La altura de cada año es la medida; el punto exacto de la órbita es ilustrativo. El modelo, muy ampliado, es la estación terminada en todas las fechas.', 'Each year’s altitude is as measured; the exact position along the orbit is illustrative. The greatly enlarged model shows the finished station on every date.'],
  }),
]

export const NEAR_PROBES: readonly BodyData[] = [
  probe({
    id: 'vostok1', name: ['Vostok 1', 'Vostok 1'], subtitle: ['Primer vuelo tripulado', 'First crewed spaceflight'], color: '#F0B8A0', radiusKm: 0.0022, massKg: 4725,
    desc: ['La nave de Yuri Gagarin, la primera persona en el espacio. Dio una vuelta a la Tierra en 108 minutos.', 'The craft of Yuri Gagarin, the first person in space. It circled the Earth once in 108 minutes.'],
    findings: [['Una persona puede pensar, comer y beber sin peso.', 'A person can think, eat and drink in weightlessness.']],
    facts: [['Los mandos iban bloqueados. Gagarin llevaba el código en un sobre cerrado.', 'The controls were locked. Gagarin carried the code in a sealed envelope.'], ['Bajó en paracaídas, separado de la cápsula, y durante años se ocultó.', 'He came down by parachute, apart from the capsule, and this was hidden for years.'], ['Cada 12 de abril se celebra el Día Internacional de los Vuelos Espaciales Tripulados.', 'Every April 12 is the International Day of Human Space Flight.']],
    photos: [{ id: 'vostok_capsule', caption: ['La cápsula de Gagarin, en el museo de RKK Energiya', 'Gagarin’s capsule, at the RKK Energiya museum'], credit: 'SiefkinDR, CC BY-SA 3.0' }],
    caveat: ['Recorrido calculado con la órbita y las horas publicadas; la subida y la bajada son aproximadas. Modelo propio, a partir de sus medidas y muy ampliado.', 'Path computed from the published orbit and times; the ascent and descent are approximate. Our own model, built from its dimensions and greatly enlarged.'],
  }),
  probe({
    id: 'webb', name: ['Telescopio James Webb', 'James Webb Space Telescope'], subtitle: ['Telescopio infrarrojo', 'Infrared telescope'], color: '#F2C14E', radiusKm: 0.0106, massKg: 6200,
    desc: ['El mayor telescopio lanzado al espacio. Su espejo dorado de 6,5 metros capta el calor de las primeras galaxias.', 'The largest telescope ever launched. Its golden 6.5-meter mirror captures the heat of the first galaxies.'],
    findings: [['Galaxias brillantes mucho antes de lo que se esperaba.', 'Bright galaxies much earlier than expected.'], ['Dióxido de carbono en el aire de un planeta de otra estrella, WASP-39 b, por primera vez.', 'Carbon dioxide in the air of a planet around another star, WASP-39 b, for the first time.'], ['La galaxia más lejana conocida, MoM-z14.', 'The most distant galaxy known, MoM-z14.']],
    facts: [['Los 18 espejos llevan una capa de oro que en total pesa 48 gramos.', 'Its 18 mirrors carry a layer of gold weighing 48 grams in all.'], ['No se puede reparar: ninguna nave tripulada llega hasta allí.', 'It cannot be repaired: no crewed craft can reach it.'], ['El lado del parasol que mira al Sol está a unos 85 °C.', 'The side of the sunshield facing the Sun is at about 85 °C.']],
    photos: [{ id: 'GSFC_20171208_Archive_e000357', caption: ['El espejo, durante el montaje', 'The mirror during assembly'], credit: 'NASA/Chris Gunn' }, { id: 'webb_deep_field', caption: ['Primer campo profundo del Webb, 2022', 'Webb’s First Deep Field, 2022'], credit: 'NASA, ESA, CSA, STScI' }],
    caveat: HORIZONS,
  }),
  probe({
    id: 'apollo11', name: ['Apolo 11', 'Apollo 11'], subtitle: ['Primer alunizaje', 'First Moon landing'], color: '#DCE6F5', radiusKm: 0.0055, massKg: 43900,
    desc: ['La misión que llevó a las primeras personas a la Luna. En ruta se ve la nave Columbia; en el suelo, el módulo Eagle.', 'The mission that took the first people to the Moon. In flight you see the Columbia craft; on the ground, the Eagle module.'],
    findings: [['Las rocas de la Luna tienen más de 3600 millones de años y no contienen agua.', 'The Moon’s rocks are more than 3.6 billion years old and contain no water.'], ['El espejo que dejaron sigue midiendo la distancia a la Luna, que se aleja 3,8 cm al año.', 'The reflector they left still measures the distance to the Moon, which recedes by 3.8 cm a year.']],
    facts: [['El ordenador de a bordo tenía unos 4 KB de memoria de trabajo.', 'The onboard computer had about 4 KB of working memory.'], ['Los tres pasaron por la aduana al volver: declararon «rocas y polvo lunar».', 'All three went through customs on return: they declared “moon rock and moon dust”.'], ['Aldrin usó un rotulador para accionar un interruptor roto antes de despegar.', 'Aldrin used a felt-tip pen to work a broken switch before lift-off.']],
    photos: [{ id: 'as11-44-6642', caption: ['El Eagle vuelve con la Tierra al fondo', 'The Eagle returns with Earth behind it'], credit: 'NASA' }, { id: '6900937', caption: ['Buzz Aldrin desciende del módulo lunar', 'Buzz Aldrin leaves the lunar module'], credit: 'NASA' }],
    caveat: APOLLO,
  }),
  probe({
    id: 'apollo13', name: ['Apolo 13', 'Apollo 13'], subtitle: ['El rescate', 'The rescue'], color: '#E8C9A0', radiusKm: 0.0055, massKg: 43900,
    desc: ['Debía ser el tercer alunizaje. Tras explotar un tanque de oxígeno, tres personas volvieron vivas usando el módulo lunar como refugio.', 'It was meant to be the third Moon landing. After an oxygen tank exploded, three people came back alive by sheltering in the lunar module.'],
    findings: [['El accidente llevó a rediseñar los tanques de oxígeno.', 'The accident led to a redesign of the oxygen tanks.'], ['El choque de su cohete con la Luna, a propósito, sirvió para estudiar su interior.', 'The deliberate crash of its rocket into the Moon helped study its interior.']],
    facts: [['Adaptaron los filtros de aire con bolsas, cartón y cinta adhesiva.', 'They adapted the air filters with bags, cardboard and tape.'], ['La frase real fue «Houston, we’ve had a problem», en pasado.', 'The actual words were “Houston, we’ve had a problem”, in the past tense.'], ['Gastaron tan poca agua que Haise enfermó.', 'They used so little water that Haise fell ill.']],
    photos: [{ id: '7010516', caption: ['El módulo de servicio, con un lateral arrancado', 'The service module, with one side blown off'], credit: 'NASA' }, { id: 'as13-62-8929', caption: ['El filtro de aire improvisado', 'The improvised air filter'], credit: 'NASA' }],
    caveat: APOLLO,
  }),
  probe({
    id: 'artemis1', name: ['Artemis I', 'Artemis I'], subtitle: ['Prueba sin tripulación', 'Uncrewed test'], color: '#8FD0F0', radiusKm: 0.0095, massKg: 26500,
    desc: ['El ensayo general del regreso a la Luna: 25 días de vuelo sin nadie a bordo.', 'The dress rehearsal for the return to the Moon: a 25-day flight with nobody on board.'],
    findings: [['El escudo térmico aguantó, pero perdió material de una forma inesperada que hubo que investigar.', 'The heat shield held, but shed material in an unexpected way that had to be investigated.']],
    facts: [['Llevaba tres maniquíes con sensores: Moonikin Campos, Helga y Zohar.', 'It carried three manikins with sensors: Moonikin Campos, Helga and Zohar.'], ['Snoopy viajó como indicador de ingravidez.', 'Snoopy traveled as the zero-gravity indicator.'], ['Su módulo de servicio se construyó en Europa.', 'Its service module was built in Europe.']],
    photos: [{ id: 'art001e000672', caption: ['Orion, la Tierra y la Luna', 'Orion, the Earth and the Moon'], credit: 'NASA' }, { id: 'art001e002092', caption: ['La Tierra tras el segundo paso por la Luna', 'Earth after the second lunar flyby'], credit: 'NASA' }],
    caveat: ORION,
  }),
  probe({
    id: 'artemis2', name: ['Artemis II', 'Artemis II'], subtitle: ['Regreso tripulado a la Luna', 'Crewed return to the Moon'], color: '#A9E5C8', radiusKm: 0.0095, massKg: 27000,
    desc: ['Las primeras personas en volver a los alrededores de la Luna en más de medio siglo. La tripulación llamó Integrity a su nave.', 'The first people back in the vicinity of the Moon in more than half a century. The crew named their craft Integrity.'],
    findings: [['Orion puede mantener con vida a cuatro personas lejos de la Tierra.', 'Orion can keep four people alive far from Earth.'], ['La tripulación describió a simple vista los colores y cráteres de la cara oculta.', 'The crew described the colors and craters of the far side with their own eyes.']],
    facts: [['Koch fue la primera mujer, Glover la primera persona negra y Hansen la primera no estadounidense en viajar a la Luna.', 'Koch was the first woman, Glover the first Black person and Hansen the first non-American to travel to the Moon.'], ['Su trayectoria tiene forma de ocho.', 'Its path is shaped like a figure eight.'], ['Superó el récord de distancia de Apolo 13, que duraba desde 1970.', 'It broke Apollo 13’s distance record, which had stood since 1970.']],
    photos: [{ id: 'art002e009288', caption: ['La Tierra se pone tras la Luna, 6 de abril de 2026', 'Earth sets behind the Moon, April 6, 2026'], credit: 'NASA' }, { id: 'art002e012279', caption: ['Desde la ventana de la Orion', 'From Orion’s window'], credit: 'NASA' }],
    caveat: ORION,
  }),
  probe({
    id: 'curiosity', name: ['Curiosity', 'Curiosity'], subtitle: ['Róver en el cráter Gale', 'Rover in Gale crater'], color: '#F0A070', radiusKm: 0.0015, massKg: 899,
    desc: ['Un laboratorio con seis ruedas, del tamaño de un coche. Sube una montaña cuyas capas guardan la historia de Marte.', 'A six-wheeled laboratory the size of a car. It is climbing a mountain whose layers hold the history of Mars.'],
    findings: [['Gale tuvo un lago de agua dulce habitable durante mucho tiempo.', 'Gale held a habitable freshwater lake for a long time.'], ['Moléculas orgánicas en rocas de hace 3500 millones de años.', 'Organic molecules in 3.5-billion-year-old rocks.'], ['El metano del aire sube y baja con las estaciones.', 'Methane in the air rises and falls with the seasons.']],
    facts: [['Funciona con el calor de unos 4,8 kg de dióxido de plutonio.', 'It runs on the heat of some 4.8 kg of plutonium dioxide.'], ['Los agujeros de sus ruedas escriben «JPL» en morse sobre la arena.', 'The holes in its wheels write “JPL” in Morse code on the sand.'], ['En su primer cumpleaños se cantó a sí mismo.', 'On its first birthday it hummed to itself.']],
    photos: [{ id: 'PIA24543', caption: ['Junto a Mont Mercou, 2021', 'At Mont Mercou, 2021'], credit: MSSS }, { id: 'PIA15980', caption: ['Bajando en paracaídas, visto desde la órbita', 'Descending by parachute, seen from orbit'], credit: 'NASA/JPL-Caltech/Univ. of Arizona' }],
    caveat: ROVER,
  }),
  probe({
    id: 'perseverance', name: ['Perseverance', 'Perseverance'], subtitle: ['Róver en el cráter Jezero', 'Rover in Jezero crater'], color: '#F4C095', radiusKm: 0.0015, massKg: 1025,
    desc: ['Recoge rocas de un antiguo delta en busca de señales de vida. Es el róver que más ha recorrido en otro mundo.', 'It collects rocks from an ancient delta looking for signs of life. It is the rover that has driven farthest on another world.'],
    findings: [['Jezero tuvo un río, un lago y un delta.', 'Jezero had a river, a lake and a delta.'], ['La roca Cheyava Falls: la posible señal de vida antigua más prometedora hasta ahora, sin confirmar.', 'The rock Cheyava Falls: the most promising possible sign of ancient life so far, unconfirmed.'], ['Se puede fabricar oxígeno con el aire de Marte.', 'Oxygen can be made from the air of Mars.']],
    facts: [['Grabó por primera vez el sonido de Marte.', 'It recorded the sound of Mars for the first time.'], ['Su paracaídas llevaba un mensaje en código: «Atrévete a cosas grandes».', 'Its parachute carried a coded message: “Dare Mighty Things”.'], ['Conduce sola la mayor parte del camino.', 'It drives itself most of the way.']],
    photos: [{ id: 'PIA26344', caption: ['Con la roca Cheyava Falls, 2024', 'With the rock Cheyava Falls, 2024'], credit: MSSS }, { id: 'PIA24542', caption: ['Con Ingenuity, abril de 2021', 'With Ingenuity, April 2021'], credit: MSSS }],
    caveat: ROVER,
  }),
  probe({
    id: 'ingenuity', name: ['Ingenuity', 'Ingenuity'], subtitle: ['Helicóptero marciano', 'Mars helicopter'], color: '#D8D0F0', radiusKm: 0.0006, massKg: 1.8,
    desc: ['Un helicóptero del tamaño de una caja de pañuelos que hizo el primer vuelo con motor en otro planeta.', 'A helicopter with a body the size of a tissue box that made the first powered flight on another planet.'],
    findings: [['Se puede volar en Marte, y sirve para explorar por delante de un róver.', 'Flying on Mars is possible, and useful for scouting ahead of a rover.']],
    facts: [['Sus palas giran a unas 2500 vueltas por minuto, cinco veces más que las de un helicóptero terrestre.', 'Its blades spin at about 2,500 turns per minute, five times faster than those of a helicopter on Earth.'], ['Lleva un trocito de tela del avión de los hermanos Wright.', 'It carries a small piece of fabric from the Wright brothers’ plane.'], ['Usa un procesador como el de un móvil de 2014.', 'It uses a processor like that of a 2014 phone.']],
    photos: [{ id: 'PIA24547', caption: ['En el suelo de Marte, abril de 2021', 'On the ground of Mars, April 2021'], credit: 'NASA/JPL-Caltech/ASU/MSSS' }, { id: 'PIA26243', caption: ['La sombra de la pala rota, 2024', 'The shadow of the broken blade, 2024'], credit: JPL }],
    caveat: ROVER,
  }),
]
