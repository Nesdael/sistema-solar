/**
 * Estrellas y planetas de otros sistemas: catálogo de NASA Exoplanet Archive, filtros y la forma de cada
 * sistema en cada instante. El catálogo se descarga la primera vez que hace falta.
 */
import { Vector3 } from 'three'
import { AU_KM, type Vec3 } from '@/astronomy/constants'
import { equatorialDir, PC_AU } from '@/astronomy/cosmos'
import { solveKepler } from '@/astronomy/kepler'
import { axisOf, EARTH_KM, equilibrium, habitableZone, likelyLocked, luminosityOf, radiusFromMass, radiusOf, starClass, SUN_KM, temperatureOfType, worldKind, type StarClass, type WorldKind } from '@/astronomy/starPhysics'
import { deepPlace, registerPlaces, type DeepPlace } from '@/data/cosmos'
import { EXO_COMPANIONS, EXO_NOTES, ROGUE, type Look, type WorldTag } from '@/data/exoplanets'
import { HOST_OF, PROFILES, type Companion } from '@/data/stars'
import { clock } from './clock'
import { SCENE_TO_GAL } from './deep'
import { norm } from './geo'
import { fetchWithRetry } from './textures'

type N = number | null
/** De dónde sale la masa: 1 medida, 2 mínima, 3 deducida del radio, 4 límite superior. */
export type MassKind = 0 | 1 | 2 | 3 | 4
type RawPlanet = [name: string, method: number, year: N, radius: N, mass: N, massKind: MassKind, eqt: N, period: N, a: N, e: N, insol: N, flags: number]
type RawHost = [name: string, ra: number, dec: number, pc: number, temp: N, radius: N, mass: N, lum: N, age: N, spectral: string | null, mag: N, stars: number, planets: RawPlanet[]]
export interface RawExo { date: string; methods: string[]; hosts: RawHost[] }

export interface ExoPlanet {
  id: string
  name: string
  host: string
  pc: number
  method: string
  year: N
  /** Radios y masas terrestres. `null` si no se ha medido. */
  radius: N
  mass: N
  massKind: MassKind
  radiusLimit: boolean
  disputed: boolean
  circumbinary: boolean
  /** Kelvin; la que da el catálogo o, si falta, la de equilibrio. */
  temp: N
  tempGuess: boolean
  period: N
  a: N
  e: number
  insol: N
  /** Tamaño con el que se dibuja y se clasifica, medido o deducido de la masa. */
  size: number
  sizeGuess: boolean
  kind: WorldKind
  tags: readonly WorldTag[]
  /** Dentro de los límites conservadores de la zona habitable. Nulo si no se puede saber. */
  habitable: boolean | null
}
export interface ExoHost { id: string; name: string; pc: number; pos: Vec3; temp: N; radius: N; mass: N; lum: N; age: N; spectral: string | null; mag: N; stars: number; planets: ExoPlanet[] }
export interface Exo { date: string; hosts: Map<string, ExoHost>; planets: ExoPlanet[]; byId: Map<string, ExoPlanet> }

export const exoSlug = (s: string): string => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const NAMED = new Map(Object.entries(HOST_OF).map(([id, host]) => [host, id]))
/** Identificador del lugar de una estrella del catálogo: el de siempre si ya tiene nombre propio. */
export const hostPlace = (name: string): string => NAMED.get(name) ?? `exo-${exoSlug(name)}`

export function parseExo(raw: RawExo): Exo {
  const hosts = new Map<string, ExoHost>(), planets: ExoPlanet[] = []
  for (const [name, ra, dec, pc, temp, radius, mass, logL, age, spectral, mag, stars, list] of raw.hosts) {
    const d = equatorialDir(ra, dec), T = temp ?? temperatureOfType(spectral), lum = logL !== null ? 10 ** logL : radius !== null && T !== null ? radius ** 2 * (T / 5772) ** 4 : null
    const zone = lum !== null && T !== null ? habitableZone(lum, T) : null
    const host: ExoHost = { id: hostPlace(name), name, pc, pos: [d[0] * pc, d[1] * pc, d[2] * pc], temp: T, radius, mass, lum, age, spectral, mag, stars, planets: [] }
    for (const [p, method, year, r, m, massKind, eqt, period, axis, e, insol, flags] of list) {
      const full = p.startsWith('~') ? name + p.slice(1) : p, note = EXO_NOTES[full]
      const a = axis ?? (period !== null && mass ? axisOf(period, mass) : null), t = eqt ?? (lum !== null && a ? Math.round(equilibrium(lum, a)) : null)
      const size = r ?? (m !== null ? radiusFromMass(m) : 1), circumbinary = (flags & 1) > 0
      const tags: WorldTag[] = [...(note?.tag ? [note.tag] : circumbinary ? ['circumbinary' as const] : []), ...(a !== null && mass && likelyLocked(a, mass) && !circumbinary ? ['locked' as const] : [])]
      host.planets.push({ id: `exo-${exoSlug(full)}`, name: full, host: name, pc, method: raw.methods[method]!, year, radius: r, mass: m, massKind, radiusLimit: (flags & 4) > 0, disputed: (flags & 2) > 0, circumbinary, temp: t, tempGuess: eqt === null, period, a, e: Math.min(0.97, e ?? 0), insol, size, sizeGuess: r === null, kind: worldKind(size, t), tags, habitable: zone && a !== null ? a >= zone[0] && a <= zone[1] : null })
    }
    hosts.set(name, host)
    planets.push(...host.planets)
  }
  const rogue: ExoPlanet = { id: `exo-${exoSlug(ROGUE.name)}`, name: ROGUE.name, host: '', pc: ROGUE.pc, method: 'Imaging', year: ROGUE.year, radius: ROGUE.radius, mass: ROGUE.mass, massKind: 3, radiusLimit: false, disputed: false, circumbinary: false, temp: ROGUE.temp, tempGuess: false, period: null, a: null, e: 0, insol: null, size: ROGUE.radius, sizeGuess: false, kind: 'giant', tags: ['rogue'], habitable: null }
  planets.push(rogue)
  return { date: raw.date, hosts, planets, byId: new Map(planets.map((p) => [p.id, p])) }
}

export interface ExoFilter { text: string; /** Años luz. */ far: number; kind: WorldKind | 'all' | WorldTag; size: 'all' | 'small' | 'medium' | 'large'; temp: 'all' | 'cold' | 'mild' | 'hot' | 'extreme'; star: 'all' | 'red' | 'orange' | 'sun' | 'hot'; from: number; habitable: boolean; sort: 'near' | 'size' | 'temp' | 'year' }
export const NO_FILTER: ExoFilter = { text: '', far: 0, kind: 'all', size: 'all', temp: 'all', star: 'all', from: 0, habitable: false, sort: 'near' }
const within = (v: N, [lo, hi]: readonly [number, number]): boolean => v !== null && v >= lo && v < hi
const SIZES = { small: [0, 1.25], medium: [1.25, 6], large: [6, 1e9] } as const, TEMPS = { cold: [0, 190], mild: [190, 320], hot: [320, 1000], extreme: [1000, 1e9] } as const, STARS = { red: [0, 4000], orange: [4000, 5300], sun: [5300, 6100], hot: [6100, 1e9] } as const
export function filterExo(d: Exo, f: ExoFilter): ExoPlanet[] {
  const tight = norm(f.text).replace(/\s+/g, ''), words = norm(f.text.trim()).split(/\s+/).filter(Boolean)
  const out = d.planets.filter((p) => {
    if (f.habitable && !p.habitable) return false
    if (f.far && p.pc / 0.306601 > f.far) return false
    if (f.from && !(p.year !== null && p.year >= f.from)) return false
    if (f.kind !== 'all' && p.kind !== f.kind && !(p.tags as string[]).includes(f.kind)) return false
    if (f.size !== 'all' && !within(p.size, SIZES[f.size])) return false
    if (f.temp !== 'all' && !within(p.temp, TEMPS[f.temp])) return false
    if (f.star !== 'all' && !within(d.hosts.get(p.host)?.temp ?? null, STARS[f.star])) return false
    const name = norm(p.name)
    return words.every((w) => name.includes(w)) || name.replace(/ /g, '').includes(tight)
  })
  const key = { near: (p: ExoPlanet) => p.pc, size: (p: ExoPlanet) => -p.size, temp: (p: ExoPlanet) => -(p.temp ?? 0), year: (p: ExoPlanet) => -(p.year ?? 0) }[f.sort]
  // Buscando por nombre, primero el que coincide entero: «Kepler-16 b» antes que «Kepler-1651 b».
  const fit = (p: ExoPlanet): number => { if (!tight) return 0; const x = norm(p.name), parts = x.split(' '); return x.replace(/ /g, '') === tight ? 0 : words.every((w) => parts.includes(w)) ? 1 : x.startsWith(words[0]!) ? 2 : 3 }
  return out.sort((a, b) => fit(a) - fit(b) || key(a) - key(b))
}

/* ---------- Carga ---------- */
let loading: Promise<Exo> | null = null, ready: Exo | null = null
export const exoNow = (): Exo | null => ready
export function loadExo(): Promise<Exo> {
  loading ??= fetchWithRetry(`${import.meta.env.BASE_URL}data/exoplanets.json`).then((file) => file.text()).then((text) => {
    ready = parseExo(JSON.parse(text) as RawExo)
    registerPlaces([...ready.hosts.values()].filter((h) => !NAMED.has(h.name)).map((h): DeepPlace => ({ id: h.id, kind: 'star', name: [h.name, h.name], also: [], pos: h.pos, radius: 0.6, spectral: h.spectral ?? undefined, mag: h.mag ?? undefined, host: h.name })))
    registerPlaces(ready.planets.map((p): DeepPlace => ({ id: p.id, kind: 'planet', name: [p.name, p.name], also: [], radius: (p.size * EARTH_KM) / AU_KM / PC_AU, host: p.host, planet: p.id, get pos() { return planetPos(p) } })))
    return ready
  }).catch((e: unknown) => { loading = null; throw e })
  return loading
}

/* ---------- Estrellas ---------- */
export interface StarBody { cls: StarClass; temp: number; /** Radios solares. */ radius: number; mass: N; lum: N; /** Las cifras se han deducido del brillo y del tipo. */ guess: boolean; companions: readonly Companion[]; disc: boolean }
const bodies = new Map<string, StarBody>()
/** Cómo es una estrella: con sus medidas si las hay y, si no, a partir de su brillo y su tipo espectral. */
export function starBody(p: DeepPlace): StarBody {
  const done = bodies.get(p.id)
  if (done) return done
  const f = PROFILES[p.id], hostName = p.host ?? HOST_OF[p.id], h = hostName ? ready?.hosts.get(hostName) : undefined
  let b: StarBody
  if (f) b = { cls: f.cls, temp: f.temp[0], radius: f.radius?.[0] ?? 1, mass: f.mass?.[0] ?? null, lum: f.lum?.[0] ?? null, guess: false, companions: f.companions ?? [], disc: f.disc ?? false }
  else {
    const T = h?.temp ?? temperatureOfType(p.spectral) ?? (h?.mass ? 5772 * h.mass ** 0.5 : 5500), L = h?.lum ?? (p.abs !== undefined ? luminosityOf(p.abs, T) : null)
    const R = h?.radius ?? (L !== null ? radiusOf(L, T) : (h?.mass ?? 1) ** 0.8)
    b = { cls: starClass(p.spectral, T, R), temp: T, radius: R, mass: h?.mass ?? null, lum: L, guess: !h?.radius, companions: (hostName && EXO_COMPANIONS[hostName]) || [], disc: false }
  }
  // Hasta que no llega el catálogo no se sabe todo.
  if (!hostName || ready) bodies.set(p.id, b)
  return b
}

/* ---------- Sistemas ---------- */
export interface System { place: DeepPlace; star: StarBody; planets: ExoPlanet[]; /** Fracción de la separación a la que está el centro común, si los planetas giran alrededor de dos estrellas. */ bary: number; zone: [number, number] | null; /** Radio del sistema, en UA. */ reach: number }
const hash = (s: string): number => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296 }
/** Punto de una órbita en el plano X–Z de la escena, en UA. La fase y la orientación no se conocen: se reparten al azar, siempre igual. */
export function orbitPoint(id: string, a: number, e: number, period: number, jd: number): Vec3 {
  const M = 2 * Math.PI * ((((jd - 2451545) / period) % 1) + hash(id)), E = solveKepler(Math.atan2(Math.sin(M), Math.cos(M)), e), w = 2 * Math.PI * hash(`${id}w`)
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E)
  return [x * Math.cos(w) - y * Math.sin(w), 0, -(x * Math.sin(w) + y * Math.cos(w))]
}
/** Contorno de la misma órbita. */
export function orbitLine(id: string, a: number, e: number, n = 256): Float32Array {
  const w = 2 * Math.PI * hash(`${id}w`), out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const E = (i / n) * 2 * Math.PI, x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E)
    out.set([x * Math.cos(w) - y * Math.sin(w), 0, -(x * Math.sin(w) + y * Math.cos(w))], i * 3)
  }
  return out
}
/** Semieje con el que se dibuja un planeta; si no se conoce, uno cualquiera, a 5 UA. */
export const drawnAxis = (p: ExoPlanet): number => p.a ?? 5
const periodOf = (p: ExoPlanet): number => p.period ?? 365.25 * drawnAxis(p) ** 1.5

const systems = new Map<string, System>()
/** Sistema al que pertenece un lugar: el de la estrella o el de la anfitriona del planeta. */
export function systemOf(id: string | null | undefined): System | null {
  const p = id ? deepPlace(id) : undefined
  if (!p || (p.kind !== 'star' && p.kind !== 'planet')) return null
  if (p.kind === 'planet' && !p.host) {
    // Errante: un sistema sin estrella.
    const only = ready!.byId.get(p.id)!
    return { place: p, star: { cls: 'brown', temp: 0, radius: 0, mass: null, lum: null, guess: false, companions: [], disc: false }, planets: [only], bary: 0, zone: null, reach: 0 }
  }
  const place = p.kind === 'planet' ? deepPlace(hostPlace(p.host!))! : p, key = place.id, old = systems.get(key)
  if (old) return old
  const star = starBody(place), hostName = place.host ?? HOST_OF[place.id], planets = (hostName && ready?.hosts.get(hostName)?.planets) || []
  const c = star.companions[0], bary = c && planets.some((x) => x.circumbinary) ? c.mass / (c.mass + (star.mass ?? 1)) : 0
  const s: System = { place, star, planets, bary, zone: star.lum !== null ? habitableZone(star.lum, star.temp) : null, reach: Math.max(star.radius * 0.03, ...planets.map((x) => drawnAxis(x) * (1 + x.e)), ...star.companions.filter((x) => x.a < 200).map((x) => x.a * (1 + x.e)), star.disc ? 110 : 0) }
  if (!hostName || ready) systems.set(key, s)
  return s
}
export const companionAt = (s: System, c: Companion): Vec3 => orbitPoint(`${s.place.id}${c.id}`, c.a, c.e, c.period, clock.jd)
/** Centro alrededor del que giran los planetas, respecto a la estrella principal. */
export function centreAt(s: System): Vec3 {
  if (!s.bary) return [0, 0, 0]
  const c = companionAt(s, s.star.companions[0]!)
  return [c[0] * s.bary, c[1] * s.bary, c[2] * s.bary]
}
export function planetAt(s: System, p: ExoPlanet): Vec3 {
  if (!p.host) return [0, 0, 0]
  const o = centreAt(s), v = orbitPoint(p.id, drawnAxis(p), p.e, periodOf(p), clock.jd)
  return [o[0] + v[0], o[1] + v[1], o[2] + v[2]]
}
const tmp = new Vector3()
/** Dónde está ahora un planeta, en pársecs desde el Sol. */
function planetPos(p: ExoPlanet): Vec3 {
  if (!p.host) { const d = equatorialDir(ROGUE.ra, ROGUE.dec); return [d[0] * p.pc, d[1] * p.pc, d[2] * p.pc] }
  const s = systemOf(p.id)!, v = tmp.set(...planetAt(s, p)).applyMatrix3(SCENE_TO_GAL), o = s.place.pos
  return [o[0] + v.x / PC_AU, o[1] + v.y / PC_AU, o[2] + v.z / PC_AU]
}
export const planetAU = (p: ExoPlanet): number => (p.size * EARTH_KM) / AU_KM
export const starAU = (radius: number): number => (radius * SUN_KM) / AU_KM

const LOOKS: Record<WorldKind, Look> = { rocky: 'rocky', superearth: 'rocky', neptune: 'neptune', giant: 'giant', hot: 'hot', lava: 'lava', frozen: 'frozen' }
const mixAt = (id: string, list: readonly (readonly [string, string])[]): readonly [string, string] => list[Math.floor(hash(id) * list.length)]!
/** Aspecto inventado, pero coherente con lo que se sabe: tamaño, temperatura y, si lo hay, color medido. */
export function lookOf(p: ExoPlanet): { look: Look; colors: readonly [string, string]; seed: number } {
  const note = EXO_NOTES[p.name], look = note?.look ?? LOOKS[p.kind], T = p.temp ?? 250
  const colors = note?.colors ?? (
    look === 'ocean' ? ['#0c2f52', '#2f6f8f']
    : look === 'lava' ? ['#1c1412', '#4a2a1e']
    : look === 'frozen' ? mixAt(p.id, [['#8fa6b5', '#dfe9ee'], ['#9c9a94', '#e6e2d8'], ['#7f97ad', '#cfdde6']])
    : look === 'neptune' ? (T < 350 ? mixAt(p.id, [['#4f83a8', '#9cc4d2'], ['#5a86b8', '#a9c3da']]) : mixAt(p.id, [['#6f7488', '#a5a3a8'], ['#7d7a80', '#b9ab9c']]))
    // Gigantes según las clases teóricas de Sudarsky: amoníaco, agua, sin nubes, metales y silicatos.
    : look === 'giant' ? (T < 150 ? ['#a98763', '#dcc7a2'] : T < 300 ? ['#b9bfc4', '#eceae4'] : T < 800 ? ['#2f4f86', '#6f93bd'] : ['#3a3f4c', '#6b6f78'])
    : look === 'hot' ? (T < 1500 ? ['#2b2a33', '#5a5058'] : ['#3a211a', '#7c4a32'])
    : T > 500 ? ['#4b403a', '#8a786a'] : mixAt(p.id, [['#5d4a3c', '#a58a6b'], ['#54504b', '#978e80'], ['#6b4433', '#b58460']]))
  return { look, colors: colors as readonly [string, string], seed: hash(p.id) * 40 }
}
