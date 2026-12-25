/**
 * Mundos que se pueden pisar y atmósferas en las que se puede entrar. Las coordenadas, la gravedad, las
 * presiones y las temperaturas son medidas o estimaciones publicadas; el relieve se inventa con `recipe`.
 */
import type { Recipe } from '@/engine/terrain'
import type { L } from './types'

export type Rgb = readonly [number, number, number]
export type Air = 'none' | 'earth' | 'mars' | 'venus' | 'titan' | 'pluto'
/** Colores del suelo en luz lineal: zonas bajas, altas, laderas y marcas del terreno. */
export interface Matter { low: Rgb; high: Rgb; steep: Rgb; mark: Rgb; /** Brillo del hielo o de la roca mojada, de 0 a 1. */ gloss?: number; /** Brasas en las grietas. */ glow?: number }
export interface Spot {
  id: string
  name: L
  lon: number
  lat: number
  /** Altura real aproximada sobre el nivel de referencia, en metros. */
  elev?: number
  /** Lo que se sabe del lugar. */
  real: L
  recipe: Recipe
  matter: Matter
  /** Piedras: cantidad de 0 a 1, radio mayor en m, color y si son redondeadas. */
  rock: { n: number; max: number; color: Rgb; round?: boolean }
  liquid?: { kind: 'water' | 'methane' | 'lava'; level: number }
  /** Chorros o columnas en el horizonte: rumbo, distancia, altura y ancho en m. */
  plumes?: readonly { az: number; at: number; h: number; w: number; kind: 'ice' | 'ash' }[]
  /** Hacia dónde se mira al llegar. */
  face?: string
  /** Solo en la Tierra: temperatura habitual de noche y de día, en °C. */
  degrees?: readonly [number, number]
}
export interface GroundWorld {
  km: number
  g: number
  air: Air
  /** Parte de la luz que se pierde por metro de aire. */
  fog: number
  sites: readonly Spot[]
  /** Presión en Pa a una altura en m. */
  pressure: (h: number) => number
  /** Temperatura en kelvin según la altura del Sol, la latitud y la altura del terreno. */
  temp: (sunAlt: number, lat: number, h: number, s: Spot) => number
  note: L
}

const DEG = Math.PI / 180
/** Mundo sin aire: el suelo se calienta según lo alto que esté el Sol y se enfría hasta un mínimo. */
const bare = (top: number, night: number) => (alt: number): number => Math.max(night, top * Math.max(0, Math.sin(alt * DEG)) ** 0.25)

const GREY: Matter = { low: [0.115, 0.108, 0.1], high: [0.2, 0.19, 0.176], steep: [0.25, 0.24, 0.225], mark: [0.3, 0.29, 0.27] }
const MARE: Matter = { low: [0.062, 0.06, 0.058], high: [0.1, 0.096, 0.09], steep: [0.14, 0.133, 0.125], mark: [0.2, 0.19, 0.18] }
const RUST: Matter = { low: [0.33, 0.145, 0.062], high: [0.4, 0.2, 0.098], steep: [0.17, 0.082, 0.05], mark: [0.13, 0.08, 0.06] }
const ICE: Matter = { low: [0.6, 0.64, 0.68], high: [0.76, 0.79, 0.82], steep: [0.5, 0.58, 0.66], mark: [0.32, 0.15, 0.08], gloss: 0.5 }

export const GROUNDS: Record<string, GroundWorld> = {
  earth: {
    km: 6371, g: 9.81, air: 'earth', fog: 1 / 38000,
    pressure: (h) => 101325 * (1 - 2.25577e-5 * h) ** 5.25588,
    temp: (alt, _lat, _h, s) => 273.15 + (s.degrees?.[0] ?? 5) + ((s.degrees?.[1] ?? 20) - (s.degrees?.[0] ?? 5)) * Math.min(1, Math.max(0, Math.sin(alt * DEG) * 1.15 + 0.1)),
    note: ['Presión de la atmósfera estándar. La temperatura es la habitual del lugar, no la de hoy. No hay plantas, animales ni edificios.', 'Pressure from the standard atmosphere. The temperature is typical of the place, not today’s. There are no plants, animals or buildings.'],
    sites: [
      { id: 'atacama', name: ['Desierto de Atacama', 'Atacama Desert'], lon: -68.2, lat: -23.9, elev: 2400, degrees: [4, 25], face: 'moon', real: ['Uno de los lugares más secos de la Tierra, al pie de los Andes. Allí se prueban robots que irán a Marte.', 'One of the driest places on Earth, at the foot of the Andes. Mars rovers are tested here.'],
        recipe: { range: { h: 2900, size: 15000, sharp: 0.45, cover: 0.45 }, hills: { h: 26, size: 700 }, rough: 0.09, steps: 14 }, matter: { low: [0.36, 0.235, 0.145], high: [0.42, 0.3, 0.2], steep: [0.25, 0.15, 0.095], mark: [0.6, 0.55, 0.5] }, rock: { n: 0.45, max: 0.8, color: [0.2, 0.13, 0.09] } },
      { id: 'sahara', name: ['Dunas del Sahara', 'Sahara dunes'], lon: -4, lat: 31.1, elev: 700, degrees: [12, 34], real: ['Erg Chebbi, en Marruecos: un mar de arena con dunas de hasta unos 150 metros.', 'Erg Chebbi, in Morocco: a sea of sand with dunes up to about 150 metres high.'],
        recipe: { hills: { h: 30, size: 2400 }, rough: 0.012, dunes: { h: 34, size: 230, turn: 0.7 } }, matter: { low: [0.56, 0.33, 0.145], high: [0.66, 0.42, 0.2], steep: [0.54, 0.3, 0.13], mark: [0.4, 0.25, 0.12] }, rock: { n: 0, max: 0, color: [0.3, 0.2, 0.12] } },
      { id: 'himalaya', name: ['Himalaya', 'Himalayas'], lon: 86.85, lat: 28.05, elev: 5400, degrees: [-16, -2], real: ['Junto al Everest, a la altura del campo base. El aire tiene la mitad de la presión que al nivel del mar.', 'Near Everest, at base camp height. The air has half the pressure found at sea level.'],
        recipe: { range: { h: 4300, size: 9000, sharp: 0.8, cover: 0.75 }, hills: { h: 40, size: 600 }, rough: 0.16 }, matter: { low: [0.3, 0.285, 0.27], high: [0.86, 0.89, 0.94], steep: [0.15, 0.14, 0.135], mark: [0.5, 0.5, 0.5], gloss: 0.2 }, rock: { n: 0.7, max: 1.4, color: [0.24, 0.225, 0.21] } },
      { id: 'iceland', name: ['Costa de Islandia', 'Coast of Iceland'], lon: -18.9, lat: 63.4, elev: 6, degrees: [2, 9], real: ['Playa de arena negra, nacida de lava enfriada por el mar.', 'A black sand beach, born from lava cooled by the sea.'],
        recipe: { range: { h: 900, size: 7000, sharp: 0.5, cover: 0.3 }, hills: { h: 26, size: 900 }, rough: 0.05, wall: { h: 60, at: 700, az: 0, wide: 700 } }, matter: { low: [0.04, 0.04, 0.042], high: [0.1, 0.13, 0.06], steep: [0.06, 0.055, 0.052], mark: [0.2, 0.2, 0.2], gloss: 0.25 }, rock: { n: 0.35, max: 1.1, color: [0.055, 0.052, 0.05], round: true }, liquid: { kind: 'water', level: 0 } },
    ],
  },
  moon: {
    km: 1737.4, g: 1.62, air: 'none', fog: 0, pressure: () => 3e-10, temp: (alt, lat) => bare(390, 95)(alt) * (Math.abs(lat) > 80 && alt < 3 ? 0.9 : 1),
    note: ['Temperatura del suelo, según el modelo de un terreno seco sin aire. A la sombra hace el mismo frío que de noche.', 'Ground temperature, from a model of dry soil without air. In the shade it is as cold as at night.'],
    sites: [
      { id: 'apollo11', name: ['Mar de la Tranquilidad', 'Sea of Tranquility'], lon: 23.473, lat: 0.6741, elev: -1900, face: 'earth', real: ['Donde se posó el Apolo 11 el 20 de julio de 1969. Es una llanura de lava muy antigua.', 'Where Apollo 11 landed on 20 July 1969. It is a very old lava plain.'],
        recipe: { hills: { h: 14, size: 900 }, rough: 0.05, craters: { n: 0.62, max: 900, soft: 0.1 } }, matter: MARE, rock: { n: 0.28, max: 0.7, color: [0.15, 0.145, 0.138] } },
      { id: 'apollo17', name: ['Valle Taurus-Littrow', 'Taurus-Littrow valley'], lon: 30.7717, lat: 20.1908, elev: -2600, face: 'earth', real: ['Último alunizaje tripulado, en diciembre de 1972. El valle está entre montañas de unos 2000 metros.', 'Last crewed landing, in December 1972. The valley lies between mountains about 2000 metres high.'],
        recipe: { range: { h: 2300, size: 8500, sharp: 0.05, cover: 0.7 }, hills: { h: 18, size: 800 }, rough: 0.06, craters: { n: 0.55, max: 600, soft: 0.2 } }, matter: { ...GREY, low: [0.075, 0.072, 0.068] }, rock: { n: 0.42, max: 2.4, color: [0.2, 0.19, 0.18] } },
      { id: 'tycho', name: ['Cráter Tycho', 'Tycho crater'], lon: -11.22, lat: -43.3, elev: -2500, face: 'earth', real: ['Cráter joven, de unos 108 millones de años, con un pico central. Sus rayos claros cruzan media Luna.', 'A young crater, about 108 million years old, with a central peak. Its bright rays cross half the Moon.'],
        recipe: { range: { h: 2100, size: 6000, sharp: 0.35, cover: 0.55 }, hills: { h: 45, size: 420 }, rough: 0.16, craters: { n: 0.28, max: 260 } }, matter: { ...GREY, high: [0.26, 0.25, 0.235] }, rock: { n: 0.75, max: 3.2, color: [0.26, 0.25, 0.235] } },
      { id: 'shackleton', name: ['Polo sur', 'South pole'], lon: 129.78, lat: -89.5, elev: 1200, face: 'earth', real: ['Junto al cráter Shackleton. El Sol nunca sube más de unos 2°, y en el fondo del cráter hay hielo que no lo ha visto en mucho tiempo.', 'Next to Shackleton crater. The Sun never climbs above about 2°, and the crater floor holds ice that has not seen it for ages.'],
        recipe: { range: { h: 2400, size: 11000, sharp: 0.05, cover: 0.55 }, hills: { h: 60, size: 1500 }, rough: 0.05, craters: { n: 0.7, max: 2600, soft: 0.15 } }, matter: GREY, rock: { n: 0.35, max: 1.6, color: [0.2, 0.19, 0.18] } },
      { id: 'tsiolkovskiy', name: ['Cara oculta', 'Far side'], lon: 128.97, lat: -20.38, elev: -2500, real: ['Cráter Tsiolkovski, en la cara que nunca se ve desde la Tierra. Desde aquí tampoco se ve la Tierra.', 'Tsiolkovskiy crater, on the side never seen from Earth. Earth cannot be seen from here either.'],
        recipe: { range: { h: 2600, size: 9000, sharp: 0.15, cover: 0.5 }, hills: { h: 40, size: 1100 }, rough: 0.06, craters: { n: 0.72, max: 1800, soft: 0.1 } }, matter: { ...GREY, low: [0.06, 0.058, 0.056] }, rock: { n: 0.4, max: 1.8, color: [0.2, 0.19, 0.18] } },
    ],
  },
  mars: {
    km: 3389.5, g: 3.71, air: 'mars', fog: 1 / 21000, pressure: (h) => 610 * Math.exp(-h / 11100),
    temp: (alt, lat, h) => Math.max(148, 188 - Math.abs(lat) * 0.35 + Math.max(0, Math.sin(alt * DEG)) ** 0.7 * 78 - Math.max(0, h) * 0.0012),
    note: ['Presión media según la altura; cambia con las estaciones. Temperatura estimada por la altura del Sol y la latitud.', 'Average pressure for the elevation; it changes with the seasons. Temperature estimated from the Sun’s height and the latitude.'],
    sites: [
      { id: 'perseverance', name: ['Cráter Jezero', 'Jezero crater'], lon: 77.4509, lat: 18.4446, elev: -2570, face: 'phobos', real: ['Un antiguo lago con el delta de un río. Allí trabaja Perseverance desde 2021 y voló Ingenuity.', 'An ancient lake with a river delta. Perseverance has worked here since 2021, and Ingenuity flew here.'],
        recipe: { range: { h: 1000, size: 14000, sharp: 0.2, cover: 0.45 }, hills: { h: 14, size: 500 }, rough: 0.07, craters: { n: 0.3, max: 500, soft: 0.4 }, dunes: { h: 0.35, size: 9, turn: 0.4 }, steps: 9 }, matter: RUST, rock: { n: 0.62, max: 0.8, color: [0.16, 0.085, 0.055] } },
      { id: 'curiosity', name: ['Cráter Gale', 'Gale crater'], lon: 137.4417, lat: -4.5895, elev: -4500, real: ['Curiosity sube desde 2014 por el monte Sharp, hecho de capas de barro de un antiguo lago.', 'Since 2014 Curiosity has been climbing Mount Sharp, made of layers of mud from an ancient lake.'],
        recipe: { range: { h: 3300, size: 12000, sharp: 0.3, cover: 0.5 }, hills: { h: 34, size: 420 }, rough: 0.08, steps: 6, craters: { n: 0.16, max: 200, soft: 0.5 } }, matter: { low: [0.3, 0.15, 0.075], high: [0.42, 0.235, 0.125], steep: [0.2, 0.11, 0.07], mark: [0.13, 0.08, 0.06] }, rock: { n: 0.72, max: 1.1, color: [0.19, 0.115, 0.08] } },
      { id: 'marineris', name: ['Valles Marineris', 'Valles Marineris'], lon: -58.59, lat: -14.01, elev: -4000, real: ['Un sistema de cañones de más de 4000 km de largo y hasta unos 7 km de hondo.', 'A canyon system more than 4000 km long and up to about 7 km deep.'],
        recipe: { hills: { h: 60, size: 1700 }, rough: 0.08, wall: { h: 5200, at: 9000, az: 0, wide: 7000 }, steps: 130, dunes: { h: 2.4, size: 42, turn: 0.2 } }, matter: { low: [0.27, 0.12, 0.055], high: [0.45, 0.24, 0.125], steep: [0.24, 0.115, 0.066], mark: [0.13, 0.08, 0.06] }, rock: { n: 0.5, max: 2.2, color: [0.19, 0.1, 0.066] } },
      { id: 'olympus', name: ['Monte Olimpo', 'Olympus Mons'], lon: -133.8, lat: 18.65, elev: 21200, real: ['El volcán más alto que se conoce. Es tan ancho que, desde la cima, su base queda más allá del horizonte.', 'The tallest known volcano. It is so wide that, from the summit, its base lies beyond the horizon.'],
        recipe: { hills: { h: 40, size: 2600 }, rough: 0.06, wall: { h: -2600, at: 6000, az: 210, wide: 2600 }, slabs: { h: 0.7, size: 26 }, craters: { n: 0.14, max: 300, soft: 0.2 } }, matter: { low: [0.36, 0.19, 0.1], high: [0.44, 0.245, 0.135], steep: [0.2, 0.105, 0.065], mark: [0.2, 0.105, 0.065] }, rock: { n: 0.35, max: 0.9, color: [0.17, 0.09, 0.06] } },
      { id: 'northcap', name: ['Casquete polar norte', 'North polar cap'], lon: 54.96, lat: 84, elev: -2300, real: ['Hielo de agua de hasta unos 2 km de grueso, en capas con polvo. En invierno lo cubre además hielo seco.', 'Water ice up to about 2 km thick, layered with dust. In winter it is also covered with dry ice.'],
        recipe: { hills: { h: 46, size: 3200 }, rough: 0.02, dunes: { h: 0.6, size: 16, turn: 1.1 }, wall: { h: 420, at: 3800, az: 60, wide: 1500 }, steps: 22 }, matter: { low: [0.72, 0.62, 0.53], high: [0.82, 0.76, 0.7], steep: [0.44, 0.25, 0.15], mark: [0.4, 0.22, 0.13], gloss: 0.3 }, rock: { n: 0.06, max: 0.4, color: [0.5, 0.36, 0.27] } },
    ],
  },
  mercury: {
    km: 2439.7, g: 3.7, air: 'none', fog: 0, pressure: () => 5e-10, temp: (alt) => bare(690, 100)(alt),
    note: ['Temperatura del suelo estimada para la distancia media al Sol. En el perihelio llega a unos 430 °C.', 'Ground temperature estimated for the mean distance to the Sun. At perihelion it reaches about 430 °C.'],
    sites: [
      { id: 'caloris', name: ['Cuenca Caloris', 'Caloris basin'], lon: 161.98, lat: 31.65, elev: -1500, real: ['Una huella de impacto de unos 1550 km de ancho, llena de lava ya fría.', 'An impact scar about 1550 km wide, filled with cooled lava.'],
        recipe: { range: { h: 1700, size: 12000, sharp: 0.2, cover: 0.35 }, hills: { h: 26, size: 1000 }, rough: 0.05, craters: { n: 0.6, max: 1500, soft: 0.05 } }, matter: { low: [0.1, 0.086, 0.074], high: [0.16, 0.14, 0.12], steep: [0.21, 0.186, 0.16], mark: [0.25, 0.22, 0.2] }, rock: { n: 0.4, max: 1.4, color: [0.16, 0.14, 0.12] } },
      { id: 'enterprise', name: ['Enterprise Rupes', 'Enterprise Rupes'], lon: 76.54, lat: -36.54, elev: 0, real: ['El mayor de los escarpes de Mercurio: se formaron al encogerse el planeta mientras se enfriaba.', 'The largest of Mercury’s scarps, formed as the planet shrank while cooling.'],
        recipe: { hills: { h: 50, size: 1800 }, rough: 0.05, wall: { h: 2800, at: 5200, az: 40, wide: 2600 }, craters: { n: 0.68, max: 2200, soft: 0.15 } }, matter: { low: [0.105, 0.09, 0.077], high: [0.17, 0.15, 0.128], steep: [0.21, 0.186, 0.16], mark: [0.25, 0.22, 0.2] }, rock: { n: 0.45, max: 1.9, color: [0.17, 0.15, 0.13] } },
      { id: 'prokofiev', name: ['Cráter Prokófiev', 'Prokofiev crater'], lon: 62.92, lat: 85.77, elev: -3500, real: ['Cerca del polo norte. En la sombra permanente hay hielo de agua, aunque sea el planeta más cercano al Sol.', 'Near the north pole. Permanent shadow holds water ice, even on the planet closest to the Sun.'],
        recipe: { range: { h: 2300, size: 9000, sharp: 0.1, cover: 0.55 }, hills: { h: 40, size: 1300 }, rough: 0.05, craters: { n: 0.7, max: 2200, soft: 0.1 } }, matter: { low: [0.09, 0.079, 0.07], high: [0.16, 0.14, 0.12], steep: [0.2, 0.18, 0.155], mark: [0.25, 0.22, 0.2] }, rock: { n: 0.38, max: 1.4, color: [0.16, 0.14, 0.12] } },
    ],
  },
  venus: {
    km: 6051.8, g: 8.87, air: 'venus', fog: 1 / 2600, pressure: (h) => 9.2e6 * Math.exp(-h / 15900), temp: (_a, _l, h) => 737 - 0.0077 * h,
    note: ['Presión y temperatura según la altura. Casi no cambian entre el día y la noche. El Sol no se distingue: solo una claridad anaranjada.', 'Pressure and temperature for the elevation. They barely change between day and night. The Sun cannot be made out: only an orange glow.'],
    sites: [
      { id: 'venera13', name: ['Venera 13', 'Venera 13'], lon: -57, lat: -7.5, elev: 1300, real: ['La sonda soviética envió desde aquí las primeras fotos en color, en 1982. Funcionó 127 minutos. Se vieron losas planas de roca y tierra fina.', 'The Soviet probe sent the first colour photos from here in 1982. It worked for 127 minutes. They showed flat slabs of rock and fine soil.'],
        recipe: { hills: { h: 26, size: 1500 }, rough: 0.03, slabs: { h: 0.32, size: 1.9 } }, matter: { low: [0.17, 0.15, 0.125], high: [0.24, 0.21, 0.175], steep: [0.15, 0.13, 0.11], mark: [0.085, 0.074, 0.062] }, rock: { n: 0.4, max: 0.28, color: [0.18, 0.157, 0.13] } },
      { id: 'maat', name: ['Maat Mons', 'Maat Mons'], lon: -165.4, lat: 0.5, elev: 6000, real: ['Volcán de unos 8 km. Una boca cercana cambió de forma en 1991: es la mejor prueba de que Venus sigue activo.', 'A volcano about 8 km high. A nearby vent changed shape in 1991: the best evidence that Venus is still active.'],
        recipe: { range: { h: 2200, size: 9000, sharp: 0.05, cover: 0.65 }, hills: { h: 50, size: 900 }, rough: 0.09, slabs: { h: 0.9, size: 7 } }, matter: { low: [0.13, 0.115, 0.098], high: [0.2, 0.178, 0.15], steep: [0.12, 0.1, 0.085], mark: [0.07, 0.06, 0.05] }, rock: { n: 0.6, max: 1.1, color: [0.13, 0.113, 0.095] } },
      { id: 'maxwell', name: ['Montes Maxwell', 'Maxwell Montes'], lon: 3.3, lat: 65.2, elev: 10700, real: ['Las montañas más altas de Venus. Arriba hay algo que refleja el radar, quizá una escarcha de metales.', 'The highest mountains on Venus. Something at the top reflects radar, perhaps a metallic frost.'],
        recipe: { range: { h: 3600, size: 6500, sharp: 0.7, cover: 0.75 }, hills: { h: 60, size: 700 }, rough: 0.12 }, matter: { low: [0.19, 0.17, 0.145], high: [0.42, 0.4, 0.36], steep: [0.15, 0.13, 0.11], mark: [0.2, 0.18, 0.15], gloss: 0.35 }, rock: { n: 0.6, max: 1.5, color: [0.19, 0.168, 0.14] } },
    ],
  },
  pluto: {
    km: 1188.3, g: 0.62, air: 'pluto', fog: 1 / 190000, pressure: (h) => 1.1 * Math.exp(-h / 50000), temp: (alt, _l, _h, s) => (s.id === 'sputnik' ? 37 : 40 + 13 * Math.max(0, Math.sin(alt * DEG))),
    note: ['Presión medida por New Horizons en 2015. Temperatura estimada: unos 37 K donde hay hielo de nitrógeno y algo más en lo oscuro.', 'Pressure measured by New Horizons in 2015. Estimated temperature: about 37 K on nitrogen ice and somewhat more on dark ground.'],
    sites: [
      { id: 'sputnik', name: ['Sputnik Planitia', 'Sputnik Planitia'], lon: 178.7, lat: 19.5, elev: -3000, real: ['Un glaciar de nitrógeno que se remueve muy despacio, dividido en celdas de decenas de km. Al borde hay montañas de hielo de agua. Las celdas de aquí son más pequeñas que las reales.', 'A nitrogen glacier that churns very slowly, split into cells tens of km wide. Mountains of water ice stand at its edge. The cells here are smaller than the real ones.'],
        recipe: { range: { h: 3100, size: 9000, sharp: 0.75, cover: 0.35 }, hills: { h: 8, size: 2600 }, rough: 0.03, cells: { h: 24, size: 1500 }, dunes: { h: 0.5, size: 24, turn: 0.3 } }, matter: { low: [0.72, 0.64, 0.54], high: [0.7, 0.66, 0.62], steep: [0.42, 0.36, 0.32], mark: [0.42, 0.29, 0.2], gloss: 0.35 }, rock: { n: 0.08, max: 0.9, color: [0.6, 0.57, 0.54] } },
      { id: 'tartarus', name: ['Tartarus Dorsa', 'Tartarus Dorsa'], lon: -124.1, lat: 7.7, elev: 2000, real: ['Cuchillas de hielo de metano de cientos de metros de alto, afiladas por el Sol a lo largo de millones de años.', 'Blades of methane ice hundreds of metres tall, sharpened by the Sun over millions of years.'],
        recipe: { hills: { h: 120, size: 3500 }, rough: 0.06, blades: { h: 330, size: 1500, turn: 0.35 } }, matter: { low: [0.4, 0.27, 0.185], high: [0.66, 0.6, 0.53], steep: [0.56, 0.49, 0.42], mark: [0.3, 0.17, 0.11], gloss: 0.25 }, rock: { n: 0.3, max: 1.4, color: [0.5, 0.42, 0.35] } },
      { id: 'charon-side', name: ['Bajo Caronte', 'Beneath Charon'], lon: 12, lat: 10, elev: 0, face: 'charon', real: ['En esta cara, Caronte está siempre quieto en el cielo. New Horizons solo la vio de lejos: aquí el terreno es inventado por completo.', 'On this side Charon hangs still in the sky. New Horizons only saw it from afar: here the terrain is entirely made up.'],
        recipe: { range: { h: 1800, size: 8000, sharp: 0.5, cover: 0.4 }, hills: { h: 50, size: 1500 }, rough: 0.07, craters: { n: 0.35, max: 1200, soft: 0.35 } }, matter: { low: [0.17, 0.088, 0.054], high: [0.55, 0.47, 0.4], steep: [0.32, 0.23, 0.175], mark: [0.2, 0.11, 0.07], gloss: 0.15 }, rock: { n: 0.35, max: 1.4, color: [0.42, 0.34, 0.28] } },
    ],
  },
  titan: {
    km: 2574.7, g: 1.352, air: 'titan', fog: 1 / 5200, pressure: (h) => 146700 * Math.exp(-h / 20700), temp: () => 93.7,
    note: ['Presión y temperatura medidas por la sonda Huygens en 2005. La neblina tapa el cielo; se puede quitar para ver Saturno donde está.', 'Pressure and temperature measured by the Huygens probe in 2005. The haze hides the sky; you can remove it to see where Saturn is.'],
    sites: [
      { id: 'huygens', name: ['Lugar de Huygens', 'Huygens landing site'], lon: 167.66, lat: -10.57, elev: 0, real: ['Lo más lejos que se ha posado una nave: 14 de enero de 2005. Sus fotos muestran cantos redondeados de hielo de agua en el lecho de un río seco.', 'The farthest landing ever made: 14 January 2005. Its photos show rounded cobbles of water ice on a dry riverbed.'],
        recipe: { hills: { h: 24, size: 900 }, rough: 0.025, range: { h: 260, size: 5000, sharp: 0.3, cover: 0.4 } }, matter: { low: [0.17, 0.105, 0.05], high: [0.3, 0.2, 0.105], steep: [0.24, 0.16, 0.085], mark: [0.1, 0.06, 0.03] }, rock: { n: 0.85, max: 0.13, color: [0.36, 0.27, 0.165], round: true } },
      { id: 'kraken', name: ['Orilla de Kraken Mare', 'Shore of Kraken Mare'], lon: 50, lat: 68, elev: -900, face: 'saturn', real: ['El mayor mar de Titán, de metano y etano líquidos. Su superficie es casi lisa.', 'Titan’s largest sea, of liquid methane and ethane. Its surface is almost smooth.'],
        recipe: { hills: { h: 40, size: 1700 }, rough: 0.03, range: { h: 520, size: 6500, sharp: 0.45, cover: 0.4 } }, matter: { low: [0.14, 0.085, 0.042], high: [0.3, 0.2, 0.11], steep: [0.22, 0.145, 0.08], mark: [0.1, 0.06, 0.03], gloss: 0.15 }, rock: { n: 0.4, max: 0.3, color: [0.33, 0.24, 0.145], round: true }, liquid: { kind: 'methane', level: 0 } },
      { id: 'shangrila', name: ['Dunas de Shangri-La', 'Shangri-La dunes'], lon: 161, lat: 7, elev: 0, real: ['Dunas de granos orgánicos, de hasta unos 100 metros. La NASA prevé que el dron Dragonfly llegue cerca de aquí en la década de 2030.', 'Dunes of organic grains, up to about 100 metres high. NASA plans for the Dragonfly drone to arrive near here in the 2030s.'],
        recipe: { hills: { h: 16, size: 2500 }, rough: 0.012, dunes: { h: 80, size: 1500, turn: 1.4 } }, matter: { low: [0.09, 0.055, 0.03], high: [0.14, 0.088, 0.047], steep: [0.1, 0.06, 0.032], mark: [0.07, 0.04, 0.02] }, rock: { n: 0.02, max: 0.2, color: [0.3, 0.22, 0.13], round: true } },
    ],
  },
  europa: {
    km: 1560.8, g: 1.314, air: 'none', fog: 0, pressure: () => 1e-7, temp: (alt, lat) => bare(132, 86)(alt) - Math.abs(lat) * 0.25,
    note: ['Temperatura del suelo entre los valores medidos por Galileo: de 86 a 132 K. La radiación mataría a una persona en poco tiempo.', 'Ground temperature within the values measured by Galileo: 86 to 132 K. The radiation would soon kill a person.'],
    sites: [
      { id: 'callanish', name: ['Bajo Júpiter', 'Beneath Jupiter'], lon: 25.5, lat: -16.7, elev: 0, face: 'jupiter', real: ['Cerca de Callanish, una huella de impacto con anillos. Júpiter está siempre en el mismo sitio del cielo y mide 24 veces la Luna llena.', 'Near Callanish, a ringed impact scar. Jupiter always hangs in the same place and looks 24 times as wide as the full Moon.'],
        recipe: { hills: { h: 14, size: 1300 }, rough: 0.05, ridges: { h: 75, size: 900 } }, matter: ICE, rock: { n: 0.35, max: 1.2, color: [0.66, 0.7, 0.75] } },
      { id: 'conamara', name: ['Conamara Chaos', 'Conamara Chaos'], lon: 87.3, lat: 9.7, elev: 0, face: 'jupiter', real: ['Placas de hielo partidas y giradas, como si hubieran flotado. Bajo el hielo hay un océano salado. Júpiter asoma en el horizonte.', 'Ice plates broken and turned, as if they had floated. A salty ocean lies below the ice. Jupiter peeks over the horizon.'],
        recipe: { hills: { h: 30, size: 700 }, rough: 0.1, slabs: { h: 60, size: 420 }, ridges: { h: 40, size: 700 } }, matter: ICE, rock: { n: 0.6, max: 3, color: [0.66, 0.7, 0.75] } },
    ],
  },
  enceladus: {
    km: 252.1, g: 0.113, air: 'none', fog: 0, pressure: () => 1e-9, temp: (alt, _l, _h, s) => (s.id === 'baghdad' ? 170 : Math.max(50, 80 * Math.max(0, Math.sin(alt * DEG)) ** 0.25)),
    note: ['Temperatura estimada. Con tan poca gravedad, un salto dura casi un minuto.', 'Estimated temperature. With so little gravity, a jump lasts almost a minute.'],
    sites: [
      { id: 'samarkand', name: ['Bajo Saturno', 'Beneath Saturn'], lon: 32.5, lat: 30, elev: 0, face: 'saturn', real: ['Samarkand Sulci, una zona de surcos en el hielo. Saturno no se mueve del sitio y sus anillos se ven de canto.', 'Samarkand Sulci, a region of grooves in the ice. Saturn never moves from its place, and its rings are seen edge-on.'],
        recipe: { hills: { h: 40, size: 800 }, rough: 0.03, cracks: { h: 60, size: 900, turn: 0.5 }, craters: { n: 0.25, max: 700, soft: 0.4 } }, matter: { low: [0.82, 0.86, 0.9], high: [0.9, 0.93, 0.96], steep: [0.66, 0.76, 0.86], mark: [0.5, 0.68, 0.8], gloss: 0.6 }, rock: { n: 0.35, max: 1.6, color: [0.82, 0.87, 0.92] } },
      { id: 'baghdad', name: ['Rayas de tigre', 'Tiger stripes'], lon: 129.46, lat: -86.91, elev: 0, face: 'plume', real: ['Baghdad Sulcus, la grieta más activa: lanza al espacio hielo y vapor de un océano interior. En ella se han medido unos 200 K.', 'Baghdad Sulcus, the most active crack: it throws ice and vapour from an inner ocean into space. About 200 K has been measured in it.'],
        recipe: { hills: { h: 24, size: 600 }, rough: 0.05, cracks: { h: 180, size: 2600, turn: 0.2 } }, matter: { low: [0.84, 0.88, 0.92], high: [0.92, 0.95, 0.98], steep: [0.6, 0.74, 0.86], mark: [0.4, 0.64, 0.8], gloss: 0.6 }, rock: { n: 0.7, max: 3, color: [0.84, 0.89, 0.94] },
        plumes: [{ az: 12, at: 2600, h: 9000, w: 900, kind: 'ice' }, { az: 28, at: 3600, h: 11000, w: 1300, kind: 'ice' }, { az: 352, at: 3300, h: 7000, w: 800, kind: 'ice' }, { az: 45, at: 5200, h: 9500, w: 1500, kind: 'ice' }, { az: 336, at: 5000, h: 8500, w: 1200, kind: 'ice' }] },
    ],
  },
  io: {
    km: 1821.6, g: 1.796, air: 'none', fog: 0, pressure: () => 1e-4, temp: (alt) => bare(130, 90)(alt),
    note: ['Temperatura del suelo lejos de la lava, que pasa de 1000 °C. Tiene un aire finísimo de dióxido de azufre. La radiación es mortal.', 'Ground temperature far from the lava, which exceeds 1000 °C. It has a wisp of sulphur dioxide air. The radiation is deadly.'],
    sites: [
      { id: 'loki', name: ['Loki Patera', 'Loki Patera'], lon: 51.21, lat: 13.01, elev: 0, face: 'jupiter', real: ['El volcán más potente conocido: un lago de lava de unos 200 km con la superficie en gran parte enfriada.', 'The most powerful known volcano: a lava lake about 200 km wide, its surface mostly cooled.'],
        recipe: { hills: { h: 26, size: 1200 }, rough: 0.05, range: { h: 1500, size: 9000, sharp: 0.4, cover: 0.3 }, steps: 8 }, matter: { low: [0.42, 0.3, 0.115], high: [0.52, 0.42, 0.26], steep: [0.3, 0.17, 0.075], mark: [0.2, 0.09, 0.04] }, rock: { n: 0.35, max: 1.2, color: [0.17, 0.13, 0.07] }, liquid: { kind: 'lava', level: -3 },
        plumes: [{ az: 80, at: 30000, h: 26000, w: 26000, kind: 'ash' }] },
      { id: 'boosaule', name: ['Boösaule Montes', 'Boösaule Montes'], lon: 89, lat: -3.75, elev: 0, face: 'jupiter', real: ['Las montañas más altas de Ío, de unos 17 km: casi el doble que el Everest. No son volcanes, sino bloques de corteza levantados.', 'Io’s tallest mountains, about 17 km high: almost twice Everest. They are not volcanoes but uplifted blocks of crust.'],
        recipe: { hills: { h: 40, size: 1400 }, rough: 0.07, range: { h: 6500, size: 15000, sharp: 0.65, cover: 0.55 } }, matter: { low: [0.46, 0.345, 0.15], high: [0.58, 0.51, 0.38], steep: [0.33, 0.22, 0.12], mark: [0.24, 0.12, 0.05] }, rock: { n: 0.5, max: 2, color: [0.3, 0.23, 0.11] } },
    ],
  },
}
export const WALKABLE = ['earth', 'moon', 'mars', 'mercury', 'venus', 'pluto', 'titan', 'europa', 'enceladus', 'io'] as const

/** Capa de nubes de un planeta gigante: presión en bares y color. */
export interface Deck { p: number; name: L; color: Rgb; thick: number }
export interface GiantWorld {
  km: number
  g: number
  /** Temperatura a 1 bar y mínima, en K, y cuánto sube por km al bajar. */
  t1: number
  tMin: number
  lapse: number
  decks: readonly Deck[]
  /** Aire claro de arriba y tono del fondo. */
  sky: Rgb
  deep: Rgb
  wind: L
  real: L
  limit: { p: number; text: L }
  lon: number
  lat: number
}
/** Con aire que sube y baja sin perder calor, T crece como P elevado a este número (Galileo midió 166 K a 1 bar y 428 K a 22 bares). */
export const KAPPA = 0.306
export const GIANTS: Record<string, GiantWorld> = {
  jupiter: {
    km: 69911, g: 24.8, t1: 166, tMin: 110, lapse: 2, lon: 0, lat: 6.5, sky: [0.42, 0.5, 0.62], deep: [0.2, 0.1, 0.045],
    decks: [{ p: 0.65, name: ['Amoniaco helado', 'Ammonia ice'], color: [0.9, 0.82, 0.7], thick: 9 }, { p: 1.9, name: ['Hidrosulfuro de amonio', 'Ammonium hydrosulfide'], color: [0.6, 0.38, 0.2], thick: 11 }, { p: 5, name: ['Agua', 'Water'], color: [0.55, 0.56, 0.6], thick: 20 }],
    wind: ['más de 600 km/h, medidos por la sonda Galileo', 'over 600 km/h, measured by the Galileo probe'],
    real: ['La sonda Galileo cayó aquí en diciembre de 1995 y midió durante una hora. Encontró una zona más seca y despejada de lo previsto.', 'The Galileo probe fell here in December 1995 and took measurements for an hour. It found a drier, clearer area than expected.'],
    limit: { p: 22, text: ['Hasta aquí llegó la sonda Galileo antes de dejar de transmitir. No hay suelo: el gas sigue haciéndose más denso y caliente.', 'This is where the Galileo probe stopped transmitting. There is no ground: the gas keeps getting denser and hotter.'] },
  },
  saturn: {
    km: 58232, g: 10.44, t1: 134, tMin: 84, lapse: 0.85, lon: 0, lat: 20, sky: [0.5, 0.53, 0.55], deep: [0.2, 0.13, 0.055],
    decks: [{ p: 1.4, name: ['Amoniaco helado', 'Ammonia ice'], color: [0.92, 0.82, 0.6], thick: 24 }, { p: 4.5, name: ['Hidrosulfuro de amonio', 'Ammonium hydrosulfide'], color: [0.62, 0.45, 0.24], thick: 26 }, { p: 11, name: ['Agua', 'Water'], color: [0.5, 0.48, 0.44], thick: 40 }],
    wind: ['hasta 400 m/s cerca del ecuador', 'up to 400 m/s near the equator'],
    real: ['Ninguna sonda ha medido aquí dentro. Cassini se deshizo en estas nubes el 15 de septiembre de 2017, a propósito.', 'No probe has measured in here. Cassini broke up above these clouds on 15 September 2017, on purpose.'],
    limit: { p: 22, text: ['Las capas a esta presión se conocen solo por modelos.', 'Layers at this pressure are known only from models.'] },
  },
  uranus: {
    km: 25362, g: 8.87, t1: 76, tMin: 53, lapse: 0.8, lon: 0, lat: 40, sky: [0.44, 0.66, 0.7], deep: [0.03, 0.14, 0.17],
    decks: [{ p: 1.3, name: ['Metano helado', 'Methane ice'], color: [0.8, 0.92, 0.92], thick: 15 }, { p: 4, name: ['Sulfuro de hidrógeno', 'Hydrogen sulfide'], color: [0.45, 0.66, 0.66], thick: 26 }],
    wind: ['hasta unos 250 m/s', 'up to about 250 m/s'],
    real: ['Solo la Voyager 2 lo ha visitado, en 1986. El metano absorbe la luz roja y por eso todo es azul verdoso.', 'Only Voyager 2 has visited, in 1986. Methane absorbs red light, which is why everything looks blue-green.'],
    limit: { p: 22, text: ['Más abajo se esperan nubes de agua y, después, un fluido caliente de agua, amoniaco y metano.', 'Below, water clouds are expected and, after them, a hot fluid of water, ammonia and methane.'] },
  },
  neptune: {
    km: 24622, g: 11.15, t1: 72, tMin: 50, lapse: 0.95, lon: 0, lat: -20, sky: [0.32, 0.5, 0.75], deep: [0.015, 0.07, 0.17],
    decks: [{ p: 0.5, name: ['Cirros de metano', 'Methane cirrus'], color: [0.95, 0.97, 1], thick: 5 }, { p: 1.5, name: ['Metano helado', 'Methane ice'], color: [0.62, 0.8, 0.95], thick: 14 }, { p: 5, name: ['Sulfuro de hidrógeno', 'Hydrogen sulfide'], color: [0.3, 0.5, 0.68], thick: 24 }],
    wind: ['hasta 580 m/s, los más rápidos conocidos en un planeta del sistema solar', 'up to 580 m/s, the fastest known on a planet in the Solar System'],
    real: ['Solo lo ha visitado la Voyager 2, en 1989. Los cirros blancos flotan unos 50 km por encima de las demás nubes.', 'Only Voyager 2 has visited, in 1989. White cirrus floats about 50 km above the other clouds.'],
    limit: { p: 22, text: ['Más abajo se esperan nubes de agua y, después, un fluido caliente de agua, amoniaco y metano.', 'Below, water clouds are expected and, after them, a hot fluid of water, ammonia and methane.'] },
  },
}
/** Presión (bar) y temperatura (K) a una altura en km sobre el nivel de 1 bar. */
export function giantAir(g: GiantWorld, h: number): { p: number; t: number } {
  const top = (g.t1 - g.tMin) / g.lapse
  if (h <= top) { const t = g.t1 - g.lapse * h; return { t, p: (t / g.t1) ** (1 / KAPPA) } }
  // Por encima, la temperatura apenas cambia y la presión cae a ritmo constante.
  return { t: g.tMin, p: (g.tMin / g.t1) ** (1 / KAPPA) * Math.exp(-(h - top) / (KAPPA * g.tMin / g.lapse)) }
}
/** Altura en km a la que hay una presión dada. */
export const heightAt = (g: GiantWorld, p: number): number => { const t = g.t1 * p ** KAPPA; return t >= g.tMin ? (g.t1 - t) / g.lapse : (g.t1 - g.tMin) / g.lapse - Math.log(p / giantAir(g, (g.t1 - g.tMin) / g.lapse).p) * ((KAPPA * g.tMin) / g.lapse) }
