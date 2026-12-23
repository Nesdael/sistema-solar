/** Fachada única del modelo astronómico. No depende de Three.js ni de React. */
import { AU_KM, DEG, type Vec3 } from './constants'
import cometsRaw from './data/comets.json'
import laterRaw from './data/later.json'
import moonsRaw from './data/moons.json'
import smallRaw from './data/small-bodies.json'
import { apophisFromEarth, flybyWeight } from './flyby'
import { positionFromElements, propagate, type EpochElements, type OrbitalElements } from './kepler'
import { moonGeocentric } from './moon'
import { isPlanetId, planetElements, planetPosition } from './planets'
import { probePosition } from './probes'

const MOONS = moonsRaw as Record<string, EpochElements>
const SMALL = smallRaw as Record<string, EpochElements>
/** Órbitas que cambian de golpe: Dimorphos tras DART y Apofis tras rozar la Tierra. */
const LATER = laterRaw as Record<string, EpochElements & { from: number }>
/** Cometas y objetos interestelares: unos elementos por cada paso, válidos desde `from`. */
const COMETS = cometsRaw as Record<string, readonly (EpochElements & { from: number })[]>
const current = (id: string, el: EpochElements | undefined, jd: number): EpochElements | undefined => {
  const passes = COMETS[id]
  if (passes) return passes.findLast((p) => jd >= p.from) ?? passes[0]
  const l = el && LATER[id]
  return l && jd >= l.from ? l : el
}
/** Fecha en la que la órbita de un cuerpo cambia, si lo hace. */
export const orbitChange = (id: string): number | undefined => LATER[id]?.from

/** Época de los elementos en uso: si cambia, la órbita es otra. */
export const orbitEpoch = (id: string, jd: number): number => current(id, MOONS[id] ?? SMALL[id], jd)?.epoch ?? 0

/** Órbita media de la ISS: 51,64° e ≈ 92,9 min. La fase es ilustrativa (los TLE caducan en días). */
const ISS: EpochElements = { epoch: 2461041.5, a: 6791, e: 0.0004, i: 51.64, node: 0, peri: 0, M: 0, n: 360 / (92.9 / 1440) }

export const isComet = (id: string): boolean => id in COMETS
export const isMoon = (id: string): boolean => id === 'moon' || id === 'iss' || id in MOONS
export const smallBodyElements = (id: string, jd: number): EpochElements | undefined => current(id, SMALL[id], jd)

/** Elementos de un satélite (km); la Luna no tiene: usa una serie propia. */
export function moonElements(id: string, jd: number): OrbitalElements | null {
  const m = id === 'iss' ? ISS : MOONS[id] && current(id, MOONS[id], jd)
  return m ? propagate(m, jd) : null
}

/** Días en los que se pasa poco a poco de los elementos de una vuelta a los de la siguiente. */
const COMET_BLEND = 150
/** Posición de un cometa, sin saltos al cambiar de elementos. */
function cometPosition(id: string, jd: number): Vec3 {
  const passes = COMETS[id]!, at = (el: EpochElements): Vec3 => positionFromElements(propagate(el, jd))
  const k = passes.findIndex((p, i) => i > 0 && Math.abs(jd - p.from) < COMET_BLEND)
  if (k < 0) return at(current(id, undefined, jd)!)
  const t = (jd - passes[k]!.from) / COMET_BLEND / 2 + 0.5, w = t * t * (3 - 2 * t), a = at(passes[k - 1]!), b = at(passes[k]!)
  return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]
}

/** Posición relativa al cuerpo padre (Sol o planeta), en UA, eclíptica J2000. */
export function relativePosition(id: string, jd: number): Vec3 | null {
  if (id === 'sun') return [0, 0, 0]
  if (isPlanetId(id)) return planetPosition(id, jd)
  if (id === 'moon') return moonGeocentric(jd)
  if (isComet(id)) return cometPosition(id, jd)
  const m = id === 'iss' ? ISS : MOONS[id] && current(id, MOONS[id], jd)
  if (m) {
    const p = positionFromElements(propagate(m, jd))
    if (id === 'iss') {
      // Órbita definida respecto al ecuador terrestre.
      const c = Math.cos(23.43928 * DEG), s = Math.sin(23.43928 * DEG)
      return [p[0] / AU_KM, (c * p[1] + s * p[2]) / AU_KM, (-s * p[1] + c * p[2]) / AU_KM]
    }
    return [p[0] / AU_KM, p[1] / AU_KM, p[2] / AU_KM]
  }
  const sb = current(id, SMALL[id], jd)
  if (sb) {
    const p = positionFromElements(propagate(sb, jd))
    const near = id === 'apophis' ? apophisFromEarth(jd) : null
    if (!near) return p
    // Durante el paso, la posición se da respecto a la Tierra: es lo que tiene que ser exacto.
    const e = planetPosition('earth', jd), w = flybyWeight(jd)
    return [0, 1, 2].map((k) => p[k]! + (e[k]! + near[k]! - p[k]!) * w) as unknown as Vec3
  }
  return probePosition(id, jd)
}

/** Período orbital en días. */
export function orbitalPeriod(id: string): number {
  if (id === 'moon') return 27.321661
  if (id === 'iss') return 360 / ISS.n
  if (isPlanetId(id)) return 365.25636 * Math.pow(planetElements(id, 2451545).a, 1.5)
  // Los cometas cambian de período en cada vuelta: vale el de la actual.
  const el = MOONS[id] ?? current(id, SMALL[id], 2461375.5)
  return el && el.e < 1 ? 360 / Math.abs(el.n) : Infinity
}

export function semiMajorAxisAu(id: string, jd: number): number | undefined {
  return isPlanetId(id) ? planetElements(id, jd).a : current(id, SMALL[id], jd)?.a
}

export const length = (v: Vec3): number => Math.hypot(v[0], v[1], v[2])
export const distance = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
