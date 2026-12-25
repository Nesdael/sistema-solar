/** El cielo visto desde un punto de la Tierra: orientación, astros, brillo y proyección. Cálculo puro. */
import * as A from 'astronomy-engine'
import { BODY, PLANETS, type PlanetName, type Spot } from './almanac'
import { DEG, J2000, type Vec3 } from './constants'

export type SkyBody = PlanetName | 'sun' | 'moon'
export const SKY_BODIES: readonly SkyBody[] = ['sun', 'moon', ...PLANETS]
const KM: Record<SkyBody, number> = { sun: 695700, moon: 1737.4, mercury: 2439.7, venus: 6051.8, mars: 3389.5, jupiter: 69911, saturn: 58232, uranus: 25362, neptune: 24622 }
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: Vec3): Vec3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n] }
const vec = (v: A.Vector): Vec3 => [v.x, v.y, v.z]
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const radec = (ra: number, dec: number): Vec3 => [Math.cos(dec * DEG) * Math.cos(ra * DEG), Math.cos(dec * DEG) * Math.sin(ra * DEG), Math.sin(dec * DEG)]
export const toRadec = (d: Vec3): { ra: number; dec: number } => ({ ra: ((Math.atan2(d[1], d[0]) / DEG) + 360) % 360, dec: Math.asin(Math.max(-1, Math.min(1, d[2]))) / DEG })
/** Dirección en el horizonte: X al este, Y al norte, Z arriba. */
export const altaz = (az: number, alt: number): Vec3 => [Math.sin(az * DEG) * Math.cos(alt * DEG), Math.cos(az * DEG) * Math.cos(alt * DEG), Math.sin(alt * DEG)]
export const toAltaz = (d: Vec3): { az: number; alt: number } => ({ az: ((Math.atan2(d[0], d[1]) / DEG) + 360) % 360, alt: Math.asin(Math.max(-1, Math.min(1, d[2]))) / DEG })

/** Matriz por filas de ecuatoriales J2000 a horizonte, sin refracción. */
export type M3 = readonly [Vec3, Vec3, Vec3]
export const mul = (m: M3, v: Vec3): Vec3 => [dot(m[0], v), dot(m[1], v), dot(m[2], v)]
export const back = (m: M3, v: Vec3): Vec3 => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]]
export function horizon(p: Spot, jd: number): M3 {
  const t = new A.AstroTime(jd - J2000), r = A.Rotation_EQJ_HOR(t, new A.Observer(p.lat, p.lon, 0))
  const x = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(([a, b, c]) => A.RotateVector(r, new A.Vector(a!, b!, c!, t)))
  // La biblioteca da norte, oeste y cenit.
  return [[-x[0]!.y, -x[1]!.y, -x[2]!.y], [x[0]!.x, x[1]!.x, x[2]!.x], [x[0]!.z, x[1]!.z, x[2]!.z]]
}
/** La atmósfera levanta los astros: grados que sube uno que está a esa altura real (Sæmundsson 1986). */
export const refraction = (alt: number): number => (alt < -2 ? 0 : (1.02 / Math.tan((alt + 10.3 / (alt + 5.11)) * DEG) / 60) * Math.min(1, (alt + 2) / 1))
export function lift(d: Vec3): Vec3 {
  const { az, alt } = toAltaz(d)
  return altaz(az, alt + refraction(alt))
}

export interface Seen {
  id: SkyBody
  /** Dirección desde el lugar, en J2000. */
  dir: Vec3
  alt: number
  az: number
  /** Radio aparente en radianes y distancia en km. */
  size: number
  km: number
  mag: number
  /** Parte iluminada. */
  lit: number
  /** Eje norte, dirección del meridiano cero y del Sol desde el astro, en J2000. */
  north: Vec3
  prime: Vec3
  sun: Vec3
}
export interface Sky {
  jd: number
  m: M3
  bodies: Seen[]
  /** Lunas de Galileo: dirección en J2000. */
  moons: Vec3[]
  /** Centro de la sombra de la Tierra a la distancia de la Luna, en J2000, y radios de sombra y penumbra en radianes. */
  shadow: { dir: Vec3; umbra: number; penumbra: number }
  /** Parte del Sol que tapa la Luna. */
  eclipse: number
}
export function skyAt(p: Spot, jd: number): Sky {
  const t = new A.AstroTime(jd - J2000), o = new A.Observer(p.lat, p.lon, 0), m = horizon(p, jd), here = vec(A.ObserverVector(t, o, false)), AU = 149597870.7
  const bodies = SKY_BODIES.map((id): Seen => {
    const geo = vec(A.GeoVector(BODY[id], t, true)), v = sub(geo, here), dist = Math.hypot(...v), dir = unit(v), h = toAltaz(lift(mul(m, dir)))
    const axis = A.RotationAxis(BODY[id], t), north = vec(axis.north), node: Vec3 = unit([-north[1], north[0], 0]), side = cross(north, node), w = axis.spin * DEG
    const helio = id === 'sun' ? [0, 0, 1] as Vec3 : vec(A.HelioVector(BODY[id], t)), light = id === 'sun' ? null : A.Illumination(BODY[id], t)
    return {
      id, dir, ...h, size: Math.asin(KM[id] / AU / dist), km: dist * AU, mag: light?.mag ?? -26.74, lit: light?.phase_fraction ?? 1, north,
      prime: [0, 1, 2].map((i) => node[i]! * Math.cos(w) + side[i]! * Math.sin(w)) as unknown as Vec3, sun: unit([-helio[0], -helio[1], -helio[2]]),
    }
  })
  const jup = sub(vec(A.GeoVector(A.Body.Jupiter, t, true)), here), j = A.JupiterMoons(t)
  const moons = [j.io, j.europa, j.ganymede, j.callisto].map((s) => unit([jup[0] + s.x, jup[1] + s.y, jup[2] + s.z]))
  const sun = bodies[0]!, moon = bodies[1]!, gm = Math.hypot(...vec(A.GeoVector(A.Body.Moon, t, true))), gs = unit(vec(A.GeoVector(A.Body.Sun, t, true)))
  const at = sub([-gs[0] * gm, -gs[1] * gm, -gs[2] * gm], here), par = 6378.137 / AU / gm, near = Math.hypot(...at)
  // La sombra se agranda un 2 % por la atmósfera de la Tierra (Danjon).
  const umbra = ((1.02 * par - 0.2666 * DEG + 0.0024 * DEG) * gm) / near, penumbra = ((1.02 * par + 0.2666 * DEG + 0.0024 * DEG) * gm) / near
  return { jd, m, bodies, moons, shadow: { dir: unit(at), umbra, penumbra }, eclipse: overlap(sun.size, moon.size, Math.acos(Math.min(1, dot(sun.dir, moon.dir)))) }
}
/** Parte de un disco de radio `r` tapada por otro de radio `s` a distancia `d`. */
export function overlap(r: number, s: number, d: number): number {
  if (d >= r + s) return 0
  if (d <= Math.abs(r - s)) return s >= r ? 1 : (s / r) ** 2
  const a = (d * d + r * r - s * s) / (2 * d * r), b = (d * d + s * s - r * r) / (2 * d * s)
  return (r * r * Math.acos(a) + s * s * Math.acos(b) - 0.5 * Math.sqrt((-d + r + s) * (d + r - s) * (d - r + s) * (d + r + s))) / (Math.PI * r * r)
}

/** Magnitud más débil visible a simple vista con cada nivel de la escala de Bortle (2001), de cielo perfecto a centro de ciudad. */
const BORTLE = [7.8, 7.3, 6.8, 6.3, 5.8, 5.3, 4.8, 4.3, 4]
const DUSK: readonly [number, number][] = [[-18, 9], [-15, 6.6], [-12, 5.2], [-9, 3.4], [-6, 1], [-3, -1.5], [0, -3.4], [10, -4.2]]
/** Magnitud límite a simple vista según la contaminación lumínica, el Sol y la Luna. Orientativa. */
export function faintest(bortle: number, sunAlt: number, moonAlt: number, moonLit: number, eclipse = 0): number {
  // En la totalidad el cielo queda como en el crepúsculo.
  const h = eclipse > 0.97 ? sunAlt + (Math.min(sunAlt, -5) - sunAlt) * ((eclipse - 0.97) / 0.03) ** 4 : sunAlt
  let dusk = h >= 10 ? -4.2 : 9
  for (let i = 1; i < DUSK.length; i++) { const [a, x] = DUSK[i - 1]!, [b, y] = DUSK[i]!; if (h >= a && h < b) dusk = x + ((y - x) * (h - a)) / (b - a) }
  const night = BORTLE[Math.max(1, Math.min(9, Math.round(bortle))) - 1]!, moon = 2.6 * moonLit ** 1.5 * Math.max(0, Math.sin(Math.max(0, moonAlt) * DEG)) ** 0.5
  return Math.min(night - moon * ((night - 3) / 4.8), dusk)
}
/** Nivel de Bortle aproximado según los habitantes del lugar. */
export const bortleOf = (pop: number | undefined): number => (pop === undefined ? 4 : pop > 1e6 ? 9 : pop > 2e5 ? 8 : pop > 5e4 ? 7 : pop > 1e4 ? 6 : pop > 2e3 ? 5 : 4)

export interface Look { az: number; alt: number; /** Campo de visión del lado menor de la pantalla, en grados. */ fov: number }
/** Proyección estereográfica: conserva las formas y admite campos muy anchos. */
export interface Lens { f: Vec3; r: Vec3; u: Vec3; k: number; w: number; h: number }
export function lens(v: Look, w: number, h: number): Lens {
  const f = altaz(v.az, v.alt), r: Vec3 = [Math.cos(v.az * DEG), -Math.sin(v.az * DEG), 0]
  return { f, r, u: cross(r, f), k: Math.min(w, h) / 4 / Math.tan((v.fov * DEG) / 4), w, h }
}
/** Píxel de una dirección del horizonte; nulo si queda muy por detrás. */
export function project(l: Lens, d: Vec3): { x: number; y: number } | null {
  const c = 1 + dot(d, l.f)
  return c < 0.35 ? null : { x: l.w / 2 + (2 * dot(d, l.r) * l.k) / c, y: l.h / 2 - (2 * dot(d, l.u) * l.k) / c }
}
export function unproject(l: Lens, x: number, y: number): Vec3 {
  const a = (x - l.w / 2) / l.k, b = (l.h / 2 - y) / l.k, q = 4 + a * a + b * b, c = 4 - a * a - b * b
  return [0, 1, 2].map((i) => (c * l.f[i]! + 4 * a * l.r[i]! + 4 * b * l.u[i]!) / q) as unknown as Vec3
}
/** Constelación oficial en la que cae una dirección, por sus límites de 1930. */
export const constellationAt = (d: Vec3): string => { const { ra, dec } = toRadec(d); return A.Constellation(ra / 15, dec).symbol }
/** Próximas salida, culminación y puesta de un punto fijo o de un astro. */
export function passes(what: SkyBody | Vec3, p: Spot, jd: number): { rise: number | null; top: number; set: number | null; topAlt: number } {
  const o = new A.Observer(p.lat, p.lon, 0), t = new A.AstroTime(jd - J2000)
  let body: A.Body
  if (typeof what === 'string') body = BODY[what]
  else { const { ra, dec } = toRadec(what); A.DefineStar(A.Body.Star1, ra / 15, dec, 1000); body = A.Body.Star1 }
  const at = (dir: number): number | null => { const x = A.SearchRiseSet(body, o, dir, t, 1.1); return x && x.ut + J2000 }
  const top = A.SearchHourAngle(body, o, 0, t)
  return { rise: at(1), set: at(-1), top: top.time.ut + J2000, topAlt: top.hor.altitude }
}
