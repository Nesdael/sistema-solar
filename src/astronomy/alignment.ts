import { planetPosition, type PlanetId } from './planets'

/** Menor arco (grados) que contiene todas las longitudes heliocéntricas dadas. */
export function longitudeSpread(ids: readonly PlanetId[], jd: number): number {
  const lon = ids.map((id) => {
    const p = planetPosition(id, jd)
    return (Math.atan2(p[1], p[0]) * 180) / Math.PI
  }).sort((a, b) => a - b)
  let gap = lon[0]! + 360 - lon[lon.length - 1]!
  for (let i = 1; i < lon.length; i++) gap = Math.max(gap, lon[i]! - lon[i - 1]!)
  return 360 - gap
}

export interface Alignment { jd: number; spread: number }

/** Mejores alineaciones (mínimos locales del arco) en los próximos `years` años. */
export function findAlignments(ids: readonly PlanetId[], from: number, years: number, count = 5): Alignment[] {
  const step = ids.includes('mercury') ? 4 : 12
  const found: Alignment[] = []
  let p2 = Infinity, p1 = Infinity
  for (let jd = from; jd < from + years * 365.25; jd += step) {
    const s = longitudeSpread(ids, jd)
    if (p1 <= p2 && p1 < s) found.push({ jd: jd - step, spread: p1 })
    p2 = p1
    p1 = s
  }
  return found.sort((a, b) => a.spread - b.spread).slice(0, count).sort((a, b) => a.jd - b.jd)
}
