/** Recorridos cinematográficos, propios o predefinidos, y protector de pantalla. */
import { findBody, getBody } from '@/data'
import { SAVER, type Glide, type Stop } from '@/data/cine'
import { deepPlace, LEVEL_INFO } from '@/data/cosmos'
import { REGIONS, type RegionId } from '@/data/regions'
import type { L } from '@/data/types'
import { t } from '@/i18n'
import { useApp, type MyTour, type SavedView } from '@/store/useApp'
import { changeScale, goOverview, rideTo, visitRegion } from './actions'
import { rig } from './camera'
import { openView, shareLink } from './link'
import { routeName, viewOf } from './routes'
import { world } from './world'

const S = useApp
const GLIDES: Record<Glide, { yaw: number; pitch: number; zoom: number }> = { orbit: { yaw: 0.045, pitch: 0, zoom: 0 }, rise: { yaw: 0.02, pitch: 0.02, zoom: 0 }, push: { yaw: 0.014, pitch: 0, zoom: 0.028 }, pull: { yaw: 0.014, pitch: 0.004, zoom: -0.03 } }
/** Segundos del vuelo entre dos paradas. */
export const FLIGHT = 5
export const flightOf = (s: Stop): number => (s.deep || s.level ? 8 : FLIGHT)
const settle = (g: Glide = 'orbit') => (): void => { if (S.getState().cine) rig.glide = rig.reduced ? null : GLIDES[g] }

const split = (link: string): ReturnType<typeof viewOf> => { const i = link.indexOf('?'); return viewOf(i < 0 ? link : link.slice(0, i), i < 0 ? '' : link.slice(i)) }
export const stopName = (s: Stop): L | null => (s.body ? getBody(s.body).name : s.region ? REGIONS[s.region].name : s.deep ? (deepPlace(s.deep)?.name ?? null) : s.level ? LEVEL_INFO[s.level].name : s.link ? (routeName(split(s.link)?.route ?? { kind: 'home' }) ?? ['Sistema solar', 'Solar system']) : null)

export function goStop(step: number, tries = 0): void {
  const c = S.getState().cine
  if (!c) return
  const n = c.saver ? step % c.stops.length : step
  const stop = c.stops[n]
  if (!stop || tries >= c.stops.length) { leaveCine(); return }
  // Las acciones que cambian de vista cierran el recorrido: se repone después de cada una.
  const keep = (): void => S.setState({ cine: { ...c, step: n }, selected: null, panelOpen: false, hovered: null })
  if (stop.region) { visitRegion(stop.region); keep(); return }
  if (stop.deep || stop.level) { rideTo(stop, flightOf(stop), settle(stop.glide)); keep(); return }
  if (stop.link) {
    const v = split(stop.link)
    if (v?.cam && v.route.kind === 'body' && world.get(v.route.id).exists && v.jd === undefined && (v.scale ?? 'visual') === world.mode) { keep(); rig.flyToAngles(v.route.id, v.cam.yaw, v.cam.pitch, v.cam.dist, FLIGHT, settle(stop.glide)) }
    else if (v) void openView(v).then(() => { keep(); settle(stop.glide)() })
    else goStop(step + 1, tries + 1)
    return
  }
  const id = stop.body!
  if (!world.get(id).exists) { goStop(step + 1, tries + 1); return }
  keep()
  rig.flyTo(id, { zoom: stop.zoom, phase: stop.phase, duration: FLIGHT, done: settle(stop.glide) })
}

export function startCine(name: L, stops: readonly Stop[], saver = false): void {
  if (!stops.length) return
  const go = (): void => {
    S.setState({ cine: { name, stops, step: 0, playing: true, saver }, drawer: null, photo: false, clean: false, tutorial: null, ...(innerWidth < 900 ? { menuOpen: false } : {}) })
    goStop(0)
  }
  if (world.mode === 'compare') { changeScale('visual'); setTimeout(go, 700) } else go()
}
export function startSaver(): void {
  const stops = SAVER.map((s) => [Math.random(), s] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])
  startCine(['Protector de pantalla', 'Screensaver'], stops, true)
  void document.documentElement.requestFullscreen?.().catch(() => undefined)
}
export function leaveCine(): void {
  const c = S.getState().cine
  if (!c) return
  S.setState({ cine: null })
  if (c.saver && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
  goOverview()
}

/** Guarda la vista actual para volver a ella. */
export function saveView(name: string): void {
  const u = new URL(shareLink({ date: !S.getState().live, camera: true, display: false }))
  const v: SavedView = { id: Date.now(), name, link: decodeURIComponent(u.pathname.slice(import.meta.env.BASE_URL.length) + u.search) }
  S.setState((s) => ({ views: [v, ...s.views].slice(0, 60) }))
  S.getState().notify(t('viewSaved'))
}
export function goView(v: SavedView): void {
  const view = split(v.link)
  if (view) void openView(view)
}

/** Convierte un recorrido propio en paradas; las que ya no existen se saltan. */
export function stopsOf(m: MyTour): Stop[] {
  const { views } = S.getState()
  return m.stops.flatMap(({ ref, seconds }, i): Stop[] => {
    const k = ref.slice(0, ref.indexOf(':')), id = ref.slice(ref.indexOf(':') + 1), glide = (['orbit', 'rise', 'push'] as const)[i % 3]
    const view = k === 'view' ? views.find((v) => String(v.id) === id) : undefined
    return k === 'body' && findBody(id) ? [{ body: id, seconds, glide }] : k === 'region' && id in REGIONS ? [{ region: id as RegionId, seconds }] : view ? [{ link: view.link, seconds, glide, text: [view.name, view.name] }] : []
  })
}
