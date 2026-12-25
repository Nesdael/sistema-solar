/** Escenarios del laboratorio «¿Qué pasaría si…?»: cuerpos de partida, parámetros y explicación. */
import { AU_KM, type Vec3 } from '@/astronomy/constants'
import { binaryLimit, EARTH_SUN, equilibrium, G, habitable, horizonKm, KMS, orbitOf, recenter, roche, starLum, starRadius, starTemp, stateOf, SUN_KG, type Mass } from '@/astronomy/gravity'
import { moonGeocentric } from '@/astronomy/moon'
import { planetPosition, type PlanetId } from '@/astronomy/planets'
import { getBody } from '@/data'
import type { L } from './types'

export type Look = 'star' | 'hole' | 'rock' | 'gas' | 'comet' | 'asteroid'
/** Cuerpo del laboratorio: lo que necesita el motor y lo que se dibuja. */
export interface LabBody extends Mass {
  name: L
  look: Look
  color: string
  /** Mapa real, si lo tiene. */
  map?: string
  /** Horas por vuelta (negativo: al revés) e inclinación del eje, en grados. */
  spin: number
  tilt: number
  /** Solo las estrellas: luminosidad en soles y temperatura en K. */
  lum: number
  temp: number
}
export interface Param { name: L; min: number; max: number; step: number; value: number; unit: L; /** Barra logarítmica. */ log?: boolean }
export interface Fact { label: L; value: L; /** Aviso. */ hot?: boolean }
export interface Scenario {
  id: string
  name: L
  /** Qué ocurre y por qué. */
  text: L
  params?: readonly Param[]
  build: (v: readonly number[]) => LabBody[]
  /** Cambio que llega a los tantos días: antes se ve todo como es. */
  event?: { at: number; name: L; apply: (b: LabBody[]) => LabBody[] }
  /** Lo que la cámara mira, a qué distancia (UA), días por segundo y días de estela. */
  focus: string
  dist: number
  rate: number
  trail: number
  /** Datos calculados con el estado de cada momento. */
  facts: (b: readonly LabBody[], v: readonly number[]) => Fact[]
  /** Qué no tiene en cuenta. */
  limits: L
}

/** Fecha de las posiciones de partida: 1 de enero de 2026. */
const START = 2461041.5
const same = (s: string): L => [s, s]
export const n2 = (v: number, d = 2): L => {
  const s = Math.abs(v) >= 1000 ? Math.round(v).toString().replace(/\B(?=(\d{3})+$)/g, ' ') : String(+v.toPrecision(d + 1))
  return [s.replace('.', ','), s.replace(/ /g, ',')]
}
/** Singular de las unidades que lo tienen: «1 sol», no «1 soles». */
const ONE: Record<string, string> = { soles: 'sol', suns: 'sun', días: 'día', days: 'day', años: 'año', years: 'year', veces: 'vez', times: 'time' }
const some = (n: string, u: string): string => `${n} ${n === '1' ? (ONE[u] ?? u) : u}`
export const unit = (v: L, u: L | string): L => [some(v[0], typeof u === 'string' ? u : u[0]), some(v[1], typeof u === 'string' ? u : u[1])]
const AU: L = ['UA', 'AU'], DAYS: L = ['días', 'days'], YEARS: L = ['años', 'years'], SUNS: L = ['soles', 'suns']
const gap = (a: Mass, b: Mass): number => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2])
const speed = (a: Mass): number => Math.hypot(...a.v) * KMS
export const time = (days: number): L => (!Number.isFinite(days) ? ['No vuelve', 'Never returns'] : days < 3 ? unit(n2(days * 24), 'h') : days < 800 ? unit(n2(days), DAYS) : unit(n2(days / 365.25), YEARS))

/** Cuerpo real, con los datos de la aplicación. */
export function real(id: string, p: Vec3 = [0, 0, 0], v: Vec3 = [0, 0, 0]): LabBody {
  const b = getBody(id), sun = id === 'sun'
  return { id, m: sun ? 1 : (b.massKg ?? 0) / SUN_KG, r: b.radiusKm, p, v, name: b.name, look: sun ? 'star' : ['jupiter', 'saturn', 'uranus', 'neptune'].includes(id) ? 'gas' : 'rock', color: b.color, map: id === 'venus' ? 'venus_atmosphere' : id, spin: b.rotationH ?? 24, tilt: b.tilt ?? 0, lum: sun ? 1 : 0, temp: sun ? 5772 : 0 }
}
export function star(id: string, name: L, m: number, p: Vec3 = [0, 0, 0], v: Vec3 = [0, 0, 0]): LabBody {
  const lum = starLum(m), r = starRadius(m)
  return { id, m, r: r * 695700, p, v, name, look: 'star', color: '#ffd9a0', spin: 600, tilt: 0, lum, temp: starTemp(lum, r) }
}
const slope = (f: (t: number) => Vec3): Vec3 => { const h = 0.02, a = f(START - h), b = f(START + h); return [0, 1, 2].map((i) => (b[i]! - a[i]!) / (2 * h)) as Vec3 }
const planet = (id: PlanetId): LabBody => real(id, planetPosition(id, START), slope((t) => planetPosition(id, t)))
const sum = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const INNER = ['mercury', 'venus', 'earth', 'mars'] as const, OUTER = ['jupiter', 'saturn', 'uranus', 'neptune'] as const
/** El sistema solar, con la Luna si se pide. */
export function solar(ids: readonly PlanetId[] = [...INNER, ...OUTER], withMoon = false): LabBody[] {
  const all = [real('sun'), ...ids.map(planet)], e = all.find((b) => b.id === 'earth')
  if (withMoon && e) {
    // Las tablas dan el centro de la pareja Tierra-Luna.
    const geo = (t: number): Vec3 => moonGeocentric(t), moon = real('moon'), d = geo(START), w = slope(geo), k = moon.m / (e.m + moon.m)
    moon.p = sum(e.p, d, 1 - k); moon.v = sum(e.v, w, 1 - k)
    e.p = sum(e.p, d, -k); e.v = sum(e.v, w, -k)
    all.push(moon)
  }
  recenter(all)
  return all
}
const get = (b: readonly LabBody[], id: string): LabBody | undefined => b.find((x) => x.id === id)
/** Marea que levanta `b` en la Tierra a `d` UA, comparada con la media de la Luna de hoy. */
const tide = (b: Mass, d: number): number => (b.m / (EARTH_SUN * 0.0123)) * (384400 / (d * AU_KM)) ** 3
const lost = (b: readonly LabBody[]): number => { const s = get(b, 'sun'); return s ? b.filter((x) => x.m > 1e-9 && x.look !== 'star' && orbitOf(x, s).a < 0).length : 0 }
const orbitFacts = (b: readonly LabBody[]): Fact[] => {
  const e = get(b, 'earth'), s = get(b, 'sun')
  if (!e || !s) return []
  const o = orbitOf(e, s)
  return [{ label: ['Tierra: distancia', 'Earth: distance'], value: unit(n2(gap(e, s)), AU) }, { label: ['Tierra: su año', 'Earth: its year'], value: time(o.period), hot: o.a < 0 }, { label: ['Tierra: excentricidad', 'Earth: eccentricity'], value: n2(o.e) }]
}
const NONE = same('—')
const COLD: L = ['Temperatura en la Tierra, sin efecto invernadero', 'Earth’s temperature, no greenhouse effect']
const GRAVITY_ONLY: L = ['Solo se calcula la gravedad de Newton entre estos cuerpos, sin relatividad ni mareas que frenen. Los tamaños se dibujan ampliados.', 'Only Newton’s gravity between these bodies is computed, with no relativity and no braking tides. Sizes are drawn enlarged.']

export const SCENARIOS: readonly Scenario[] = [
  { id: 'no-sun', name: ['¿Y si desapareciera el Sol?', 'What if the Sun vanished?'],
    text: ['Sin nada que los sujete, los planetas siguen en línea recta con la velocidad que llevaban. En la Tierra se seguiría viendo el Sol 8 minutos y 20 segundos más: la luz y la gravedad viajan a la misma velocidad. Después llegarían una noche sin fin y el frío.', 'With nothing to hold them, the planets carry on in a straight line at the speed they had. On Earth the Sun would still be seen for another 8 minutes and 20 seconds: light and gravity travel at the same speed. Then would come endless night and cold.'],
    build: () => solar(undefined, true), event: { at: 60, name: ['El Sol desaparece', 'The Sun vanishes'], apply: (b) => b.filter((x) => x.id !== 'sun') }, focus: 'center', dist: 5, rate: 10, trail: 300,
    facts: (b) => { const e = get(b, 'earth'), m = get(b, 'moon'), n = get(b, 'neptune'); return [{ label: ['Velocidad de la Tierra', 'Speed of the Earth'], value: e ? unit(n2(speed(e)), 'km/s') : NONE }, { label: ['Velocidad de Neptuno', 'Speed of Neptune'], value: n ? unit(n2(speed(n)), 'km/s') : NONE }, { label: ['Distancia entre la Luna y la Tierra', 'Distance from Moon to Earth'], value: e && m ? unit(n2(gap(e, m) * AU_KM), 'km') : NONE }] },
    limits: ['Aquí la gravedad deja de actuar a la vez en todas partes; en la realidad, el cambio llegaría a cada planeta a la velocidad de la luz. Una masa no puede desaparecer: es un experimento mental.', 'Here gravity stops everywhere at once; in reality the change would reach each planet at the speed of light. A mass cannot vanish: this is a thought experiment.'] },
  { id: 'no-moon', name: ['¿Y si la Tierra perdiera la Luna?', 'What if Earth lost the Moon?'],
    text: ['La órbita de la Tierra casi no cambia. Las mareas serían mucho más pequeñas: solo quedaría la del Sol. Las noches serían más oscuras y, a lo largo de millones de años, el eje de la Tierra podría inclinarse mucho más que ahora.', 'Earth’s orbit barely changes. Tides would be much smaller: only the Sun’s would remain. Nights would be darker and, over millions of years, Earth’s axis could tilt far more than it does now.'],
    build: () => solar(['venus', 'earth', 'mars', 'jupiter'], true), event: { at: 30, name: ['La Luna desaparece', 'The Moon vanishes'], apply: (b) => b.filter((x) => x.id !== 'moon') }, focus: 'earth', dist: 0.012, rate: 3, trail: 40,
    facts: (b) => { const e = get(b, 'earth'), m = get(b, 'moon'), s = get(b, 'sun'); if (!e || !s) return []; const sun = tide(s, gap(e, s)), moon = m ? tide(m, gap(e, m)) : 0; return [{ label: ['Marea de la Luna', 'Tide from the Moon'], value: unit(n2(moon * 100), '%') }, { label: ['Marea del Sol', 'Tide from the Sun'], value: unit(n2(sun * 100), '%') }, { label: ['Mareas más vivas, frente a hoy', 'Strongest tides versus today'], value: unit(n2(((moon + sun) / 1.46) * 100), '%'), hot: !m }] },
    limits: ['El efecto sobre el eje no se simula: tarda millones de años y los estudios no coinciden en cuánto llegaría a inclinarse. 100 % es la marea media de la Luna de hoy.', 'The effect on the axis is not simulated: it takes millions of years and studies disagree on how far it would tilt. 100% is today’s average lunar tide.'] },
  { id: 'two-suns', name: ['¿Y si hubiera dos soles?', 'What if there were two suns?'],
    text: ['Los planetas pueden dar vueltas alrededor de una pareja de estrellas si no se acercan demasiado a ella. Demasiado cerca, el tirón cambia sin parar y acaban expulsados o caen. Se conocen planetas así, como Kepler-16 b.', 'Planets can orbit a pair of stars as long as they do not get too close. Too close, the pull keeps changing and they end up flung out or falling in. Such planets are known, like Kepler-16 b.'],
    params: [{ name: ['Separación', 'Separation'], min: 0.05, max: 1.2, step: 0.01, value: 0.2, unit: AU }, { name: ['Masa del segundo sol', 'Mass of the second sun'], min: 0.1, max: 2, step: 0.05, value: 0.8, unit: SUNS }],
    build: ([a = 0.2, m = 0.8]) => {
      const pair = stateOf({ q: a, e: 0 }, G * (1 + m)), O: Vec3 = [0, 0, 0], A = -m / (1 + m), B = 1 / (1 + m)
      const out = [{ ...real('sun', sum(O, pair.p, A), sum(O, pair.v, A)), name: ['Sol A', 'Sun A'] as L }, star('sun2', ['Sol B', 'Sun B'], m, sum(O, pair.p, B), sum(O, pair.v, B))]
      // Mismas distancias que hoy, con la velocidad que pide la masa de las dos estrellas.
      for (const b of solar([...INNER, 'jupiter']).slice(1)) out.push({ ...b, v: sum(O, b.v, Math.sqrt(1 + m)) })
      recenter(out)
      return out
    }, focus: 'center', dist: 4.2, rate: 10, trail: 250,
    facts: (b, [a = 0.2, m = 0.8]) => { const e = get(b, 'earth'), A = get(b, 'sun'), B = get(b, 'sun2'), lim = binaryLimit(0, Math.min(1, m) / (1 + m)) * a; return [{ label: ['Órbitas estables desde', 'Stable orbits from'], value: unit(n2(lim), AU), hot: lim > 0.95 }, { label: COLD, value: e && A && B ? unit(n2(equilibrium([{ lum: A.lum, d: gap(e, A) }, { lum: B.lum, d: gap(e, B) }]) - 273.15), '°C') : NONE }, { label: ['Planetas que no han chocado', 'Planets that have not collided'], value: same(String(b.filter((x) => x.look !== 'star').length)) }] },
    limits: ['Hoy esa temperatura es de unos −18 °C. El límite estable es una fórmula aproximada (Holman y Wiegert, 1999). Los tamaños se dibujan ampliados.', 'Today that temperature is about −18 °C. The stable limit is an approximate formula (Holman and Wiegert, 1999). Sizes are drawn enlarged.'] },
  { id: 'no-jupiter', name: ['¿Y si desapareciera Júpiter?', 'What if Jupiter vanished?'],
    text: ['A corto plazo, casi nada: los demás planetas apenas lo notan. El Sol dejaría de bambolearse tanto, porque Júpiter es quien más tira de él. A lo largo de millones de años cambiarían las órbitas de los asteroides y los cometas.', 'In the short term, almost nothing: the other planets hardly notice. The Sun would stop wobbling so much, because Jupiter pulls on it the most. Over millions of years, the orbits of asteroids and comets would change.'],
    build: () => {
      const b = solar(), sun = b[0]!
      // Asteroides sin masa, repartidos por el cinturón.
      for (let i = 0; i < 70; i++) {
        const e = (i % 7) * 0.02, s = stateOf({ q: (2.15 + ((i * 0.618034) % 1) * 1.15) * (1 - e), e, i: (i % 9) * 1.3, node: i * 47, peri: i * 83, nu: i * 137.5 }, G)
        b.push({ id: `a${i}`, m: 0, r: 5, p: sum(s.p, sun.p), v: sum(s.v, sun.v), name: ['Asteroide', 'Asteroid'], look: 'asteroid', color: '#b9a88f', spin: 8, tilt: 0, lum: 0, temp: 0 })
      }
      return b
    }, event: { at: 700, name: ['Júpiter desaparece', 'Jupiter vanishes'], apply: (b) => b.filter((x) => x.id !== 'jupiter') }, focus: 'center', dist: 9, rate: 100, trail: 900,
    facts: (b) => { const s = get(b, 'sun'); return s ? [{ label: ['Velocidad del vaivén del Sol', 'Speed of the Sun’s wobble'], value: unit(n2(speed(s) * 1000), 'm/s') }, ...orbitFacts(b)] : [] },
    limits: ['Los asteroides son un ejemplo y no tienen masa. Si Júpiter protege a la Tierra de los impactos o los favorece sigue en discusión.', 'The asteroids are an example and have no mass. Whether Jupiter shields Earth from impacts or favours them is still debated.'] },
  { id: 'black-hole', name: ['¿Y si el Sol fuera un agujero negro de su misma masa?', 'What if the Sun were a black hole of the same mass?'],
    text: ['Los planetas no caerían: la gravedad depende de la masa, y la masa es la misma. Todo seguiría girando igual, pero a oscuras y cada vez más frío. El Sol no puede convertirse en agujero negro por sí solo: le falta masa.', 'The planets would not fall in: gravity depends on mass, and the mass is the same. Everything would keep orbiting just as now, but in the dark and ever colder. The Sun cannot become a black hole on its own: it lacks the mass.'],
    build: () => solar(), event: { at: 100, name: ['El Sol pasa a ser un agujero negro', 'The Sun becomes a black hole'], apply: (b) => b.map((x) => (x.id === 'sun' ? { ...x, look: 'hole', r: horizonKm(x.m), lum: 0, temp: 0, name: ['Agujero negro', 'Black hole'] } : x)) }, focus: 'center', dist: 4.2, rate: 10, trail: 300,
    facts: (b) => { const s = get(b, 'sun'); return [{ label: ['Radio del cuerpo central', 'Radius of the central body'], value: unit(n2(s?.r ?? 0), 'km'), hot: s?.look === 'hole' }, { label: ['Luz que llega a la Tierra', 'Light reaching Earth'], value: unit(n2((s?.lum ?? 0) * 100), '%') }, ...orbitFacts(b)] },
    limits: GRAVITY_ONLY },
  { id: 'passing-star', name: ['¿Y si pasara cerca otra estrella?', 'What if another star passed by?'],
    text: ['Una estrella que cruza el sistema solar desordena las órbitas: puede alargarlas, arrancar planetas o llevárselos. Es muy improbable. La próxima visita conocida, Gliese 710, llegará dentro de más de un millón de años y pasará a miles de UA.', 'A star crossing the solar system scrambles the orbits: it can stretch them, tear planets away or carry them off. It is very unlikely. The next known visitor, Gliese 710, is over a million years away and will pass thousands of AU from us.'],
    params: [{ name: ['Distancia mínima', 'Closest approach'], min: 1, max: 100, step: 0.5, value: 12, unit: AU, log: true }, { name: ['Masa de la estrella', 'Mass of the star'], min: 0.1, max: 5, step: 0.1, value: 1, unit: SUNS }, { name: ['Velocidad de llegada', 'Arrival speed'], min: 2, max: 60, step: 1, value: 12, unit: same('km/s') }],
    build: ([q = 12, m = 1, v = 12]) => {
      const b = solar(), mu = G * (1 + m), w = v / KMS, e = 1 + (q * w * w) / mu
      // Ángulo de la órbita en el que está a esa distancia, antes del paso.
      const far = 110 + q, nu = -(Math.acos(Math.max(-1, Math.min(1, ((q * (1 + e)) / far - 1) / e))) * 180) / Math.PI, s = stateOf({ q, e, i: 25, node: 40, peri: 60, nu }, mu)
      b.push(star('visitor', ['Estrella visitante', 'Visiting star'], m, s.p, s.v))
      return b
    }, focus: 'sun', dist: 75, rate: 1000, trail: 12000,
    facts: (b) => { const s = get(b, 'sun'), x = get(b, 'visitor'), k = lost(b); return [{ label: ['La estrella está a', 'The star is at'], value: s && x ? unit(n2(gap(s, x)), AU) : NONE }, { label: ['Planetas arrancados del Sol', 'Planets torn from the Sun'], value: same(String(k)), hot: k > 0 }, ...orbitFacts(b)] },
    limits: GRAVITY_ONLY },
  { id: 'closer-moon', name: ['¿Y si la Luna estuviera más cerca?', 'What if the Moon were closer?'],
    text: ['Se vería más grande, daría la vuelta más deprisa y levantaría mareas enormes: a la mitad de distancia, ocho veces mayores. Si se acercara a menos de unos 18 000 km, la gravedad de la Tierra la rompería y quedaría un anillo.', 'It would look bigger, orbit faster and raise huge tides: at half the distance, eight times larger. If it came within about 18,000 km, Earth’s gravity would break it apart and leave a ring.'],
    params: [{ name: ['Distancia', 'Distance'], min: 12000, max: 384400, step: 100, value: 60000, unit: same('km'), log: true }],
    build: ([km = 60000]) => {
      const b = solar(['earth'], true), e = get(b, 'earth')!, m = get(b, 'moon')!, s = stateOf({ q: km / AU_KM, e: 0, i: 5 }, G * (e.m + m.m))
      m.p = sum(e.p, s.p); m.v = sum(e.v, s.v)
      recenter(b)
      return b
    }, focus: 'earth', dist: 0.0016, rate: 0.1, trail: 3,
    facts: (b, [km = 60000]) => { const e = get(b, 'earth'), m = get(b, 'moon'); if (!e || !m) return []; const d = gap(e, m), lim = roche(e, m); return [{ label: ['Da la vuelta en', 'Orbits in'], value: time(orbitOf(m, e).period) }, { label: ['Mareas, frente a hoy', 'Tides versus today'], value: unit(n2(tide(m, d)), ['veces', 'times']), hot: tide(m, d) > 5 }, { label: ['Tamaño en el cielo, frente a hoy', 'Size in the sky versus today'], value: unit(n2(384400 / (d * AU_KM)), ['veces', 'times']) }, { label: ['Se rompe por debajo de', 'Breaks up below'], value: unit(n2(lim), 'km'), hot: km < lim }] },
    limits: ['La rotura no se simula: la Luna sigue entera aunque pase el límite. Tampoco el freno de las mareas, que la iría moviendo.', 'The break-up is not simulated: the Moon stays whole even past the limit. Nor is tidal braking, which would slowly move it.'] },
  { id: 'sun-mass', name: ['¿Y si cambiara la masa del Sol?', 'What if the Sun’s mass changed?'],
    text: ['Con más masa, los planetas caen hacia dentro y sus órbitas se alargan; con menos, se alejan. Por debajo de la mitad, el Sol ya no puede retenerlos. La luz cambia aún más: una estrella con el doble de masa brilla más de diez veces más y vive mucho menos.', 'With more mass, the planets fall inwards and their orbits stretch; with less, they drift away. Below half, the Sun can no longer hold them. Light changes even more: a star with twice the mass shines over ten times brighter and lives far less.'],
    params: [{ name: ['Masa del Sol', 'Mass of the Sun'], min: 0.1, max: 4, step: 0.05, value: 1.5, unit: ['veces la real', 'times the real one'] }],
    build: ([k = 1.5]) => solar().map((b) => (b.id === 'sun' ? { ...star('sun', ['Sol', 'Sun'], k, b.p, b.v), map: 'sun' } : b)), focus: 'center', dist: 4.5, rate: 10, trail: 350,
    facts: (b) => { const s = get(b, 'sun'), e = get(b, 'earth'); if (!s) return []; const z = habitable(s.lum); return [{ label: ['Brillo', 'Brightness'], value: unit(n2(s.lum), SUNS) }, { label: ['Zona habitable', 'Habitable zone'], value: [`${n2(z[0])[0]}–${n2(z[1])[0]} UA`, `${n2(z[0])[1]}–${n2(z[1])[1]} AU`] }, { label: COLD, value: e ? unit(n2(equilibrium([{ lum: s.lum, d: gap(e, s) }]) - 273.15), '°C') : NONE }, ...orbitFacts(b)] },
    limits: ['El brillo, el tamaño y el color salen de fórmulas generales para estrellas. Hoy esa temperatura es de unos −18 °C: el aire la sube a unos 15 °C.', 'Brightness, size and colour come from general formulas for stars. Today that temperature is about −18 °C: the air raises it to about 15 °C.'] },
]
export const scenarioOf = (id: string | null | undefined): Scenario | undefined => SCENARIOS.find((s) => s.id === id)
