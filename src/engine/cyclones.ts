/**
 * Huracanes representativos. No son tormentas reales: cada cuenca tiene un número típico al año,
 * repartido en su temporada, con una trayectoria que gira hacia el polo. Una fecha da siempre el mismo resultado.
 */
import { dateFromJd, jdFromMs } from '@/astronomy/time'

interface Basin {
  id: string
  /** Huracanes al año, redondeados a partir de las medias climáticas de la NOAA. */
  count: number
  /** Inicio, máximo y final de la temporada, en días desde el 1 de enero. El final puede caer en el año siguiente. */
  season: [number, number, number]
  /** Zona donde nacen: longitudes y latitudes en grados. */
  lon: [number, number]
  lat: [number, number]
}
export const BASINS: readonly Basin[] = [
  { id: 'atlantic', count: 7, season: [152, 253, 334], lon: [-62, -34], lat: [11, 18] },
  { id: 'east-pacific', count: 8, season: [135, 240, 334], lon: [-125, -108], lat: [11, 16] },
  { id: 'west-pacific', count: 16, season: [90, 245, 364], lon: [136, 160], lat: [9, 18] },
  { id: 'north-indian', count: 1, season: [274, 315, 350], lon: [86, 90], lat: [9, 13] },
  { id: 'south-indian', count: 5, season: [305, 400, 485], lon: [62, 88], lat: [-16, -10] },
  { id: 'south-pacific', count: 5, season: [305, 410, 485], lon: [160, 184], lat: [-17, -11] },
]

export interface Cyclone {
  basin: string
  /** Grados. */
  lon: number
  lat: number
  /** Radio del sistema de nubes, en radios terrestres. */
  radius: number
  /** Intensidad, de 0 a 1. */
  power: number
}
/** Los sombreadores reservan sitio para estos. */
export const MAX_CYCLONES = 6

/** Número pseudoaleatorio estable entre 0 y 1. */
function hash(a: number, b: number, c: number): number {
  let h = (Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h = Math.imul(h ^ (h >>> 16), 2246822519)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
const lerp = ([a, b]: [number, number], t: number): number => a + (b - a) * t
const smooth = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

/** Huracanes activos en una fecha, del más intenso al más débil. */
export function cyclonesAt(jd: number): Cyclone[] {
  const year = dateFromJd(jd).getUTCFullYear()
  const start = (y: number): number => { const d = new Date(0); d.setUTCFullYear(y, 0, 1); return jdFromMs(d.getTime()) }
  const out: (Cyclone & { age: number })[] = []
  for (const y of [year - 1, year]) {
    const day = jd - start(y)
    BASINS.forEach((b, i) => {
      const [first, peak, last] = b.season
      if (day < first || day > last) return
      for (let k = 0; k < b.count; k++) {
        const r = (n: number): number => hash(y, i * 64 + k, n)
        const life = 8 + 5 * r(0)
        // Distribución triangular: más tormentas cerca del máximo de la temporada.
        const u = r(1), f = (peak - first) / (last - first)
        const mid = u < f ? first + Math.sqrt(u * f) * (last - first) : last - Math.sqrt((1 - u) * (1 - f)) * (last - first)
        const born = Math.min(last - life, Math.max(first, mid - life / 2))
        const t = (day - born) / life
        if (t <= 0 || t >= 1) continue
        const side = Math.sign(b.lat[0])
        out.push({
          basin: b.id,
          // Los alisios la llevan al oeste; al subir de latitud, gira hacia el este.
          lon: lerp(b.lon, r(2)) - (10 + 10 * r(3)) * Math.sin(t * Math.PI * 0.8),
          lat: lerp(b.lat, r(4)) + side * (3 * t + (8 + 9 * r(5)) * t * t),
          radius: 0.075 + 0.05 * r(6),
          power: smooth(t * 4) * smooth((1 - t) * 4),
          age: day - born,
        })
      }
    })
  }
  // Dos tormentas no caben en el mismo sitio: la más joven se debilita junto a otra ya formada.
  out.sort((a, b) => b.age - a.age)
  return out
    .map(({ age: _, ...c }, i) => ({ ...c, power: out.slice(0, i).reduce((p, o) => p * smooth((Math.hypot(o.lon - c.lon, o.lat - c.lat) - 12) / 7), c.power) }))
    .filter((c) => c.power > 0)
    .sort((a, b) => b.power - a.power)
    .slice(0, MAX_CYCLONES)
}

/** Dirección en los ejes del modelo: +Y es el norte y la longitud 0 está en +X. */
export function localDirection(lon: number, lat: number): [number, number, number] {
  const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180
  return [Math.cos(b) * Math.cos(a), Math.sin(b), -Math.cos(b) * Math.sin(a)]
}
