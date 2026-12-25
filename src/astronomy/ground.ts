/** El cielo desde el suelo de otros mundos: dónde están el Sol, el planeta y las lunas, y cuánta luz dan. */
import { AU_KM, DEG, J2000, type Vec3 } from './constants'
import { orbitalPeriod, relativePosition } from './ephemeris'
import { equatorialToEcliptic, meridianAngle, poleFrame, ROTATION, type RotationModel } from './rotation'
import { solarDay } from './sunlight'

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Vec3): Vec3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n] }
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

export const SUN_KM = 695700
/** Radio medio en km y albedo geométrico de lo que se puede ver en estos cielos (NASA, hojas de datos). */
export const SEEN: Record<string, { km: number; albedo: number; parent?: string }> = {
  mercury: { km: 2439.7, albedo: 0.14 }, venus: { km: 6051.8, albedo: 0.69 }, earth: { km: 6371, albedo: 0.43 }, mars: { km: 3389.5, albedo: 0.17 },
  jupiter: { km: 69911, albedo: 0.54 }, saturn: { km: 58232, albedo: 0.5 }, uranus: { km: 25362, albedo: 0.49 }, neptune: { km: 24622, albedo: 0.44 }, pluto: { km: 1188.3, albedo: 0.52 },
  moon: { km: 1737.4, albedo: 0.12, parent: 'earth' }, phobos: { km: 11.1, albedo: 0.07, parent: 'mars' }, deimos: { km: 6.2, albedo: 0.07, parent: 'mars' },
  io: { km: 1821.6, albedo: 0.63, parent: 'jupiter' }, europa: { km: 1560.8, albedo: 0.67, parent: 'jupiter' }, ganymede: { km: 2631.2, albedo: 0.43, parent: 'jupiter' }, callisto: { km: 2410.3, albedo: 0.17, parent: 'jupiter' },
  titan: { km: 2574.7, albedo: 0.22, parent: 'saturn' }, enceladus: { km: 252.1, albedo: 1.38, parent: 'saturn' }, mimas: { km: 198.2, albedo: 0.96, parent: 'saturn' }, tethys: { km: 531.1, albedo: 1.23, parent: 'saturn' }, dione: { km: 561.4, albedo: 1, parent: 'saturn' }, rhea: { km: 763.8, albedo: 0.95, parent: 'saturn' },
  charon: { km: 606, albedo: 0.37, parent: 'pluto' },
}
/** Lo que se busca en el cielo de cada mundo, además del Sol. */
const TARGETS: Record<string, readonly string[]> = {
  earth: ['moon', 'venus', 'jupiter', 'mars', 'saturn', 'mercury'], moon: ['earth', 'venus', 'jupiter', 'mars', 'saturn'], mercury: ['venus', 'earth', 'jupiter', 'mars'], venus: ['earth', 'mercury', 'jupiter'],
  mars: ['phobos', 'deimos', 'earth', 'venus', 'jupiter', 'saturn'], io: ['jupiter', 'europa', 'ganymede', 'callisto', 'saturn'], europa: ['jupiter', 'io', 'ganymede', 'callisto', 'saturn'],
  titan: ['saturn', 'rhea', 'dione', 'tethys', 'jupiter'], enceladus: ['saturn', 'titan', 'rhea', 'dione', 'tethys', 'mimas', 'jupiter'], pluto: ['charon', 'jupiter', 'saturn'],
}

/** Luna: polo y meridiano con sus dos términos mayores (IAU, Archinal 2018). Error por debajo de medio grado. */
function moonModel(jd: number): RotationModel {
  const d = jd - J2000, e = (125.045 - 0.0529921 * d) * DEG
  return { ra: 269.9949 - 3.8787 * Math.sin(e), dec: 66.5392 + 1.5419 * Math.cos(e), w0: 38.3213 + 3.561 * Math.sin(e), w1: 13.17635815 }
}

export interface Axes { /** Polo norte y meridiano de origen: eclíptica J2000. */ pole: Vec3; prime: Vec3; east: Vec3 }
/** Ejes del cuerpo. Las lunas siempre muestran la misma cara, sin su balanceo. */
export function bodyAxes(id: string, jd: number): Axes {
  const m = id === 'moon' ? moonModel(jd) : ROTATION[id]
  if (m) {
    const { pole, node } = poleFrame(m), side = cross(pole, node), w = meridianAngle(m, jd), c = Math.cos(w), s = Math.sin(w)
    const prime = [0, 1, 2].map((k) => node[k]! * c + side[k]! * s) as unknown as Vec3
    return { pole, prime, east: cross(pole, prime) }
  }
  const r = relativePosition(id, jd), parent = SEEN[id]?.parent
  if (!r || !parent) throw new Error(`Sin modelo de rotación: ${id}`)
  const next = relativePosition(id, jd + orbitalPeriod(id) * 0.05)!, prime = unit([-r[0], -r[1], -r[2]])
  let pole = unit(cross(r, next))
  if (dot(pole, poleFrame(ROTATION[parent]!).pole) < 0) pole = [-pole[0], -pole[1], -pole[2]]
  return { pole, prime, east: cross(pole, prime) }
}

/** Posición respecto al Sol, en UA. */
export function heliocentric(id: string, jd: number): Vec3 {
  const p = relativePosition(id, jd) ?? [0, 0, 0], parent = SEEN[id]?.parent
  if (!parent) return p
  const q = relativePosition(parent, jd)!
  return [p[0] + q[0], p[1] + q[1], p[2] + q[2]]
}

/** Astro en el cielo. Direcciones locales: x este, y cenit, z sur. */
export interface InSky {
  id: string
  dir: Vec3
  alt: number
  az: number
  /** Radio aparente, en radianes. */
  size: number
  km: number
  /** Parte iluminada, de 0 a 1. */
  lit: number
  sun: Vec3
  north: Vec3
  prime: Vec3
}
export interface GroundSky {
  jd: number
  sun: InSky
  bodies: InSky[]
  /** Distancia al Sol en UA. */
  au: number
  /** Parte del Sol tapada por otro astro. */
  hidden: number
  by: string | null
  /** Luz que mandan los planetas y lunas sobre el horizonte, respecto a la del Sol, y de dónde viene la mayor. */
  shine: number
  shineDir: Vec3
  /** De ecuatoriales J2000 a locales, por filas. */
  m: [Vec3, Vec3, Vec3]
}

export const toAlt = (d: Vec3): { alt: number; az: number } => ({ alt: Math.asin(Math.max(-1, Math.min(1, d[1]))) / DEG, az: (Math.atan2(d[0], -d[2]) / DEG + 360) % 360 })

/** Base local en un punto: este, cenit y sur. */
function localFrame(id: string, lon: number, lat: number, jd: number): [Vec3, Vec3, Vec3] {
  const a = bodyAxes(id, jd), L = lon * DEG, B = lat * DEG, cl = Math.cos(L), sl = Math.sin(L), cb = Math.cos(B), sb = Math.sin(B)
  const mix = (x: number, y: number, z: number): Vec3 => [0, 1, 2].map((k) => x * a.prime[k]! + y * a.east[k]! + z * a.pole[k]!) as unknown as Vec3
  return [mix(-sl, cl, 0), mix(cb * cl, cb * sl, sb), mix(sb * cl, sb * sl, -cb)]
}

const covered = (r: number, s: number, d: number): number => {
  if (d >= r + s) return 0
  if (d <= Math.abs(r - s)) return s >= r ? 1 : (s / r) ** 2
  const a = (d * d + r * r - s * s) / (2 * d * r), b = (d * d + s * s - r * r) / (2 * d * s)
  return (r * r * Math.acos(a) + s * s * Math.acos(b) - 0.5 * Math.sqrt((-d + r + s) * (d + r - s) * (d - r + s) * (d + r + s))) / (Math.PI * r * r)
}

export function groundSky(id: string, lon: number, lat: number, jd: number, radiusKm: number): GroundSky {
  const f = localFrame(id, lon, lat, jd), loc = (v: Vec3): Vec3 => [dot(v, f[0]), dot(v, f[1]), dot(v, f[2])], up = f[1], k = radiusKm / AU_KM
  const c = heliocentric(id, jd), here: Vec3 = [c[0] + up[0] * k, c[1] + up[1] * k, c[2] + up[2] * k]
  const seen = (x: string, at: Vec3, km: number): InSky => {
    const v = sub(at, here), d = Math.hypot(...v), dir = loc(unit(v)), toSun = unit([-at[0], -at[1], -at[2]]), ax = x === 'sun' ? null : bodyAxes(x, jd)
    return { id: x, dir, ...toAlt(dir), size: Math.asin(Math.min(1, km / AU_KM / d)), km: d * AU_KM, lit: x === 'sun' ? 1 : (1 - dot(toSun, unit(v))) / 2, sun: loc(toSun), north: ax ? loc(ax.pole) : [0, 1, 0], prime: ax ? loc(ax.prime) : [1, 0, 0] }
  }
  const sun = seen('sun', [0, 0, 0], SUN_KM), bodies = (TARGETS[id] ?? []).map((x) => seen(x, heliocentric(x, jd), SEEN[x]!.km))
  let hidden = 0, by: string | null = null, shine = 0, best = 0, shineDir: Vec3 = [0, 1, 0]
  for (const b of bodies) {
    const o = b.km < sun.km ? covered(sun.size, b.size, Math.acos(Math.max(-1, Math.min(1, dot(b.dir, sun.dir))))) : 0
    if (o > hidden) { hidden = o; by = b.id }
    // Luz reflejada: el albedo geométrico por el tamaño aparente, con la caída de una esfera mate.
    const e = SEEN[b.id]!.albedo * b.size * b.size * b.lit ** 1.5 * Math.max(0, Math.min(1, b.dir[1] * 6 + 0.5))
    shine += e
    if (e > best) { best = e; shineDir = b.dir }
  }
  const eq = (v: Vec3): Vec3 => loc(v), x = eq(equatorialToEcliptic([1, 0, 0])), y = eq(equatorialToEcliptic([0, 1, 0])), z = eq(equatorialToEcliptic([0, 0, 1]))
  return { jd, sun, bodies, au: Math.hypot(...c), hidden, by, shine, shineDir, m: [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]] }
}

/** Altura del Sol en grados, sin lo demás. */
export function sunAltitude(id: string, lon: number, lat: number, jd: number): number {
  const c = unit(heliocentric(id, jd)), up = localFrame(id, lon, lat, jd)[1]
  return Math.asin(Math.max(-1, Math.min(1, -dot(c, up)))) / DEG
}
/** Duración del día solar, en días terrestres. */
export function dayLength(id: string, jd: number): number {
  const parent = SEEN[id]?.parent
  if (!parent) return solarDay(id, jd)
  // Una luna sincrónica da un giro por órbita; el planeta avanza mientras tanto.
  const p = orbitalPeriod(id), year = orbitalPeriod(parent)
  return 1 / Math.abs(1 / p - 1 / year)
}

export type Moment = 'sunrise' | 'noon' | 'sunset' | 'midnight'
/** Próximo momento del día en un lugar. Nulo si allí no ocurre, como el amanecer en la noche polar. */
export function nextMoment(id: string, lon: number, lat: number, jd: number, what: Moment): number | null {
  const day = dayLength(id, jd), n = 72, step = day / n, f = (t: number): number => sunAltitude(id, lon, lat, t)
  if (what === 'noon' || what === 'midnight') {
    const s = what === 'noon' ? 1 : -1
    let best = jd + step, top = -Infinity
    for (let i = 1; i <= n; i++) { const t = jd + i * step, v = s * f(t); if (v > top) { top = v; best = t } }
    let a = best - step, b = best + step
    for (let i = 0; i < 24; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (s * f(p) < s * f(q)) a = p; else b = q }
    return (a + b) / 2
  }
  const s = what === 'sunrise' ? 1 : -1
  let a = jd + step * 0.02, fa = s * f(a)
  for (let i = 1; i <= n + 3; i++) {
    const b = jd + i * step, fb = s * f(b)
    if (fa < 0 && fb >= 0) { let lo = a, hi = b; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; if (s * f(m) < 0) lo = m; else hi = m } return hi }
    a = b; fa = fb
  }
  return null
}

/** Distancia al horizonte en km para unos ojos a `h` metros. */
export const horizonKm = (radiusKm: number, h: number): number => Math.sqrt(2 * radiusKm * (h / 1000) + (h / 1000) ** 2)
/** Salto con el impulso de unos 40 cm en la Tierra: altura en metros y segundos en el aire. */
export const JUMP_SPEED = 2.8
export const jump = (g: number): { height: number; time: number } => ({ height: JUMP_SPEED ** 2 / (2 * g), time: (2 * JUMP_SPEED) / g })
