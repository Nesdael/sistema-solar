/**
 * Mundos lejanos que ninguna sonda ha visitado, con sus lunas, y las lunas menores de Plutón.
 * Las fuentes de cada dato están en evidence.ts.
 */
import { moon } from './minor'
import type { BodyData, L } from './types'

const FAMILY = { id: 'PIA20033', credit: 'NASA/JHUAPL/SwRI', caption: ['Las cinco lunas de Plutón a la misma escala (New Horizons, 2015)', 'Pluto’s five moons to the same scale (New Horizons, 2015)'] } as const
const PLUTO_NOTE: L = [
  'Órbita dibujada en torno a Plutón; la real rodea el punto común con Caronte, a unos 2100 km. Forma aproximada a partir de sus medidas y color uniforme. Gira de forma caótica: la orientación es ilustrativa.',
  'Orbit drawn around Pluto; the real one circles the point it shares with Charon, some 2,100 km away. Shape approximated from its measured size, with uniform color. It tumbles chaotically: orientation is illustrative.',
]
const UNMAPPED: L = [
  'Ninguna nave ha llegado hasta aquí: la superficie que ves es inventada. Solo el tamaño, la forma y el tono general se basan en medidas.',
  'No spacecraft has ever been here: the surface you see is invented. Only the size, shape and overall tone are based on measurements.',
]

export const DWARFS: readonly BodyData[] = [
  {
    id: 'eris', kind: 'dwarf', parent: 'sun', name: ['Eris', 'Eris'], subtitle: ['Planeta enano', 'Dwarf planet'], color: '#E9E4DA', noMap: true,
    radiusKm: 1163, massKg: 1.638e22, gravity: 0.82, density: 2430, escape: 1.38, tempC: [-243, -217], tempNote: ['estimada, según su distancia al Sol', 'estimated, depending on its distance from the Sun'],
    distAu: 67.9, rotationH: 378.86, yearDays: 204303, speedKms: 3.4, tilt: 78.2, moons: 1, ecc: 0.439,
    desc: ['El planeta enano más masivo que se conoce. Su hallazgo en 2005 obligó a decidir qué es un planeta y acabó cambiando la categoría de Plutón.', 'The most massive dwarf planet known. Its discovery in 2005 forced astronomers to decide what a planet is, and ended up changing Pluto’s status.'],
    origin: ['Diosa griega de la discordia, en alusión al debate que provocó.', 'Named for the Greek goddess of discord, a nod to the debate it caused.'],
    features: [['Metano helado en la superficie', 'Frozen methane on the surface'], ['Refleja casi toda la luz que recibe', 'Reflects almost all the light it receives'], ['Órbita inclinada 44° respecto a la de la Tierra', 'Orbit tilted 44° from Earth’s']],
    discovery: ['5 de enero de 2005, Mike Brown, Chad Trujillo y David Rabinowitz', '5 January 2005, Mike Brown, Chad Trujillo and David Rabinowitz'],
    findings: [['Su luna Dysnomia permitió medir su masa (2007)', 'Its moon Dysnomia made it possible to measure its mass (2007)'], ['Gira a la vez que su luna: siempre se dan la misma cara (2023)', 'It spins in step with its moon: they always show each other the same face (2023)']],
    facts: [
      ['Es un poco más pequeña que Plutón, pero tiene un 27 % más de masa.', 'It is slightly smaller than Pluto but 27% more massive.'],
      ['Es el objeto más grande del sistema solar que ninguna nave ha visitado.', 'It is the largest object in the solar system never visited by a spacecraft.'],
      ['Sus descubridores la llamaban Xena, por la protagonista de una serie de televisión.', 'Its discoverers nicknamed it Xena, after the heroine of a TV series.'],
      ['Tarda unos 559 años en dar una vuelta al Sol y no llegará a su punto más cercano hasta 2257.', 'It takes about 559 years to orbit the Sun and will not reach its closest point until 2257.'],
      ['Su día dura casi 16 de los nuestros.', 'Its day lasts almost 16 of ours.'],
    ],
    photos: [{ id: 'PIA03034', caption: ['Imágenes del hallazgo, tomadas en Palomar: el punto que se mueve es Eris', 'Discovery images taken at Palomar: the moving dot is Eris'], credit: 'NASA/JPL/Caltech' }],
    caveat: UNMAPPED,
  },
  {
    id: 'haumea', kind: 'dwarf', parent: 'sun', name: ['Haumea', 'Haumea'], subtitle: ['Planeta enano', 'Dwarf planet'], color: '#DCE0E4', noMap: true,
    radiusKm: 798, axesKm: [1161, 852, 513], massKg: 3.952e21, tempC: [-241, -223], tempNote: ['estimada', 'estimated'],
    distAu: 43.1, rotationH: 3.9155, yearDays: 103363, tilt: 87, moons: 2, ecc: 0.193,
    desc: ['Un mundo de hielo con forma de huevo aplastado. Gira tan deprisa, una vuelta cada cuatro horas, que se ha estirado. Además tiene anillo.', 'An icy world shaped like a flattened egg. It spins so fast, once every four hours, that it has been stretched out. It also has a ring.'],
    origin: ['Diosa hawaiana de la fertilidad y los nacimientos.', 'Named for the Hawaiian goddess of fertility and childbirth.'],
    features: [['Anillo de unos 70 km de ancho', 'Ring about 70 km wide'], ['Superficie de hielo de agua cristalino', 'Surface of crystalline water ice'], ['Una mancha oscura y rojiza', 'A dark, reddish spot']],
    discovery: ['Anunciada en 2005; se la disputan los equipos de José Luis Ortiz y Mike Brown', 'Announced in 2005; claimed by both José Luis Ortiz’s and Mike Brown’s teams'],
    findings: [['Su anillo, visto al pasar por delante de una estrella (2017)', 'Its ring, seen as it passed in front of a star (2017)']],
    facts: [
      ['De punta a punta mide unos 2300 km, pero de polo a polo, solo unos 1000.', 'It is about 2,300 km from end to end, but only about 1,000 from pole to pole.'],
      ['Fue el primer objeto más allá de Neptuno en el que se encontró un anillo.', 'It was the first object beyond Neptune found to have a ring.'],
      ['Varios cuerpos helados comparten su órbita: serían restos de un gran choque.', 'Several icy bodies share its orbit: probably debris from a giant collision.'],
      ['Da tres vueltas al Sol mientras Neptuno da unas cinco.', 'It circles the Sun three times while Neptune does so about five times.'],
      ['El anillo da una vuelta por cada tres de Haumea.', 'The ring turns once for every three turns of Haumea.'],
    ],
    caveat: UNMAPPED,
  },
  {
    id: 'makemake', kind: 'dwarf', parent: 'sun', name: ['Makemake', 'Makemake'], subtitle: ['Planeta enano', 'Dwarf planet'], color: '#D6A988', noMap: true,
    radiusKm: 715, massKg: 2.69e21, density: 1760, tempC: [-243, -233], tempNote: ['estimada', 'estimated'],
    distAu: 45.5, rotationH: 22.8266, yearDays: 112022, moons: 1, ecc: 0.158,
    desc: ['Un mundo rojizo cubierto de metano helado y uno de los objetos más brillantes más allá de Neptuno.', 'A reddish world covered in frozen methane, and one of the brightest objects beyond Neptune.'],
    origin: ['Dios creador de la isla de Pascua: se descubrió pocos días después del Domingo de Pascua.', 'Creator god of Easter Island: it was discovered a few days after Easter Sunday.'],
    features: [['Hielo de metano', 'Methane ice'], ['Tono rojizo de compuestos orgánicos', 'Reddish tone from organic compounds'], ['Una luna muy oscura', 'One very dark moon']],
    discovery: ['31 de marzo de 2005, Mike Brown, Chad Trujillo y David Rabinowitz', '31 March 2005, Mike Brown, Chad Trujillo and David Rabinowitz'],
    findings: [['Su luna, en imágenes del Hubble (2016)', 'Its moon, in Hubble images (2016)'], ['Gas metano a su alrededor, detectado por el Webb (2025)', 'Methane gas around it, detected by Webb (2025)']],
    facts: [
      ['Refleja cerca del 80 % de la luz; su luna, menos del 5 %.', 'It reflects about 80% of light; its moon, less than 5%.'],
      ['Sus descubridores lo apodaron «conejo de Pascua».', 'Its discoverers nicknamed it “Easterbunny.”'],
      ['Tarda casi 307 años en rodear el Sol.', 'It takes almost 307 years to circle the Sun.'],
      ['No se sabe si su día dura casi 23 horas o la mitad.', 'It is unclear whether its day lasts almost 23 hours or half that.'],
      ['Podría esconder agua líquida en su interior, aunque no está demostrado.', 'It might hide liquid water inside, though this is unproven.'],
    ],
    caveat: ['Ninguna nave lo ha visitado: la superficie que ves es inventada. La inclinación de su eje es una suposición, la misma que la de la órbita de su luna.', 'No spacecraft has visited it: the surface you see is invented. The tilt of its axis is an assumption: the same as its moon’s orbit.'],
  },
  {
    id: 'sedna', kind: 'tno', parent: 'sun', name: ['Sedna', 'Sedna'], subtitle: ['Objeto transneptuniano', 'Trans-Neptunian object'], color: '#A85A40', noMap: true,
    radiusKm: 498, distAu: 506, rotationH: 10.273, yearDays: 11400 * 365.25, ecc: 0.85,
    desc: ['Un mundo rojo que pasa casi toda su vida en la oscuridad. Su órbita es tan alargada que en su punto más lejano está unas doce veces más lejos que en el más cercano.', 'A red world that spends almost its whole life in the dark. Its orbit is so stretched that at its farthest it is about twelve times more distant than at its closest.'],
    origin: ['Diosa inuit del mar y de los animales marinos.', 'Named for the Inuit goddess of the sea and marine animals.'],
    features: [['Uno de los objetos más rojos del sistema solar', 'One of the reddest objects in the solar system'], ['Nunca se acerca al Sol a menos de 76 UA', 'Never comes closer to the Sun than 76 AU'], ['Ninguna luna conocida', 'No known moons']],
    discovery: ['14 de noviembre de 2003, Mike Brown, Chad Trujillo y David Rabinowitz', '14 November 2003, Mike Brown, Chad Trujillo and David Rabinowitz'],
    facts: [
      ['Tarda unos 11 400 años en dar una vuelta al Sol: la última empezó al final de la Edad de Hielo.', 'It takes about 11,400 years to orbit the Sun: the last lap began at the end of the Ice Age.'],
      ['Pasará por su punto más cercano al Sol en 2076 y luego se alejará durante milenios.', 'It will pass closest to the Sun in 2076, then recede for millennia.'],
      ['Está demasiado lejos para que Neptuno la haya empujado hasta ahí. Aún no se sabe qué lo hizo.', 'It is too far out for Neptune to have pushed it there. What did is still unknown.'],
      ['Probablemente es un planeta enano, pero la Unión Astronómica Internacional no la ha incluido en la lista.', 'It is probably a dwarf planet, but the International Astronomical Union has not listed it.'],
    ],
    photos: [{ id: 'PIA05568', caption: ['Imágenes del hallazgo (Palomar, 2003): el punto que se mueve es Sedna', 'Discovery images (Palomar, 2003): the moving dot is Sedna'], credit: 'NASA/Caltech' }],
    caveat: ['Ninguna nave la ha visitado: la superficie y la inclinación del eje son inventadas. El tamaño es incierto (de 900 a 1000 km o algo más) y la masa, desconocida.', 'No spacecraft has visited it: the surface and axial tilt are invented. Its size is uncertain (900 to 1,000 km or slightly more) and its mass unknown.'],
  },
]

const FREE = { tidallyLocked: false } as const
export const DWARF_MOONS: readonly BodyData[] = [
  moon('styx', 'pluto', ['Styx', 'Styx'], '#C9C6C1', 5.2, undefined, 42656, 20.16155, ['2012, telescopio Hubble', '2012, Hubble Space Telescope'],
    ['La más pequeña de las lunas de Plutón, de unos 16 km. Se descubrió mientras la nave New Horizons ya iba de camino.', 'The smallest of Pluto’s moons, about 16 km long. It was discovered while New Horizons was already on its way.'],
    [['Lleva el nombre del río que separa el mundo de los vivos del de los muertos.', 'It is named after the river separating the world of the living from that of the dead.'], ['New Horizons solo la vio como una mancha de pocos píxeles.', 'New Horizons saw it only as a smudge a few pixels wide.'], ['Gira varias veces en cada vuelta a Plutón.', 'It spins several times on each lap around Pluto.']],
    { ...FREE, axesKm: [8, 4.5, 4], rotationH: 77.8, ecc: 0, noMap: true, photos: [FAMILY], caveat: PLUTO_NOTE }),
  moon('nix', 'pluto', ['Nix', 'Nix'], '#C4BDB4', 18.6, 2.6e16, 48694, 24.8546, ['2005, telescopio Hubble', '2005, Hubble Space Telescope'],
    ['Una luna alargada, de unos 50 km, con una gran mancha rojiza que quizá sea un cráter.', 'An elongated moon about 50 km long, with a large reddish area that may be a crater.'],
    [['Lleva el nombre de la diosa griega de la noche.', 'It is named after the Greek goddess of the night.'], ['Las iniciales de Nix e Hydra son también las de New Horizons.', 'The initials of Nix and Hydra are also those of New Horizons.'], ['Su giro es caótico: no se puede predecir por dónde saldría el Sol.', 'Its spin is chaotic: you could not predict where the Sun would rise.']],
    { ...FREE, axesKm: [24.9, 16.6, 15.55], rotationH: 43.9, ecc: 0, noMap: true, photos: [{ id: 'PIA20287', caption: ['Nix desde New Horizons, julio de 2015', 'Nix from New Horizons, July 2015'], credit: 'NASA/JHUAPL/SwRI' }, FAMILY], caveat: PLUTO_NOTE }),
  moon('kerberos', 'pluto', ['Kerberos', 'Kerberos'], '#B5B0A9', 6, undefined, 57783, 32.16756, ['2011, telescopio Hubble', '2011, Hubble Space Telescope'],
    ['Una luna diminuta con dos bultos, como si dos cuerpos se hubieran pegado con suavidad.', 'A tiny moon with two lobes, as if two bodies had gently stuck together.'],
    [['Lleva el nombre griego de Cerbero, el perro que guarda el inframundo.', 'It bears the Greek name of Cerberus, the dog guarding the underworld.'], ['Se esperaba que fuera oscura, y resultó tan clara como sus hermanas.', 'It was expected to be dark, but turned out as bright as its siblings.'], ['Mide unos 19 km de largo.', 'It is about 19 km long.']],
    { ...FREE, axesKm: [9.5, 5, 4.5], rotationH: 127.4, ecc: 0, noMap: true, photos: [{ id: 'PIA20034', caption: ['Kerberos desde New Horizons, julio de 2015', 'Kerberos from New Horizons, July 2015'], credit: 'NASA/JHUAPL/SwRI' }, FAMILY], caveat: PLUTO_NOTE }),
  moon('hydra', 'pluto', ['Hydra', 'Hydra'], '#D3D6D9', 19.2, 3.01e16, 64738, 38.20177, ['2005, telescopio Hubble', '2005, Hubble Space Telescope'],
    ['La más lejana de las lunas de Plutón. Su superficie es de hielo de agua bastante limpio.', 'The outermost of Pluto’s moons. Its surface is fairly clean water ice.'],
    [['Da más de dos vueltas sobre sí misma cada día.', 'It spins more than twice a day.'], ['Lleva el nombre de la serpiente de nueve cabezas: un guiño al antiguo noveno planeta.', 'It is named after the nine-headed serpent: a nod to the former ninth planet.'], ['Mide unos 51 km de largo.', 'It is about 51 km long.']],
    { ...FREE, axesKm: [25.45, 18.05, 15.45], rotationH: 10.31, ecc: 0, noMap: true, photos: [FAMILY], caveat: PLUTO_NOTE }),
  moon('dysnomia', 'eris', ['Dysnomia', 'Dysnomia'], '#6B6661', 307.5, undefined, 37274, 15.785899, ['2005, observatorio Keck', '2005, Keck Observatory'],
    ['La única luna conocida de Eris. Es oscura como el asfalto y gira alrededor de uno de los mundos más blancos que existen.', 'Eris’s only known moon. As dark as asphalt, it circles one of the whitest worlds there is.'],
    [['En la mitología es hija de Eris y personifica el desorden.', 'In mythology she is the daughter of Eris and personifies lawlessness.'], ['Mide unos 615 km, con unos 50 km de margen.', 'It is about 615 km across, give or take 50 km.'], ['Refleja cerca del 5 % de la luz; Eris, casi toda.', 'It reflects about 5% of light; Eris, almost all of it.']],
    { ecc: 0.0062, noMap: true, caveat: UNMAPPED }),
  moon('namaka', 'haumea', ['Namaka', 'Namaka'], '#DDE1E5', 75, 1.18e18, 25506, 18.2783, ['2005, observatorio Keck', '2005, Keck Observatory'],
    ['La luna interior de Haumea, probablemente un fragmento de hielo arrancado de ella en un choque.', 'Haumea’s inner moon, probably a chunk of ice knocked off it in a collision.'],
    [['Lleva el nombre de un espíritu del agua, hija de la diosa Haumea.', 'It is named after a water spirit, daughter of the goddess Haumea.'], ['Hiʻiaka y la forma de Haumea deforman su órbita sin parar.', 'Hiʻiaka and Haumea’s shape keep distorting its orbit.'], ['Su tamaño solo se conoce a grandes rasgos: unos 150 km.', 'Its size is only roughly known: about 150 km.']],
    { ...FREE, rotationH: undefined, ecc: 0.218, noMap: true, caveat: ['Ninguna nave la ha visitado: la superficie, la forma y el giro son inventados. Su posición en la órbita puede tener varios días de error.', 'No spacecraft has visited it: surface, shape and spin are invented. Its position along the orbit may be off by several days.'] }),
  moon('hiiaka', 'haumea', ['Hiʻiaka', 'Hiʻiaka'], '#E4E8EC', 184, 1.2e19, 49371, 49.462, ['2005, observatorio Keck', '2005, Keck Observatory'],
    ['La luna mayor de Haumea, cubierta de hielo de agua casi puro.', 'Haumea’s larger moon, covered in almost pure water ice.'],
    [['Lleva el nombre de la diosa hawaiana del hula.', 'It is named after the Hawaiian goddess of hula.'], ['Gira en unas 10 horas, aunque tarda 49 días en rodear Haumea.', 'It spins in about 10 hours, though it takes 49 days to circle Haumea.'], ['Tiene forma alargada, de unos 480 km en su parte más larga.', 'It is elongated, about 480 km at its longest.']],
    { ...FREE, axesKm: [240, 180, 143], rotationH: 9.8, ecc: 0.054, noMap: true, caveat: ['Ninguna nave la ha visitado: la superficie y la orientación son inventadas. Su posición en la órbita puede tener varios días de error.', 'No spacecraft has visited it: surface and orientation are invented. Its position along the orbit may be off by several days.'] }),
  moon('mk2', 'makemake', ['MK2', 'MK2'], '#5E5752', 87.5, undefined, 22250, 18.023, ['2016, en imágenes del Hubble tomadas en 2015', '2016, in Hubble images taken in 2015'],
    ['La luna de Makemake, tan oscura que se perdía en el brillo de su compañero.', 'Makemake’s moon, so dark that it was lost in its companion’s glare.'],
    [['Aún no tiene nombre: MK2 es un apodo. Oficialmente es S/2015 (136472) 1.', 'It has no name yet: MK2 is a nickname. Officially it is S/2015 (136472) 1.'], ['Es más de mil veces más débil que Makemake.', 'It is more than a thousand times fainter than Makemake.'], ['Mide unos 175 km, si es tan oscura como se cree.', 'It is about 175 km across, if it is as dark as believed.']],
    { ...FREE, rotationH: undefined, noMap: true, caveat: ['La distancia y el período están medidos. La orientación de la órbita, la posición en ella y la superficie son ilustrativas.', 'Distance and period are measured. The orientation of the orbit, the position along it and the surface are illustrative.'] }),
]
