/** Une la dirección del navegador con lo que se ve: la abre, la mantiene al día y la prepara para compartir. */
import { LEVELS } from '@/astronomy/cosmos'
import { clampJd } from '@/astronomy/time'
import { useApp } from '@/store/useApp'
import { beyond, beginExploration, changeScale, enterPilot, exitFree, goOverview, playMission, selectBody, visitDeep, visitExo, visitLevel, visitRegion } from './actions'
import { CENTER, rig } from './camera'
import { clock } from './clock'
import { readyOrbits } from './missionPlayer'
import { usePilot } from './pilot'
import { pathOf, queryOf, routeName, routeOf, viewOf, type Route, type View } from './routes'
import { surfaceOf } from './surfaces'
import { world } from './world'

const S = useApp, BASE = import.meta.env.BASE_URL
/** Con una base relativa no se sabe dónde empieza la ruta: las direcciones se desactivan. */
export const LINKS = BASE.startsWith('/')
const inner = (): string => (location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : location.pathname)

/** Lo que pide la dirección con la que se ha entrado. */
export const initialView = (): View | null => (LINKS ? viewOf(inner(), location.search) : null)

export function currentRoute(): Route {
  const s = S.getState()
  if (s.academy !== null) return { kind: 'academy', id: s.academy }
  if (s.versus) return { kind: 'versus' }
  if (s.beyond) return { kind: 'beyond', id: s.beyond }
  if (s.history) return { kind: 'history' }
  if (s.life) return { kind: 'life' }
  if (s.walk) return { kind: 'walk', id: s.walk }
  if (s.observatory) return { kind: 'observatory' }
  if (s.pilot) return { kind: usePilot.getState().craft }
  if (s.whatIf) return { kind: 'whatif', id: s.whatIf }
  if (s.scale === 'compare') return { kind: 'compare', ids: s.compareIds }
  if (s.mission) return { kind: 'mission', id: s.mission, step: s.missionStep }
  if (s.region) return { kind: 'region', id: s.region, step: s.regionStep }
  if (s.deep) return s.deep.startsWith('exo-') ? { kind: 'exo', id: s.deep.slice(4) } : { kind: 'deep', id: s.deep }
  if (beyond() && LEVELS.indexOf(s.level) >= 8) return { kind: 'level', id: s.level }
  if (s.selected) return { kind: 'body', id: s.selected }
  return s.drawer === 'lab' ? { kind: 'lab' } : { kind: 'home' }
}

/** Dirección completa para compartir, con lo que se elija incluir. */
export function shareLink(o: { date: boolean; camera: boolean; display: boolean }): string {
  const s = S.getState(), v: View = { route: currentRoute() }
  if (o.date) v.jd = clock.jd
  if (o.camera && s.scale !== 'compare') {
    if (rig.mode === 'geo') v.ground = { lat: rig.geo.lat, lon: rig.geo.lon, km: rig.geo.alt * surfaceOf(rig.geoBody).km }
    else if (rig.mode === 'deep') v.cam = { yaw: rig.goal.yaw, pitch: rig.goal.pitch, dist: rig.deepGoal }
    else v.cam = { yaw: rig.goal.yaw, pitch: rig.goal.pitch, dist: rig.goal.dist / rig.targetRadius() }
  }
  if (s.scale === 'real') v.scale = 'real'
  if (o.display) { v.orbits = s.showOrbits; v.labels = s.showLabels }
  const q = queryOf(v)
  return `${location.origin}${BASE}${pathOf(v.route, s.lang)}${q ? `?${q}` : ''}`
}

const frame = (): Promise<void> => new Promise((r) => { requestAnimationFrame(() => r()) })
/** Muestra lo que dice una dirección. Desde la bienvenida, entra directamente. */
export async function openView(v: View): Promise<void> {
  const r = v.route, s = S.getState()
  if (r.kind === 'academy') { s.set({ phase: 'explore', whatIf: null, observatory: false, walk: null, life: false, history: false, versus: false, beyond: null, academy: r.id }); return }
  if (s.academy !== null) s.set({ academy: null })
  if (r.kind === 'beyond') { s.set({ phase: 'explore', whatIf: null, observatory: false, walk: null, life: false, history: false, versus: false, beyond: r.id }); return }
  if (r.kind === 'versus') { s.set({ phase: 'explore', whatIf: null, observatory: false, walk: null, life: false, history: false, beyond: null, versus: true }); return }
  if (s.versus) s.set({ versus: false })
  if (s.beyond) s.set({ beyond: null })
  if (r.kind === 'history') { s.set({ phase: 'explore', whatIf: null, observatory: false, walk: null, life: false, history: true }); return }
  if (s.history) s.set({ history: false })
  if (r.kind === 'life') { s.set({ phase: 'explore', whatIf: null, observatory: false, walk: null, life: true }); return }
  if (s.life) s.set({ life: false })
  if (r.kind === 'walk') { s.set({ phase: 'explore', whatIf: null, observatory: false, walk: r.id }); return }
  if (s.walk) s.set({ walk: null })
  if (r.kind === 'observatory') { s.set({ phase: 'explore', whatIf: null, observatory: true }); return }
  if (s.observatory) s.set({ observatory: false })
  if (r.kind === 'whatif') { s.set({ phase: 'explore', whatIf: r.id }); if (v.system) { const { openPacked } = await import('./maker'); openPacked(v.system) } return }
  if (s.whatIf) s.set({ whatIf: null })
  if (r.kind === 'ship' || r.kind === 'suit') { s.set({ phase: 'explore' }); world.update(0); enterPilot(r.kind); return }
  if (s.pilot) exitFree(false)
  if (v.orbits !== undefined) s.set({ showOrbits: v.orbits })
  if (v.labels !== undefined) s.set({ showLabels: v.labels })
  if (v.scale && r.kind !== 'compare' && world.mode !== v.scale) { world.mode = v.scale; s.set({ scale: v.scale }) }
  if (r.kind === 'mission' || (r.kind === 'body' && !world.get(r.id).exists)) await readyOrbits().catch(() => undefined)
  if (v.jd !== undefined) { clock.set(clampJd(v.jd)); s.setRate(0, false); s.set({ jd: clock.jd, live: false }) }
  world.update(0)
  if (s.phase !== 'explore') { if (r.kind === 'home' && !v.cam) beginExploration(); else s.set({ phase: 'explore' }) }
  if (r.kind === 'body') selectBody(r.id)
  else if (r.kind === 'region') visitRegion(r.id, r.step)
  else if (r.kind === 'mission') playMission(r.id, r.step, false)
  else if (r.kind === 'level') visitLevel(r.id)
  else if (r.kind === 'deep') visitDeep(r.id)
  else if (r.kind === 'exo') await visitExo(`exo-${r.id}`)
  else if (r.kind === 'compare') { s.set({ compareIds: r.ids }); if (world.mode !== 'compare') changeScale('compare') }
  else { if (s.phase === 'explore' || r.kind === 'lab') goOverview(); if (r.kind === 'lab') s.set({ drawer: 'lab', menuOpen: true }) }
  if (r.kind === 'compare' || (!v.cam && !v.ground)) return
  // La fecha de la dirección manda sobre la del momento de la misión.
  if (v.jd !== undefined && r.kind === 'mission') { clock.set(clampJd(v.jd)); world.update(0) }
  await frame()
  if (rig.mode === 'deep' && (r.kind === 'level' || r.kind === 'deep' || r.kind === 'exo')) { if (v.cam) rig.placeDeep(v.cam.yaw, v.cam.pitch, v.cam.dist); return }
  if (v.ground && r.kind === 'body') rig.flyToGround(r.id, { lon: v.ground.lon, lat: v.ground.lat, alt: v.ground.km / surfaceOf(r.id).km })
  else if (v.cam && world.get(rig.target === CENTER ? 'sun' : rig.target).exists) rig.place(v.cam.yaw, v.cam.pitch, v.cam.dist * rig.targetRadius())
}

/** Mientras se atiende un «atrás» del navegador no se añaden entradas nuevas. */
let applying = false
export function syncLinks(): () => void {
  if (!LINKS) return () => undefined
  let last = pathOf(currentRoute(), S.getState().lang)
  const title = (): void => {
    const s = S.getState(), n = routeName(currentRoute())
    document.title = n ? `${n[s.lang === 'es' ? 0 : 1]} · ORBITA` : s.lang === 'es' ? 'ORBITA · Explora nuestro universo' : 'ORBITA · Explore our universe'
  }
  const stop = S.subscribe((s) => {
    // En los tránsitos la selección se vacía un momento.
    if (s.phase !== 'explore' || s.travel || s.tour || s.cine || (s.free && !s.pilot) || s.veil) return
    const r = currentRoute(), p = pathOf(r, s.lang)
    if (p === last) return
    const old = routeOf(last)
    last = p
    title()
    // Cambiar de momento, de mundos comparados o de idioma no merece una entrada en el historial.
    const same = old && old.kind === r.kind && (r.kind === 'compare' || r.kind === 'level' || ('id' in r && 'id' in old && r.id === old.id))
    if (applying || same) history.replaceState(null, '', BASE + p)
    else history.pushState(null, '', BASE + p)
  })
  const back = (): void => {
    const v = initialView()
    if (!v || S.getState().phase !== 'explore') return
    applying = true
    last = pathOf(v.route, S.getState().lang)
    if (world.mode === 'compare' && v.route.kind !== 'compare') changeScale(v.scale ?? 'visual')
    // El cambio de escala tarda en aplicarse bajo el velo.
    setTimeout(() => void openView(v).finally(() => { title(); setTimeout(() => { applying = false }, 900) }), world.mode === 'compare' ? 520 : 0)
  }
  addEventListener('popstate', back)
  title()
  return () => { stop(); removeEventListener('popstate', back) }
}
