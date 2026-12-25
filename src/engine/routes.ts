/** Direcciones de la aplicación: qué se está viendo, escrito en la URL. Cálculo puro. */
import { landable } from './surfaces'
import { BODIES, findBody, getBody } from '@/data'
import type { L } from '@/data/types'
import { LEVELS, type Level } from '@/astronomy/cosmos'
import { DEEP_PLACES, deepPlace, LEVEL_INFO } from '@/data/cosmos'
import { MISSIONS, type MissionId } from '@/data/missions'
import { topicOf, TOPICS } from '@/data/beyond'
import { COURSES } from '@/data/courses'
import { REGIONS, REGION_IDS, type RegionId } from '@/data/regions'
import { SCENARIOS, scenarioOf } from '@/data/whatIf'
import { norm } from './geo'
import type { ScaleMode } from './scale'

export type Route =
  | { kind: 'home' }
  | { kind: 'body'; id: string }
  | { kind: 'region'; id: RegionId; step: number }
  | { kind: 'mission'; id: MissionId; step: number }
  | { kind: 'compare'; ids: string[] }
  | { kind: 'lab' }
  | { kind: 'whatif'; id: string }
  | { kind: 'observatory' }
  | { kind: 'ship' }
  | { kind: 'suit' }
  | { kind: 'life' }
  | { kind: 'history' }
  | { kind: 'beyond'; id: string }
  | { kind: 'versus' }
  | { kind: 'academy'; id: string }
  | { kind: 'walk'; id: string }
  /** Un nivel de escala o un lugar más allá del sistema solar. */
  | { kind: 'level'; id: Level }
  | { kind: 'deep'; id: string }
  /** Planeta o estrella del catálogo de exoplanetas, que se descarga aparte: `id` es su nombre en la dirección. */
  | { kind: 'exo'; id: string }
/** Lo que se añade al compartir. Los ángulos van en radianes y la distancia, en radios del objetivo. */
export interface View {
  route: Route
  jd?: number
  cam?: { yaw: number; pitch: number; dist: number }
  ground?: { lat: number; lon: number; km: number }
  scale?: Exclude<ScaleMode, 'compare'>
  orbits?: boolean
  labels?: boolean
  /** Un sistema del creador, empaquetado. */
  system?: string
}
type Lang = 'es' | 'en'

export const slug = (s: string): string => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const PATHS = { body: ['explorar', 'explore'], region: ['regiones', 'regions'], mission: ['misiones', 'missions'], compare: ['comparar', 'compare'], lab: ['laboratorio', 'laboratory'], observatory: ['observatorio', 'observatory'], walk: ['superficie', 'surface'], ship: ['nave', 'ship'], suit: ['astronauta', 'spacewalk'], beyond: ['mas-alla', 'beyond'], versus: ['comparador-del-universo', 'universe-comparison'], academy: ['academia', 'academy'], life: ['vida-de-una-estrella', 'life-of-a-star'], history: ['historia-del-universo', 'history-of-the-universe'], whatif: ['que-pasaria-si', 'what-if'], level: ['escalas', 'scales'], deep: ['cosmos', 'cosmos'], exo: ['exoplanetas', 'exoplanets'] } as const satisfies Record<Exclude<Route['kind'], 'home'>, L>

/** Todos los nombres con los que se llega a cada cuerpo: su id y su nombre en los dos idiomas. */
function indexOf<T extends string>(list: readonly { id: T; name: L }[]): Map<string, T> {
  const m = new Map<string, T>()
  for (const x of list) for (const k of [x.name[0], x.name[1], x.id]) if (!m.has(slug(k))) m.set(slug(k), x.id)
  return m
}
const BODY_SLUGS = indexOf(BODIES), REGION_SLUGS = indexOf(REGION_IDS.map((id) => ({ id, name: REGIONS[id].name })))
const LEVEL_SLUGS = indexOf(LEVELS.map((id) => ({ id, name: LEVEL_INFO[id].name }))), DEEP_SLUGS = indexOf(DEEP_PLACES)
const BEYOND_SLUGS = indexOf(TOPICS)
const WHATIF_SLUGS = indexOf(SCENARIOS)
const ix = (l: Lang): 0 | 1 => (l === 'es' ? 0 : 1)

export function pathOf(r: Route, l: Lang = 'es'): string {
  const i = ix(l)
  if (r.kind === 'home') return ''
  if (r.kind === 'lab' || r.kind === 'observatory' || r.kind === 'ship' || r.kind === 'suit' || r.kind === 'life' || r.kind === 'history' || r.kind === 'versus') return PATHS[r.kind][i]
  if (r.kind === 'compare') return `${PATHS.compare[i]}/${r.ids.map((id) => slug(getBody(id).name[i])).join('+')}`
  if (r.kind === 'level') return `${PATHS.level[i]}/${slug(LEVEL_INFO[r.id].name[i])}`
  // M87 es una galaxia y también su agujero negro: el segundo usa su identificador.
  if (r.kind === 'deep') { const s = slug(deepPlace(r.id)!.name[i]); return `${PATHS.deep[i]}/${DEEP_SLUGS.get(s) === r.id ? s : slug(r.id)}` }
  if (r.kind === 'academy') { const c = COURSES.find((x) => x.id === r.id); return c ? `${PATHS.academy[i]}/${slug(c.name[i])}` : PATHS.academy[i] }
  if (r.kind === 'beyond') return `${PATHS.beyond[i]}/${slug(topicOf(r.id)!.name[i])}`
  if (r.kind === 'whatif') return `${PATHS.whatif[i]}/${slug(r.id)}`
  if (r.kind === 'exo') return `${PATHS.exo[i]}/${r.id}`
  if (r.kind === 'walk') return `${PATHS.walk[i]}/${slug(getBody(r.id).name[i])}`
  if (r.kind === 'body') return `${PATHS.body[i]}/${slug(getBody(r.id).name[i])}`
  const name = r.kind === 'region' ? REGIONS[r.id].name[i] : getBody(r.id).name[i]
  return `${PATHS[r.kind][i]}/${slug(name)}${r.step ? `/${r.step + 1}` : ''}`
}

/** Interpreta la ruta; nula si no existe. */
export function routeOf(path: string): Route | null {
  let parts: string[]
  try { parts = decodeURIComponent(path).split('/').filter(Boolean).map((p) => p.toLowerCase()) } catch { return null }
  const [head, name, extra] = parts
  if (!head) return { kind: 'home' }
  const kind = (Object.keys(PATHS) as (keyof typeof PATHS)[]).find((k) => (PATHS[k] as readonly string[]).includes(head))
  const step = Math.max(0, Math.min(40, Math.trunc(Number(extra) || 1) - 1))
  if (kind === 'lab' || kind === 'observatory' || kind === 'ship' || kind === 'suit' || kind === 'life' || kind === 'history' || kind === 'versus') return { kind }
  if (kind === 'academy') return { kind, id: name ? (COURSES.find((c) => c.name.some((n) => slug(n) === slug(name)))?.id ?? '') : '' }
  if (kind === 'beyond') { const id = name ? BEYOND_SLUGS.get(slug(name)) : TOPICS[0]!.id; return id ? { kind, id } : null }
  if (kind === 'whatif') { const id = name ? WHATIF_SLUGS.get(slug(name)) : SCENARIOS[0]!.id; return id ? { kind, id } : null }
  if (!kind || !name) return null
  if (kind === 'compare') {
    const ids = [...new Set(name.split(/[+, ]/).map((s) => BODY_SLUGS.get(slug(s))).filter((x) => x !== undefined))]
    return ids.length > 1 ? { kind: 'compare', ids } : null
  }
  if (kind === 'level') { const id = LEVEL_SLUGS.get(slug(name)); return id ? { kind, id } : null }
  if (kind === 'deep') { const id = DEEP_SLUGS.get(slug(name)); return id ? { kind, id } : null }
  if (kind === 'exo') return slug(name) ? { kind, id: slug(name) } : null
  if (kind === 'region') {
    const id = REGION_SLUGS.get(slug(name))
    return id ? { kind, id, step: Math.min(step, REGIONS[id].views.length - 1) } : null
  }
  const id = BODY_SLUGS.get(slug(name))
  if (!id) return null
  if (kind === 'walk') return landable(id) ? { kind, id } : null
  if (kind === 'mission') return id in MISSIONS ? { kind, id: id as MissionId, step: Math.min(step, MISSIONS[id as MissionId].moments.length - 1) } : null
  return { kind: 'body', id }
}

const JD_UNIX = 2440587.5
const r3 = (v: number, d = 3): string => String(+v.toFixed(d))
/** Fecha ISO con minutos; los años fuera de 0–9999 llevan signo y seis cifras. */
const isoOf = (jd: number): string => new Date(Math.round((jd - JD_UNIX) * 1440) * 60000).toISOString().replace(/:00\.000Z$/, 'Z')
const numbers = (s: string | null, n: number): number[] | null => {
  const v = s?.split(',').map((x) => (x.trim() ? Number(x) : NaN)) ?? []
  return v.length === n && v.every(Number.isFinite) ? v : null
}
const TAU = Math.PI * 2

export function queryOf(v: View): string {
  const q = new URLSearchParams()
  if (v.jd !== undefined) q.set('fecha', isoOf(v.jd))
  if (v.ground) q.set('suelo', [r3(v.ground.lat, 4), r3(v.ground.lon, 4), v.ground.km.toPrecision(4).replace(/\.?0+$/, (m) => (m.startsWith('.') ? '' : m))].join(','))
  else if (v.cam) q.set('camara', [r3(Math.atan2(Math.sin(v.cam.yaw), Math.cos(v.cam.yaw))), r3(v.cam.pitch), String(+v.cam.dist.toPrecision(5))].join(','))
  if (v.system) q.set('sistema', v.system)
  if (v.scale === 'real') q.set('escala', 'real')
  if (v.orbits !== undefined) q.set('orbitas', v.orbits ? '1' : '0')
  if (v.labels !== undefined) q.set('nombres', v.labels ? '1' : '0')
  // Comas y dos puntos son válidos en una consulta y así se lee mejor.
  return q.toString().replace(/%2C/g, ',').replace(/%3A/g, ':')
}

/** Lee una dirección completa. Los parámetros que no se entienden se ignoran uno a uno. */
export function viewOf(path: string, search: string): View | null {
  const route = routeOf(path)
  if (!route) return null
  const q = new URLSearchParams(search), v: View = { route }
  const ms = Date.parse(q.get('fecha') ?? '')
  if (Number.isFinite(ms)) v.jd = ms / 86400000 + JD_UNIX
  const c = numbers(q.get('camara'), 3)
  if (c && c[2]! > 0 && Math.abs(c[1]!) <= 1.55 && Math.abs(c[0]!) <= TAU) v.cam = { yaw: c[0]!, pitch: c[1]!, dist: c[2]! }
  const g = numbers(q.get('suelo'), 3)
  if (g && Math.abs(g[0]!) <= 90 && Math.abs(g[1]!) <= 180 && g[2]! > 0) v.ground = { lat: g[0]!, lon: g[1]!, km: g[2]! }
  const made = q.get('sistema')
  if (made && made.length < 20000 && route.kind === 'whatif' && route.id === 'creator') v.system = made
  if (q.get('escala') === 'real') v.scale = 'real'
  else if (q.get('escala') === 'visual') v.scale = 'visual'
  for (const [k, p] of [['orbits', 'orbitas'], ['labels', 'nombres']] as const) if (q.has(p)) v[k] = q.get(p) !== '0'
  return v
}

export const routeName = (r: Route): L | null => (r.kind === 'academy' ? (COURSES.find((c) => c.id === r.id)?.name ?? ['Academia', 'Academy']) : r.kind === 'beyond' ? (topicOf(r.id)?.name ?? null) : r.kind === 'whatif' ? (scenarioOf(r.id)?.name ?? null) : r.kind === 'body' || r.kind === 'mission' || r.kind === 'walk' ? (findBody(r.id)?.name ?? null) : r.kind === 'region' ? REGIONS[r.id].name : r.kind === 'level' ? LEVEL_INFO[r.id].name : r.kind === 'deep' || r.kind === 'exo' ? (deepPlace(r.kind === 'exo' ? `exo-${r.id}` : r.id)?.name ?? null) : r.kind === 'compare' ? ['Comparador', 'Compare'] : r.kind === 'observatory' ? ['Observatorio', 'Observatory'] : r.kind === 'lab' ? ['Laboratorio', 'Laboratory'] : null)
