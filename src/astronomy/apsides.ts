/** Próximos puntos de menor y mayor distancia al cuerpo central. */
import { JD_PRECISE_MAX, JD_PRECISE_MIN } from './constants'
import { smallBodyElements, isComet, isMoon, moonElements, orbitalPeriod, relativePosition } from './ephemeris'
import { propagate, type OrbitalElements } from './kepler'
import { isPlanetId, planetElements } from './planets'

/** Hasta dónde es fiable la fecha con este modelo, que no incluye todas las perturbaciones. */
export type ApsisPrecision = 'day' | 'month' | 'year' | 'none'
export interface Apsis { jd: number; au: number; precision: ApsisPrecision }
/** Las órbitas abiertas no tienen punto más lejano. */
export interface Apsides { peri: Apsis; aph: Apsis | null }

/** Época de los elementos de los cuerpos menores: lejos de ella las fechas dejan de valer. */
const SMALL_EPOCH = 2461375.5

function precisionOf(id: string, jd: number): ApsisPrecision {
  if (id === 'mercury' || id === 'venus' || id === 'earth' || id === 'mars') return jd > JD_PRECISE_MIN && jd < JD_PRECISE_MAX ? 'day' : 'month'
  if (id === 'jupiter') return 'month'
  if (id === 'saturn') return 'year'
  // Urano y Neptuno: los tirones de los demás planetas mueven el instante varios años.
  if (isPlanetId(id) || isMoon(id)) return 'none'
  // Cada paso de un cometa tiene su propia órbita.
  const away = Math.abs(jd - (isComet(id) ? smallBodyElements(id, jd)!.epoch : SMALL_EPOCH))
  if (isComet(id) && away < 60) return 'day'
  return away < 3650 ? 'month' : away < 15_000 ? 'year' : 'none'
}

const dist = (id: string, jd: number): number => Math.hypot(...relativePosition(id, jd)!)

/** Extremo local de la distancia alrededor de `jd`, por sección áurea. */
function refine(id: string, jd: number, half: number, sign: 1 | -1): number {
  const g = (Math.sqrt(5) - 1) / 2
  let a = jd - half, b = jd + half
  while (b - a > 1e-3) {
    const c = b - g * (b - a), d = a + g * (b - a)
    if (sign * dist(id, c) < sign * dist(id, d)) b = d
    else a = c
  }
  return (a + b) / 2
}

/** La Luna no sigue una elipse fija: se busca el siguiente extremo real de la distancia. */
function scan(id: string, jd: number, sign: 1 | -1): Apsis {
  const h = 0.5
  let p = sign * dist(id, jd - h), q = sign * dist(id, jd)
  for (let x = jd + h; x < jd + 40; x += h) {
    const r = sign * dist(id, x)
    if (q <= p && q < r) {
      const at = refine(id, x - h, h, sign)
      if (at >= jd) return { jd: at, au: dist(id, at), precision: 'day' }
    }
    p = q
    q = r
  }
  return { jd, au: dist(id, jd), precision: 'none' }
}

/** Elementos heliocéntricos osculadores en una fecha, o `null` si el cuerpo no gira en torno al Sol. */
export function helioElements(id: string, jd: number): OrbitalElements | null {
  if (isPlanetId(id)) return planetElements(id, jd)
  const sb = smallBodyElements(id, jd)
  return sb ? propagate(sb, jd) : null
}

/** `null` para el Sol, las sondas y las órbitas casi circulares, donde no tiene sentido. */
export function apsides(id: string, jd: number): Apsides | null {
  if (id === 'moon') return { peri: scan(id, jd, 1), aph: scan(id, jd, -1) }
  const at = (t: number): OrbitalElements | null => (isMoon(id) ? moonElements(id, t) : helioElements(id, t))
  const el = at(jd)
  if (!el || el.e < 0.002) return null
  // Una hipérbola solo tiene un paso, que puede haber quedado atrás.
  if (el.e >= 1) {
    let t = jd
    for (let k = 0; k < 3; k++) { const p = smallBodyElements(id, t)!; t = p.epoch - p.M / p.n }
    return { peri: { jd: t, au: dist(id, t), precision: 'day' }, aph: null }
  }
  const n = isMoon(id) || isPlanetId(id) ? 360 / orbitalPeriod(id) : smallBodyElements(id, jd)!.n
  const next = (target: number): Apsis => {
    let t = jd + ((((target - el.M) % 360) + 360) % 360) / n
    // Los elementos cambian despacio con la fecha: se corrige la anomalía en el instante hallado.
    if (!isMoon(id)) for (let k = 0; k < 3; k++) {
      const off = ((((target - at(t)!.M) % 360) + 540) % 360) - 180
      t += off / n
    }
    // La Tierra oscila en torno al baricentro que comparte con la Luna: el extremo se mueve días.
    if (id === 'earth') {
      t = refine(id, t, 6, target === 0 ? 1 : -1)
      if (t < jd) t = refine(id, t + 365.26, 6, target === 0 ? 1 : -1)
    }
    return { jd: t, au: dist(id, t), precision: precisionOf(id, t) }
  }
  return { peri: next(0), aph: next(180) }
}
