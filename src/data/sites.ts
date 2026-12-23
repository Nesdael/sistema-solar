/**
 * Lugares de otros mundos: aterrizajes y regiones notables. Los de los gigantes, en `sites-outer.ts`.
 * Coordenadas en grados, longitud este y latitud planetocéntrica. Aterrizajes: NSSDCA, LROC,
 * HiRISE y NASA; regiones: nomenclatura de la UAI. Fuentes en SCIENTIFIC_SOURCES.md.
 */
import { OUTER } from './sites-outer'
import type { L } from './types'

export type SiteKind = 'crewed' | 'rover' | 'lander' | 'impact' | 'region'
export interface Site {
  id: string
  body: string
  kind: SiteKind
  name: L
  lon: number
  lat: number
  /** Zona donde está, para los aterrizajes. */
  where?: L
  /** Fecha UTC de llegada (AAAA-MM-DD). */
  date?: string
  agency?: string
  /** Extensión en km de las regiones. */
  km?: number
  note: L
}

const both = (s: string): L => [s, s]
const site = (body: string, kind: SiteKind) => (id: string, name: L | string, lon: number, lat: number, date: string, agency: string, where: L, note: L): Site =>
  ({ id, body, kind, name: typeof name === 'string' ? both(name) : name, lon, lat, date, agency, where, note })
const region = (body: string) => (id: string, name: L, lon: number, lat: number, km: number, note: L): Site => ({ id, body, kind: 'region', name, lon, lat, km, note })

const crewed = site('moon', 'crewed'), lunokhod = site('moon', 'rover'), lunar = site('moon', 'lander'), moonHit = site('moon', 'impact'), sea = region('moon')
const TRANQ: L = ['Mar de la Tranquilidad', 'Mare Tranquillitatis'], STORMS: L = ['Océano de las Tormentas', 'Oceanus Procellarum'], IMBRIUM: L = ['Mar de las Lluvias', 'Mare Imbrium'], CRISIUM: L = ['Mar de las Crisis', 'Mare Crisium']

const MOON: Site[] = [
  crewed('apollo11', ['Apolo 11', 'Apollo 11'], 23.473, 0.6741, '1969-07-20', 'NASA', TRANQ, ['Primer alunizaje tripulado. Neil Armstrong y Buzz Aldrin caminaron unas dos horas y media; Michael Collins esperó en órbita.', 'First crewed landing. Neil Armstrong and Buzz Aldrin walked for about two and a half hours while Michael Collins waited in orbit.']),
  crewed('apollo12', ['Apolo 12', 'Apollo 12'], -23.4216, -3.0124, '1969-11-19', 'NASA', STORMS, ['Aterrizó a menos de 200 metros de la sonda Surveyor 3 y trajo piezas de ella a la Tierra.', 'It landed within 200 meters of the Surveyor 3 probe and brought parts of it back to Earth.']),
  crewed('apollo14', ['Apolo 14', 'Apollo 14'], -17.4714, -3.6453, '1971-02-05', 'NASA', both('Fra Mauro'), ['Alan Shepard y Edgar Mitchell subieron hasta cerca del borde del cráter Cono. Shepard golpeó dos pelotas de golf.', 'Alan Shepard and Edgar Mitchell climbed close to the rim of Cone crater. Shepard hit two golf balls.']),
  crewed('apollo15', ['Apolo 15', 'Apollo 15'], 3.6339, 26.1322, '1971-07-30', 'NASA', ['Rima Hadley, junto a los Apeninos', 'Hadley Rille, by the Apennines'], ['Primera misión con vehículo lunar. Trajo la «roca del Génesis», de más de 4000 millones de años.', 'First mission with a lunar rover. It returned the “Genesis Rock”, more than 4 billion years old.']),
  crewed('apollo16', ['Apolo 16', 'Apollo 16'], 15.5002, -8.973, '1972-04-21', 'NASA', ['Tierras altas de Descartes', 'Descartes Highlands'], ['Único alunizaje tripulado en plenas tierras altas. Demostró que aquellas llanuras no eran volcánicas.', 'The only crewed landing deep in the highlands. It showed that those plains were not volcanic.']),
  crewed('apollo17', ['Apolo 17', 'Apollo 17'], 30.7717, 20.1908, '1972-12-11', 'NASA', ['Valle Taurus-Littrow', 'Taurus–Littrow valley'], ['La última visita humana hasta ahora y la primera con un geólogo, Harrison Schmitt. Encontró suelo naranja de origen volcánico.', 'The last human visit so far and the first with a geologist, Harrison Schmitt. It found orange soil of volcanic origin.']),
  lunokhod('lunokhod1', ['Luna 17 · Lunojod 1', 'Luna 17 · Lunokhod 1'], -35, 38.28, '1970-11-17', 'URSS', IMBRIUM, ['Primer vehículo que rodó por otro mundo. Recorrió unos 10 km en diez meses.', 'First vehicle to drive on another world. It covered about 10 km in ten months.']),
  lunokhod('lunokhod2', ['Luna 21 · Lunojod 2', 'Luna 21 · Lunokhod 2'], 30.45, 25.85, '1973-01-15', 'URSS', ['Cráter Le Monnier', 'Le Monnier crater'], ['Recorrió unos 39 km: durante 41 años fue el récord de distancia fuera de la Tierra.', 'It drove about 39 km, the off-Earth distance record for 41 years.']),
  lunokhod('change3', "Chang'e 3 · Yutu", -19.5116, 44.1214, '2013-12-14', 'CNSA', IMBRIUM, ['Primer alunizaje suave en 37 años y primer róver chino.', 'First soft landing in 37 years and the first Chinese rover.']),
  lunokhod('change4', "Chang'e 4 · Yutu-2", 177.5885, -45.4561, '2019-01-03', 'CNSA', ['Cráter Von Kármán, cara oculta', 'Von Kármán crater, far side'], ['Primer aterrizaje en la cara oculta. Un satélite repetidor permite hablar con la Tierra.', 'First landing on the far side. A relay satellite makes contact with Earth possible.']),
  lunokhod('chandrayaan3', 'Chandrayaan-3 · Pragyan', 32.319, -69.373, '2023-08-23', 'ISRO', ['Cerca del polo sur', 'Near the south pole'], ['Convirtió a la India en el cuarto país en alunizar. Midió azufre en el suelo.', 'It made India the fourth country to land on the Moon. It measured sulfur in the soil.']),
  lunar('luna9', 'Luna 9', -64.37, 7.08, '1966-02-03', 'URSS', STORMS, ['Primer aterrizaje suave y primeras fotos desde la superficie de otro mundo.', 'First soft landing and first photos from the surface of another world.']),
  lunar('surveyor1', 'Surveyor 1', -43.339, -2.474, '1966-06-02', 'NASA', STORMS, ['Primer aterrizaje suave de Estados Unidos. Envió más de 11 000 fotos.', 'First U.S. soft landing. It sent more than 11,000 photos.']),
  lunar('surveyor7', 'Surveyor 7', -11.514, -40.98, '1968-01-10', 'NASA', ['Junto al cráter Tycho', 'Beside Tycho crater'], ['La última Surveyor, posada sobre el material expulsado por el cráter Tycho.', 'The last Surveyor, resting on material thrown out by Tycho crater.']),
  lunar('luna16', 'Luna 16', 56.3638, -0.5137, '1970-09-20', 'URSS', ['Mar de la Fecundidad', 'Mare Fecunditatis'], ['Primera sonda automática que trajo muestras lunares: unos 100 gramos.', 'First robotic probe to return lunar samples: about 100 grams.']),
  lunar('luna20', 'Luna 20', 56.6242, 3.7863, '1972-02-21', 'URSS', ['Tierras altas de Apolonio', 'Apollonius highlands'], ['Trajo unos 55 gramos de muestras de las tierras altas.', 'It returned about 55 grams of highland samples.']),
  lunar('luna24', 'Luna 24', 62.2097, 12.7145, '1976-08-18', 'URSS', CRISIUM, ['Última misión soviética a la Luna. Perforó unos dos metros y trajo 170 gramos.', 'Last Soviet mission to the Moon. It drilled about two meters and returned 170 grams.']),
  lunar('change5', "Chang'e 5", -51.9161, 43.0576, '2020-12-01', 'CNSA', ['Cerca de Mons Rümker', 'Near Mons Rümker'], ['Trajo 1,7 kg de rocas jóvenes, de unos 2000 millones de años.', 'It returned 1.7 kg of young rocks, about 2 billion years old.']),
  lunar('change6', "Chang'e 6", -153.9852, -41.6385, '2024-06-01', 'CNSA', ['Cuenca Apolo, cara oculta', 'Apollo basin, far side'], ['Las primeras muestras de la cara oculta: casi 2 kg.', 'The first samples from the far side: almost 2 kg.']),
  lunar('slim', 'SLIM', 25.251, -13.316, '2024-01-19', 'JAXA', ['Junto al cráter Shioli', 'Beside Shioli crater'], ['Primer alunizaje de Japón, a unos 55 metros del punto previsto. Quedó volcada, pero funcionó.', 'Japan’s first landing, about 55 meters from its target. It ended up tipped over but still worked.']),
  lunar('odysseus', 'IM-1 Odysseus', 1.44, -80.13, '2024-02-22', 'Intuitive Machines', both('Malapert A'), ['Primer alunizaje de una empresa privada. Quedó inclinada.', 'First landing by a private company. It came to rest tilted.']),
  lunar('blueghost', 'Blue Ghost 1', 61.81, 18.56, '2025-03-02', 'Firefly Aerospace', CRISIUM, ['Trabajó un día lunar completo y vio un eclipse de Sol desde la Luna.', 'It worked a full lunar day and watched a solar eclipse from the Moon.']),
  lunar('athena', 'IM-2 Athena', 29.1957, -84.7906, '2025-03-06', 'Intuitive Machines', both('Mons Mouton'), ['El aterrizaje más próximo al polo sur hasta entonces. Quedó de lado y duró menos de un día.', 'The closest landing to the south pole at the time. It ended on its side and lasted less than a day.']),
  moonHit('luna2', 'Luna 2', 0, 29.1, '1959-09-13', 'URSS', ['Cerca del cráter Autólico', 'Near Autolycus crater'], ['Primer objeto humano que llegó a otro mundo. El punto es aproximado.', 'First human-made object to reach another world. The point is approximate.']),
  moonHit('lcross', 'LCROSS', -48.6926, -84.678, '2009-10-09', 'NASA', ['Cráter Cabeus', 'Cabeus crater'], ['Impacto buscado en un cráter en sombra perpetua: levantó vapor y hielo de agua.', 'A deliberate impact in a permanently shadowed crater. It threw up water vapor and ice.']),
  sea('tranquillitatis', TRANQ, 30.83, 8.35, 876, ['Llanura de basalto rica en titanio, que le da un tono azulado.', 'A basalt plain rich in titanium, which gives it a bluish tone.']),
  sea('imbrium', IMBRIUM, -14.91, 34.72, 1146, ['Cuenca de un impacto de hace unos 3900 millones de años, inundada después de lava.', 'Basin of an impact about 3.9 billion years ago, later flooded with lava.']),
  sea('serenitatis', ['Mar de la Serenidad', 'Mare Serenitatis'], 18.36, 27.29, 674, ['Mar circular, con un anillo de lava más oscura en los bordes.', 'A circular sea with a ring of darker lava along its edges.']),
  sea('crisium', CRISIUM, 59.1, 16.18, 556, ['Se distingue a simple vista como una mancha ovalada cerca del borde derecho.', 'Visible to the naked eye as an oval patch near the right edge.']),
  sea('procellarum', STORMS, -56.68, 20.67, 2592, ['El mayor de los mares lunares, sin borde definido.', 'The largest lunar sea, with no clear edge.']),
  sea('orientale', ['Mar Oriental', 'Mare Orientale'], -94.67, -19.87, 294, ['En el centro de una cuenca de tres anillos y unos 930 km, justo en el borde de la cara visible.', 'At the center of a three-ringed basin about 930 km wide, right at the edge of the near side.']),
  sea('tycho', ['Cráter Tycho', 'Tycho crater'], -11.22, -43.3, 85, ['Joven, de unos 108 millones de años. Sus rayos claros cruzan media Luna.', 'Young, about 108 million years old. Its bright rays cross half the Moon.']),
  sea('copernicus', ['Cráter Copérnico', 'Copernicus crater'], -20.08, 9.62, 96, ['Paredes en terrazas y picos centrales; da nombre a un periodo de la historia lunar.', 'Terraced walls and central peaks; it gives its name to a period of lunar history.']),
  sea('aristarchus', ['Cráter Aristarco', 'Aristarchus crater'], -47.49, 23.73, 40, ['Uno de los puntos más brillantes de la Luna, junto al sinuoso valle de Schröter.', 'One of the brightest spots on the Moon, next to the winding Schröter’s Valley.']),
  sea('plato', ['Cráter Platón', 'Plato crater'], -9.38, 51.62, 101, ['Suelo liso y oscuro, cubierto de lava.', 'A smooth, dark floor flooded with lava.']),
  sea('clavius', ['Cráter Clavius', 'Clavius crater'], -14.73, -58.62, 231, ['Uno de los mayores de la cara visible. En él se detectaron moléculas de agua a pleno sol.', 'One of the largest on the near side. Water molecules were detected here in full sunlight.']),
  sea('apenninus', ['Montes Apeninos', 'Montes Apenninus'], 0.03, 19.87, 600, ['Borde de la cuenca del mar de las Lluvias, con cimas de unos 5 km.', 'The rim of the Imbrium basin, with peaks about 5 km high.']),
  sea('tsiolkovskiy', ['Cráter Tsiolkovski', 'Tsiolkovskiy crater'], 128.97, -20.38, 184, ['El rasgo más llamativo de la cara oculta: un lago de lava con una isla central.', 'The most striking feature of the far side: a lava lake with a central island.']),
  sea('moscoviense', ['Mar de Moscovia', 'Mare Moscoviense'], 148.12, 27.28, 276, ['Uno de los pocos mares de la cara oculta, descubierto por Luna 3 en 1959.', 'One of the few seas on the far side, discovered by Luna 3 in 1959.']),
  sea('apollobasin', ['Cuenca Apolo', 'Apollo basin'], -151.48, -35.69, 524, ['Dentro de la gran cuenca Aitken. Sus cráteres recuerdan a astronautas.', 'Inside the vast Aitken basin. Its craters honor astronauts.']),
  sea('shackleton', ['Cráter Shackleton', 'Shackleton crater'], 129.78, -89.67, 21, ['El polo sur está en su borde. Al fondo no llega nunca la luz directa del Sol.', 'The south pole lies on its rim. Direct sunlight never reaches its floor.']),
]

const rover = site('mars', 'rover'), mars = site('mars', 'lander'), marsHit = site('mars', 'impact'), zone = region('mars')
const UTOPIA: L = ['Llanura Utopía', 'Utopia Planitia'], MERIDIANI: L = ['Llanura Meridiani', 'Meridiani Planum'], GALE: L = ['Cráter Gale', 'Gale crater'], JEZERO: L = ['Cráter Jezero', 'Jezero crater']

const MARS: Site[] = [
  rover('curiosity', 'Curiosity', 137.4417, -4.5895, '2012-08-06', 'NASA', GALE, ['Demostró que Gale tuvo un lago habitable. El punto es donde aterrizó y la línea, su camino monte arriba.', 'It showed that Gale once held a habitable lake. The point marks its landing and the line its route uphill.']),
  rover('perseverance', 'Perseverance · Ingenuity', 77.4509, 18.4446, '2021-02-18', 'NASA', JEZERO, ['Guarda muestras de un antiguo delta. Su helicóptero Ingenuity voló 72 veces. El punto es donde aterrizó y la línea, su recorrido.', 'It is storing samples from an ancient delta. Its helicopter Ingenuity flew 72 times. The point marks its landing and the line its route.']),
  rover('opportunity', 'Opportunity', -5.5266, -1.9462, '2004-01-25', 'NASA', MERIDIANI, ['Prevista para 90 días, duró más de 14 años y recorrió 45 km. La apagó la tormenta global de 2018.', 'Planned for 90 days, it lasted more than 14 years and drove 45 km. The global storm of 2018 silenced it.']),
  rover('spirit', 'Spirit', 175.4726, -14.5684, '2004-01-04', 'NASA', ['Cráter Gusev', 'Gusev crater'], ['Subió las colinas Columbia y halló rastros de aguas termales. Quedó atrapada en la arena en 2009.', 'It climbed the Columbia Hills and found traces of hot springs. It got stuck in sand in 2009.']),
  rover('pathfinder', 'Pathfinder · Sojourner', -33.22, 19.13, '1997-07-04', 'NASA', both('Ares Vallis'), ['Sojourner fue el primer róver que rodó por Marte. Aterrizó entre globos de aire.', 'Sojourner was the first rover to drive on Mars. It landed cushioned by airbags.']),
  rover('zhurong', 'Tianwen-1 · Zhurong', 109.914, 25.102, '2021-05-14', 'CNSA', UTOPIA, ['Primer róver chino en Marte. Rodó casi 2 km hasta entrar en hibernación en 2022.', 'China’s first Mars rover. It drove almost 2 km before going into hibernation in 2022.']),
  mars('viking1', 'Viking 1', -47.95, 22.27, '1976-07-20', 'NASA', ['Llanura Chryse', 'Chryse Planitia'], ['Primera misión que trabajó largo tiempo en Marte: más de seis años. Buscó vida en el suelo.', 'First mission to work for long on Mars: more than six years. It looked for life in the soil.']),
  mars('viking2', 'Viking 2', 134.29, 47.64, '1976-09-03', 'NASA', UTOPIA, ['Fotografió escarcha de agua en invierno.', 'It photographed water frost in winter.']),
  mars('phoenix', 'Phoenix', -125.7492, 68.2188, '2008-05-25', 'NASA', both('Vastitas Borealis'), ['Tocó hielo de agua a pocos centímetros de la superficie, cerca del polo norte.', 'It touched water ice a few centimeters below the surface, near the north pole.']),
  mars('insight', 'InSight', 135.6234, 4.5024, '2018-11-26', 'NASA', both('Elysium Planitia'), ['Escuchó más de 1300 terremotos marcianos y con ellos midió el núcleo.', 'It listened to more than 1,300 marsquakes and used them to measure the core.']),
  mars('mars3', 'Mars 3', -158, -45, '1971-12-02', 'URSS', ['Cráter Ptolemaeus', 'Ptolemaeus crater'], ['Primer aterrizaje suave en Marte. Calló enseguida. El punto es aproximado.', 'First soft landing on Mars. It soon fell silent. The point is approximate.']),
  mars('beagle2', 'Beagle 2', 90.4314, 11.5288, '2003-12-25', 'ESA', ['Llanura Isidis', 'Isidis Planitia'], ['Sonda británica dada por perdida hasta que en 2015 se la vio posada, con los paneles a medio abrir.', 'A British probe presumed lost until 2015, when it was spotted on the ground with its panels only partly open.']),
  marsHit('schiaparelli', 'Schiaparelli', -6.21, -2.05, '2016-10-19', 'ESA', MERIDIANI, ['Se estrelló al creer que ya había aterrizado. Sus datos sirvieron para corregir el sistema.', 'It crashed after concluding it had already landed. Its data helped fix the system.']),
  zone('olympus', ['Monte Olimpo', 'Olympus Mons'], -133.8, 18.65, 610, ['El mayor volcán conocido: unos 22 km sobre el nivel de referencia y unos 600 km de ancho.', 'The largest known volcano: about 22 km above the reference level and about 600 km wide.']),
  zone('marineris', both('Valles Marineris'), -58.59, -14.01, 3761, ['Sistema de cañones de unos 4000 km de largo y hasta 7 km de profundidad.', 'A canyon system about 4,000 km long and up to 7 km deep.']),
  zone('hellas', ['Cuenca Hellas', 'Hellas Planitia'], 70.5, -42.43, 2299, ['Un impacto gigante y antiguo. En su fondo están los puntos más bajos de Marte.', 'A giant, ancient impact. Its floor holds the lowest points on Mars.']),
  zone('arsia', both('Arsia Mons'), -120.09, -8.26, 470, ['El más meridional de los tres volcanes de Tharsis. Junto a él se forman nubes alargadas de hielo.', 'The southernmost of the three Tharsis volcanoes. Long ice clouds form beside it.']),
  zone('pavonis', both('Pavonis Mons'), -112.96, 1.48, 367, ['Volcán casi en el ecuador marciano.', 'A volcano almost on the Martian equator.']),
  zone('ascraeus', both('Ascraeus Mons'), -104.08, 11.92, 456, ['El más alto de los tres volcanes de Tharsis, con unos 18 km.', 'The tallest of the three Tharsis volcanoes, at about 18 km.']),
  zone('elysium', both('Elysium Mons'), 147.21, 25.02, 401, ['El mayor volcán de la segunda provincia volcánica de Marte.', 'The largest volcano in Mars’s second volcanic province.']),
  zone('noctis', ['Laberinto de la Noche', 'Noctis Labyrinthus'], -101.19, -6.36, 1190, ['Red de valles cruzados al oeste de Valles Marineris.', 'A maze of crossing valleys west of Valles Marineris.']),
  zone('gale', GALE, 137.81, -5.37, 154, ['Tiene en el centro una montaña de sedimentos de más de 5 km, el monte Sharp.', 'A sediment mountain more than 5 km high, Mount Sharp, rises at its center.']),
  zone('jezero', JEZERO, 77.69, 18.41, 48, ['Tuvo un lago y un delta hace más de 3500 millones de años.', 'It held a lake and a delta more than 3.5 billion years ago.']),
  zone('cydonia', both('Cydonia'), -12.33, 34.56, 765, ['Aquí está la meseta que en 1976 pareció una cara, por efecto de las sombras.', 'Home of the mesa that looked like a face in 1976 because of its shadows.']),
  zone('korolev', ['Cráter Koroliov', 'Korolev crater'], 164.58, 72.77, 81, ['Guarda todo el año un depósito de hielo de agua de casi 2 km de grosor.', 'It keeps a mound of water ice almost 2 km thick all year round.']),
  zone('northcap', ['Casquete polar norte', 'North polar cap'], 54.96, 87.32, 1100, ['Hielo de agua, cubierto en invierno por escarcha de dióxido de carbono.', 'Water ice, covered by carbon dioxide frost in winter.']),
  zone('southcap', ['Casquete polar sur', 'South polar cap'], 157.7, -83.35, 1430, ['Hielo de agua con una capa permanente de dióxido de carbono congelado.', 'Water ice with a permanent layer of frozen carbon dioxide.']),
]

const venera = site('venus', 'lander'), hot = region('venus')
const BETA: L = ['Junto a Beta Regio', 'Beside Beta Regio'], PHOEBE: L = ['Al este de Phoebe Regio', 'East of Phoebe Regio']
const VENUS: Site[] = [
  venera('venera7', 'Venera 7', -9, -5, '1970-12-15', 'URSS', ['Cerca del ecuador', 'Near the equator'], ['Primer aterrizaje en otro planeta. Transmitió 23 minutos, con una señal muy débil.', 'First landing on another planet. It transmitted for 23 minutes, with a very faint signal.']),
  venera('venera9', 'Venera 9', -68.36, 31.01, '1975-10-22', 'URSS', BETA, ['Envió la primera imagen desde la superficie de otro planeta.', 'It sent the first image from the surface of another planet.']),
  venera('venera10', 'Venera 10', -68.49, 15.42, '1975-10-25', 'URSS', BETA, ['Fotografió losas planas de roca. Duró 65 minutos.', 'It photographed flat slabs of rock. It lasted 65 minutes.']),
  venera('venera13', 'Venera 13', -57, -7.5, '1982-03-01', 'URSS', PHOEBE, ['Primeras fotos en color. Aguantó 127 minutos a unos 460 °C, el récord en Venus.', 'First color photos. It survived 127 minutes at about 460 °C, the record on Venus.']),
  venera('venera14', 'Venera 14', -50, -13.25, '1982-03-05', 'URSS', PHOEBE, ['El brazo que debía medir la dureza del suelo cayó sobre la tapa de su propia cámara.', 'The arm meant to test the soil landed on its own discarded camera cap.']),
  venera('vega2', 'Vega 2', 177.67, -7.14, '1985-06-15', 'URSS', both('Aphrodite Terra'), ['La última sonda posada en Venus hasta ahora. Antes soltó un globo que voló casi dos días.', 'The last probe to land on Venus so far. It first released a balloon that flew for almost two days.']),
  hot('maat', both('Maat Mons'), -165.4, 0.5, 395, ['Volcán de unos 8 km. Entre dos imágenes de Magallanes de 1991, una de sus bocas cambió de forma: señal de actividad.', 'A volcano about 8 km high. Between two Magellan images from 1991 one of its vents changed shape: a sign of activity.']),
  hot('maxwell', ['Montes Maxwell', 'Maxwell Montes'], 3.3, 65.2, 797, ['La cordillera más alta de Venus, con unos 11 km. Brilla en el radar por un material aún sin confirmar.', 'The highest mountains on Venus, at about 11 km. They shine on radar because of a material not yet confirmed.']),
  hot('sapas', both('Sapas Mons'), -171.7, 8.5, 217, ['Volcán con dos cimas y coladas de cientos de kilómetros.', 'A volcano with twin summits and lava flows hundreds of kilometers long.']),
  hot('sif', both('Sif Mons'), -7.6, 22, 200, ['Los datos de Magallanes apuntan a coladas de lava nuevas entre 1990 y 1992.', 'Magellan data point to new lava flows between 1990 and 1992.']),
  hot('gula', both('Gula Mons'), -0.9, 21.9, 276, ['Volcán de unos 3 km, vecino de Sif Mons.', 'A volcano about 3 km high, next to Sif Mons.']),
  hot('idunn', both('Idunn Mons'), -145.5, -46.5, 250, ['Emite más calor del esperado: sus lavas podrían ser recientes.', 'It gives off more heat than expected: its lavas could be recent.']),
  hot('aphrodite', both('Aphrodite Terra'), 104.8, -5.8, 10000, ['La mayor de las tierras altas, de un tamaño parecido al de África.', 'The largest highland, about the size of Africa.']),
  hot('ishtar', both('Ishtar Terra'), 27.5, 70.4, 5610, ['Meseta de un tamaño parecido al de Australia, con las montañas más altas.', 'A plateau about the size of Australia, with the highest mountains.']),
  hot('artemis', both('Artemis Corona'), 135, -35, 2600, ['La mayor corona de Venus: una estructura circular atribuida a una columna de magma.', 'The largest corona on Venus: a circular structure attributed to a rising plume of magma.']),
  hot('baltis', both('Baltis Vallis'), 161.4, 37.3, 6000, ['El canal más largo conocido del Sistema Solar, probablemente excavado por lava.', 'The longest known channel in the Solar System, probably carved by lava.']),
  hot('mead', ['Cráter Mead', 'Mead crater'], 57.2, 12.5, 270, ['El mayor cráter de impacto de Venus.', 'The largest impact crater on Venus.']),
]

const inner = region('mercury')
const MERCURY: Site[] = [
  site('mercury', 'impact')('messenger', 'MESSENGER', -149.88, 54.44, '2015-04-30', 'NASA', ['Cerca de la cuenca Shakespeare', 'Near the Shakespeare basin'], ['Sin combustible tras cuatro años en órbita, se estrelló a casi 4 km/s. Nadie ha aterrizado aún en Mercurio.', 'Out of fuel after four years in orbit, it struck at almost 4 km/s. Nothing has landed on Mercury yet.']),
  inner('caloris', ['Cuenca Caloris', 'Caloris Planitia'], 161.98, 31.65, 1500, ['Uno de los mayores impactos del Sistema Solar. En el punto opuesto del planeta, el terreno quedó revuelto.', 'One of the largest impacts in the Solar System. On the opposite side of the planet the ground was jumbled.']),
  inner('pantheon', both('Pantheon Fossae'), 162.83, 30.19, 311, ['La llaman «la Araña»: cientos de grietas que irradian desde el centro de Caloris.', 'Nicknamed “the Spider”: hundreds of cracks radiating from the center of Caloris.']),
  inner('rembrandt', ['Cuenca Rembrandt', 'Rembrandt basin'], 87.87, -32.89, 716, ['Una de las mayores cuencas, atravesada por un escarpe de cientos de kilómetros.', 'One of the largest basins, crossed by a scarp hundreds of kilometers long.']),
  inner('rachmaninoff', ['Cráter Rajmáninov', 'Rachmaninoff crater'], 57.37, 27.66, 305, ['Tiene doble anillo y, en su fondo, el punto más bajo medido en el planeta.', 'It has a double ring and, on its floor, the lowest point measured on the planet.']),
  inner('raditladi', ['Cráter Raditladi', 'Raditladi crater'], 119.06, 27.15, 258, ['Joven y con «hollows»: huecos brillantes donde se pierde material volátil.', 'Young, with “hollows”: bright pits where volatile material is being lost.']),
  inner('hokusai', ['Cráter Hokusai', 'Hokusai crater'], 16.65, 57.84, 114, ['Sus rayos recorren miles de kilómetros.', 'Its rays stretch for thousands of kilometers.']),
  inner('enterprise', both('Enterprise Rupes'), 76.54, -36.54, 822, ['El mayor escarpe de Mercurio: el planeta encogió al enfriarse y su corteza se plegó.', 'Mercury’s largest scarp: the planet shrank as it cooled and its crust buckled.']),
  inner('beethoven', ['Cráter Beethoven', 'Beethoven crater'], -124.21, -20.86, 630, ['Una de las mayores cuencas, muy desgastada.', 'One of the largest basins, heavily worn down.']),
  inner('nathair', both('Nathair Facula'), 64.5, 36, 270, ['El mayor depósito volcánico explosivo del planeta.', 'The planet’s largest explosive volcanic deposit.']),
  inner('prokofiev', ['Cráter Prokófiev', 'Prokofiev crater'], 62.92, 85.77, 112, ['Junto al polo norte, guarda hielo de agua en zonas donde nunca da el Sol.', 'Near the north pole, it holds water ice in places sunlight never reaches.']),
]

export const SITES: readonly Site[] = [...MOON, ...MARS, ...VENUS, ...MERCURY, ...OUTER]
export const sitesOf = (body: string): Site[] => SITES.filter((s) => s.body === body)

/** Fin de los recorridos publicados por la NASA que dibuja la aplicación (scripts/build-worlds.mjs). */
export const ROVER_STATUS: Record<string, { km: number; sol: number; date: string }> = {
  curiosity: { km: 38.6, sol: 5109, date: '2026-12-20' },
  perseverance: { km: 45.3, sol: 2072, date: '2026-12-18' },
}
