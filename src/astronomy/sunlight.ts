/** Dónde está el Sol en el cielo de un mundo: punto subsolar, altura y próximos ortos y ocasos. */
import { DEG, type Vec3 } from './constants'
import { relativePosition } from './ephemeris'
import { meridianAngle, poleFrame, ROTATION } from './rotation'

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const wrap = (d: number): number => ((((d + 180) % 360) + 360) % 360) - 180

/** Longitud este y latitud, en grados, del punto con el Sol en el cenit. Solo para planetas. */
export function subsolar(id: string, jd: number): { lon: number; lat: number } {
  const m = ROTATION[id], p = relativePosition(id, jd)
  if (!m || !p) throw new Error(`Sin modelo de rotación: ${id}`)
  const { pole, node } = poleFrame(m), side = cross(pole, node)
  const n = Math.hypot(...p), s: Vec3 = [-p[0] / n, -p[1] / n, -p[2] / n]
  return { lon: wrap((Math.atan2(dot(s, side), dot(s, node)) - meridianAngle(m, jd)) / DEG), lat: Math.asin(dot(s, pole)) / DEG }
}
/** Altura del Sol sobre el horizonte, en grados. */
export function sunElevation(id: string, lon: number, lat: number, jd: number): number {
  const s = subsolar(id, jd)
  return Math.asin(Math.sin(lat * DEG) * Math.sin(s.lat * DEG) + Math.cos(lat * DEG) * Math.cos(s.lat * DEG) * Math.cos((lon - s.lon) * DEG)) / DEG
}
/** Duración del día solar, en días terrestres. */
export function solarDay(id: string, jd: number): number {
  const step = Math.abs(40 / ROTATION[id]!.w1)
  return Math.abs((360 / wrap(subsolar(id, jd + step).lon - subsolar(id, jd).lon)) * step)
}

/**
 * Próximo momento, desde `jd`, en que el Sol cruza la altura `elevation` subiendo (`rising`) o
 * bajando. Nulo si en un día solar no llega a cruzarla, como en el verano o el invierno polares.
 */
export function nextCrossing(id: string, lon: number, lat: number, jd: number, elevation: number, rising: boolean): number | null {
  const day = solarDay(id, jd), n = 96
  const f = (t: number): number => (sunElevation(id, lon, lat, t) - elevation) * (rising ? 1 : -1)
  let a = jd + day * 1e-4, fa = f(a)
  for (let i = 1; i <= n + 2; i++) {
    const b = jd + (day * i) / n, fb = f(b)
    if (fa < 0 && fb >= 0) {
      let lo = a, hi = b
      for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (f(mid) < 0) lo = mid; else hi = mid }
      return hi
    }
    a = b
    fa = fb
  }
  return null
}
