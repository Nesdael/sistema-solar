/** Fichas de las sondas de espacio profundo. Su cronología es la de data/missions.ts. */
import { MISSIONS, yearOf, type MissionId } from './missions'
import type { BodyData, L } from './types'

type Craft = Pick<BodyData, 'id' | 'name' | 'subtitle' | 'color' | 'radiusKm' | 'massKg' | 'desc' | 'facts' | 'photos'> & { findings: readonly L[]; caveat?: L }
const probe = (c: Craft): BodyData => ({
  ...c, kind: 'probe', parent: 'sun',
  missions: MISSIONS[c.id as MissionId].moments.filter((x) => x.jd).map((x) => ({ year: yearOf(x.jd!), name: x.name, note: x.text })),
  caveat: c.caveat ?? ['Trayectoria de JPL Horizons; modelo muy ampliado.', 'Trajectory from JPL Horizons; greatly enlarged model.'],
})
const AMES = 'NASA Ames'

export const PROBES: readonly BodyData[] = [
  probe({
    id: 'pioneer10', name: ['Pioneer 10', 'Pioneer 10'], subtitle: ['Sonda a Júpiter', 'Jupiter probe'], color: '#E9B08A', radiusKm: 0.00137, massKg: 258,
    desc: ['La primera nave que cruzó el cinturón de asteroides y visitó Júpiter. Estaba pensada para 21 meses y funcionó más de 30 años.', 'The first craft to cross the asteroid belt and visit Jupiter. It was designed for 21 months and worked for more than 30 years.'],
    findings: [['El cinturón de asteroides se puede cruzar sin peligro.', 'The asteroid belt can be crossed safely.'], ['Júpiter está rodeado de una radiación muy intensa.', 'Jupiter is surrounded by very intense radiation.'], ['Júpiter es sobre todo líquido por dentro.', 'Jupiter is mostly liquid inside.']],
    facts: [['Lleva una placa con un hombre, una mujer y la posición del Sol respecto a 14 púlsares.', 'It carries a plaque with a man, a woman and the position of the Sun relative to 14 pulsars.'], ['Va hacia Aldebarán. Tardaría más de dos millones de años en llegar.', 'It is heading toward Aldebaran. It would take more than two million years to get there.'], ['Fue el objeto humano más lejano hasta que Voyager 1 la adelantó en febrero de 1998.', 'It was the most distant human-made object until Voyager 1 overtook it in February 1998.']],
    photos: [{ id: 'ARC-1972-AC72-2135', caption: ['Pioneer 10 durante las pruebas, 1972', 'Pioneer 10 during testing, 1972'], credit: AMES }, { id: 'ARC-1972-AC72-1338', caption: ['La placa que lleva a bordo', 'The plaque it carries on board'], credit: AMES }],
  }),
  probe({
    id: 'pioneer11', name: ['Pioneer 11', 'Pioneer 11'], subtitle: ['Sonda a Júpiter y Saturno', 'Jupiter and Saturn probe'], color: '#D98C8C', radiusKm: 0.00137, massKg: 259,
    desc: ['La primera nave que visitó Saturno. Comprobó el camino por el que después pasarían las Voyager.', 'The first craft to visit Saturn. It tested the path the Voyagers would later take.'],
    findings: [['Descubrió el anillo F de Saturno.', 'It discovered Saturn’s F ring.'], ['Midió por primera vez el campo magnético de Saturno.', 'It measured Saturn’s magnetic field for the first time.'], ['Obtuvo las primeras imágenes de los polos de Júpiter.', 'It took the first images of Jupiter’s poles.']],
    facts: [['Para ir de Júpiter a Saturno tuvo que cruzar todo el sistema solar por encima del plano de los planetas.', 'To get from Jupiter to Saturn it had to cross the whole solar system above the plane of the planets.'], ['Lleva la misma placa que Pioneer 10.', 'It carries the same plaque as Pioneer 10.'], ['Pasará cerca de una estrella del Águila dentro de unos cuatro millones de años.', 'It will pass near a star in Aquila in about four million years.']],
    photos: [{ id: 'ARC-2000-80-HC-251', drawing: true, caption: ['Pioneer 11 en Saturno', 'Pioneer 11 at Saturn'], credit: AMES }],
    caveat: ['Trayectoria de JPL Horizons. El modelo es el de Pioneer 10, su gemela, muy ampliado.', 'Trajectory from JPL Horizons. The model is that of Pioneer 10, its twin, greatly enlarged.'],
  }),
  probe({
    id: 'voyager1', name: ['Voyager 1', 'Voyager 1'], subtitle: ['Sonda interestelar', 'Interstellar probe'], color: '#F5D48A', radiusKm: 0.0019, massKg: 722,
    desc: ['El objeto humano más lejano. Entró en el espacio interestelar el 25 de agosto de 2012.', 'The most distant human-made object. It entered interstellar space on 25 August 2012.'],
    findings: [['Volcanes activos en Ío, los primeros vistos fuera de la Tierra.', 'Active volcanoes on Io, the first seen beyond Earth.'], ['La densa atmósfera de nitrógeno de Titán.', 'Titan’s thick nitrogen atmosphere.'], ['Dónde termina el viento solar: a 121,6 UA en su dirección.', 'Where the solar wind ends: 121.6 AU in its direction.']],
    facts: [['Lleva un disco de oro con sonidos, música e imágenes de la Tierra.', 'It carries a golden record with sounds, music and images of Earth.'], ['Sus señales tardan alrededor de un día en llegarnos.', 'Its signals take about a day to reach us.'], ['Pasará a 1,6 años luz de la estrella Gliese 445 en unos 40 000 años.', 'It will pass 1.6 light-years from the star Gliese 445 in about 40,000 years.']],
    photos: [{ id: 'PIA23645', caption: ['Un punto azul pálido: la Tierra a 6000 millones de km (1990)', 'Pale Blue Dot: Earth from 6 billion km (1990)'], credit: 'NASA/JPL-Caltech' }, { id: 'PIA21746', caption: ['Lanzamiento, 5 de septiembre de 1977', 'Launch, 5 September 1977'], credit: 'NASA/JPL-Caltech/KSC' }, { id: 'PIA21741', caption: ['Preparación del disco de oro', 'Preparing the Golden Record'], credit: 'NASA/JPL-Caltech' }],
  }),
  probe({
    id: 'voyager2', name: ['Voyager 2', 'Voyager 2'], subtitle: ['Sonda interestelar', 'Interstellar probe'], color: '#A9C6F5', radiusKm: 0.0019, massKg: 722,
    desc: ['La única nave que ha visitado los cuatro planetas gigantes. Cruzó al espacio interestelar en noviembre de 2018.', 'The only spacecraft to visit all four giant planets. It crossed into interstellar space in November 2018.'],
    findings: [['Diez lunas y dos anillos de Urano.', 'Ten moons and two rings of Uranus.'], ['Seis lunas de Neptuno y su Gran Mancha Oscura.', 'Six moons of Neptune and its Great Dark Spot.'], ['Géiseres de nitrógeno en Tritón.', 'Nitrogen geysers on Triton.']],
    facts: [['Se lanzó 16 días antes que Voyager 1.', 'It launched 16 days before Voyager 1.'], ['Aprovechó una alineación planetaria que ocurre cada 175 años.', 'It used a planetary alignment that occurs every 175 years.'], ['Solo la antena de Canberra puede enviarle órdenes.', 'Only the Canberra antenna can send it commands.']],
    photos: [{ id: 'PIA18182', caption: ['Urano, 1986', 'Uranus, 1986'], credit: 'NASA/JPL-Caltech' }, { id: 'PIA01492', caption: ['Neptuno y la Gran Mancha Oscura (color realzado, 1989)', 'Neptune and the Great Dark Spot (enhanced color, 1989)'], credit: 'NASA/JPL' }, { id: 'PIA21741', caption: ['Preparación del disco de oro', 'Preparing the Golden Record'], credit: 'NASA/JPL-Caltech' }],
  }),
  probe({
    id: 'galileo', name: ['Galileo', 'Galileo'], subtitle: ['Orbitador de Júpiter', 'Jupiter orbiter'], color: '#F0A860', radiusKm: 0.0026, massKg: 2562,
    desc: ['La primera nave que se quedó en órbita de un planeta gigante. Pasó casi ocho años alrededor de Júpiter.', 'The first craft to stay in orbit around a giant planet. It spent almost eight years around Jupiter.'],
    findings: [['Indicios de un océano salado bajo el hielo de Europa.', 'Evidence of a salty ocean under Europa’s ice.'], ['Ganimedes tiene su propio campo magnético.', 'Ganymede has its own magnetic field.'], ['La primera luna de un asteroide: Dactyl.', 'The first moon of an asteroid: Dactyl.'], ['Vio directamente los choques del cometa Shoemaker-Levy 9 con Júpiter.', 'It directly saw comet Shoemaker-Levy 9 hit Jupiter.']],
    facts: [['Su antena principal nunca se abrió del todo. Envió la ciencia por otra mucho más lenta.', 'Its main antenna never fully opened. It sent its science through a much slower one.'], ['Su sonda atmosférica resistió casi una hora antes de perderse.', 'Its atmospheric probe lasted almost an hour before it was lost.'], ['En 1990 detectó desde el espacio oxígeno, metano y señales de radio en la Tierra: indicios de vida.', 'In 1990 it detected oxygen, methane and radio signals on Earth from space: signs of life.']],
    photos: [{ id: 's34-72-070', caption: ['Galileo sale del transbordador Atlantis, 1989', 'Galileo leaves the shuttle Atlantis, 1989'], credit: 'NASA/JSC' }, { id: 'PIA00342', caption: ['La Tierra y la Luna, 1992', 'Earth and the Moon, 1992'], credit: 'NASA/JPL/USGS' }, { id: 'PIA00139', caption: ['Un fragmento del cometa Shoemaker-Levy 9 choca con Júpiter, 1994', 'A fragment of comet Shoemaker-Levy 9 hits Jupiter, 1994'], credit: 'NASA/JPL' }],
    caveat: ['Trayectoria de JPL Horizons; modelo muy ampliado y con la antena abierta, como estaba prevista.', 'Trajectory from JPL Horizons; greatly enlarged model with the antenna open, as designed.'],
  }),
  probe({
    id: 'cassini', name: ['Cassini-Huygens', 'Cassini-Huygens'], subtitle: ['Orbitador de Saturno', 'Saturn orbiter'], color: '#F2D7A0', radiusKm: 0.0034, massKg: 5712,
    desc: ['Trece años en órbita de Saturno. Llevaba la sonda europea Huygens, que se posó en Titán.', 'Thirteen years in orbit around Saturn. It carried the European Huygens probe, which landed on Titan.'],
    findings: [['Chorros de agua en Encélado, que salen de un océano bajo el hielo.', 'Jets of water on Enceladus, coming from an ocean under the ice.'], ['Lagos y ríos de metano en Titán.', 'Lakes and rivers of methane on Titan.'], ['Los anillos podrían ser mucho más jóvenes que Saturno.', 'The rings may be much younger than Saturn.']],
    facts: [['Dio 294 vueltas a Saturno y tomó 453 048 imágenes.', 'It circled Saturn 294 times and took 453,048 images.'], ['Huygens hizo el aterrizaje más lejano jamás logrado.', 'Huygens made the most distant landing ever achieved.'], ['Usó la gravedad de Titán como motor: pasó junto a él más de cien veces.', 'It used Titan’s gravity as an engine: it flew past it more than a hundred times.']],
    photos: [{ id: 'PIA17172', caption: ['«El día que la Tierra sonrió»: Saturno a contraluz (2013)', '“The Day the Earth Smiled”: backlit Saturn (2013)'], credit: 'NASA/JPL-Caltech/SSI' }, { id: 'PIA07232', caption: ['Superficie de Titán (Huygens, 2005)', 'Titan’s surface (Huygens, 2005)'], credit: 'ESA/NASA/JPL/University of Arizona' }, { id: 'PIA17198', caption: ['Penacho de Encélado', 'Enceladus’s plume'], credit: 'NASA/JPL-Caltech/SSI' }, { id: 'PIA04603', caption: ['Montaje de la nave, 1997', 'Assembling the spacecraft, 1997'], credit: 'NASA/JPL' }],
  }),
  probe({
    id: 'newhorizons', name: ['New Horizons', 'New Horizons'], subtitle: ['Sonda a Plutón', 'Pluto probe'], color: '#E8C15A', radiusKm: 0.00135, massKg: 478,
    desc: ['La única nave que ha visitado Plutón. Después pasó junto a Arrokoth, el mundo más lejano explorado.', 'The only craft to visit Pluto. It then flew past Arrokoth, the most distant world ever explored.'],
    findings: [['Plutón sigue activo: tiene glaciares de nitrógeno y montañas de hielo.', 'Pluto is still active: it has nitrogen glaciers and mountains of ice.'], ['La atmósfera de Plutón es azulada y tiene capas de bruma.', 'Pluto’s atmosphere is bluish and has layers of haze.'], ['Arrokoth se formó por un choque muy suave entre dos cuerpos.', 'Arrokoth formed from a very gentle collision between two bodies.']],
    facts: [['Lleva parte de las cenizas de Clyde Tombaugh, que descubrió Plutón.', 'It carries some of the ashes of Clyde Tombaugh, who discovered Pluto.'], ['Tardó más de un año en enviar todos los datos de Plutón.', 'It took more than a year to send back all its Pluto data.'], ['Uno de sus instrumentos lo hicieron estudiantes.', 'One of its instruments was built by students.']],
    photos: [{ id: 'KSC-05pd2460', caption: ['New Horizons antes del lanzamiento, 2005', 'New Horizons before launch, 2005'], credit: 'NASA/KSC' }, { id: 'PIA20213', caption: ['Franja de alta resolución de Plutón', 'High-resolution strip of Pluto'], credit: 'NASA/JHUAPL/SwRI' }],
  }),
  probe({
    id: 'juno', name: ['Juno', 'Juno'], subtitle: ['Orbitador de Júpiter', 'Jupiter orbiter'], color: '#8FB8FF', radiusKm: 0.01, massKg: 3625,
    desc: ['Gira en torno a Júpiter de polo a polo desde 2016 y mide su interior, sus tormentas y sus auroras.', 'It has circled Jupiter from pole to pole since 2016, measuring its interior, storms and auroras.'],
    findings: [['El núcleo de Júpiter es difuso: no hay un límite claro entre él y el resto.', 'Jupiter’s core is fuzzy: there is no clear boundary between it and the rest.'], ['Grupos de ciclones rodean los dos polos.', 'Clusters of cyclones surround both poles.'], ['Las bandas de nubes bajan unos 3000 km.', 'The cloud bands reach about 3,000 km down.']],
    facts: [['Funciona con energía solar donde la luz es 25 veces más débil que en la Tierra.', 'It runs on solar power where sunlight is 25 times weaker than at Earth.'], ['Lleva tres figuras de LEGO: Júpiter, Juno y Galileo.', 'It carries three LEGO figures: Jupiter, Juno and Galileo.'], ['Su electrónica viaja dentro de una caja de titanio que la protege de la radiación.', 'Its electronics travel inside a titanium box that shields them from radiation.']],
    photos: [{ id: 'PIA21390', caption: ['Júpiter desde Juno', 'Jupiter from Juno'], credit: 'NASA/JPL-Caltech/SwRI/MSSS' }, { id: 'PIA26234', caption: ['Ío desde Juno', 'Io from Juno'], credit: 'NASA/JPL-Caltech/SwRI/MSSS; Ted Stryk' }, { id: 'PIA13905', caption: ['Montaje de Juno, 2010', 'Assembling Juno, 2010'], credit: 'NASA/JPL-Caltech/LMSS' }],
  }),
  probe({
    id: 'parker', name: ['Parker Solar Probe', 'Parker Solar Probe'], subtitle: ['Sonda solar', 'Solar probe'], color: '#FF9D5C', radiusKm: 0.0015, massKg: 685,
    desc: ['La nave más rápida de la historia y la que más se ha acercado al Sol. Atraviesa su atmósfera exterior cada 88 días.', 'The fastest craft in history and the one that has come closest to the Sun. It crosses its outer atmosphere every 88 days.'],
    findings: [['Entró en la corona y encontró que su borde es irregular.', 'It entered the corona and found that its edge is uneven.'], ['El viento solar cambia de dirección en zigzag cerca del Sol.', 'The solar wind zigzags close to the Sun.'], ['Fotografió la superficie de Venus a través de sus nubes.', 'It photographed the surface of Venus through its clouds.']],
    facts: [['Su escudo de 11 cm soporta casi 1400 °C. Detrás, los instrumentos están a temperatura ambiente.', 'Its 11 cm shield withstands almost 1,400 °C. Behind it, the instruments are at room temperature.'], ['Fue la primera misión de la NASA con el nombre de una persona viva: Eugene Parker, que vio el despegue.', 'It was the first NASA mission named after a living person: Eugene Parker, who watched the launch.'], ['Lleva una tarjeta con más de un millón de nombres enviados por el público.', 'It carries a card with more than a million names sent in by the public.']],
    photos: [{ id: 'KSC-20180419-PH_KLS01_0054', caption: ['Preparación de la nave, 2018', 'Preparing the spacecraft, 2018'], credit: 'NASA/Kim Shiflett' }, { id: 'KSC-20180812-PH_GEB01_0033', caption: ['Eugene Parker ve el despegue de la sonda que lleva su nombre', 'Eugene Parker watches the launch of the probe that bears his name'], credit: 'NASA/Glenn Benson' }],
    caveat: ['Trayectoria de JPL Horizons; modelo muy ampliado. En la escala visual, el Sol también está ampliado y la sonda pasa algo más lejos para no atravesarlo.', 'Trajectory from JPL Horizons; greatly enlarged model. In the visual scale the Sun is enlarged too, and the probe passes a little farther out so as not to cross it.'],
  }),
]
