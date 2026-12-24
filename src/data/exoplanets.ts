/** Lo que se cuenta de los planetas más conocidos de otras estrellas. Las cifras salen del catálogo de NASA Exoplanet Archive. */
import type { WorldKind } from '@/astronomy/starPhysics'
import type { Companion } from './stars'
import type { L } from './types'

/** Aspecto que se dibuja. Ninguno de estos mundos se ha fotografiado con detalle: es una recreación. */
export type Look = 'rocky' | 'ocean' | 'lava' | 'frozen' | 'neptune' | 'giant' | 'hot'
export type WorldTag = 'ocean' | 'circumbinary' | 'locked' | 'rogue'
export interface ExoNote { text: L; air?: L; look?: Look; /** Colores, si algo se sabe o los sugiere un modelo. */ colors?: readonly [string, string]; tag?: WorldTag }
const UNKNOWN: L = ['No se ha detectado; no se sabe si tiene.', 'None detected; it is not known whether it has one.']
export const EXO_NOTES: Record<string, ExoNote> = {
  'Proxima Cen b': { text: ['El exoplaneta más cercano. Está en la zona habitable, pero las fulguraciones de su estrella pueden haberle arrancado el aire.', 'The nearest exoplanet. It lies in the habitable zone, but its star’s flares may have stripped its air.'], air: UNKNOWN },
  'TRAPPIST-1 b': { text: ['El más interior de los siete. El Webb midió su calor en 2023: encaja con una roca desnuda.', 'The innermost of the seven. Webb measured its heat in 2023: it fits a bare rock.'], air: ['El Webb no encontró una atmósfera gruesa.', 'Webb found no thick atmosphere.'], colors: ['#4a4340', '#7d6f66'] },
  'TRAPPIST-1 c': { text: ['Recibe tanta luz como Venus, pero no tiene su atmósfera espesa.', 'It receives as much light as Venus but lacks its thick atmosphere.'], air: ['El Webb descarta una como la de Venus.', 'Webb rules out one like that of Venus.'], colors: ['#5b4a3f', '#9a7f69'] },
  'TRAPPIST-1 d': { text: ['Algo mayor que Marte, en el borde interior de la zona habitable.', 'Slightly larger than Mars, at the inner edge of the habitable zone.'], air: ['El Webb no vio señales de una atmósfera como la terrestre.', 'Webb saw no sign of an Earth-like atmosphere.'] },
  'TRAPPIST-1 e': { text: ['El más parecido a la Tierra del sistema por tamaño, densidad y luz recibida.', 'The most Earth-like in the system by size, density and light received.'], air: ['En estudio: los datos del Webb aún no permiten decidir.', 'Under study: Webb data are not yet conclusive.'], look: 'ocean' },
  'TRAPPIST-1 f': { text: ['En la zona habitable. Podría contener mucha agua, quizá helada.', 'In the habitable zone. It may hold a lot of water, perhaps frozen.'], air: UNKNOWN, look: 'frozen' },
  'TRAPPIST-1 g': { text: ['El mayor de los siete, cerca del borde exterior de la zona habitable.', 'The largest of the seven, near the outer edge of the habitable zone.'], air: UNKNOWN, look: 'frozen' },
  'TRAPPIST-1 h': { text: ['El más lejano y frío. Los siete giran en una cadena de resonancias.', 'The farthest and coldest. All seven orbit in a chain of resonances.'], air: UNKNOWN, look: 'frozen' },
  'Kepler-186 f': { text: ['El primer planeta del tamaño de la Tierra hallado en la zona habitable de otra estrella.', 'The first Earth-sized planet found in another star’s habitable zone.'], air: UNKNOWN },
  'Kepler-452 b': { text: ['Un año de 385 días alrededor de una estrella como el Sol. Algunos análisis dudan de que la señal sea un planeta.', 'A 385-day year around a Sun-like star. Some analyses question whether the signal is a planet.'], air: UNKNOWN },
  'Kepler-22 b': { text: ['El primero que Kepler confirmó en la zona habitable de una estrella parecida al Sol. Con el doble del tamaño terrestre, quizá no tenga suelo.', 'The first one Kepler confirmed in the habitable zone of a Sun-like star. At twice the Earth’s size, it may have no ground.'], air: UNKNOWN, look: 'ocean', tag: 'ocean' },
  'Kepler-16 b': { text: ['Tiene dos soles: gira alrededor de una pareja de estrellas, como el Tatooine de la ficción.', 'It has two suns: it orbits a pair of stars, like the fictional Tatooine.'], tag: 'circumbinary', colors: ['#c9b08a', '#8d6f52'] },
  'Kepler-10 b': { text: ['El primer planeta rocoso que confirmó Kepler. Su año dura 20 horas.', 'The first rocky planet Kepler confirmed. Its year lasts 20 hours.'], air: UNKNOWN },
  '55 Cnc e': { text: ['Una supertierra tan caliente que su superficie puede ser un océano de roca fundida. No hay pruebas firmes de que sea de diamante, como se llegó a decir.', 'A super-Earth so hot its surface may be an ocean of molten rock. There is no firm evidence that it is made of diamond, as was once claimed.'], air: ['El Webb vio en 2024 indicios de gases, quizá monóxido o dióxido de carbono, que saldrían del magma.', 'In 2024 Webb saw hints of gases, perhaps carbon monoxide or dioxide, rising from the magma.'] },
  'HD 189733 b': { text: ['El Hubble midió su color: azul intenso. No es agua, sino una bruma con partículas de silicato en un aire a más de 900 °C.', 'Hubble measured its colour: deep blue. It is not water but a haze of silicate particles in air above 900 °C.'], air: ['Detectados: agua, dióxido de carbono, monóxido de carbono y sulfuro de hidrógeno.', 'Detected: water, carbon dioxide, carbon monoxide and hydrogen sulphide.'], look: 'giant', colors: ['#1f3f8f', '#5b83cf'] },
  'HD 209458 b': { text: ['Apodado Osiris. Fue el primero visto pasar por delante de su estrella y el primero con atmósfera detectada.', 'Nicknamed Osiris. It was the first seen crossing its star and the first with a detected atmosphere.'], air: ['Detectados: sodio, agua, monóxido de carbono e hidrógeno que escapa al espacio.', 'Detected: sodium, water, carbon monoxide and hydrogen escaping into space.'] },
  'WASP-12 b': { text: ['Tan cerca de su estrella que se estira en forma de huevo. Cae en espiral: le quedan unos tres millones de años.', 'So close to its star that it is stretched into an egg shape. It is spiralling in: it has about three million years left.'], air: ['Casi no refleja luz. Pierde gas hacia su estrella.', 'It reflects almost no light. It is losing gas to its star.'], colors: ['#231a18', '#4b2c20'] },
  'WASP-76 b': { text: ['En su cara de día el hierro es gas. Un estudio propuso en 2020 que llueve hierro al anochecer; sigue en debate.', 'On its day side iron is a gas. A 2020 study proposed that it rains iron at dusk; this is still debated.'], air: ['Detectados: hierro, sodio, calcio y otros metales en forma de gas.', 'Detected: iron, sodium, calcium and other metals as gas.'] },
  'WASP-121 b': { text: ['Tiene una estratosfera ardiente y vientos de varios kilómetros por segundo, medidos a distintas alturas en 2025.', 'It has a scorching stratosphere and winds of several kilometres per second, measured at different heights in 2025.'], air: ['Detectados: agua, monóxido de silicio, metano, hierro y titanio.', 'Detected: water, silicon monoxide, methane, iron and titanium.'] },
  'K2-18 b': { text: ['Podría ser un mundo con océano bajo hidrógeno, o un pequeño Neptuno sin superficie. El anuncio de un posible rastro de vida no se ha confirmado.', 'It could be a world with an ocean under hydrogen, or a small Neptune with no surface. The announcement of a possible trace of life has not been confirmed.'], air: ['El Webb detectó metano y dióxido de carbono en 2023.', 'Webb detected methane and carbon dioxide in 2023.'], look: 'ocean', tag: 'ocean' },
  'TOI-700 d': { text: ['El primer planeta del tamaño de la Tierra que TESS halló en una zona habitable.', 'The first Earth-sized planet TESS found in a habitable zone.'], air: UNKNOWN },
}
/** Planetas de la lista inicial, en el orden en que se presentan. */
export const EXO_FEATURED = Object.keys(EXO_NOTES)

/** Un planeta sin estrella: el catálogo solo recoge los que tienen anfitriona. */
export const ROGUE = { name: 'PSO J318.5-22', ra: 318.534, dec: -22.8603, pc: 22.2, year: 2013, mass: 2070, radius: 15.7, temp: 1160 } as const
EXO_NOTES[ROGUE.name] = { text: ['Un planeta errante: no gira alrededor de ninguna estrella. Brilla solo por el calor de su formación.', 'A rogue planet: it orbits no star. It glows only with the heat of its formation.'], air: ['Nubes calientes de polvo y hierro, deducidas de sus cambios de brillo.', 'Hot clouds of dust and iron, inferred from its changes in brightness.'], look: 'hot', tag: 'rogue', colors: ['#5a2415', '#a2502a'] }

/** Segundas estrellas alrededor de las que también giran los planetas. */
export const EXO_COMPANIONS: Record<string, readonly Companion[]> = {
  'Kepler-16': [{ id: 'b', name: ['Kepler-16 B', 'Kepler-16 B'], temp: 3311, radius: 0.2262, mass: 0.2026, a: 0.2243, e: 0.159, period: 41.08 }],
}
export const WORLD: Record<WorldKind, L> = {
  rocky: ['Rocoso, como la Tierra o menor', 'Rocky, Earth-sized or smaller'], superearth: ['Supertierra', 'Super-Earth'], neptune: ['Tipo Neptuno', 'Neptune-like'], giant: ['Gigante gaseoso', 'Gas giant'], hot: ['Júpiter caliente', 'Hot Jupiter'], lava: ['Planeta de lava', 'Lava planet'], frozen: ['Planeta helado', 'Frozen planet'],
}
export const TAGS: Record<WorldTag, L> = { ocean: ['Quizá oceánico', 'Possibly an ocean world'], circumbinary: ['Gira alrededor de dos estrellas', 'Orbits two stars'], locked: ['Siempre la misma cara a su estrella (probable)', 'Always the same face to its star (probable)'], rogue: ['Errante, sin estrella', 'Rogue, with no star'] }
/** Métodos de NASA Exoplanet Archive: nombre y de qué es prueba cada uno. */
export const METHOD: Record<string, readonly [L, L]> = {
  Transit: [['Tránsito', 'Transit'], ['Su estrella se atenúa cada vez que pasa por delante. Da el tamaño.', 'Its star dims each time it passes in front. This gives the size.']],
  'Radial Velocity': [['Velocidad radial', 'Radial velocity'], ['Su estrella se balancea por su atracción. Da la masa mínima.', 'Its star wobbles under its pull. This gives the minimum mass.']],
  Imaging: [['Imagen directa', 'Direct imaging'], ['Se ha fotografiado como un punto de luz. La masa se deduce de su brillo.', 'It has been photographed as a point of light. Its mass is inferred from its brightness.']],
  Microlensing: [['Microlente gravitatoria', 'Microlensing'], ['Su gravedad amplificó la luz de una estrella de fondo. La observación no se puede repetir.', 'Its gravity magnified the light of a background star. The observation cannot be repeated.']],
  Astrometry: [['Astrometría', 'Astrometry'], ['Se ha medido el pequeño vaivén de su estrella en el cielo.', 'The small wobble of its star on the sky has been measured.']],
  'Transit Timing Variations': [['Variación de tránsitos', 'Transit timing variations'], ['Adelanta y retrasa los tránsitos de otro planeta.', 'It advances and delays the transits of another planet.']],
  'Eclipse Timing Variations': [['Variación de eclipses', 'Eclipse timing variations'], ['Altera el ritmo con que se eclipsan dos estrellas.', 'It alters the rhythm at which two stars eclipse each other.']],
  'Pulsar Timing': [['Cronometría de púlsar', 'Pulsar timing'], ['Altera el ritmo de los pulsos de una estrella de neutrones.', 'It alters the rhythm of a neutron star’s pulses.']],
  'Pulsation Timing Variations': [['Variación de pulsaciones', 'Pulsation timing'], ['Altera el ritmo con que late su estrella.', 'It alters the rhythm at which its star pulses.']],
  'Orbital Brightness Modulation': [['Modulación del brillo', 'Brightness modulation'], ['El brillo del sistema cambia a lo largo de su órbita.', 'The system’s brightness changes along its orbit.']],
  'Disk Kinematics': [['Movimiento del disco', 'Disc kinematics'], ['Perturba el gas del disco que rodea a su estrella.', 'It disturbs the gas in the disc around its star.']],
}
