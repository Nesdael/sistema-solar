/**
 * Naves que dan vueltas bajas a la Tierra. La forma y la inclinación de cada órbita son las publicadas, y la altura
 * de Hubble y la ISS cambia con los años como la medida. El punto exacto de la vuelta es ilustrativo en Hubble, la ISS
 * y Sputnik 1; el de Vostok 1 se calcula desde su despegue en Baikonur.
 */
import { AU_KM, DEG, type Vec3 } from './constants'
import near from './data/near.json'
import { positionFromElements, propagate, type EpochElements, type OrbitalElements } from './kepler'
import { equatorialToEcliptic, ROTATION, surfaceRel } from './rotation'

const utc = (iso: string): number => Date.parse(`${iso}Z`) / 86400000 + 2440587.5
export const EARTH_KM = 6378.137
const TAU = 360
interface Loop { from: number; to: number; el: EpochElements; height?: readonly (readonly number[])[] }

/** Órbita que pasa subiendo hacia el norte sobre un punto de la Tierra a una hora dada. `ahead`: grados de ahí al perigeo. */
function through(lat: number, lon: number, jd: number, i: number, low: number, high: number, minutes: number, ahead: number): EpochElements {
  const { w0, w1 } = ROTATION.earth!, ra = lon + 90 + w0 + w1 * (jd - 2451545), a = EARTH_KM + (low + high) / 2
  const u = Math.asin(Math.sin(lat * DEG) / Math.sin(i * DEG)), node = ra - Math.asin(Math.tan(lat * DEG) / Math.tan(i * DEG)) / DEG
  return { epoch: jd, a, e: (high - low) / 2 / a, i, node: node % TAU, peri: (u / DEG + ahead) % TAU, M: -ahead, n: TAU / (minutes / 1440) }
}
const round = (i: number, km: number, minutes: number): EpochElements => ({ epoch: 2461041.5, a: EARTH_KM + km, e: 0.0004, i, node: 0, peri: 0, M: 0, n: TAU / (minutes / 1440) })

const BAIKONUR = [45.92, 63.34] as const, ENGELS = [51.27, 45.997] as const
const VOSTOK = { up: utc('1961-04-12T06:07'), orbit: utc('1961-04-12T06:18'), retro: utc('1961-04-12T07:25:48'), land: utc('1961-04-12T07:55') }
const LOOPS: Record<string, Loop> = {
  sputnik1: { from: utc('1957-10-04T19:33:48'), to: utc('1958-01-04T18:00'), el: through(...BAIKONUR, utc('1957-10-04T19:28:34'), 65.1, 215, 939, 96.2, 18) },
  vostok1: { from: VOSTOK.up, to: VOSTOK.land, el: through(...BAIKONUR, VOSTOK.up, 64.95, 181, 327, 89.1, 20) },
  hubble: { from: utc('1990-04-25T19:38'), to: Infinity, el: round(28.47, 530, 95.4), height: near.hubble.height },
  iss: { from: utc('1998-11-20T06:40'), to: Infinity, el: round(51.64, 413, 92.9), height: near.iss.height },
}
export const isLoop = (id: string): boolean => id in LOOPS
export const loopSpan = (id: string): { from: number; to: number } => LOOPS[id]!
export const loopPeriod = (id: string): number => TAU / LOOPS[id]!.el.n

function radius(h: readonly (readonly number[])[], jd: number): number {
  const i = h.findIndex((p) => p[0]! > jd)
  if (i <= 0) return h.at(i < 0 ? -1 : 0)![1]!
  const p = h[i - 1]!, q = h[i]!
  return p[1]! + ((q[1]! - p[1]!) * (jd - p[0]!)) / (q[0]! - p[0]!)
}
/** Elementos en km, respecto al ecuador. */
export function loopElements(id: string, jd: number): OrbitalElements | null {
  const s = LOOPS[id]!
  if (jd < s.from || jd > s.to) return null
  const el = propagate(s.el, jd)
  if (id === 'sputnik1') {
    // El roce lo fue bajando hasta quemarse: el ritmo de la caída es aproximado.
    const left = (s.to - jd) / (s.to - s.from), high = 130 + 809 * left ** 0.55, low = 130 + 85 * left ** 0.3, a = EARTH_KM + (high + low) / 2
    return { ...el, a, e: (high - low) / 2 / a }
  }
  return s.height ? { ...el, a: radius(s.height, jd) } : el
}
const smooth = (x: number): number => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }

/** Posición respecto a la Tierra, en UA y en la eclíptica; `null` si no estaba en el espacio. */
export function loopPosition(id: string, jd: number): Vec3 | null {
  const el = loopElements(id, jd)
  if (!el) return null
  if (id !== 'vostok1') { const p = equatorialToEcliptic(positionFromElements(el)); return [p[0] / AU_KM, p[1] / AU_KM, p[2] / AU_KM] }
  // Sube desde Baikonur y baja, tras frenar sobre África, junto a Engels.
  const { up, orbit, retro, land } = VOSTOK, x = Math.min(1, (jd - up) / (orbit - up))
  // Al despegar va despacio: recorre el mismo arco con una velocidad que crece.
  const at = jd < orbit ? up + (orbit - up) * x ** 1.8 : jd, p = equatorialToEcliptic(positionFromElements(propagate(LOOPS.vostok1!.el, at))), r = Math.hypot(...p)
  const fall = (jd - retro) / (land - retro), w = smooth((fall - 0.25) / 0.75), site = surfaceRel('earth', ENGELS[1], ENGELS[0], jd)!, g = Math.hypot(...site)
  const h = (r - EARTH_KM) * smooth(x * 1.2) * (1 - smooth(fall)), m = [0, 1, 2].map((k) => (p[k]! / r) * (1 - w) + (site[k]! / g) * w), n = Math.hypot(...m)
  return m.map((c) => ((c / n) * (EARTH_KM + h)) / AU_KM) as unknown as Vec3
}
