/**
 * Posición de las naves, a partir de JPL Horizons (scripts/fetch-missions.mjs y fetch-near.mjs) y loops.ts.
 * Lejos de los planetas la posición es respecto al Sol. Junto a uno, respecto a él: así el paso es exacto
 * aunque el planeta de ORBITA esté unos miles de kilómetros desviado. Entre ambas se pasa poco a poco.
 * Las que van a la Luna se miden desde la Tierra y, al acercarse, desde la Luna. Las posadas, desde el suelo.
 */
import { AU_KM, type Vec3 } from './constants'
import nearRaw from './data/near.json'
import raw from './data/probes.json'
import small from './data/small-bodies.json'
import { positionFromElements, propagate, type EpochElements } from './kepler'
import { isLoop, loopPeriod, loopPosition, loopSpan } from './loops'
import { moonGeocentric } from './moon'
import { isPlanetId, planetPosition } from './planets'
import { onSphere, surfaceRel } from './rotation'

type Sample = readonly number[]
interface Leg { planet: string; at: number; samples: readonly Sample[] }
interface Stay { planet: string; at: number; n: number; from: number; date: number }
/** Recorrido por el suelo: día, longitud y latitud. */
interface Track { body: 'mars' | 'moon'; path: readonly Sample[]; /** Despegue, si vuelve. */ until?: number }
interface Probe { end: number; cruise: readonly Sample[]; near: readonly Leg[]; stay?: Stay; moon?: { at: number; n: number; from: number; to: number }; ground?: Track; /** Viaja dentro de otra hasta que llega al suelo. */ with?: string }
const { hubble: _h, iss: _i, ...NEAR } = nearRaw
const utc = (iso: string): number => Date.parse(`${iso}Z`) / 86400000 + 2440587.5
/** El Eagle, en el mar de la Tranquilidad. */
const EAGLE: Track = { body: 'moon', path: [[utc('1969-07-20T20:17:40'), 23.473, 0.6741]], until: utc('1969-07-21T17:54:01') }
const PROBES = { ...raw, ...NEAR, apollo11: { ...NEAR.apollo11, ground: EAGLE } } as unknown as Record<string, Probe>

/** Junto a un planeta: cuál es, posición respecto a él en UA y cuánto manda, de 0 a 1. */
export interface Near { planet: string; rel: Vec3; w: number; stay: boolean; /** Junto a la Luna: posición respecto a ella y cuánto manda. */ moon?: { rel: Vec3; w: number } }
export interface ProbeState { au: Vec3; near: Near | null; /** Posada: dónde y cuánto manda el suelo, de 0 a 1 al bajar. */ ground?: { body: 'mars' | 'moon'; lon: number; lat: number; w: number } }

/** Años en órbita de Galileo, Cassini y Juno, y viajes medidos desde la Tierra y la Luna: se descargan aparte. */
interface Orbit { t: Float64Array; v: Float32Array }
let orbits: Record<string, Orbit> | null = null
let lunar: Record<string, Orbit> = {}
export function useOrbits(far: ArrayBuffer, close: ArrayBuffer): void {
  const read = (buf: ArrayBuffer, s: { at: number; n: number }): Orbit => ({ t: new Float64Array(buf, s.at, s.n), v: new Float32Array(buf, s.at + s.n * 8, s.n * 6) })
  orbits = {}
  lunar = {}
  for (const [id, { stay, moon }] of Object.entries(PROBES)) {
    if (stay) orbits[id] = read(id in NEAR ? close : far, stay)
    if (moon) lunar[id] = read(close, moon)
  }
}
let pending: Promise<void> | null = null
export const orbitsReady = (): boolean => orbits !== null
export function loadOrbits(base: string): Promise<void> {
  const get = async (file: string): Promise<ArrayBuffer> => {
    const r = await fetch(base + file)
    if (!r.ok) throw new Error(`${file}: ${r.status}`)
    return r.arrayBuffer()
  }
  pending ??= Promise.all([get('missions.bin'), get('near.bin')]).then(([a, b]) => useOrbits(a, b)).catch((e: unknown) => { pending = null; throw e })
  return pending
}

/** Las posadas en Marte siguen allí, funcionen o no: hasta donde alcanza el cálculo. */
const FOREVER = 2469807.5
const startsAt = (p: Probe): number => (p.with ? startsAt(PROBES[p.with]!) : (p.cruise[0]?.[0] ?? p.stay!.from))
export const probeLaunch = (id: string): number => (isLoop(id) ? loopSpan(id).from : startsAt(PROBES[id]!))
/** Último día con datos: el final de la misión o el límite del cálculo. */
export const probeEnd = (id: string): number => (isLoop(id) ? Math.min(FOREVER, loopSpan(id).to) : PROBES[id]!.ground && !PROBES[id]!.stay ? FOREVER : PROBES[id]!.end)
/** Con viaje alrededor del Sol: las demás no salen de los alrededores de la Tierra. */
export const hasCruise = (id: string): boolean => !isLoop(id) && (PROBES[id]!.with !== undefined || PROBES[id]!.cruise.length > 0)
/** Llegada al planeta en el que se queda. */
export const probeArrival = (id: string): { planet: string; jd: number } | null => {
  const s = PROBES[id]?.stay, g = PROBES[id]?.ground
  return s ? { planet: s.planet, jd: s.date } : g ? { planet: g.body, jd: g.path[0]![0]! } : null
}
/** Hasta cuándo dura su viaje respecto al Sol. */
export const cruiseEnd = (id: string): number => (PROBES[id]!.with ? PROBES[PROBES[id]!.with!]!.end : probeArrival(id)?.jd ?? PROBES[id]!.end)
/** Días de cada muestra, para dibujar la trayectoria con el detalle justo. */
export function probeNodes(id: string, a: number, b: number): number[] {
  if (isLoop(id)) { const n = Math.ceil(((b - a) / loopPeriod(id)) * 48); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n) }
  const p = PROBES[PROBES[id]!.with ?? id]!, t = [...p.cruise.map((s) => s[0]!), ...p.near.flatMap((n) => n.samples.map((s) => s[0]!)), ...(orbits?.[id]?.t ?? []), ...(lunar[id]?.t ?? [])]
  return [a, ...t.filter((x) => x > a && x < b).sort((x, y) => x - y).filter((x, i, all) => !i || x - all[i - 1]! > 1e-4), b]
}
/** Tramo en el que manda un planeta en esa fecha. */
export interface LegNow { planet: string; from: number; to: number; stay: boolean; /** Posada en el suelo. */ ground?: true }
export function probeLeg(id: string, jd: number): LegNow | null {
  if (isLoop(id)) return { planet: 'earth', ...loopSpan(id), to: probeEnd(id), stay: true }
  const p = PROBES[id]
  if (!p) return null
  if (p.ground && !p.stay) {
    const from = p.with ? p.ground.path[0]![0]! : p.end
    if (jd >= from) return { planet: p.ground.body, from, to: FOREVER, stay: true, ground: true }
    if (p.with) return probeLeg(p.with, Math.min(jd, PROBES[p.with]!.end - 1e-6))
  }
  if (p.stay && jd >= p.stay.from) return { planet: p.stay.planet, from: p.stay.from, to: p.end, stay: true }
  const n = p.near.find((x) => jd >= x.samples[0]![0]! && jd <= x.samples.at(-1)![0]!)
  return n ? { planet: n.planet, from: n.samples[0]![0]!, to: n.samples.at(-1)![0]!, stay: false } : null
}

/** Día en el que empieza y acaba lo que se mide desde la Luna. */
export const moonSpan = (id: string): { from: number; to: number } | null => PROBES[id]?.moon ?? null
/** Posición respecto a la Luna, para dibujar sus vueltas. */
export function moonRel(id: string, jd: number): Vec3 {
  inOrbit(lunar[id]!, jd, b)
  return [b[0]!, b[1]!, b[2]!]
}

/** Dónde está sobre el suelo en una fecha. */
function onTrack(g: Track, jd: number): { lon: number; lat: number } {
  const s = g.path, k = s.findIndex((p) => p[0]! > jd)
  if (k <= 0) { const p = s.at(k < 0 ? -1 : 0)!; return { lon: p[1]!, lat: p[2]! } }
  const p = s[k - 1]!, q = s[k]!, x = (jd - p[0]!) / (q[0]! - p[0]!)
  return { lon: p[1]! + (q[1]! - p[1]!) * x, lat: p[2]! + (q[2]! - p[2]!) * x }
}
const MOON_KM = 1737.4
/** Punto del suelo respecto al centro de su mundo. La Luna enseña siempre la misma cara. */
export function groundRel(body: 'mars' | 'moon', lon: number, lat: number, jd: number): Vec3 {
  if (body === 'mars') return surfaceRel('mars', lon, lat, jd)!
  const m = moonGeocentric(jd), n = moonGeocentric(jd + 0.3), k = Math.hypot(...m)
  const c = [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], L = Math.hypot(...c)
  return onSphere([c[0]! / L, c[1]! / L, c[2]! / L], [-m[0] / k, -m[1] / k, -m[2] / k], (lon * Math.PI) / 180, (lat * Math.PI) / 180, MOON_KM / AU_KM)
}

export function planetAt(id: string, jd: number): Vec3 {
  if (id === 'moon') { const e = planetPosition('earth', jd), m = moonGeocentric(jd); return [e[0] + m[0], e[1] + m[1], e[2] + m[2]] }
  return isPlanetId(id) ? planetPosition(id, jd) : positionFromElements(propagate((small as Record<string, EpochElements>)[id]!, jd))
}

const a = [0, 0, 0, 0, 0, 0], b = [0, 0, 0, 0, 0, 0]
/** Hermite entre dos muestras; `out` recibe posición y velocidad. */
function hermite(at: (i: number, k: number) => number, n: number, jd: number, out: number[]): number[] {
  let lo = 0, hi = n - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (at(mid, 0) <= jd) lo = mid
    else hi = mid
  }
  const t0 = at(lo, 0), h = at(hi, 0) - t0, t = (jd - t0) / h, t2 = t * t, t3 = t2 * t
  for (let k = 1; k <= 3; k++) {
    const p = at(lo, k), q = at(hi, k), u = at(lo, k + 3), v = at(hi, k + 3)
    out[k - 1] = (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * h * u + (3 * t2 - 2 * t3) * q + (t3 - t2) * h * v
    out[k + 2] = ((6 * t2 - 6 * t) * (p - q)) / h + (3 * t2 - 4 * t + 1) * u + (3 * t2 - 2 * t) * v
  }
  return out
}
const inSamples = (s: readonly Sample[], jd: number, out: number[]): number[] => hermite((i, k) => s[i]![k]!, s.length, jd, out)
function inOrbit(o: Orbit, jd: number, out: number[]): number[] {
  return hermite((i, k) => (k ? o.v[i * 6 + k - 1]! : o.t[i]!), o.t.length, jd, out)
}

/** Posición respecto al planeta en el que se queda, sin calcular dónde está este: para dibujar cientos de vueltas. */
export function orbitRel(id: string, jd: number): Vec3 {
  inOrbit(orbits![id]!, jd, b)
  return [b[0]!, b[1]!, b[2]!]
}

/** De 0 en los extremos del tramo a 1 en su parte central. Tras el despegue manda la Tierra desde el principio. */
const CORE = 0.95
function weight(jd: number, from: number, at: number, to: number): number {
  const x = jd < at ? (at - from < 1 ? 1 : (jd - from) / ((at - from) * CORE)) : to - at < 1 ? 1 : (to - jd) / ((to - at) * CORE)
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}

/** Diferencia, al empezar a acercarse, entre la posición respecto al Sol y la calculada con el planeta. */
const seam = new Map<string, Vec3>()
function seamOf(id: string, p: Probe, s: Stay, o: Orbit): Vec3 {
  const known = seam.get(id)
  if (known) return known
  const h = inSamples(p.cruise, s.from, []), r = inOrbit(o, s.from, []), e = planetAt(s.planet, s.from)
  const v: Vec3 = [h[0]! - e[0] - r[0]!, h[1]! - e[1] - r[1]!, h[2]! - e[2] - r[2]!]
  seam.set(id, v)
  return v
}

/** De un punto a otro alrededor del origen, sin atravesarlo. */
export function around(a: Vec3, b: Vec3, t: number): Vec3 {
  const p = Math.hypot(...a), q = Math.hypot(...b), m = [0, 1, 2].map((i) => (a[i]! / p) * (1 - t) + (b[i]! / q) * t), n = Math.hypot(...m), r = p + (q - p) * t
  return [(m[0]! / n) * r, (m[1]! / n) * r, (m[2]! / n) * r]
}

/** Días que se tarda en bajar a la Luna y en volver a la órbita. */
const DROP = 12 / 1440
/** Distancias a la Luna, en UA, entre las que se pasa de medir desde la Tierra a medir desde ella. */
const MOON_NEAR = 1.34e-4, MOON_FAR = 4e-4
function landed(g: Track, jd: number, w = 1): ProbeState {
  const { lon, lat } = onTrack(g, jd), rel = groundRel(g.body, lon, lat, jd), c = planetAt(g.body, jd)
  return { au: [c[0] + rel[0], c[1] + rel[1], c[2] + rel[2]], near: { planet: g.body, rel, w: 1, stay: true }, ground: { body: g.body, lon, lat, w } }
}
function aroundEarth(id: string, p: Probe, jd: number, rel: Vec3): ProbeState {
  const e = planetPosition('earth', jd), done = (r: Vec3, moon?: Near['moon'], ground?: ProbeState['ground']): ProbeState => ({ au: [e[0] + r[0], e[1] + r[1], e[2] + r[2]], near: { planet: 'earth', rel: r, w: 1, stay: true, ...(moon ? { moon } : {}) }, ...(ground ? { ground } : {}) })
  if (!p.moon || jd < p.moon.from || jd > p.moon.to) return done(rel)
  let m = moonRel(id, jd)
  const d = Math.hypot(...m), x = Math.max(0, Math.min(1, (MOON_FAR - d) / (MOON_FAR - MOON_NEAR))), w = x * x * (3 - 2 * x), c = moonGeocentric(jd), g = p.ground
  let ground: ProbeState['ground']
  if (g) {
    const from = g.path[0]![0]!, to = g.until!, k = Math.max(0, Math.min(1, jd < from ? 1 - (from - jd) / DROP : jd > to ? 1 - (jd - to) / DROP : 1)), s = k * k * (3 - 2 * k)
    if (s > 0) {
      const { lon, lat } = onTrack(g, jd), q = groundRel(g.body, lon, lat, jd)
      ground = { body: g.body, lon, lat, w: s }
      m = around(m, q, s)
    }
  }
  return done([0, 1, 2].map((i) => rel[i]! + (c[i]! + m[i]! - rel[i]!) * w) as unknown as Vec3, { rel: m, w }, ground)
}

/** `null` antes del lanzamiento, tras el final y mientras no se han cargado sus años en órbita. */
export function probeState(id: string, jd: number): ProbeState | null {
  if (isLoop(id)) {
    const rel = loopPosition(id, jd)
    if (!rel) return null
    const e = planetPosition('earth', jd)
    return { au: [e[0] + rel[0], e[1] + rel[1], e[2] + rel[2]], near: { planet: 'earth', rel, w: 1, stay: true } }
  }
  const p = PROBES[id]
  if (!p || jd < startsAt(p)) return null
  if (p.ground && !p.stay) {
    if (jd >= (p.with ? p.ground.path[0]![0]! : p.end)) return landed(p.ground, jd)
    // Recién llegado al suelo sigue sujeto a la nave que lo trajo.
    if (p.with) return probeState(p.with, jd)
  }
  if (jd > p.end) return null
  const s = p.stay
  if (s && jd >= s.from) {
    const o = orbits?.[id]
    if (!o) return null
    inOrbit(o, jd, a)
    if (s.planet === 'earth') return aroundEarth(id, p, jd, [a[0]!, a[1]!, a[2]!])
    const e = planetAt(s.planet, jd), w = weight(jd, s.from, s.date, 1e9), c = w < 1 ? seamOf(id, p, s, o) : ([0, 0, 0] as const)
    const rel: Vec3 = [a[0]! + c[0] * (1 - w), a[1]! + c[1] * (1 - w), a[2]! + c[2] * (1 - w)]
    return { au: [e[0] + rel[0], e[1] + rel[1], e[2] + rel[2]], near: { planet: s.planet, rel, w, stay: true } }
  }
  inSamples(p.cruise, jd, a)
  const n = p.near.find((x) => jd >= x.samples[0]![0]! && jd <= x.samples.at(-1)![0]!)
  if (!n) return { au: [a[0]!, a[1]!, a[2]!], near: null }
  inSamples(n.samples, jd, b)
  const e = planetAt(n.planet, jd), w = weight(jd, n.samples[0]![0]!, n.at, n.samples.at(-1)![0]!)
  const mix = (k: 0 | 1 | 2): number => a[k]! + (e[k] + b[k]! - a[k]!) * w
  const au: Vec3 = [mix(0), mix(1), mix(2)]
  return { au, near: { planet: n.planet, rel: [au[0] - e[0], au[1] - e[1], au[2] - e[2]], w, stay: false } }
}
export const probePosition = (id: string, jd: number): Vec3 | null => probeState(id, jd)?.au ?? null

/** Rapidez en UA por día, respecto al Sol o, si se pide y está junto a uno, respecto al planeta. */
export function probeSpeed(id: string, jd: number, fromPlanet = false): number | null {
  const st = probeState(id, jd), p = PROBES[id]
  if (!st) return null
  if (st.near && (st.near.planet === 'earth' || st.ground) && st.near.stay) {
    // Respecto a la Luna si está junto a ella; si no, respecto a la Tierra.
    if (st.ground && st.ground.w === 1) return fromPlanet ? 0 : null
    const h = 1e-4, u = probeState(id, jd - h) ?? st, v = probeState(id, jd + h) ?? st, n = (u === st ? 0 : h) + (v === st ? 0 : h)
    const of = (q: ProbeState): Vec3 => (!fromPlanet ? q.au : st.near!.moon && st.near!.moon.w > 0.5 && q.near!.moon ? q.near!.moon.rel : q.near!.rel), A = of(u), B = of(v)
    return n ? Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / n : null
  }
  if (!p) return null
  if (p.with) return probeSpeed(p.with, jd, fromPlanet)
  if (st.near) {
    const o = st.near.stay ? orbits?.[id] : undefined
    const n = p.near.find((x) => jd >= x.samples[0]![0]! && jd <= x.samples.at(-1)![0]!)
    if (o) inOrbit(o, jd, b)
    else inSamples(n!.samples, jd, b)
    const h = 0.05, u = planetAt(st.near.planet, jd - h), v = planetAt(st.near.planet, jd + h)
    return Math.hypot(...[0, 1, 2].map((k) => b[k + 3]! + (fromPlanet ? 0 : (v[k]! - u[k]!) / (2 * h))))
  }
  inSamples(p.cruise, jd, a)
  return Math.hypot(a[3]!, a[4]!, a[5]!)
}
