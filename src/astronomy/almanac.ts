/**
 * Calendario de sucesos del cielo. Las posiciones salen de Astronomy Engine (Don Cross, MIT), con error menor que un minuto de arco.
 * Se carga aparte: la simulación principal usa sus propias posiciones, algo menos precisas.
 */
import * as A from 'astronomy-engine'
import { DEG } from './constants'

export const KINDS = ['solar', 'lunar', 'transit', 'conjunction', 'opposition', 'elongation', 'meteors', 'comet', 'asteroid', 'season', 'phase', 'gathering'] as const
export type SkyKind = (typeof KINDS)[number]
export type PlanetName = 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune'
/** Un suceso, sin textos: los pone la interfaz. */
export interface SkyEvent {
  kind: SkyKind
  jd: number
  /** Planetas, cometa o lluvia de que se trata. */
  who: string[]
  /** Tipo de eclipse, fase o estación. */
  type?: string
  /** Punto del máximo de un eclipse solar. */
  spot?: { lat: number; lon: number }
  /** Grados: separación, elongación o arco. */
  angle?: number
  /** Parte tapada del Sol o de la Luna. */
  cover?: number
  /** Duraciones en minutos: total y parcial. */
  minutes?: [number, number]
  mag?: number
  /** Luna iluminada en el máximo de una lluvia. */
  moon?: number
}
const JD = 2451545
const toJd = (t: A.AstroTime): number => t.ut + JD
const time = (jd: number): A.AstroTime => new A.AstroTime(jd - JD)
export const BODY: Record<PlanetName | 'sun' | 'moon', A.Body> = { mercury: A.Body.Mercury, venus: A.Body.Venus, mars: A.Body.Mars, jupiter: A.Body.Jupiter, saturn: A.Body.Saturn, uranus: A.Body.Uranus, neptune: A.Body.Neptune, sun: A.Body.Sun, moon: A.Body.Moon }
export const PLANETS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const
const OUTER = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const

export const yearStart = (y: number): number => { const d = new Date(0); d.setUTCFullYear(y, 0, 1); return d.getTime() / 86400000 + 2440587.5 }
const between = (a: A.Vector, b: A.Vector): number => A.AngleBetween(a, b)
const seen = (id: PlanetName | 'sun', jd: number): A.Vector => A.GeoVector(BODY[id], time(jd), true)

function solar(from: number, to: number): SkyEvent[] {
  const out: SkyEvent[] = []
  for (let e = A.SearchGlobalSolarEclipse(time(from)); toJd(e.peak) < to; e = A.NextGlobalSolarEclipse(e.peak)) out.push({ kind: 'solar', jd: toJd(e.peak), who: ['sun', 'moon'], type: e.kind, ...(e.latitude !== undefined && e.longitude !== undefined ? { spot: { lat: e.latitude, lon: e.longitude } } : {}), ...(e.obscuration !== undefined ? { cover: e.obscuration } : {}) })
  return out
}
function lunar(from: number, to: number): SkyEvent[] {
  const out: SkyEvent[] = []
  for (let e = A.SearchLunarEclipse(time(from)); toJd(e.peak) < to; e = A.NextLunarEclipse(e.peak)) out.push({ kind: 'lunar', jd: toJd(e.peak), who: ['moon'], type: e.kind, cover: e.obscuration, minutes: [e.sd_total * 2, e.sd_partial * 2] })
  return out
}
function transits(from: number, to: number): SkyEvent[] {
  const out: SkyEvent[] = []
  for (const id of ['mercury', 'venus'] as const) for (let e = A.SearchTransit(BODY[id], time(from)); toJd(e.peak) < to; e = A.NextTransit(BODY[id], e.finish)) out.push({ kind: 'transit', jd: toJd(e.peak), who: [id], angle: e.separation / 60, minutes: [(e.finish.ut - e.start.ut) * 1440, 0] })
  return out
}
function oppositions(from: number, to: number): SkyEvent[] {
  const out: SkyEvent[] = []
  for (const id of OUTER) for (let t = A.SearchRelativeLongitude(BODY[id], 0, time(from)); toJd(t) < to; t = A.SearchRelativeLongitude(BODY[id], 0, t.AddDays(30))) out.push({ kind: 'opposition', jd: toJd(t), who: [id], mag: A.Illumination(BODY[id], t).mag })
  for (const id of ['mercury', 'venus'] as const) for (let e = A.SearchMaxElongation(BODY[id], time(from)); toJd(e.time) < to; e = A.SearchMaxElongation(BODY[id], e.time.AddDays(5))) out.push({ kind: 'elongation', jd: toJd(e.time), who: [id], type: e.visibility, angle: e.elongation, mag: A.Illumination(BODY[id], e.time).mag })
  return out
}
/** Planetas a menos de dos grados vistos desde la Tierra. */
function conjunctions(from: number, to: number): SkyEvent[] {
  const out: SkyEvent[] = [], n = Math.ceil(to - from) + 2, days = PLANETS.map((id) => Array.from({ length: n + 1 }, (_, i) => seen(id, from - 1 + i)))
  for (let i = 0; i < PLANETS.length; i++) for (let j = i + 1; j < PLANETS.length; j++) for (let d = 1; d < n; d++) {
    const f = (k: number): number => between(days[i]![k]!, days[j]![k]!), here = f(d)
    if (here > 3 || here > f(d - 1) || here >= f(d + 1)) continue
    let a = from + d - 2, b = from + d
    const g = (t: number): number => between(seen(PLANETS[i]!, t), seen(PLANETS[j]!, t))
    for (let k = 0; k < 24; k++) { const x = a + (b - a) / 3, y = b - (b - a) / 3; if (g(x) < g(y)) b = y; else a = x }
    const jd = (a + b) / 2, angle = g(jd)
    if (angle < 2 && jd >= from && jd < to) out.push({ kind: 'conjunction', jd, who: [PLANETS[i]!, PLANETS[j]!], angle, cover: Math.min(between(seen(PLANETS[i]!, jd), seen('sun', jd)), between(seen(PLANETS[j]!, jd), seen('sun', jd))) })
  }
  return out
}
/** Los cinco planetas visibles a simple vista, reunidos en el menor arco del año, vistos desde la Tierra. */
function gathering(from: number, to: number): SkyEvent[] {
  const ids = PLANETS.slice(0, 5)
  let best = { jd: 0, angle: 360 }
  for (let jd = from; jd < to; jd += 2) {
    const lon = ids.map((id) => A.Ecliptic(seen(id, jd)).elon).sort((a, b) => a - b)
    const angle = 360 - Math.max(...lon.map((x, i) => (i ? x - lon[i - 1]! : x + 360 - lon.at(-1)!)))
    if (angle < best.angle) best = { jd, angle }
  }
  return best.angle < 100 ? [{ kind: 'gathering', jd: best.jd, who: [...ids], angle: best.angle }] : []
}
function seasons(year: number): SkyEvent[] {
  const s = A.Seasons(year)
  return ([['mar', s.mar_equinox], ['jun', s.jun_solstice], ['sep', s.sep_equinox], ['dec', s.dec_solstice]] as const).map(([type, t]) => ({ kind: 'season', jd: toJd(t), who: ['earth'], type }))
}
function phases(from: number, to: number): SkyEvent[] {
  const out: SkyEvent[] = []
  for (let q = A.SearchMoonQuarter(time(from)); toJd(q.time) < to; q = A.NextMoonQuarter(q)) out.push({ kind: 'phase', jd: toJd(q.time), who: ['moon'], type: ['new', 'firstQuarter', 'full', 'lastQuarter'][q.quarter]! })
  return out
}
export interface Radiant { id: string; sun: number; ra: number; dec: number; zhr: number }
/** Máximo de cada lluvia: cuando el Sol pasa por su longitud, corregida por la precesión. */
function meteors(from: number, to: number, list: readonly Radiant[]): SkyEvent[] {
  return list.flatMap((s): SkyEvent[] => {
    const lon = (((s.sun + (1.39697 * (from + 183 - JD)) / 36525) % 360) + 360) % 360, t = A.SearchSunLongitude(lon, time(from), to - from + 1)
    return t && toJd(t) < to ? [{ kind: 'meteors', jd: toJd(t), who: [s.id], moon: A.Illumination(A.Body.Moon, t).phase_fraction }] : []
  })
}
/** Todos los sucesos de un año. Los cometas y asteroides se añaden fuera, con sus propios datos. */
export function skyYear(year: number, showers: readonly Radiant[]): SkyEvent[] {
  const a = yearStart(year), b = yearStart(year + 1)
  return [...solar(a, b), ...lunar(a, b), ...transits(a, b), ...oppositions(a, b), ...conjunctions(a, b), ...gathering(a, b), ...seasons(year), ...phases(a, b), ...meteors(a, b, showers)].sort((x, y) => x.jd - y.jd)
}
/** El suceso de un tipo más cercano a una fecha, para los históricos. */
export function skyNear(kind: 'solar' | 'lunar' | 'transit' | 'conjunction', jd: number): SkyEvent | undefined {
  return { solar, lunar, transit: transits, conjunction: conjunctions }[kind](jd - 4, jd + 4)[0]
}

export interface Spot { lat: number; lon: number }
export interface Local {
  /** Se puede ver desde ahí; nulo si el lugar no importa. */
  visible: boolean | null
  /** Momentos: principio, máximo y final, con la altura del astro en grados. */
  times: { name: 'start' | 'totalStart' | 'peak' | 'totalEnd' | 'end' | 'rise' | 'set' | 'best'; jd: number; alt: number }[]
  /** Parte tapada desde ahí, o meteoros por hora esperables con cielo oscuro. */
  cover?: number
  rate?: number
  type?: string
}
const observer = (p: Spot): A.Observer => new A.Observer(p.lat, p.lon, 0)
/** Altura y acimut de un astro, con refracción. */
export function lookAt(id: keyof typeof BODY, p: Spot, jd: number): { alt: number; az: number } {
  const t = time(jd), o = observer(p), e = A.Equator(BODY[id], t, o, true, true), h = A.Horizon(t, o, e.ra, e.dec, 'normal')
  return { alt: h.altitude, az: h.azimuth }
}
/** Altura y acimut de un punto fijo del cielo (J2000, en grados). */
export function lookFixed(ra: number, dec: number, p: Spot, jd: number): { alt: number; az: number } {
  const t = time(jd), o = observer(p), v = A.RotateVector(A.Rotation_EQJ_HOR(t, o), A.VectorFromSphere(new A.Spherical(dec, ra, 1), t)), h = A.HorizonFromVector(v, 'normal')
  return { alt: h.lat, az: h.lon }
}
export function riseSet(id: keyof typeof BODY, p: Spot, jd: number, rise: boolean): number | null { const t = A.SearchRiseSet(BODY[id], observer(p), rise ? 1 : -1, time(jd), 1.5); return t && toJd(t) }

/** Qué se ve de un suceso desde un lugar. */
export function fromHere(e: SkyEvent, p: Spot, showers: readonly Radiant[]): Local {
  const alt = (id: keyof typeof BODY, jd: number): number => lookAt(id, p, jd).alt
  if (e.kind === 'solar') {
    const s = A.SearchLocalSolarEclipse(time(e.jd - 0.6), observer(p))
    if (Math.abs(toJd(s.peak.time) - e.jd) > 0.6) return { visible: false, times: [] }
    const at = (name: Local['times'][number]['name'], x?: A.EclipseEvent): Local['times'] => (x ? [{ name, jd: toJd(x.time), alt: x.altitude }] : [])
    const times = [...at('start', s.partial_begin), ...at('totalStart', s.total_begin), ...at('peak', s.peak), ...at('totalEnd', s.total_end), ...at('end', s.partial_end)]
    return { visible: times.some((t) => t.alt > 0), times, cover: s.obscuration, type: s.kind }
  }
  if (e.kind === 'lunar' || e.kind === 'transit') {
    const id = e.kind === 'lunar' ? 'moon' : 'sun', [total, part] = e.minutes ?? [0, 0], half = (m: number): number => m / 2 / 1440, long = part || total
    const times: Local['times'] = [...(long ? [{ name: 'start' as const, jd: e.jd - half(long), alt: alt(id, e.jd - half(long)) }] : []), { name: 'peak', jd: e.jd, alt: alt(id, e.jd) }, ...(long ? [{ name: 'end' as const, jd: e.jd + half(long), alt: alt(id, e.jd + half(long)) }] : [])]
    return { visible: times.some((t) => t.alt > 0), times }
  }
  if (e.kind === 'conjunction' || e.kind === 'opposition' || e.kind === 'elongation' || e.kind === 'meteors') {
    // La mejor hora de esa noche: con el Sol bien bajo el horizonte y el astro lo más alto posible.
    const s = showers.find((x) => x.id === e.who[0])
    let best: Local['times'][number] | null = null
    for (let k = -48; k <= 48; k++) {
      const jd = e.jd + k / 96
      if (alt('sun', jd) > (e.kind === 'meteors' ? -12 : -6)) continue
      const a = s ? lookFixed(s.ra, s.dec, p, jd).alt : Math.min(...e.who.map((w) => alt(w as PlanetName, jd)))
      if (!best || a > best.alt) best = { name: 'best', jd, alt: a }
    }
    if (!best || best.alt < 3) return { visible: false, times: best ? [best] : [] }
    return { visible: true, times: [best], ...(s && s.zhr ? { rate: s.zhr * Math.sin(best.alt * DEG) } : {}) }
  }
  return { visible: null, times: [] }
}
