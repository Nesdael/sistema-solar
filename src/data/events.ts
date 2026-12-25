/** Eventos cósmicos: textos, fases y datos. Fuentes en SCIENTIFIC_SOURCES.md. */
import { MORE_EVENTS } from './events2'
import type { L } from './types'

export type EventGroup = 'death' | 'remnant' | 'merger' | 'active' | 'birth' | 'sun'
export interface Phase { /** Momento de la animación, de 0 a 1. */ at: number; name: L; /** Cuándo pasa de verdad. */ when: L; text: L }
export interface EventView { name: L; /** Distancia en radios del escenario, inclinación y giro en radianes. */ dist: number; pitch: number; yaw?: number }
export interface CosmicEvent {
  id: string
  name: L
  also: readonly string[]
  group: EventGroup
  /** Número del dibujo en el sombreador. */
  look: number
  /** Segundos que dura la animación. */
  seconds: number
  /** Lugar donde se observó: posición J2000 y distancia en pársecs. */
  ra: number
  dec: number
  pc: number
  loose?: boolean
  /** En el sistema solar: se dice dónde en vez de dar una distancia. */
  here?: L
  text: L
  phases: readonly Phase[]
  views: readonly EventView[]
  /** Lo que dura en la realidad. */
  real: L
  data: readonly (readonly [L, L])[]
  seen: L
  /** Qué parte del dibujo es una simplificación. */
  note: L
  /** Otra experiencia de la aplicación que lo completa. */
  more?: { name: L; place: string }
}
export const EVENT_GROUP: Record<EventGroup, L> = { death: ['Muerte de estrellas', 'Death of stars'], merger: ['Choques', 'Collisions'], remnant: ['Lo que queda', 'What remains'], active: ['Agujeros negros en acción', 'Black holes in action'], birth: ['Nacimientos', 'Births'], sun: ['El Sol y la Tierra', 'The Sun and Earth'] }

const WIDE: L = ['Vista general', 'Overview'], CLOSE: L = ['De cerca', 'Close up'], POLE: L = ['Desde el polo', 'From the pole']
const AXIS: L = ['Con el chorro de frente', 'Down the jet']
const GAS: L = ['Las formas del gas son generadas. Los tamaños cambian de escala durante la animación: una nube real llega a ser millones de veces mayor que la estrella.', 'The gas shapes are generated. Sizes change scale during the animation: a real cloud grows millions of times larger than the star.']

const FIRST: readonly CosmicEvent[] = [
  { id: 'supernova', name: ['Supernova', 'Supernova'], also: ['SN 1987A', 'explosión de estrella', 'exploding star'], group: 'death', look: 0, seconds: 36, ra: 83.8667, dec: -69.2697, pc: 49000,
    text: ['Una estrella de más de unas ocho masas solares se queda sin combustible. Su centro se hunde en menos de un segundo y el resto sale despedido.', 'A star of more than about eight solar masses runs out of fuel. Its centre collapses in less than a second and the rest is blown away.'],
    phases: [
      { at: 0, name: ['Supergigante', 'Supergiant'], when: ['Millones de años', 'Millions of years'], text: ['La fusión en el centro sostiene a la estrella contra su propio peso. Cada combustible nuevo dura menos que el anterior.', 'Fusion in the centre holds the star up against its own weight. Each new fuel lasts less than the one before.'] },
      { at: 0.17, name: ['Hundimiento', 'Collapse'], when: ['Menos de un segundo', 'Less than a second'], text: ['El centro, de hierro, ya no da energía y se hunde. Nace una estrella de neutrones y salen neutrinos en cantidades enormes.', 'The iron core gives no more energy and collapses. A neutron star is born and huge numbers of neutrinos escape.'] },
      { at: 0.28, name: ['Estallido', 'Breakout'], when: ['Horas después', 'Hours later'], text: ['La onda de choque llega a la superficie. Solo entonces se ve desde fuera.', 'The shock wave reaches the surface. Only then is it seen from outside.'] },
      { at: 0.42, name: ['Expansión', 'Expansion'], when: ['Semanas y meses', 'Weeks and months'], text: ['El gas sale a miles de kilómetros por segundo. Los elementos radiactivos recién formados mantienen el brillo.', 'The gas flies out at thousands of kilometres per second. Freshly made radioactive elements keep it glowing.'] },
      { at: 0.72, name: ['Remanente', 'Remnant'], when: ['Siglos y milenios', 'Centuries and millennia'], text: ['Queda una nube de hilos brillantes con los elementos que formarán otras estrellas y planetas.', 'A cloud of glowing threads remains, with the elements that will form other stars and planets.'] },
    ],
    views: [{ name: WIDE, dist: 3.4, pitch: 0.25 }, { name: CLOSE, dist: 1.5, pitch: 0.1 }, { name: ['Desde dentro', 'From inside'], dist: 0.62, pitch: 0.35 }],
    real: ['Menos de 1 s de hundimiento, horas hasta verse y milenios de nube', 'Under 1 s of collapse, hours until visible and millennia of cloud'],
    data: [[['Energía en movimiento', 'Energy of motion'], ['Unos 10⁴⁴ julios', 'About 10⁴⁴ joules']], [['Lo que queda en el centro', 'Left at the centre'], ['Estrella de neutrones o agujero negro', 'Neutron star or black hole']]],
    seen: ['SN 1987A, en la Gran Nube de Magallanes, a unos 160 000 años luz. Los detectores captaron sus neutrinos entre dos y tres horas antes que su luz.', 'SN 1987A, in the Large Magellanic Cloud, some 160,000 light-years away. Detectors caught its neutrinos two to three hours before its light.'], note: GAS, more: { name: ['Nebulosa del Cangrejo', 'Crab Nebula'], place: 'neb-crab' } },
  { id: 'hypernova', name: ['Hipernova', 'Hypernova'], also: ['SN 1998bw', 'supernova muy energética', 'broad-lined supernova'], group: 'death', look: 1, seconds: 34, ra: 293.7636, dec: -52.8458, pc: 38e6,
    text: ['Una explosión con diez veces o más la energía de una supernova normal. La idea más aceptada es que el centro se convierte en un agujero negro que lanza dos chorros.', 'An explosion with ten or more times the energy of a normal supernova. The leading idea is that the centre becomes a black hole that launches two jets.'],
    phases: [
      { at: 0, name: ['Estrella desnuda', 'Stripped star'], when: ['Miles de años', 'Thousands of years'], text: ['Una estrella muy masiva y caliente que ha perdido sus capas de hidrógeno.', 'A very massive, hot star that has lost its hydrogen layers.'] },
      { at: 0.17, name: ['Hundimiento', 'Collapse'], when: ['Segundos', 'Seconds'], text: ['El centro se hunde hasta formar, probablemente, un agujero negro. El gas que gira a su alrededor forma un disco.', 'The core collapses, probably into a black hole. The gas spinning around it forms a disc.'] },
      { at: 0.28, name: ['Chorros y estallido', 'Jets and breakout'], when: ['Segundos a minutos', 'Seconds to minutes'], text: ['Dos chorros casi a la velocidad de la luz atraviesan la estrella y la hacen saltar.', 'Two jets at nearly the speed of light pierce the star and blow it apart.'] },
      { at: 0.5, name: ['Expansión', 'Expansion'], when: ['Semanas', 'Weeks'], text: ['El gas sale mucho más deprisa que en una supernova normal, y más por los polos.', 'The gas leaves much faster than in a normal supernova, and more so along the poles.'] },
    ],
    views: [{ name: WIDE, dist: 3.4, pitch: 0.2 }, { name: CLOSE, dist: 1.5, pitch: 0.1 }, { name: AXIS, dist: 3, pitch: 1.45 }],
    real: ['Segundos de hundimiento y semanas de brillo', 'Seconds of collapse and weeks of light'],
    data: [[['Energía en movimiento', 'Energy of motion'], ['De 2 a 5 × 10⁴⁵ julios', '2 to 5 × 10⁴⁵ joules']]],
    seen: ['SN 1998bw, a unos 38 megapársecs. Coincidió con el estallido de rayos gamma GRB 980425: fue la primera pista clara de que ambos fenómenos están unidos.', 'SN 1998bw, about 38 megaparsecs away. It coincided with gamma-ray burst GRB 980425: the first clear hint that the two phenomena are linked.'], note: GAS },
  { id: 'grb', name: ['Estallido de rayos gamma', 'Gamma-ray burst'], also: ['GRB', 'GRB 221009A', 'BOAT', 'rayos gamma', 'gamma rays'], group: 'death', look: 2, seconds: 30, ra: 288.2646, dec: 19.7735, pc: 6.4e8, loose: true,
    text: ['Los destellos más brillantes que se conocen. Solo se ven si uno de los chorros apunta hacia aquí.', 'The brightest flashes known. They are only seen if one of the jets points at us.'],
    phases: [
      { at: 0, name: ['Antes', 'Before'], when: ['Miles de años', 'Thousands of years'], text: ['Los estallidos largos vienen de estrellas muy masivas. Los cortos, casi siempre, del choque de estrellas de neutrones.', 'Long bursts come from very massive stars. Short ones, almost always, from colliding neutron stars.'] },
      { at: 0.17, name: ['Chorro', 'Jet'], when: ['Segundos', 'Seconds'], text: ['El agujero negro recién nacido lanza dos chorros muy estrechos.', 'The newborn black hole launches two very narrow jets.'] },
      { at: 0.28, name: ['Destello gamma', 'Gamma flash'], when: ['Más de 2 s; a veces minutos', 'Over 2 s; sometimes minutes'], text: ['Dentro del chorro, unas capas alcanzan a otras y emiten rayos gamma en pulsos irregulares.', 'Within the jet, some layers catch up with others and emit gamma rays in irregular pulses.'] },
      { at: 0.6, name: ['Resplandor', 'Afterglow'], when: ['Días a meses', 'Days to months'], text: ['El chorro choca con el gas de alrededor. Se ve en rayos X, luz visible y radio, cada vez más débil.', 'The jet ploughs into the surrounding gas. It is seen in X-rays, visible light and radio, ever fainter.'] },
    ],
    views: [{ name: WIDE, dist: 3.4, pitch: 0.2 }, { name: AXIS, dist: 3, pitch: 1.47 }, { name: CLOSE, dist: 1.4, pitch: 0.12 }],
    real: ['De segundos a minutos; el resplandor, meses', 'Seconds to minutes; the afterglow, months'],
    data: [[['Largos', 'Long'], ['Más de 2 segundos', 'Over 2 seconds']], [['Cortos', 'Short'], ['Menos de 2 segundos', 'Under 2 seconds']]],
    seen: ['GRB 221009A, del 9 de octubre de 2022, el más brillante registrado: dejó ciegos a casi todos los detectores en órbita. Se calcula que uno así llega cada 10 000 años.', 'GRB 221009A, on 9 October 2022, the brightest on record: it blinded almost every detector in orbit. One like it is estimated to arrive every 10,000 years.'], note: ['Los rayos gamma no se ven: aquí se les da un color. El chorro real sería mucho más largo y estrecho.', 'Gamma rays are invisible: they are given a colour here. The real jet would be much longer and narrower.'] },
  { id: 'kilonova', name: ['Choque de estrellas de neutrones y kilonova', 'Neutron star collision and kilonova'], also: ['kilonova', 'GW170817', 'oro', 'gold'], group: 'merger', look: 3, seconds: 36, ra: 197.4504, dec: -23.3815, pc: 40e6,
    text: ['Dos estrellas de neutrones se juntan. El choque crea una nube donde se forman elementos pesados, como el oro y el platino.', 'Two neutron stars merge. The collision makes a cloud where heavy elements such as gold and platinum form.'],
    phases: [
      { at: 0, name: ['Acercamiento', 'Inspiral'], when: ['Millones de años; los detectores oyeron los últimos 100 s', 'Millions of years; detectors heard the last 100 s'], text: ['Las ondas gravitacionales se llevan energía y las dos estrellas giran cada vez más juntas.', 'Gravitational waves carry energy away and the two stars circle ever closer.'] },
      { at: 0.36, name: ['Choque', 'Collision'], when: ['Milésimas de segundo', 'Thousandths of a second'], text: ['Se deforman, se rompen y lanzan materia al espacio. Queda una estrella muy masiva o un agujero negro.', 'They stretch, tear apart and fling matter into space. A very massive star or a black hole remains.'] },
      { at: 0.45, name: ['Destello gamma', 'Gamma flash'], when: ['1,7 s después de las ondas', '1.7 s after the waves'], text: ['Un chorro atraviesa los restos y produce un estallido corto de rayos gamma.', 'A jet pierces the debris and produces a short gamma-ray burst.'] },
      { at: 0.56, name: ['Kilonova azul', 'Blue kilonova'], when: ['Primeras horas y días', 'First hours and days'], text: ['La nube brilla por la radiactividad de los elementos recién creados. Al principio domina el azul.', 'The cloud glows from the radioactivity of freshly made elements. At first blue dominates.'] },
      { at: 0.76, name: ['Kilonova roja', 'Red kilonova'], when: ['Varios días', 'Several days'], text: ['Los elementos más pesados bloquean la luz azul y la nube se vuelve roja mientras se apaga.', 'The heaviest elements block blue light, and the cloud turns red as it fades.'] },
    ],
    views: [{ name: WIDE, dist: 3.2, pitch: 0.3 }, { name: CLOSE, dist: 1.3, pitch: 0.45 }, { name: POLE, dist: 2.8, pitch: 1.4 }],
    real: ['100 s de señal, un choque de milésimas y días de brillo', '100 s of signal, a collision of milliseconds and days of light'],
    data: [[['Tamaño de cada estrella', 'Size of each star'], ['Unos 20 km', 'About 20 km']], [['Detectado', 'Detected'], ['17 de agosto de 2017', '17 August 2017']]],
    seen: ['GW170817, en la galaxia NGC 4993, a unos 130 millones de años luz. Es la primera vez que un mismo suceso se detectó con ondas gravitacionales y con luz.', 'GW170817, in galaxy NGC 4993, about 130 million light-years away. It was the first event detected with both gravitational waves and light.'], note: GAS, more: { name: ['Fusión de agujeros negros', 'Black hole merger'], place: 'bh-gw150914' } },
  { id: 'waves', name: ['Ondas gravitacionales', 'Gravitational waves'], also: ['LIGO', 'Virgo', 'espacio-tiempo', 'spacetime'], group: 'merger', look: 6, seconds: 32, ra: 120, dec: -70, pc: 376e6, loose: true,
    text: ['Cuando dos objetos muy densos giran uno alrededor del otro, estiran y encogen el espacio. Esa deformación viaja a la velocidad de la luz.', 'When two very dense objects orbit each other, they stretch and squeeze space. That distortion travels at the speed of light.'],
    phases: [
      { at: 0, name: ['Giro lento', 'Slow orbit'], when: ['Millones de años', 'Millions of years'], text: ['Ondas largas y débiles. Por cada vuelta salen dos crestas.', 'Long, weak waves. Two crests leave for every orbit.'] },
      { at: 0.4, name: ['Cada vez más rápido', 'Ever faster'], when: ['Últimas décimas de segundo', 'Last tenths of a second'], text: ['Al perder energía se acercan: las ondas suben de tono y de fuerza.', 'As they lose energy they draw closer: the waves rise in pitch and strength.'] },
      { at: 0.7, name: ['Fusión', 'Merger'], when: ['Milésimas de segundo', 'Thousandths of a second'], text: ['El máximo. Después, el agujero que queda vibra un instante y se calma.', 'The peak. Afterwards, the remaining hole rings for an instant and settles.'] },
      { at: 0.8, name: ['La onda se aleja', 'The wave leaves'], when: ['1300 millones de años de viaje', '1.3 billion years of travel'], text: ['Se debilita con la distancia, pero casi nada la detiene.', 'It weakens with distance, but almost nothing stops it.'] },
    ],
    views: [{ name: WIDE, dist: 3.1, pitch: 0.55 }, { name: ['Desde arriba', 'From above'], dist: 3.2, pitch: 1.45 }, { name: ['A ras de la onda', 'Skimming the wave'], dist: 1.9, pitch: 0.16 }],
    real: ['La señal de 2015 duró 0,2 segundos', 'The 2015 signal lasted 0.2 seconds'],
    data: [[['Velocidad', 'Speed'], ['La de la luz', 'That of light']], [['Deformación en la Tierra', 'Distortion at Earth'], ['Una parte en 10²¹', 'One part in 10²¹']], [['En los 4 km de LIGO', 'Over LIGO’s 4 km'], ['Cientos de veces menos que un protón', 'Hundreds of times less than a proton']]],
    seen: ['GW150914, del 14 de septiembre de 2015, fue la primera detección directa. Desde entonces se han detectado muchas más.', 'GW150914, on 14 September 2015, was the first direct detection. Many more have been detected since.'], note: ['El espacio no es una lámina: la onda va en todas direcciones y no sube ni baja. La superficie es una forma de dibujarla, y su altura está muy exagerada.', 'Space is not a sheet: the wave travels in every direction and does not move up or down. The surface is a way to draw it, and its height is hugely exaggerated.'], more: { name: ['Verla junto a los agujeros', 'See it next to the holes'], place: 'bh-gw150914' } },
  { id: 'pulsar', name: ['Púlsar', 'Pulsar'], also: ['Cangrejo', 'Crab', 'faro cósmico', 'cosmic lighthouse', 'estrella de neutrones', 'neutron star'], group: 'remnant', look: 4, seconds: 40, ra: 83.6331, dec: 22.0145, pc: 2000,
    text: ['Una estrella de neutrones que gira y lanza dos haces de radiación, como un faro. Cada vez que un haz pasa por la Tierra se detecta un pulso.', 'A spinning neutron star that sends out two beams of radiation, like a lighthouse. Each time a beam sweeps past Earth, a pulse is detected.'],
    phases: [
      { at: 0, name: ['Campo magnético', 'Magnetic field'], when: ['Siempre', 'Always'], text: ['El campo es billones de veces mayor que el de la Tierra y está torcido respecto al eje de giro.', 'The field is trillions of times stronger than Earth’s, and tilted from the spin axis.'] },
      { at: 0.3, name: ['Haces', 'Beams'], when: ['Siempre', 'Always'], text: ['Las partículas aceleradas salen por los polos magnéticos y emiten ondas de radio, luz y rayos X.', 'Accelerated particles leave from the magnetic poles and emit radio waves, light and X-rays.'] },
      { at: 0.6, name: ['Pulsos', 'Pulses'], when: ['30 veces por segundo en el Cangrejo', '30 times per second in the Crab'], text: ['Si uno de los haces barre tu posición, la estrella parece encenderse y apagarse.', 'If one of the beams sweeps over you, the star seems to switch on and off.'] },
    ],
    views: [{ name: WIDE, dist: 3.2, pitch: 0.2 }, { name: ['En el camino del haz', 'In the path of the beam'], dist: 2.6, pitch: 0.87 }, { name: CLOSE, dist: 1.1, pitch: 0.25 }],
    real: ['Una vuelta cada 33 milésimas de segundo; aquí, unas 150 veces más lento', 'One turn every 33 thousandths of a second; here, about 150 times slower'],
    data: [[['Tamaño', 'Size'], ['Unos 20 km', 'About 20 km']], [['Frenado', 'Slowing'], ['Unas 36 milmillonésimas de segundo más por vuelta cada día', 'About 36 billionths of a second more per turn each day']]],
    seen: ['El púlsar del Cangrejo es lo que queda de la supernova que astrónomos chinos anotaron en 1054.', 'The Crab pulsar is what remains of the supernova that Chinese astronomers recorded in 1054.'], note: ['Las líneas del campo y los haces no se ven a simple vista: se dibujan para entenderlos. La estrella está ampliada respecto a los haces.', 'Field lines and beams are invisible to the eye: they are drawn to explain them. The star is enlarged relative to the beams.'], more: { name: ['Ver la estrella', 'See the star'], place: 'star-crab-pulsar' } },
  { id: 'magnetar', name: ['Llamarada de un magnetar', 'Magnetar flare'], also: ['magnetar', 'SGR 1806-20', 'magnetoestrella'], group: 'remnant', look: 5, seconds: 32, ra: 272.1639, dec: -20.4111, pc: 8700, loose: true,
    text: ['Los magnetares son estrellas de neutrones con el campo magnético más intenso que se conoce. A veces ese campo se reordena de golpe.', 'Magnetars are neutron stars with the strongest magnetic fields known. Sometimes that field suddenly rearranges.'],
    phases: [
      { at: 0, name: ['Campo retorcido', 'Twisted field'], when: ['Años', 'Years'], text: ['Las líneas del campo se tensan y tiran de la corteza de la estrella.', 'The field lines tighten and pull on the star’s crust.'] },
      { at: 0.34, name: ['Llamarada', 'Flare'], when: ['0,2 segundos', '0.2 seconds'], text: ['El campo se rompe y se vuelve a unir. Sale un destello de rayos gamma.', 'The field snaps and reconnects. A flash of gamma rays escapes.'] },
      { at: 0.48, name: ['Cola con pulsos', 'Pulsating tail'], when: ['Unos minutos', 'A few minutes'], text: ['Una bola de fuego queda atrapada por el campo. Con cada giro de la estrella se ve subir y bajar su brillo.', 'A fireball stays trapped by the field. Its brightness rises and falls with each turn of the star.'] },
      { at: 0.85, name: ['Calma', 'Calm'], when: ['Días', 'Days'], text: ['El campo queda menos retorcido y la estrella se enfría.', 'The field is left less twisted and the star cools.'] },
    ],
    views: [{ name: WIDE, dist: 3, pitch: 0.2 }, { name: CLOSE, dist: 1.2, pitch: 0.2 }, { name: POLE, dist: 2.6, pitch: 1.35 }],
    real: ['0,2 segundos de destello y minutos de cola', '0.2 seconds of flash and minutes of tail'],
    data: [[['Campo magnético', 'Magnetic field'], ['1,6 × 10¹¹ teslas', '1.6 × 10¹¹ teslas']], [['Energía de la llamarada', 'Flare energy'], ['Unos 2 × 10³⁹ julios: el Sol tardaría unos 165 000 años', 'About 2 × 10³⁹ joules: the Sun would need some 165,000 years']]],
    seen: ['SGR 1806-20, el 27 de diciembre de 2004. Durante 0,2 segundos brilló más que la Luna llena, aunque en rayos gamma.', 'SGR 1806-20, on 27 December 2004. For 0.2 seconds it outshone the full Moon, though in gamma rays.'], note: ['El campo no se ve: se dibuja para entenderlo. La energía supone una distancia de 15 kpc; con la más aceptada hoy, 8,7 kpc, sería unas tres veces menor.', 'The field is invisible: it is drawn to explain it. The energy assumes a distance of 15 kpc; with today’s preferred 8.7 kpc it would be about three times lower.'], more: { name: ['Ver la estrella', 'See the star'], place: 'star-sgr-1806' } },
]
export const EVENTS: readonly CosmicEvent[] = [...FIRST, ...MORE_EVENTS]
const BY_PLACE = new Map(EVENTS.map((e) => [`ev-${e.id}`, e]))
export const eventOf = (place: string | null | undefined): CosmicEvent | undefined => BY_PLACE.get(place ?? '')
/** Radio del escenario en pársecs. No representa un tamaño real: la escala cambia durante la animación. */
export const STAGE_PC = 0.01
