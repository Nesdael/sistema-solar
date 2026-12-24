/**
 * Sondas del espacio profundo, a partir de JPL Horizons (scripts/fetch-missions.mjs).
 * Lejos de los planetas la posición es respecto al Sol. Junto a uno, respecto a él: así el paso es exacto
 * aunque el planeta de ORBITA esté unos miles de kilómetros desviado. Entre ambas se pasa poco a poco.
 */
import type { Vec3 } from './constants'
import raw from './data/probes.json'
import small from './data/small-bodies.json'
import { positionFromElements, propagate, type EpochElements } from './kepler'
import { isPlanetId, planetPosition } from './planets'

type Sample = readonly number[]
interface Leg { planet: string; at: number; samples: readonly Sample[] }
interface Stay { planet: string; at: number; n: number; from: number; date: number }
interface Probe { end: number; cruise: readonly Sample[]; near: readonly Leg[]; stay?: Stay }
const PROBES = raw as unknown as Record<string, Probe>

/** Junto a un planeta: cuál es, posición respecto a él en UA y cuánto manda, de 0 a 1. */
export interface Near { planet: string; rel: Vec3; w: number; stay: boolean }
export interface ProbeState { au: Vec3; near: Near | null }

/** Años en órbita de Galileo, Cassini y Juno: se descargan aparte. */
interface Orbit { t: Float64Array; v: Float32Array }
let orbits: Record<string, Orbit> | null = null
export function useOrbits(buf: ArrayBuffer): void {
  orbits = {}
  for (const [id, { stay: s }] of Object.entries(PROBES)) if (s) orbits[id] = { t: new Float64Array(buf, s.at, s.n), v: new Float32Array(buf, s.at + s.n * 8, s.n * 6) }
}
let pending: Promise<void> | null = null
export const orbitsReady = (): boolean => orbits !== null
export function loadOrbits(url: string): Promise<void> {
  pending ??= fetch(url).then(async (r) => {
    if (!r.ok) throw new Error(`missions.bin: ${r.status}`)
    useOrbits(await r.arrayBuffer())
  }).catch((e: unknown) => { pending = null; throw e })
  return pending
}

export const isProbe = (id: string): boolean => id in PROBES
export const probeLaunch = (id: string): number => PROBES[id]!.cruise[0]![0]!
/** Último día con datos: el final de la misión o el límite del cálculo. */
export const probeEnd = (id: string): number => PROBES[id]!.end
/** Llegada al planeta en el que se queda. */
export const probeArrival = (id: string): { planet: string; jd: number } | null => {
  const s = PROBES[id]?.stay
  return s ? { planet: s.planet, jd: s.date } : null
}
/** Días de cada muestra, para dibujar la trayectoria con el detalle justo. */
export function probeNodes(id: string, a: number, b: number): number[] {
  const p = PROBES[id]!, t = [...p.cruise.map((s) => s[0]!), ...p.near.flatMap((n) => n.samples.map((s) => s[0]!)), ...(orbits?.[id]?.t ?? [])]
  return [a, ...t.filter((x) => x > a && x < b).sort((x, y) => x - y).filter((x, i, all) => !i || x - all[i - 1]! > 1e-4), b]
}
/** Tramo en el que manda un planeta en esa fecha. */
export function probeLeg(id: string, jd: number): { planet: string; from: number; to: number; stay: boolean } | null {
  const p = PROBES[id]
  if (!p) return null
  if (p.stay && jd >= p.stay.from) return { planet: p.stay.planet, from: p.stay.from, to: p.end, stay: true }
  const n = p.near.find((x) => jd >= x.samples[0]![0]! && jd <= x.samples.at(-1)![0]!)
  return n ? { planet: n.planet, from: n.samples[0]![0]!, to: n.samples.at(-1)![0]!, stay: false } : null
}

export function planetAt(id: string, jd: number): Vec3 {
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

/** `null` antes del lanzamiento, tras el final y mientras no se han cargado sus años en órbita. */
export function probeState(id: string, jd: number): ProbeState | null {
  const p = PROBES[id]
  if (!p || jd < p.cruise[0]![0]! || jd > p.end) return null
  const s = p.stay
  if (s && jd >= s.from) {
    const o = orbits?.[id]
    if (!o) return null
    inOrbit(o, jd, a)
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
  if (!st || !p) return null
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
