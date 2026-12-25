/** Escenarios que cambian un mundo por dentro: anillos, rotación, gravedad, inclinación y océanos. */
import { AU_KM, DEG } from '@/astronomy/constants'
import { G, orbitOf } from '@/astronomy/gravity'
import { gap, get, n2, same, solar, time, unit, type Fact, type LabBody, type Scenario } from './labBodies'
import SEA from './marsSea.json'
import type { L } from './types'

const TURN = 365.25, EARTH_R = 6371
/** Diferencia entre el radio ecuatorial y el polar, en km, que mantiene la rotación. */
const BULGE = 21.4
/** Relieve medio de la Tierra en dos escalones: fondo oceánico y continentes. Parte de la superficie y altura en km. */
const FLOOR = [[0.71, -3.7], [0.29, 0.84]] as const
/** Agua de los océanos, repartida por todo el planeta: km de espesor. */
const WATER = 0.71 * 3.7

/** Dónde queda el mar si el día dura `hours`: sube hacia los polos y se retira del ecuador, sin perder agua. */
export function stillSea(hours: number): { rise: number; base: number; /** Latitud a la que se retira el mar abierto. */ shore: number } {
  const rise = BULGE * (1 - (24 / hours) ** 2)
  const held = (base: number): number => { let s = 0; for (let i = 0; i < 200; i++) { const x = (i + 0.5) / 200, level = base + rise * x * x; for (const [part, h] of FLOOR) s += (part * Math.max(0, level - h)) / 200 } return s }
  let lo = -30, hi = 5
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (held(m) < WATER) lo = m; else hi = m }
  const base = (lo + hi) / 2, x2 = (FLOOR[0][1] - base) / (rise || 1e-9)
  return { rise, base, shore: x2 <= 0 ? 0 : x2 >= 1 ? 90 : Math.asin(Math.sqrt(x2)) / DEG }
}
/** Superficie cubierta (0–1) y agua necesaria (metros sobre todo Marte) para un nivel del mar en km. */
export function marsSea(km: number): { area: number; depth: number } {
  const x = Math.max(0, Math.min(SEA.area.length - 1.001, (km - SEA.from) / SEA.step)), i = Math.floor(x), k = x - i, at = (a: number[]): number => a[i]! + (a[i + 1]! - a[i]!) * k
  return { area: at(SEA.area), depth: at(SEA.depth) }
}
/** Altura sobre el horizonte, en grados, de un punto del anillo a `r` radios visto en el meridiano desde una latitud. */
export const ringAltitude = (r: number, lat: number): number => Math.atan2(r * Math.cos(lat * DEG) - 1, r * Math.sin(Math.abs(lat) * DEG)) / DEG
/** Horas de luz con el Sol a `dec` grados. */
export const daylight = (lat: number, dec: number): number => { const x = -Math.tan(lat * DEG) * Math.tan(dec * DEG); return x <= -1 ? 24 : x >= 1 ? 0 : (Math.acos(x) / Math.PI) * 24 }
/** Luz media de un día, comparada con la que da el Sol en lo más alto. */
export function dailySun(lat: number, dec: number): number {
  const a = lat * DEG, d = dec * DEG, x = -Math.tan(a) * Math.tan(d), H = x <= -1 ? Math.PI : x >= 1 ? 0 : Math.acos(x)
  return (H * Math.sin(a) * Math.sin(d) + Math.cos(a) * Math.cos(d) * Math.sin(H)) / Math.PI
}
/** Media del año para una inclinación dada. */
export const yearSun = (lat: number, tilt: number): number => { let s = 0; for (let i = 0; i < 72; i++) s += dailySun(lat, Math.asin(Math.sin(tilt * DEG) * Math.sin((i + 0.5) * 5 * DEG)) / DEG); return s / 72 }
/** Latitud en la que el Sol está en lo más alto. El eje se inclina hacia +y de la eclíptica, como el de la Tierra. */
export function sunLatitude(b: LabBody, s: LabBody): number {
  const d = gap(b, s) || 1, t = b.tilt * DEG
  return Math.asin(((s.p[2] - b.p[2]) * Math.cos(t) + (s.p[1] - b.p[1]) * Math.sin(t)) / d) / DEG
}
const lone = (id: 'earth' | 'mars', change: Partial<LabBody>, moon = false): LabBody[] => solar([id], moon).map((b) => (b.id === id ? { ...b, ...change } : b))
const deg = (v: number): L => { const s = Math.abs(v) < 0.05 ? '0' : v.toFixed(1).replace(/\.0$/, ''); return [`${s.replace('.', ',')}°`, `${s}°`] }
const LAT = (v: number) => ({ name: ['Tu latitud', 'Your latitude'] as L, min: 0, max: 90, step: 1, value: v, unit: same('°') })

export const WORLD_SCENARIOS: readonly Scenario[] = [
  { id: 'earth-rings', name: ['¿Y si la Tierra tuviera anillos?', 'What if Earth had rings?'],
    text: ['Serían un arco enorme en el cielo, visto de canto como una línea desde el ecuador y cada vez más bajo hacia los polos. Su sombra caería sobre el hemisferio en invierno y lo enfriaría. Pudo haber ocurrido: un estudio de 2024 propone que la Tierra tuvo un anillo hace 466 millones de años.', 'They would be a huge arc in the sky, seen edge-on as a line from the equator and lower and lower towards the poles. Their shadow would fall on the winter hemisphere and cool it. It may have happened: a 2024 study suggests Earth had a ring 466 million years ago.'],
    params: [{ name: ['Borde interior', 'Inner edge'], min: 1.1, max: 2, step: 0.05, value: 1.3, unit: ['radios', 'radii'] }, { name: ['Borde exterior', 'Outer edge'], min: 2, max: 2.9, step: 0.05, value: 2.3, unit: ['radios', 'radii'] }, LAT(40)],
    build: ([a = 1.3, z = 2.3]) => lone('earth', { world: { ring: [a, z] } }), focus: 'earth', dist: 0.00034, rate: 0.1, trail: 60,
    facts: (b, [a = 1.3, z = 2.3, lat = 40]) => {
      const e = get(b, 'earth'), s = get(b, 'sun')
      if (!e || !s) return []
      const lap = (r: number): number => 2 * Math.PI * Math.sqrt(((r * EARTH_R) / AU_KM) ** 3 / (G * e.m)), hi = ringAltitude(z, lat), dec = sunLatitude(e, s)
      return [{ label: ['Vuelta de sus fragmentos', 'Orbit of its fragments'], value: [`${time(lap(a))[0]} – ${time(lap(z))[0]}`, `${time(lap(a))[1]} – ${time(lap(z))[1]}`] }, { label: ['Altura máxima en tu cielo', 'Highest point in your sky'], value: hi > 0 ? deg(hi) : ['No se ve', 'Not visible'], hot: hi <= 0 }, { label: ['Ahora da sombra al', 'Now shading the'], value: Math.abs(dec) < 1 ? ['ecuador', 'equator'] : dec > 0 ? ['hemisferio sur', 'southern hemisphere'] : ['hemisferio norte', 'northern hemisphere'] }]
    },
    limits: ['Los anillos se suponen sobre el ecuador, como los de Saturno. Más allá de unos 2,9 radios, los fragmentos podrían juntarse en una luna. El anillo antiguo es una hipótesis. El efecto sobre el clima no se calcula.', 'The rings are assumed to lie over the equator, like Saturn’s. Beyond about 2.9 radii, the fragments could gather into a moon. The ancient ring is a hypothesis. The effect on climate is not computed.'] },
  { id: 'no-spin', name: ['¿Y si la Tierra dejara de rotar?', 'What if Earth stopped rotating?'],
    text: ['El giro abomba la Tierra: el ecuador está unos 21 km más lejos del centro que los polos, y el mar se reparte igual. Sin giro, el agua se iría hacia los polos y quedarían dos océanos separados por un continente que rodearía el ecuador. Si girara una vez al año, un lado tendría siempre día.', 'Spin makes Earth bulge: the equator is about 21 km farther from the centre than the poles, and the sea follows. Without spin, the water would flow to the poles, leaving two oceans separated by a continent around the equator. If it turned once a year, one side would always be in daylight.'],
    params: [{ name: ['Duración del día', 'Length of the day'], min: 24, max: 8766, step: 1, value: 8766, unit: same('h'), log: true }],
    build: ([h = 8766]) => { const s = stillSea(h); return lone('earth', { spin: h, world: { still: [s.rise, s.base] } }) }, focus: 'earth', dist: 0.00022, rate: 0.3, trail: 60,
    facts: (_, [h = 8766]) => { const s = stillSea(h), sun = 1 / (1 / h - 1 / (TURN * 24)); return [{ label: ['Velocidad del ecuador', 'Speed of the equator'], value: unit(n2((40075 / h)), 'km/h') }, { label: ['De un mediodía al siguiente', 'From noon to noon'], value: h > 8700 ? ['Nunca llega', 'Never comes'] : time(sun / 24), hot: h > 8700 }, { label: ['El mar sube en los polos', 'Sea rises at the poles'], value: unit(n2(s.rise + s.base), 'km') }, { label: ['El mar se retira hasta la latitud', 'Sea retreats to latitude'], value: deg(s.shore), hot: s.shore > 5 }] },
    limits: ['Se supone un frenado muy lento y que la roca conserva su forma. El mar se calcula con dos alturas medias, fondo y continentes, así que la costa es aproximada; el fondo seco es generado. Un frenado de golpe lo arrasaría todo, porque el ecuador se mueve a 1670 km/h.', 'A very slow braking is assumed, with the rock keeping its shape. The sea is computed with two average heights, seabed and continents, so the coast is approximate; the dry seabed is generated. A sudden stop would destroy everything, because the equator moves at 1,670 km/h.'] },
  { id: 'gravity', name: ['¿Y si aumentara la gravedad de la Tierra?', 'What if Earth’s gravity increased?'],
    text: ['Aquí la Tierra gana masa sin crecer. Todo pesa más, el aire se pega al suelo y las montañas no pueden ser tan altas. La Luna, con más tirón, cae hacia una órbita más cercana y alargada.', 'Here Earth gains mass without growing. Everything weighs more, the air hugs the ground and mountains cannot be as tall. The Moon, pulled harder, drops into a closer, stretched orbit.'],
    params: [{ name: ['Gravedad', 'Gravity'], min: 0.6, max: 5, step: 0.1, value: 2, unit: ['veces la real', 'times the real one'] }],
    build: ([k = 2]) => solar(['earth'], true).map((b) => (b.id === 'earth' ? { ...b, m: b.m * k, world: { air: 1 / k } } : b)), focus: 'earth', dist: 0.00024, rate: 0.3, trail: 60,
    facts: (b, [k = 2]) => {
      const e = get(b, 'earth'), m = get(b, 'moon'), o = e && m ? orbitOf(m, e) : null
      return [{ label: ['Una persona de 70 kg notaría', 'A 70 kg person would feel'], value: unit(n2(70 * k), 'kg') }, { label: ['Caer desde 2 metros', 'Falling from 2 metres'], value: unit(n2(Math.sqrt(4 / (9.81 * k))), 's') }, { label: ['Presión al nivel del mar', 'Sea-level pressure'], value: unit(n2(k), 'atm') }, { label: ['La mitad del aire, por debajo de', 'Half of the air lies below'], value: unit(n2(5.5 / k), 'km') }, { label: ['Velocidad de escape', 'Escape velocity'], value: unit(n2(11.19 * Math.sqrt(k)), 'km/s') }, ...(o ? [{ label: ['La Luna da la vuelta en', 'The Moon orbits in'], value: time(o.period), hot: o.a < 0 } satisfies Fact] : [])]
    },
    limits: ['La presión supone la misma cantidad de aire. No se calcula cómo cambiaría la vida ni si la roca se comprimiría. Aleja la cámara para ver la Luna.', 'The pressure assumes the same amount of air. How life would change, or whether the rock would compress, is not computed. Zoom out to see the Moon.'] },
  { id: 'tilt', name: ['¿Y si cambiara la inclinación de la Tierra?', 'What if Earth’s tilt changed?'],
    text: ['La inclinación del eje causa las estaciones. Sin ella, todos los días durarían 12 horas. Con mucha, los veranos y los inviernos serían extremos: a partir de unos 54 grados, los polos reciben en un año más luz que el ecuador. El color muestra la luz media de cada día.', 'Axial tilt causes the seasons. Without it, every day would last 12 hours. With a lot, summers and winters would be extreme: beyond about 54 degrees, the poles receive more light in a year than the equator. The colour shows the average light of each day.'],
    params: [{ name: ['Inclinación', 'Tilt'], min: 0, max: 90, step: 1, value: 60, unit: same('°') }, LAT(40)],
    build: ([t = 60]) => lone('earth', { tilt: t, world: { heat: true } }), focus: 'earth', dist: 0.00022, rate: 10, trail: 365,
    facts: (b, [t = 60, lat = 40]) => { const e = get(b, 'earth'), s = get(b, 'sun'); if (!e || !s) return []; const dec = sunLatitude(e, s); return [{ label: ['El Sol cae a plomo en la latitud', 'Sun overhead at latitude'], value: deg(dec) }, { label: ['Horas de luz en tu latitud (norte)', 'Daylight at your latitude (north)'], value: unit(n2(daylight(lat, dec)), 'h') }, { label: ['Luz de hoy en tu latitud', 'Today’s light at your latitude'], value: unit(n2((dailySun(lat, dec) / dailySun(0, 0)) * 100), '%') }, { label: ['Luz de un año: polo frente a ecuador', 'Yearly light: pole versus equator'], value: unit(n2((yearSun(90, t) / yearSun(0, t)) * 100), '%'), hot: t > 54 }, { label: ['Círculos polares en', 'Polar circles at'], value: deg(90 - t) }] },
    limits: ['Solo se calcula la luz que llega, no la temperatura ni el clima, que dependen también del aire, las nubes y el mar. 100 % es la luz de un día de equinoccio en el ecuador. A mucha velocidad, el giro se dibuja más lento de lo que es.', 'Only incoming light is computed, not temperature or climate, which also depend on air, clouds and sea. 100% is the light of an equinox day at the equator. At high speed, the spin is drawn slower than it is.'] },
  { id: 'mars-ocean', name: ['¿Y si Marte tuviera océanos?', 'What if Mars had oceans?'],
    text: ['El hemisferio norte de Marte es más bajo que el sur: el agua se juntaría allí en un solo océano. Los deltas antiguos apuntan a un nivel cercano a −2,5 km, aunque se discute si ese mar existió. Hoy el agua no aguantaría: el aire es tan fino que se congelaría o se evaporaría.', 'The northern half of Mars is lower than the south: water would gather there in a single ocean. Ancient deltas point to a level near −2.5 km, though whether that sea existed is debated. Today water would not last: the air is so thin that it would freeze or evaporate.'],
    params: [{ name: ['Nivel del mar', 'Sea level'], min: -7, max: 2, step: 0.05, value: -2.5, unit: same('km') }],
    build: ([km = -2.5]) => lone('mars', { world: { sea: km, air: 1 } }), focus: 'mars', dist: 0.00012, rate: 0.1, trail: 60,
    facts: (_, [km = -2.5]) => { const s = marsSea(km); return [{ label: ['Superficie cubierta', 'Surface covered'], value: unit(n2(s.area * 100), '%') }, { label: ['Agua necesaria, repartida por todo Marte', 'Water needed, spread over all of Mars'], value: unit(n2(s.depth), 'm') }, { label: ['Frente al agua de la Tierra', 'Versus Earth’s water'], value: unit(n2(((s.depth / 1000) * 4 * Math.PI * 3389.5 ** 2) / 1.335e9 * 100), '%') }] },
    limits: ['El relieve es el medido por la NASA, con unos 100 m de detalle en altura. Se usa el terreno de hoy, no el de hace 3500 millones de años, y no se calculan el clima ni el hielo.', 'The relief was measured by NASA, with about 100 m of height detail. Today’s terrain is used, not that of 3.5 billion years ago, and neither climate nor ice is computed.'] },
]
