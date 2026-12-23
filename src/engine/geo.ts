/** Geografía de la Tierra: lugares, buscador, fronteras y encuadre. Cálculo puro, sin Three. */
import type { L } from '@/data/types'
import { localDirection } from './cyclones'

export const EARTH_KM = 6371
const RAD = Math.PI / 180

export interface Place {
  id: string
  kind: 'country' | 'city' | 'point'
  name: L
  /** Nombre local, si es distinto: solo para buscar. */
  local?: string
  region?: L
  country?: L
  cc?: string
  lon: number
  lat: number
  /** Extensión aproximada que conviene encuadrar, en km. */
  span: number
  pop: number
  capital?: boolean
  rank?: number
}
export interface Atlas { countries: Place[]; /** De más a menos poblada. */ cities: Place[] }

type RawCountry = [string, string, string, number?, number?, number?, number?, number?]
type RawCity = [string, string | 0, string | 0, number, number, number, number, number, 0 | 1]
export interface RawAtlas { countries: RawCountry[]; regions: ([string] | [string, string])[]; cities: RawCity[] }

/** Lado del encuadre de una ciudad: crece con la población, de un pueblo a una megalópolis. */
export const citySpan = (pop: number): number => Math.max(9, Math.min(75, 7 * (Math.max(pop, 1000) / 20000) ** 0.36))

export function parseAtlas(raw: RawAtlas): Atlas {
  const names = raw.countries.map((c): L => [c[1], c[2]])
  const regions = raw.regions.map((r): L => [r[0], r[1] ?? r[0]])
  return {
    // Los que no llevan coordenadas solo dan nombre al país de sus ciudades.
    countries: raw.countries.flatMap((c, i): Place[] => (c[3] === undefined || c[4] === undefined ? [] : [{ id: c[0], kind: 'country', name: names[i]!, cc: c[0], lon: c[3], lat: c[4], span: c[5] ?? 100, pop: c[6] ?? 0, rank: c[7] ?? 6 }])),
    cities: raw.cities.map(([es, en, local, c, r, lon, lat, pop, cap], i): Place => ({
      id: `c${i}`, kind: 'city', name: [es, en || es], ...(local ? { local } : {}), ...(regions[r] ? { region: regions[r] } : {}), ...(names[c] ? { country: names[c], cc: raw.countries[c]![0] } : {}),
      lon, lat, pop: pop * 1000, span: citySpan(pop * 1000), ...(cap ? { capital: true } : {}),
    })),
  }
}

let atlas: Promise<Atlas> | null = null
let ready: Atlas | null = null
/** Se descarga una sola vez, al abrir el buscador o acercarse a la Tierra. */
export function loadAtlas(): Promise<Atlas> {
  atlas ??= fetch(`${import.meta.env.BASE_URL}data/places.json`)
    .then((r) => { if (!r.ok) throw new Error(`${r.status} places.json`); return r.json() as Promise<RawAtlas> })
    .then((raw) => (ready = parseAtlas(raw)))
    .catch((e: unknown) => { atlas = null; throw e })
  return atlas
}
/** El atlas si ya está en memoria. */
export const atlasNow = (): Atlas | null => ready

export const norm = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Texto de búsqueda de cada lugar, calculado la primera vez. */
const keys = new WeakMap<Place, string[]>()
const keysOf = (p: Place): string[] => {
  let k = keys.get(p)
  if (!k) keys.set(p, (k = [...new Set([p.name[0], p.name[1], p.local ?? ''].filter(Boolean).map(norm))]))
  return k
}
const words = (s: string): string[] => s.split(/[\s'’()/-]+/).filter(Boolean)

/**
 * Lugares cuyo nombre empieza por lo escrito, los más poblados primero. Admite «ciudad, país» o
 * «ciudad país» para distinguir las que se llaman igual.
 */
export function searchPlaces(a: Atlas, query: string, limit = 8): Place[] {
  const q = norm(query.trim()).replace(/\s+/g, ' ')
  if (q.length < 2) return []
  const comma = q.indexOf(',')
  const splits: [string, string][] = comma > 0 ? [[q.slice(0, comma).trim(), q.slice(comma + 1).trim()]] : [[q, '']]
  // Sin coma, el final puede ser el país o la región.
  if (comma < 0) for (let i = q.indexOf(' '); i > 0; i = q.indexOf(' ', i + 1)) splits.push([q.slice(0, i), q.slice(i + 1)])
  const found: { p: Place; score: number }[] = []
  const inside = (p: Place, where: string): boolean => !where || [...(p.region ?? []), ...(p.country ?? [])].some((x) => { const n = norm(x); return n.startsWith(where) || words(n).some((w) => w.startsWith(where)) })
  for (const p of [...a.countries, ...a.cities]) {
    let best = 9
    for (const [name, where] of splits) {
      if (!name || (where && p.kind === 'country')) continue
      for (const k of keysOf(p)) {
        const r = k === name ? 0 : k.startsWith(name) ? 1 : words(k).some((w) => w.startsWith(name)) ? 2 : 9
        if (r < best && inside(p, where)) best = r
      }
    }
    if (best < 9) found.push({ p, score: best * 2 - (p.kind === 'country' ? 1.5 : 0) - Math.log10(Math.max(p.pop, 1)) * 0.45 })
  }
  return found.sort((x, y) => x.score - y.score).slice(0, limit).map((f) => f.p)
}

/** Coordenadas escritas a mano: «10.97, -74.78» o «10,97 N 74,78 O». */
export function parseCoords(text: string): { lat: number; lon: number } | null {
  const s = text.trim().toUpperCase().replace(/[°º]/g, ' ')
  const m = /^([+\-−]?\d{1,2}(?:[.,]\d+)?)\s*([NS])?\s*[,; ]\s*([+\-−]?\d{1,3}(?:[.,]\d+)?)\s*([EWO])?$/.exec(s)
  if (!m) return null
  const n = (v: string): number => Number(v.replace('−', '-').replace(',', '.'))
  const lat = n(m[1]!) * (m[2] === 'S' ? -1 : 1), lon = n(m[3]!) * (m[4] === 'W' || m[4] === 'O' ? -1 : 1)
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null
}

/** Longitud y latitud de una dirección en los ejes del modelo. Inversa de `localDirection`. */
export function lonLat(x: number, y: number, z: number): { lon: number; lat: number } {
  return { lon: Math.atan2(-z, x) / RAD, lat: Math.asin(Math.max(-1, Math.min(1, y / Math.hypot(x, y, z)))) / RAD }
}
/** Ángulo entre dos lugares, en radianes. */
export function arcBetween(aLon: number, aLat: number, bLon: number, bLat: number): number {
  const a = localDirection(aLon, aLat), b = localDirection(bLon, bLat)
  return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))
}
export const wrapLon = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180

/** Altura, en radios terrestres, desde la que caben `span` km en el lado corto de la pantalla. */
export function altitudeFor(span: number, aspect: number): number {
  const half = Math.tan((45 * Math.PI) / 360) * Math.min(1, aspect)
  // La curvatura aleja los bordes de los países grandes.
  const a = Math.min(1.35, (span * 1.18) / 2 / EARTH_KM)
  return Math.sin(a) / half + (1 - Math.cos(a))
}

/** Hora solar media, de 0 a 24, y altura del Sol sobre el horizonte en grados. `sun` es su dirección en los ejes del modelo. */
export function solarTime(lon: number, lat: number, sun: { x: number; y: number; z: number }): { hours: number; elevation: number } {
  const s = lonLat(sun.x, sun.y, sun.z), d = localDirection(lon, lat), n = Math.hypot(sun.x, sun.y, sun.z)
  return { hours: (((lon - s.lon) / 15 + 12) % 24 + 24) % 24, elevation: Math.asin(Math.max(-1, Math.min(1, (d[0] * sun.x + d[1] * sun.y + d[2] * sun.z) / n))) / RAD }
}

export interface BorderLine { disputed: boolean; /** Longitud y latitud alternadas, en grados. */ pts: Float32Array }
const STEP = 0.0005
/** Lee `borders.bin` (scripts/build-geo.mjs): fronteras sencillas y detalladas. */
export function decodeBorders(buf: ArrayBuffer): [BorderLine[], BorderLine[]] {
  const v = new DataView(buf)
  let o = 0
  const level = (): BorderLine[] => {
    const n = v.getInt32(o, true)
    o += 4
    return Array.from({ length: n }, () => {
      const m = v.getInt32(o, true), disputed = v.getInt32(o + 4, true) === 1
      let x = v.getInt32(o + 8, true), y = v.getInt32(o + 12, true)
      o += 16
      const pts = new Float32Array((m + 1) * 2)
      pts.set([x * STEP, y * STEP])
      for (let i = 1; i <= m; i++, o += 4) {
        x += v.getInt16(o, true)
        y += v.getInt16(o + 2, true)
        pts.set([x * STEP, y * STEP], i * 2)
      }
      return { disputed, pts }
    })
  }
  return [level(), level()]
}

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export interface GroundView {
  /** Imágenes de satélite: 0 sin mostrar, 1 opacas. */
  tiles: number
  /** Iluminación uniforme: de cerca se ve de día aunque sea de noche. */
  flat: number
  clouds: number
  air: number
  relief: number
}
/** Qué se ve a cada altura (en radios terrestres): nubes, aire y relieve aumentado dejan paso a las imágenes de satélite. */
export function groundView(alt: number): GroundView {
  const h = alt * EARTH_KM
  return { tiles: 1 - smooth(1900, 3600, h), flat: 1 - smooth(1900, 4300, h), clouds: smooth(2500, 5400, h), air: smooth(500, 2600, h), relief: smooth(3000, 5000, h) }
}
