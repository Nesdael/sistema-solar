/**
 * Lugares de los planetas gigantes y de sus lunas. Longitud este y latitud, de la nomenclatura de la UAI;
 * en los gigantes, donde está cada rasgo en el mapa que se dibuja: allí las nubes se desplazan.
 */
import type { Site } from './sites'
import type { L } from './types'

type Row = [id: string, name: L | string, lon: number, lat: number, km: number, es: string, en: string]
const on = (body: string, rows: Row[]): Site[] => rows.map(([id, name, lon, lat, km, es, en]) => ({ id, body, kind: 'region', name: typeof name === 'string' ? [name, name] : name, lon, lat, km, note: [es, en] }))

export const OUTER: Site[] = [
  ...on('jupiter', [
    ['redspot', ['Gran Mancha Roja', 'Great Red Spot'], -48, -20, 16000, 'Un anticiclón mayor que la Tierra que se observa desde hace al menos 190 años. Da una vuelta en unos seis días y se está encogiendo.', 'An anticyclone wider than Earth, watched for at least 190 years. It turns once in about six days and is shrinking.'],
    ['northcyclones', ['Ciclones del polo norte', 'North polar cyclones'], 0, 84, 14000, 'Ocho ciclones rodean a uno central, cada uno de miles de kilómetros. Los descubrió Juno y su dibujo aquí es artístico.', 'Eight cyclones surround a central one, each thousands of kilometers wide. Juno found them; their drawing here is artistic.'],
    ['southcyclones', ['Ciclones del polo sur', 'South polar cyclones'], 0, -84, 14000, 'Cinco ciclones en torno a otro, en un pentágono que se mantiene estable. Algunos años ha aparecido un sexto.', 'Five cyclones around another in a stable pentagon. In some years a sixth has appeared.'],
    ['auroras', ['Aurora de Júpiter', 'Jupiter’s aurora'], 180, 66, 20000, 'La más potente del Sistema Solar y no se apaga nunca: buena parte de sus partículas viene de los volcanes de Ío. Brilla sobre todo en ultravioleta; el color es artificial.', 'The most powerful in the Solar System, and it never switches off: many of its particles come from Io’s volcanoes. It shines mostly in ultraviolet; the color is artificial.'],
  ]),
  ...on('io', [
    ['loki', 'Loki Patera', 51.21, 13.01, 227, 'El mayor lago de lava conocido. Él solo emite cerca de una décima parte del calor de Ío.', 'The largest known lava lake. On its own it gives off about a tenth of Io’s heat.'],
    ['pele', 'Pele', 104.72, -18.71, 1000, 'Su penacho sube unos 300 km y deja un anillo rojo de azufre de más de 1000 km. Fue el primero que se vio, en 1979.', 'Its plume rises about 300 km and leaves a red sulfur ring over 1,000 km wide. It was the first one seen, in 1979.'],
    ['prometheus', 'Prometheus', -153.94, -1.52, 400, 'Activo cada vez que se lo ha mirado desde 1979. Su penacho se mueve con la colada de lava.', 'Active every time it has been watched since 1979. Its plume moves along with the lava flow.'],
    ['tvashtar', 'Tvashtar Paterae', -123.53, 62.76, 305, 'New Horizons fotografió en 2007 su penacho de más de 300 km de altura.', 'In 2007 New Horizons photographed its plume, more than 300 km high.'],
    ['pillan', 'Pillan Patera', 116.71, -12.3, 230, 'En 1997 una erupción cubrió de material oscuro una zona de unos 400 km.', 'In 1997 an eruption covered an area about 400 km wide with dark deposits.'],
    ['amirani', 'Amirani', -115.18, 25.02, 300, 'Una de las coladas de lava activas más largas que se conocen, de unos 300 km.', 'One of the longest known active lava flows, about 300 km.'],
    ['boosaule', 'Boösaule Montes', 90.89, -3.75, 540, 'Su cima más alta ronda los 17 km, el doble que el Everest. No es un volcán: es corteza levantada.', 'Its highest peak is about 17 km tall, twice Everest. It is not a volcano but uplifted crust.'],
  ]),
  ...on('europa', [
    ['conamara', 'Conamara Chaos', 87.3, 9.7, 144, 'Placas de hielo rotas, giradas y vueltas a congelar: uno de los indicios de que debajo hay un océano.', 'Broken, rotated and refrozen ice plates: one of the hints of an ocean below.'],
    ['pwyll', ['Cráter Pwyll', 'Pwyll crater'], 88.6, -25.2, 45, 'De los más jóvenes de Europa. Sus rayos blancos alcanzan unos 1000 km.', 'Among the youngest on Europa. Its white rays reach about 1,000 km.'],
    ['agenor', 'Agenor Linea', 146.5, -43.8, 1500, 'Una fractura brillante de unos 1500 km, donde los dos lados se deslizaron.', 'A bright fracture about 1,500 km long where both sides slid past each other.'],
    ['tyre', 'Tyre', -146.6, 33.6, 149, 'Anillos concéntricos de un impacto que quizá atravesó el hielo hasta una capa más blanda.', 'Concentric rings from an impact that may have punched through to a softer layer.'],
    ['callanish', 'Callanish', 25.5, -16.7, 107, 'Otra huella de impacto con anillos. Ayuda a estimar el grosor del hielo.', 'Another ringed impact scar. It helps estimate how thick the ice is.'],
  ]),
  ...on('ganymede', [
    ['galileo', 'Galileo Regio', -127, 45, 4440, 'La mayor extensión de terreno oscuro y antiguo, surcada por arcos de impactos muy viejos.', 'The largest stretch of old dark terrain, crossed by arcs from very ancient impacts.'],
    ['uruk', 'Uruk Sulcus', -160, 3.4, 2200, 'Terreno claro con surcos paralelos: la corteza se estiró y se rompió en bloques.', 'Bright terrain with parallel grooves: the crust stretched and broke into blocks.'],
    ['osiris', ['Cráter Osiris', 'Osiris crater'], -166.31, -38, 107, 'Un impacto joven que esparció hielo limpio en largos rayos blancos.', 'A young impact that scattered clean ice in long white rays.'],
    ['enki', 'Enki Catena', -13.86, 38.84, 160, 'Trece cráteres en fila, seguramente de un cometa roto por la gravedad de Júpiter.', 'Thirteen craters in a row, probably from a comet torn apart by Jupiter’s gravity.'],
    ['memphis', 'Memphis Facula', -131.91, 14.1, 361, 'Un antiguo cráter que el hielo aplanó hasta dejar solo una mancha clara.', 'An old crater flattened by the ice until only a bright patch remained.'],
  ]),
  ...on('callisto', [
    ['valhalla', 'Valhalla', -56, 14.7, 3000, 'La mayor estructura de anillos de impacto del Sistema Solar, de más de 3000 km.', 'The largest ringed impact structure in the Solar System, over 3,000 km wide.'],
    ['asgard', 'Asgard', -139.9, 32.2, 1400, 'La segunda gran estructura de anillos, con un cráter más joven y brillante en su interior.', 'The second great ringed structure, with a younger, brighter crater inside.'],
    ['gipul', 'Gipul Catena', -54.2, 68.5, 641, 'Una fila de cráteres de más de 600 km, huella de un cometa fragmentado.', 'A row of craters over 600 km long, the mark of a broken comet.'],
    ['lofn', ['Cráter Lofn', 'Lofn crater'], -22.3, -56.5, 200, 'De los grandes cráteres, uno de los más jóvenes y brillantes.', 'One of the youngest and brightest of the large craters.'],
  ]),
  ...on('saturn', [
    ['hexagon', ['Hexágono polar', 'Polar hexagon'], 0, 84, 29000, 'Una corriente en chorro de seis lados casi rectos, cada uno más largo que el diámetro de la Tierra. En su centro gira un ciclón.', 'A jet stream with six nearly straight sides, each longer than Earth’s diameter. A cyclone spins at its center.'],
    ['southvortex', ['Vórtice del polo sur', 'South polar vortex'], 0, -88, 8000, 'Un ciclón con ojo y pared de nubes, como un huracán, fijo sobre el polo.', 'A cyclone with an eye and an eyewall, like a hurricane, locked over the pole.'],
    ['stormalley', ['Callejón de las tormentas', 'Storm Alley'], 20, -35, 12000, 'Franja donde Cassini vio la mayoría de las tormentas eléctricas, con rayos mucho más potentes que los terrestres.', 'The band where Cassini saw most thunderstorms, with lightning far stronger than on Earth.'],
  ]),
  ...on('mimas', [['herschel', ['Cráter Herschel', 'Herschel crater'], -111.76, -1.38, 139, 'Mide un tercio del diámetro de la luna. Un golpe algo mayor la habría roto.', 'It is a third as wide as the moon itself. A slightly bigger hit would have shattered it.']]),
  ...on('enceladus', [
    ['baghdad', ['Rayas de tigre', 'Tiger stripes'], 129.46, -86.91, 176, 'Cuatro grietas templadas de unos 130 km por las que escapan vapor y hielo de un océano interior. Alimentan el anillo E.', 'Four warm cracks about 130 km long that vent vapor and ice from an inner ocean. They feed the E ring.'],
    ['alibaba', ['Cráter Ali Baba', 'Ali Baba crater'], -17.51, 56.84, 34, 'En el norte, viejo y craterizado, muy distinto del sur activo.', 'In the old, cratered north, very different from the active south.'],
    ['sarandib', 'Sarandib Planitia', 48.18, 10.23, 200, 'Llanura joven, casi sin cráteres, con pliegues en sus bordes.', 'A young plain with almost no craters and folded edges.'],
    ['samarkand', 'Samarkand Sulci', 32.5, 30, 360, 'Una banda de crestas y surcos que corta y deforma cráteres.', 'A band of ridges and grooves that cuts and deforms craters.'],
  ]),
  ...on('tethys', [
    ['odysseus', ['Cráter Odiseo', 'Odysseus crater'], -128.89, 32.82, 445, 'Ocupa dos quintas partes del diámetro de Tetis.', 'It spans two fifths of the diameter of Tethys.'],
    ['ithaca', 'Ithaca Chasma', -6.1, -14, 1220, 'Un cañón de más de 1000 km y varios kilómetros de hondo, que rodea buena parte de la luna.', 'A canyon over 1,000 km long and several kilometers deep that wraps around much of the moon.'],
  ]),
  ...on('dione', [
    ['eurotas', 'Eurotas Chasmata', 90, 18, 1200, 'Desde lejos parecían nubes finas. Cassini mostró que son acantilados de hielo brillante.', 'From afar they looked like wispy clouds. Cassini showed they are bright ice cliffs.'],
    ['evander', ['Cuenca Evandro', 'Evander basin'], -145, -57, 350, 'La mayor cuenca de impacto de Dione.', 'The largest impact basin on Dione.'],
    ['janiculum', 'Janiculum Dorsa', -144.1, 24.6, 900, 'Una cresta de unos 800 km. Su peso hundió la corteza, señal de que estuvo templada.', 'A ridge about 800 km long. Its weight bent the crust, a sign that it was once warm.'],
  ]),
  ...on('rhea', [
    ['inktomi', ['Cráter Inktomi', 'Inktomi crater'], -112.1, -14.1, 47, 'Joven y rodeado de rayos brillantes: por eso lo apodan «la Salpicadura».', 'Young and surrounded by bright rays, which is why it is nicknamed “the Splat”.'],
    ['mamaldi', ['Cuenca Mamaldi', 'Mamaldi basin'], 176, 14, 480, 'Una de las dos grandes cuencas de Rea, muy gastada.', 'One of Rhea’s two great basins, heavily worn.'],
  ]),
  { id: 'huygens', body: 'titan', kind: 'lander', name: ['Huygens', 'Huygens'], lon: 167.66, lat: -10.25, date: '2005-01-14', agency: 'ESA', where: ['Borde de Adiri', 'Edge of Adiri'], note: ['El aterrizaje más lejano jamás hecho. Bajó dos horas y media en paracaídas y se posó entre guijarros de hielo.', 'The most distant landing ever made. It drifted down for two and a half hours and settled among pebbles of ice.'] },
  ...on('titan', [
    ['kraken', 'Kraken Mare', 50, 68, 1170, 'El mayor mar de Titán, de metano y etano líquidos. Es más extenso que el mar Caspio.', 'Titan’s largest sea, of liquid methane and ethane. It is larger than the Caspian Sea.'],
    ['ligeia', 'Ligeia Mare', 112.1, 79.7, 500, 'Casi metano puro y muy transparente: el radar de Cassini midió su fondo a unos 160 metros.', 'Nearly pure methane and very clear: Cassini’s radar measured its floor about 160 meters down.'],
    ['ontario', 'Ontario Lacus', 177, -72, 235, 'El mayor lago del sur, poco profundo. Casi todos los demás están en el norte.', 'The largest lake in the south, and shallow. Nearly all the others are in the north.'],
    ['xanadu', 'Xanadu', -100, -15, 3400, 'Una región clara del tamaño de Australia, con montes y ríos de metano.', 'A bright region the size of Australia, with hills and methane rivers.'],
    ['shangrila', 'Shangri-La', -165, -10, 2000, 'Un mar de dunas oscuras hechas de granos orgánicos que caen de la bruma.', 'A sea of dark dunes made of organic grains that fall from the haze.'],
    ['selk', ['Cráter Selk', 'Selk crater'], 161, 7, 80, 'Destino de Dragonfly, un dron nuclear de la NASA con lanzamiento previsto en 2028 y llegada en 2034.', 'Target of Dragonfly, a nuclear-powered NASA drone planned to launch in 2028 and arrive in 2034.'],
    ['doom', 'Doom Mons', -40.42, -14.65, 63, 'Montaña junto a un hoyo profundo: uno de los mejores candidatos a volcán de hielo.', 'A mountain beside a deep pit: one of the best candidates for an ice volcano.'],
  ]),
  ...on('iapetus', [
    ['cassini', 'Cassini Regio', -92.6, -28.1, 1500, 'La mitad oscura, negra como el carbón. La cubre polvo que llega de la luna Febe.', 'The dark half, black as coal. It is coated with dust that comes from the moon Phoebe.'],
    ['toledo', 'Toledo Montes', -136, 0, 1100, 'Parte de la cresta que recorre el ecuador, con picos de hasta 20 km. Su origen es un misterio.', 'Part of the ridge along the equator, with peaks up to 20 km. Its origin is a mystery.'],
    ['turgis', ['Cráter Turgis', 'Turgis crater'], -28.4, 16.9, 580, 'El mayor cráter con nombre de Jápeto.', 'The largest named crater on Iapetus.'],
  ]),
  ...on('uranus', [
    ['northcap', ['Casquete polar', 'Polar cap'], 0, 82, 16000, 'Una bruma brillante cubre el polo que mira al Sol. Se intensifica a medida que se acerca su verano, en 2030.', 'A bright haze covers the pole facing the Sun. It grows stronger as its summer nears, in 2030.'],
  ]),
  ...on('miranda', [
    ['verona', 'Verona Rupes', -12.2, -18.3, 116, 'Quizá el acantilado más alto del Sistema Solar: se le calculan entre 5 y 20 km. Caer hasta abajo llevaría varios minutos.', 'Perhaps the tallest cliff in the Solar System, estimated at 5 to 20 km. Falling to its foot would take several minutes.'],
    ['inverness', 'Inverness Corona', -34.3, -66.9, 234, 'Conocida como «el Galón» por su marca clara en ángulo.', 'Known as “the Chevron” for its bright angled mark.'],
    ['arden', 'Arden Corona', 73.7, -29.1, 318, 'Óvalo de crestas paralelas. Se cree que ahí subió hielo templado del interior.', 'An oval of parallel ridges. Warm ice is thought to have risen here from inside.'],
  ]),
  ...on('ariel', [['kachina', 'Kachina Chasmata', -114, -33.7, 622, 'Red de cañones de más de 600 km, con fondos lisos que quizá rellenó hielo fluido.', 'A canyon network over 600 km long whose smooth floors may have been filled by flowing ice.']]),
  ...on('umbriel', [['wunda', ['Cráter Wunda', 'Wunda crater'], -86.4, -7.9, 131, 'Tiene un anillo brillante en el fondo, quizá hielo seco, en la más oscura de las grandes lunas de Urano.', 'It has a bright ring on its floor, perhaps dry ice, on Uranus’s darkest large moon.']]),
  ...on('titania', [
    ['messina', 'Messina Chasmata', -25, -33.3, 1490, 'Un cañón que casi va del ecuador al polo sur: el interior se dilató al congelarse.', 'A canyon running almost from the equator to the south pole: the interior expanded as it froze.'],
    ['gertrude', ['Cráter Gertrude', 'Gertrude crater'], -72.9, -15.8, 326, 'El mayor cráter con nombre de las lunas de Urano.', 'The largest named crater on the moons of Uranus.'],
  ]),
  ...on('oberon', [
    ['hamlet', ['Cráter Hamlet', 'Hamlet crater'], 44.4, -46.1, 206, 'Su fondo es muy oscuro, de un material que quizá subió después del impacto.', 'Its floor is very dark, made of material that may have welled up after the impact.'],
    ['mommur', 'Mommur Chasma', -36.5, -16.3, 537, 'El mayor cañón de Oberón.', 'The largest canyon on Oberon.'],
  ]),
  ...on('neptune', [
    ['darkspot', ['Gran Mancha Oscura', 'Great Dark Spot'], 21, -17, 13000, 'La fotografió Voyager 2 en 1989 y en 1994 ya no estaba. Se dibuja como era entonces; desde ese año han surgido otras.', 'Voyager 2 photographed it in 1989 and by 1994 it was gone. It is drawn as it was then; others have appeared since.'],
  ]),
  ...on('triton', [
    ['hili', ['Géiser Hili', 'Hili plume'], 35, -57, 240, 'Uno de los penachos activos que vio Voyager 2: nitrógeno y polvo a unos 8 km de altura.', 'One of the active plumes Voyager 2 saw: nitrogen and dust rising about 8 km.'],
    ['mahilani', ['Géiser Mahilani', 'Mahilani plume'], -0.5, -50.5, 260, 'Una columna estrecha que el viento dobla en una cola de más de 100 km.', 'A narrow column that the wind bends into a tail over 100 km long.'],
    ['ruach', 'Ruach Planitia', 24, 28, 180, 'Llanura lisa como un lago helado, que quizá inundó un volcán de hielo.', 'A plain as smooth as a frozen lake, possibly flooded by an ice volcano.'],
    ['bubembe', ['Terreno «melón»', 'Cantaloupe terrain'], -25, 18, 900, 'En Bubembe Regio el hielo tiene hoyos y crestas como la piel de un melón. No existe en ningún otro sitio conocido.', 'In Bubembe Regio the ice has pits and ridges like the skin of a cantaloupe. It is known nowhere else.'],
  ]),
]
