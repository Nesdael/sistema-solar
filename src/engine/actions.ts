/** Acciones de alto nivel: coordinan estado, cámara y sonido. */
import { AU_KM, LIGHT_KM_S } from '@/astronomy/constants'
import { sfx } from '@/audio/audio'
import { TOUR } from '@/data/tour'
import { t } from '@/i18n'
import { useApp } from '@/store/useApp'
import { CENTER, MOVE_KEYS, rig } from './camera'
import { clock } from './clock'
import { altitudeFor, loadAtlas, type Place } from './geo'
import { satLayer } from './satLayer'
import type { ScaleMode } from './scale'
import { world } from './world'

const S = useApp
const clearModes = { xray: null, travel: null, place: null, sat: null } as const
const isCompact = (): boolean => innerWidth < 900

function ensureExists(id: string): boolean {
  if (world.get(id).exists) return true
  S.getState().notify(t('notYetLaunched'))
  return false
}

export function selectBody(id: string, opts: { zoom?: number } = {}): void {
  const s = S.getState()
  if (!ensureExists(id)) return
  if (s.free) exitFree(false)
  if (world.mode === 'compare' && !s.compareIds.includes(id)) {
    changeScale(returnScale, id)
    return
  }
  S.setState({ ...clearModes, tour: null, selected: id, panelOpen: true, hovered: null, searchOpen: false, ...(isCompact() ? { drawer: null, menuOpen: false } : {}) })
  sfx('select')
  rig.flyTo(id, { zoom: opts.zoom })
}

export function goOverview(): void {
  if (S.getState().free) exitFree(false)
  S.setState({ ...clearModes, tour: null, selected: null, hovered: null })
  sfx('back')
  rig.flyTo(CENTER)
}

/** Modo viaje espacial. */
export function travelTo(id: string): void {
  const s = S.getState()
  if (!ensureExists(id)) return
  if (s.free) exitFree(false)
  if (world.mode === 'compare') {
    changeScale(returnScale, id)
    return
  }
  const from = s.selected && s.selected !== id ? s.selected : rig.target !== CENTER && rig.target !== id ? rig.target : id === 'sun' ? 'earth' : 'sun'
  if (rig.reduced) {
    selectBody(id)
    return
  }
  S.setState({ ...clearModes, tour: null, selected: null, hovered: null, drawer: null, travel: { from, to: id, km: world.distanceKm(from, id), progress: 0 } })
  sfx('warp')
  rig.flyTo(id, {
    travel: true,
    done: () => {
      S.setState({ travel: null, selected: id, panelOpen: true })
      sfx('arrive')
    },
  })
}
export function cancelTravel(): void {
  const tr = S.getState().travel
  if (!tr) return
  S.setState({ travel: null, selected: tr.from })
  sfx('back')
  rig.flyTo(tr.from, { duration: 2.4 })
}

let returnScale: 'visual' | 'real' = 'visual'
/** Cambia de escala bajo un velo breve para evitar saltos visuales. */
export function changeScale(mode: ScaleMode, focus?: string): void {
  if (S.getState().free) exitFree(false)
  if (world.mode === mode && !focus) return
  if (mode !== 'compare') returnScale = mode
  S.setState({ ...clearModes, veil: true, tour: null, light: null, hovered: null })
  setTimeout(() => {
    world.mode = mode
    world.compareIds = S.getState().compareIds
    world.update(0)
    const sel = focus ?? (mode === 'compare' ? null : S.getState().selected)
    S.setState({ scale: mode, selected: sel, panelOpen: true, ...(mode === 'compare' ? { drawer: null } : {}) })
    if (mode === 'compare') rig.jumpTo(CENTER, -Math.PI / 2, 0.06)
    else if (!sel) rig.jumpTo(CENTER)
    else {
      const d = world.get(sel).sunDir
      rig.jumpTo(sel, Math.atan2(-d.z, d.x) + 0.7, 0.18)
    }
    setTimeout(() => S.setState({ veil: false }), 120)
  }, 340)
}
export const leaveCompare = (): void => changeScale(returnScale)

export function enterFree(): void {
  if (world.mode === 'compare') {
    leaveCompare()
    return
  }
  S.setState({ ...clearModes, free: true, selected: null, tour: null, hovered: null, drawer: null, searchOpen: false, modal: null })
  rig.enterFree()
  if (!matchMedia('(pointer: fine)').matches) return
  try {
    void Promise.resolve(document.querySelector('canvas')?.requestPointerLock()).catch(() => undefined)
  } catch { /* sin captura de puntero: se mira arrastrando */ }
}
export function exitFree(fly = true): void {
  if (!S.getState().free) return
  for (const k of Object.keys(MOVE_KEYS) as (keyof typeof MOVE_KEYS)[]) MOVE_KEYS[k] = false
  S.setState({ free: false })
  if (document.pointerLockElement) document.exitPointerLock()
  if (!fly) return
  // Vuelve a orbitar el cuerpo más próximo.
  const near = world.bodies.filter((b) => b.visible && b.data.kind !== 'station').sort((a, b) => a.camDist / a.radius - b.camDist / b.radius)[0]
  if (near && near.camDist < near.radius * 60) selectBody(near.data.id)
  else goOverview()
}

export function beginExploration(): void {
  S.setState({ phase: 'explore' })
  sfx('warp')
  rig.flyTo(CENTER, { duration: 6.5 })
}

export function startTour(): void {
  const go = (): void => {
    if (S.getState().free) exitFree(false)
    S.setState({ phase: 'explore', drawer: null, light: null, tour: { step: 0, playing: true } })
    goTourStep(0)
  }
  if (world.mode === 'visual') go()
  else {
    changeScale('visual')
    setTimeout(go, 600)
  }
}
export function goTourStep(i: number): void {
  const step = TOUR[i]
  if (!step) {
    goOverview()
    return
  }
  S.setState((s) => ({ ...clearModes, tour: { step: i, playing: s.tour?.playing ?? true }, selected: null, hovered: null }))
  if (!world.get(step.target).exists) {
    clock.goLive()
    S.getState().setRate(0, false)
    world.update(0)
  }
  sfx('select')
  rig.flyTo(step.target, { zoom: step.zoom, phase: step.phase, duration: i === 0 ? 5 : 4.6, done: () => { rig.drift = rig.reduced ? 0 : 0.035 } })
}

export function toggleXray(id: string): void {
  const on = S.getState().xray
  // El corte se ve con el planeta entero en pantalla.
  if (!on && rig.mode === 'geo') rig.flyTo('earth')
  S.setState({ xray: on ? null : { body: id, layer: null, angle: 1.9 }, place: null })
  sfx(on ? 'back' : 'open')
}

export function fireLight(target: string, speed: number): void {
  if (world.mode === 'compare') return
  const total = (Math.hypot(...world.get(target).au) * AU_KM) / LIGHT_KM_S
  S.setState({ light: { target, speed, startedAt: clock.elapsed, seconds: 0, total } })
  sfx('warp')
}

/** Acerca la cámara a un lugar de la Tierra desde donde esté. */
export function goToPlace(place: Place): void {
  const s = S.getState()
  if (s.free) exitFree(false)
  if (world.mode === 'compare') {
    changeScale(returnScale, 'earth')
    setTimeout(() => goToPlace(place), 700)
    return
  }
  // La ficha del lugar ocupa el sitio de la del planeta.
  S.setState({ ...clearModes, tour: null, light: null, selected: 'earth', panelOpen: false, place, hovered: null, searchOpen: false, ...(isCompact() ? { drawer: null, menuOpen: false } : {}) })
  sfx('warp')
  rig.canLand = true
  rig.flyToGround({ lon: place.lon, lat: place.lat, alt: altitudeFor(place.span, rig.camera.aspect) }, () => sfx('arrive'))
}
/** Vuelve a ver la Tierra entera. */
export function leaveGround(): void {
  S.setState({ place: null, panelOpen: true })
  sfx('back')
  rig.flyTo('earth')
}

/** Carga lo que piden las capas activas de la Tierra. */
let satRun = 0
async function syncLayers(): Promise<void> {
  const { geoView: g, phase } = S.getState()
  if (phase !== 'explore') return
  if (g.borders) loadAtlas().catch(() => S.getState().notify(t('geoError')))
  if (!g.sats) return
  const run = ++satRun
  S.setState({ satStatus: 'loading' })
  try {
    const lib = await import('./satellites')
    const got = await Promise.allSettled(g.groups.map((k) => lib.loadSats(k)))
    if (run !== satRun) return
    const seen = new Set<string>()
    const sats = got.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])).filter((x) => !seen.has(x.id) && seen.add(x.id))
    satLayer.use(lib, sats)
    S.setState({ satStatus: got.some((r) => r.status === 'rejected') ? 'error' : 'ready' })
  } catch {
    if (run === satRun) S.setState({ satStatus: 'error' })
  }
}
S.subscribe((s, p) => {
  const a = s.geoView, b = p.geoView
  if (s.phase !== p.phase || a.borders !== b.borders || a.sats !== b.sats || a.groups !== b.groups) void syncLayers()
})
