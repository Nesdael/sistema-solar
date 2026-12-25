/** Estado del observatorio: lugar, hora, mirada, instrumento y objetos que se pueden señalar. */
import { create } from 'zustand'
import { DEG, type Vec3 } from '@/astronomy/constants'
import { back, bortleOf, cross, lens, lift, mul, project, radec, skyAt, toAltaz, unproject, type Lens, type Look, type Sky, type SkyBody, unit } from '@/astronomy/skyview'
import { nowJd } from '@/astronomy/time'
import { findBody } from '@/data'
import type { L } from '@/data/types'
import { clock } from './clock'
import { loadAtlas, norm, searchPlaces } from './geo'
import { setSpot, useSpot } from './spot'

export type Tool = 'eye' | 'binoculars' | 'telescope'
export type Band = 'visible' | 'infrared' | 'ultraviolet' | 'xray' | 'radio'
/** Campo de visión de cada instrumento: menor, habitual y mayor, y magnitudes que gana sobre la vista. */
export const TOOLS: Record<Tool, { fov: [number, number, number]; gain: number }> = { eye: { fov: [15, 85, 170], gain: 0 }, binoculars: { fov: [3, 6.5, 12], gain: 3.7 }, telescope: { fov: [0.02, 1, 3], gain: 7 } }

export type SkyThing =
  | { kind: 'body'; id: SkyBody; name: L }
  | { kind: 'star'; id: string; name: L; dir: Vec3; mag: number; code: string }
  | { kind: 'deep'; id: string; name: L; dir: Vec3; mag: number; type: string; size: number }
  | { kind: 'con'; id: string; name: L; dir: Vec3; latin: string }
  | { kind: 'point'; id: string; name: L; dir: Vec3 }
export interface Figure { id: string; name: L; latin: string; dir: Vec3; /** Trazos, como direcciones seguidas. */ lines: Vec3[][] }
export interface SkyData { figures: Figure[]; stars: Extract<SkyThing, { kind: 'star' }>[]; deep: Extract<SkyThing, { kind: 'deep' }>[] }

interface Raw { con: [string, string, string, string, number, number, number[][]][]; star: [string, string, number, number, number][]; deep: [string, string, string, string, number, number, number, number][] }
const STAR_ES: Record<string, string> = { Sirius: 'Sirio', Canopus: 'Canopo', Arcturus: 'Arturo', Procyon: 'Proción', Aldebaran: 'Aldebarán', Spica: 'Espiga', Pollux: 'Pólux', Castor: 'Cástor', Regulus: 'Régulo', Polaris: 'Estrella Polar', Capella: 'Capela', 'Rigil Kentaurus': 'Alfa Centauri' }
let loading: Promise<SkyData> | null = null
export const skyData = (): Promise<SkyData> => (loading ??= fetch(`${import.meta.env.BASE_URL}data/sky.json`).then((r) => { if (!r.ok) throw new Error(`${r.status} sky.json`); return r.json() as Promise<Raw> }).then((r) => ({
  figures: r.con.map(([id, es, latin, , ra, dec, lines]) => ({ id, name: [es, latin] as L, latin, dir: radec(ra, dec), lines: lines.map((l) => Array.from({ length: l.length / 2 }, (_, i) => radec(l[i * 2]!, l[i * 2 + 1]!))) })),
  stars: r.star.map(([n, code, ra, dec, mag], i) => ({ kind: 'star' as const, id: `star-${i}`, name: (n ? [STAR_ES[n] ?? n, n] : [code, code]) as L, code, dir: radec(ra, dec), mag })),
  deep: r.deep.map(([id, es, en, type, mag, size, ra, dec]) => ({ kind: 'deep' as const, id, name: (es ? [`${es} (${id})`, `${en} (${id})`] : [id, id]) as L, type, mag, size, dir: radec(ra, dec) })),
})).catch((e: unknown) => { loading = null; throw e }))

export interface ObsState {
  tool: Tool
  band: Band
  bortle: number
  /** Nulo: el que corresponde al lugar. */
  rate: number
  playing: boolean
  lines: boolean
  names: boolean
  grid: 'none' | 'horizon' | 'equator'
  ground: boolean
  photos: boolean
  picked: SkyThing | null
  follow: boolean
  /** Datos que lee la interfaz, unas cuatro veces por segundo. */
  jd: number
  sky: Sky | null
  fov: number
  /** Origen de la foto que se ve ahora. */
  credit: string
}
export const useObs = create<ObsState>()(() => ({ tool: 'eye', band: 'visible', bortle: 4, rate: 1, playing: true, lines: true, names: true, grid: 'none', ground: true, photos: true, picked: null, follow: false, jd: clock.jd, sky: null, fov: 85, credit: '' }))
export const OBS_RATES = [1, 60, 600, 3600] as const

/** Lo que cambia en cada fotograma, fuera de React. */
export const obs = { jd: clock.jd, look: { az: 180, alt: 35, fov: 85 } as Look, goal: { az: 180, alt: 35, fov: 85 } as Look, sky: null as Sky | null, data: null as SkyData | null, lens: lens({ az: 180, alt: 35, fov: 85 }, 1, 1) as Lens, asked: null as { what: SkyBody | Vec3 | null; fov: number } | null }

const clampLook = (g: Look): void => { const [a, , b] = TOOLS[useObs.getState().tool].fov; g.fov = Math.max(a, Math.min(b, g.fov)); g.alt = Math.max(useObs.getState().ground ? -12 : -89.5, Math.min(89.5, g.alt)); g.az = ((g.az % 360) + 360) % 360 }
export function turn(dx: number, dy: number): void {
  const g = obs.goal, k = 1 / obs.lens.k / DEG
  g.az -= (dx * k) / Math.max(0.12, Math.cos(g.alt * DEG)); g.alt += dy * k
  clampLook(g)
  if (useObs.getState().follow) useObs.setState({ follow: false })
}
export function zoomSky(f: number): void { obs.goal.fov *= f; clampLook(obs.goal) }
export function setTool(tool: Tool): void { useObs.setState({ tool }); obs.goal.fov = TOOLS[tool].fov[1]; clampLook(obs.goal) }
export const dirOf = (t: SkyThing): Vec3 | null => (t.kind === 'body' ? (obs.sky?.bodies.find((b) => b.id === t.id)?.dir ?? null) : t.dir)
export const bodyThing = (id: SkyBody): SkyThing => ({ kind: 'body', id, name: findBody(id)?.name ?? [id, id] })
/** Señala un objeto y, si se pide, lo centra y lo sigue. */
export function pick(t: SkyThing | null, centre = false): void {
  useObs.setState({ picked: t, follow: Boolean(t && centre) })
  if (t && centre) aim(t)
}
function aim(t: SkyThing): void {
  const d = dirOf(t)
  if (!d || !obs.sky) return
  const h = toAltaz(lift(mul(obs.sky.m, d)))
  obs.goal.az = h.az; obs.goal.alt = h.alt
}
/** Aumento con el que un objeto llena bien el campo. */
export function closeUp(t: SkyThing): void {
  const b = t.kind === 'body' ? obs.sky?.bodies.find((x) => x.id === t.id) : null, want = b ? ((b.size * 2) / DEG) * (t.id === 'saturn' ? 5 : t.id === 'jupiter' ? 7 : 2.6) : t.kind === 'deep' ? Math.max(0.12, (t.size / 60) * 2.2) : 0.6
  useObs.setState({ tool: want > 3 ? 'binoculars' : 'telescope', follow: true })
  obs.goal.fov = want
  aim(t); clampLook(obs.goal)
}
/** Lo más cercano a un punto de la pantalla. */
export function thingAt(x: number, y: number): SkyThing | null {
  const s = obs.sky, d = obs.data, st = useObs.getState()
  if (!s) return null
  let best: SkyThing | null = null, far = 26
  const test = (t: SkyThing, dir: Vec3, bonus: number): void => { const h = lift(mul(s.m, dir)); if (st.ground && h[2] < 0) return; const p = project(obs.lens, h); if (!p) return; const q = Math.hypot(p.x - x, p.y - y) - bonus; if (q < far) { far = q; best = t } }
  for (const b of s.bodies) test(bodyThing(b.id), b.dir, 8 + b.size * obs.lens.k)
  const wide = obs.look.fov
  for (const t of d?.stars ?? []) if (t.mag < (wide > 60 ? 3.4 : wide > 25 ? 4.4 : 9)) test(t, t.dir, 5 - t.mag)
  if (wide < 40) for (const t of d?.deep ?? []) test(t, t.dir, 2)
  if (!best && st.lines) for (const f of d?.figures ?? []) test({ kind: 'con', id: f.id, name: f.name, dir: f.dir, latin: f.latin }, f.dir, 22)
  if (!best && wide < 12) { const dir = back(s.m, unproject(obs.lens, x, y)); return { kind: 'point', id: 'point', name: ['Punto del cielo', 'Point in the sky'], dir } }
  return best
}
export function searchSky(text: string, limit = 7): SkyThing[] {
  const q = norm(text.trim())
  if (q.length < 2) return []
  const all: SkyThing[] = [...(obs.sky?.bodies ?? []).map((b) => bodyThing(b.id)), ...(obs.data?.figures ?? []).filter((f, i, a) => a.findIndex((x) => x.id === f.id) === i).map((f): SkyThing => ({ kind: 'con', id: f.id, name: f.name, dir: f.dir, latin: f.latin })), ...(obs.data?.stars ?? []), ...(obs.data?.deep ?? [])]
  const rank = (t: SkyThing): number => { const k = [t.name[0], t.name[1], t.id, t.kind === 'con' ? t.latin : ''].map(norm); return k.includes(q) ? 0 : k.some((x) => x.startsWith(q)) ? 1 : k.some((x) => x.split(/[\s(]+/).some((w) => w.startsWith(q))) ? 2 : 9 }
  return all.map((t) => [rank(t), t] as const).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, limit).map((x) => x[1])
}

export function setTime(jd: number): void { obs.jd = jd; useObs.setState({ jd }) }
export const toNow = (): void => { setTime(nowJd()); useObs.setState({ rate: 1, playing: true }) }

let last = 0
/** Avanza el reloj y la mirada; recalcula los astros si ha pasado tiempo. */
export function tickSky(dt: number, w: number, h: number, reduced: boolean): void {
  const st = useObs.getState(), spot = useSpot.getState().spot ?? HOME
  if (st.playing) obs.jd += (Math.min(dt, 0.2) * st.rate) / 86400
  const old = obs.sky
  if (!old || Math.abs(old.jd - obs.jd) > 0.4 / 86400 || spotKey !== spot) { obs.sky = skyAt(spot, obs.jd); spotKey = spot }
  if (obs.asked) {
    const a = obs.asked
    obs.asked = null
    const t: SkyThing | null = a.what === null ? null : typeof a.what === 'string' ? bodyThing(a.what) : { kind: 'point', id: 'radiant', name: ['Radiante', 'Radiant'], dir: a.what }
    pick(t, true); obs.goal.fov = a.fov; useObs.setState({ tool: a.fov < 3 ? 'telescope' : a.fov < 12 ? 'binoculars' : 'eye' }); clampLook(obs.goal); Object.assign(obs.look, obs.goal)
  } else if (st.follow && st.picked) aim(st.picked)
  const g = obs.goal, v = obs.look, k = reduced ? 1 : 1 - Math.exp(-dt * (st.follow && Math.abs(v.fov / g.fov - 1) < 0.02 ? 14 : 6)), da = ((g.az - v.az + 540) % 360) - 180
  v.az = (v.az + da * k + 360) % 360; v.alt += (g.alt - v.alt) * k; v.fov *= (g.fov / v.fov) ** k
  obs.lens = lens(v, w, h)
  const now = performance.now()
  if (now - last > 250) { last = now; useObs.setState({ jd: obs.jd, sky: obs.sky, fov: v.fov }) }
}
/** Sin lugar elegido se usa la ciudad de la zona horaria; si no se reconoce, esta. */
const HOME = { name: ['Madrid', 'Madrid'] as L, lat: 40.4, lon: -3.7, pop: 3e6 }
let spotKey: unknown = null
export async function guessSpot(): Promise<void> {
  if (useSpot.getState().spot) return
  const city = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()?.replace(/_/g, ' ') ?? '', p = await loadAtlas().then((a) => searchPlaces(a, city, 3).find((x) => x.kind === 'city')).catch(() => undefined)
  if (!useSpot.getState().spot) setSpot(p ? { name: p.name, lat: p.lat, lon: p.lon, pop: p.pop, guess: true } : { ...HOME, guess: true })
}
useSpot.subscribe((s, p) => { if (s.spot !== p.spot && s.spot) useObs.setState({ bortle: bortleOf(s.spot.pop) }) })
if (useSpot.getState().spot) useObs.setState({ bortle: bortleOf(useSpot.getState().spot!.pop) })

/** Ejes sobre la esfera en un punto: hacia la derecha y hacia arriba de la pantalla. */
export function tangent(l: Lens, d: Vec3): { e1: Vec3; e2: Vec3; angle: number } {
  const e1 = unit(cross(d, Math.abs(d[2]) > 0.999 ? [0, 1, 0] : [0, 0, 1])), e2 = cross(e1, d), a = project(l, d), b = project(l, unit([d[0] + e1[0] * 1e-4, d[1] + e1[1] * 1e-4, d[2] + e1[2] * 1e-4]))
  return { e1, e2, angle: a && b ? Math.atan2(a.y - b.y, b.x - a.x) : 0 }
}
