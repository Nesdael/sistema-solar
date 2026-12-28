/** Acciones de alto nivel: coordinan estado, cámara y sonido. */
import gsap from 'gsap'
import * as THREE from 'three'
import { Quaternion, Vector3 } from 'three'
import { AU_KM, LIGHT_KM_S, type Vec3 } from '@/astronomy/constants'
import type { SkyKind } from '@/astronomy/almanac'
import { localDirection } from './cyclones'
import { moonPhase } from '@/astronomy/phases'
import { nowJd } from '@/astronomy/time'
import { nextCrossing, subsolar } from '@/astronomy/sunlight'
import { sfx } from '@/audio/audio'
import { apophisFromEarth } from '@/astronomy/flyby'
import { orbitsReady, probeEnd, probeLaunch } from '@/astronomy/probes'
import { DART_VELOCITY, impactSite } from '@/astronomy/dart'
import { activity, COMET_MODELS, motion } from '@/astronomy/comets'
import { APOPHIS_CLOSEST, ENCOUNTERS, type EncounterId } from '@/data/encounters'
import { MISSIONS, missionOf, type MissionId } from '@/data/missions'
import { PLUME_VIEW } from '@/data/plumes'
import { REGIONS, type RegionId } from '@/data/regions'
import { TOUR } from '@/data/tour'
import { NOSE } from '@/astronomy/regions'
import { t } from '@/i18n'
import { useApp, type Travel } from '@/store/useApp'
import { mark } from './academy'
import { anglesOf, CENTER, GEO_OUT, MOVE_KEYS, rig, type Face } from './camera'
import { findBody } from '@/data'
import type { SpeedId } from '@/data/speeds'
import { LEVEL_PC, type Level } from '@/astronomy/cosmos'
import { PC_AU } from '@/astronomy/cosmos'
import { RSUN_PC } from '@/astronomy/starPhysics'
import { deepPlace, swarmOf } from '@/data/cosmos'
import { holeOf } from '@/data/blackHoles'
import { eventOf } from '@/data/events'
import { galaxyOf } from '@/data/galaxies'
import { clusterReach, starClusterOf } from '@/data/starClusters'
import { nebulaOf } from '@/data/nebulae'
import { clock } from './clock'
import { deep, deepFrame, GAL_TO_SCENE, LEAVE_PC, type DeepTarget } from './deep'
import { deferred } from './deferred'
import { loadExo, planetAt, starBody, systemOf } from './exo'
import { altitudeFor, loadAtlas, type Place } from './geo'
import { DIVE, divePoint, diveView, GALAXY_FIT, galaxyView } from './galaxy'
import { startShow, stopShow, type HoleShow } from './hole'
import { crossingPoint, NEBULA_FIT, nebulaView } from './nebula'
import { readyOrbits, showMoment } from './missionPlayer'
import { boardShip, enterShip, leaveShip, pilot, stepPilot, turn, usePilot, type Craft } from './pilot'
import { satLayer } from './satLayer'
import { heliocentricToScene, REAL_AU, squeeze, toScene, type ScaleMode } from './scale'
import { surfaceOf } from './surfaces'
import { planTrip, spotExists } from './trips'
import { world } from './world'

const S = useApp
const clearModes = { xray: null, travel: null, place: null, sat: null, sky: null, event: null, region: null, deep: null, mission: null, missionPlay: false, cine: null, arrival: null } as const
const isCompact = (): boolean => innerWidth < 900

function ensureExists(id: string): boolean {
  if (world.get(id).exists) return true
  S.getState().notify(t('notYetLaunched'))
  return false
}

/** Una misión o un encuentro mueve el reloj a su época. Al salir hacia otra cosa se vuelve a hoy, si se venía de hoy. */
let fromNow = false
function backToNow(): void {
  clock.goLive()
  S.getState().setRate(0, false)
  clock.live = true
  world.update(0)
  S.setState({ jd: clock.jd, live: true })
}
function leaveEpoch(): void {
  const s = S.getState()
  if ((s.mission || s.event) && fromNow) backToNow()
}
export function selectBody(id: string, opts: { zoom?: number } = {}): void {
  const s = S.getState(), mission = missionOf(id)
  if (s.mission !== id) leaveEpoch()
  // En una fecha en la que aún no existe pero hoy sí: se vuelve a hoy.
  const today = nowJd()
  if (mission && !world.get(id).exists && today > probeLaunch(id) && today < probeEnd(id)) backToNow()
  // Una misión terminada o aún sin lanzar no está en esta fecha: se enseña su historia.
  if (mission && !world.get(id).exists) {
    playMission(mission.id, clock.jd > probeEnd(id) ? mission.moments.length - 1 : 0, false)
    return
  }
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

/** Suelta lo elegido y cierra su ficha. La cámara se queda donde está, sin seguir al cuerpo. */
export function release(): void {
  const id = S.getState().selected
  if (!id) return
  // En la fila del comparador no hay órbita que dejar de seguir.
  if (world.mode === 'compare') { goOverview(); return }
  S.setState({ ...clearModes, tour: null, selected: null, hovered: null })
  sfx('back')
  rig.release()
  S.getState().notify(S.getState().lang === 'es' ? `${findBody(id)?.name[0] ?? ''}: cámara suelta` : `${findBody(id)?.name[1] ?? ''}: camera released`)
}
export function goOverview(): void {
  leaveEpoch()
  if (S.getState().free) exitFree(false)
  S.setState({ ...clearModes, tour: null, selected: null, hovered: null })
  sfx('back')
  rig.flyTo(CENTER)
}

/* ---------- Viajes ---------- */
/** Vuelo especial a un lugar lejano: un viaje o la parada de un recorrido, en lugar de una visita normal. */
interface Ride { travel?: boolean; duration?: number; done?: () => void }
let ride: Ride | null = null
function riding(r: Ride, go: () => void): void { ride = r; try { go() } finally { ride = null } }
/** Visita un lugar o un nivel como parte de un recorrido. */
export const rideTo = (to: { deep?: string; level?: Level }, duration: number, done: () => void): void => riding({ duration, done }, () => { if (to.deep) visitDeep(to.deep); else if (to.level) visitLevel(to.level) })

const isAt = (id: string): boolean => (findBody(id) ? (rig.mode === 'orbit' && rig.target === id) || (rig.mode === 'geo' && rig.geoBody === id) : rig.mode === 'deep' && !rig.flying && deep.target?.id === id)
/** Coloca la cámara en un lugar sin recorrer el camino. */
function appear(id: string): void {
  if (!findBody(id)) { riding({ duration: 0.01 }, () => visitDeep(id)); return }
  const d = world.get(id).sunDir
  S.setState({ ...clearModes, tour: null, selected: id, panelOpen: false, hovered: null })
  rig.jumpTo(id, Math.atan2(-d.z, d.x) + 0.7, 0.18)
}
function arrive(p: Omit<Travel, 'progress'>): void {
  const body = findBody(p.to) !== undefined
  S.setState({ travel: null, arrival: p, light: null, ...(body ? { selected: p.to, panelOpen: !isCompact() } : { deep: p.to, deepCard: !isCompact() }) })
  sfx('arrive')
  // Un giro lento al llegar, hasta que se toca la cámara o pasan unos segundos.
  if (rig.reduced) return
  const slow = rig.glide = { yaw: 0.05, pitch: 0, zoom: 0.006 }
  setTimeout(() => { if (rig.glide === slow) rig.glide = null }, 9000)
}
/** Viaja entre dos lugares cualesquiera. Con `jump` se llega al instante. */
export function startTrip(from: string, to: string, speed: SpeedId, jump = false): void {
  if (from === to) return
  if (!spotExists(from) || !spotExists(to)) { S.getState().notify(t('notYetLaunched')); return }
  if (S.getState().free) exitFree(false)
  if (world.mode === 'compare') { changeScale(returnScale); setTimeout(() => startTrip(from, to, speed, jump), 700); return }
  const { km, seconds } = planTrip(from, to, speed), p = { from, to, km, speed, seconds }
  S.setState({ tripPlan: { from, to }, tripSpeed: speed, arrival: null, drawer: null, searchOpen: false, ...(isCompact() ? { menuOpen: false } : {}) })
  const veiled = (go: () => void, then?: () => void): void => {
    S.setState({ veil: true })
    setTimeout(() => { go(); setTimeout(() => { S.setState({ veil: false }); then?.() }, 260) }, 340)
  }
  if (jump || rig.reduced) { veiled(() => appear(to), () => arrive(p)); return }
  const depart = (): void => {
    const started = { ...p, progress: 0 }, done = (): void => arrive(p)
    S.setState({ ...clearModes, tour: null, light: null, selected: null, hovered: null, travel: started })
    sfx('warp')
    if (findBody(to)) rig.flyTo(to, { travel: true, done })
    else riding({ travel: true, duration: 11, done }, () => visitDeep(to))
  }
  if (isAt(from)) depart()
  else veiled(() => appear(from), depart)
}
/** Lugar del que se parte: lo que se está visitando o, si no hay nada, la Tierra. */
const origin = (to: string): string => { const { selected, deep: far } = S.getState(), at = [far, selected, rig.target].find((x) => x && x !== CENTER && x !== to && spotExists(x)); return at ?? (to === 'earth' ? 'sun' : 'earth') }
export const travelTo = (id: string): void => startTrip(origin(id), id, S.getState().tripSpeed)
export function cancelTravel(): void {
  const tr = S.getState().travel
  if (!tr) return
  sfx('back')
  if (!findBody(tr.from)) { S.setState({ travel: null }); visitDeep(tr.from); return }
  S.setState({ travel: null, selected: tr.from })
  rig.flyTo(tr.from, { duration: 2.4 })
}
/** Se salta lo que queda del vuelo. */
export function finishTrip(): void { const tr = S.getState().travel; if (tr) startTrip(tr.from, tr.to, tr.speed, true) }

let returnScale: 'visual' | 'real' = 'visual'
/** Cambia de escala bajo un velo breve para evitar saltos visuales. */
export function changeScale(mode: ScaleMode, focus?: string): void {
  if (S.getState().free) exitFree(false)
  if (world.mode === mode && !focus) return
  if (mode !== 'compare') returnScale = mode
  // Más allá del sistema solar las dos escalas son la misma: no hace falta moverse.
  if (beyond() && mode !== 'compare' && world.mode !== 'compare' && !focus) { world.mode = mode; world.update(0); S.setState({ scale: mode }); return }
  // La región que se visita se vuelve a encuadrar en la escala nueva.
  const { region, regionStep, mission, missionStep, missionPlay } = S.getState()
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
    if (region && !focus && mode !== 'compare') visitRegion(region, regionStep)
    if (mission && !focus && mode !== 'compare') {
      S.setState({ mission, missionStep, missionPlay, selected: mission, panelOpen: false })
      showMoment(mission, missionStep, true)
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
/** Sube a la nave, o sale de ella al espacio, junto a lo que se esté viendo. */
export function enterPilot(craft: Craft): void {
  const s = S.getState()
  if (world.mode === 'compare') { changeScale(returnScale); setTimeout(() => enterPilot(craft), 900); return }
  if (s.pilot) { if (craft !== usePilot.getState().craft) (craft === 'suit' ? leaveShip : enterShip)(); return }
  const near = rig.target !== CENTER && rig.mode !== 'deep' && world.get(rig.target).exists ? rig.target : 'earth', b = world.get(near), at = rig.camera.position, d = at.length()
  // Se sale cerca del mundo que se mira, del lado iluminado; si no se miraba ninguno, junto a la Tierra.
  const close = near === rig.target && rig.mode === 'orbit' && !rig.flying && d < b.radius * 12
  const dir = close ? at.clone().normalize() : b.sunDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.9).setY(0.22).normalize()
  const dist = b.radius * b.reach * Math.max(1.6, close ? Math.min(d / b.radius, 3.2) : 2.6), pos: Vec3 = [b.pos[0] + dir.x * dist, b.pos[1] + dir.y * dist, b.pos[2] + dir.z * dist]
  const aim = new THREE.Vector3(-dir.x, -dir.y, -dir.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), craft === 'ship' ? 0.32 : 0)
  const view = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), aim, new THREE.Vector3(0, 1, 0)))
  S.setState({ ...clearModes, free: true, pilot: true, selected: null, tour: null, hovered: null, drawer: null, searchOpen: false, modal: null, menuOpen: false, arrival: null })
  rig.enterFree()
  boardShip(craft, pos, view)
  rig.pilot = { step: stepPilot, turn, pos: () => pilot.pos, put: (p) => { pilot.pos = p }, hit: () => { if (!usePilot.getState().auto) { if (pilot.vel.lengthSq() > 0) bump(); pilot.vel.multiplyScalar(0.2) } }, eye: pilot.eye, frame: () => pilot.frame }
  sfx('open')
}
/** Aviso de choque, para que vibre el mando. */
export const onBump = { fire: (): void => undefined }
let bumped = 0
function bump(): void { const t = performance.now(); if (t - bumped > 700) onBump.fire(); bumped = t }
export function exitFree(fly = true): void {
  if (!S.getState().free) return
  rig.pilot = null
  for (const k of Object.keys(MOVE_KEYS) as (keyof typeof MOVE_KEYS)[]) MOVE_KEYS[k] = false
  S.setState({ free: false, pilot: false })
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
  // La primera vez, una guía breve cuando ya se ve el sistema solar.
  rig.flyTo(CENTER, { duration: 6.5, done: () => { if (!S.getState().guided && !S.getState().selected) S.setState({ tutorial: 0 }) } })
}

export function startTour(): void {
  const go = (): void => {
    if (S.getState().free) exitFree(false)
    leaveEpoch()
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
  if (!on && rig.mode === 'geo') rig.flyTo(id)
  S.setState({ xray: on ? null : { body: id, layer: null, angle: 1.9 }, place: null })
  sfx(on ? 'back' : 'open')
}

/** Aparta la cámara para ver la Tierra y la Luna, y entonces lanza el rayo de una a otra. */
export function fireNear(from: string, target: string, speed: number): void {
  S.setState({ ...clearModes, tour: null, light: null, selected: 'earth', panelOpen: false, hovered: null })
  rig.flyToPair('earth', 'moon', () => fireLight(from, target, speed))
}
export function fireLight(from: string, target: string, speed: number): void {
  if (world.mode === 'compare') return
  const a = world.get(from).au, b = world.get(target).au, total = (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * AU_KM) / LIGHT_KM_S
  S.setState({ light: { from, target, speed, startedAt: clock.elapsed, seconds: 0, total } })
  sfx('warp')
}

/** Acerca la cámara a un lugar de la Tierra o de otro mundo desde donde esté. */
export function goToPlace(place: Place): void {
  const s = S.getState(), body = place.body ?? 'earth'
  if (s.free) exitFree(false)
  if (world.mode === 'compare') {
    changeScale(returnScale, body)
    setTimeout(() => goToPlace(place), 700)
    return
  }
  // La ficha del lugar ocupa el sitio de la del planeta.
  S.setState({ ...clearModes, tour: null, light: null, selected: body, panelOpen: false, place, ...(body === 'venus' ? { venusRadar: true } : body === 'titan' ? { titanClear: true } : {}), hovered: null, searchOpen: false, ...(isCompact() ? { drawer: null, menuOpen: false } : {}) })
  sfx('warp')
  rig.canLand = true
  const { km, minKm } = surfaceOf(body)
  rig.flyToGround(body, { lon: place.lon, lat: place.lat, alt: Math.max(minKm / km, Math.min(body === 'earth' ? 9 : GEO_OUT - 0.05, altitudeFor(place.span, rig.camera.aspect, km))) }, () => sfx('arrive'))
}
/** Vuelve a ver el mundo entero. */
export function leaveGround(): void {
  S.setState({ place: null, panelOpen: true })
  sfx('back')
  rig.flyTo(rig.geoBody)
}

/** Se coloca junto a los volcanes o géiseres más activos, con ellos en el borde y a contraluz. */
export function viewPlumes(id: string): void {
  const p = PLUME_VIEW[id]
  if (!p) return
  if (world.mode === 'compare') { changeScale(returnScale, id); setTimeout(() => viewPlumes(id), 700); return }
  leaveEpoch()
  // Con el tiempo acelerado el mundo gira y el chorro se sale de la vista.
  if (S.getState().rateIndex > 0) S.getState().setRate(0, false)
  S.setState({ ...clearModes, tour: null, selected: id, panelOpen: !isCompact(), hovered: null, ...(isCompact() ? { drawer: null, menuOpen: false } : {}) })
  sfx('warp')
  rig.flyToLimb(id, p.lon, p.lat, p.dist, p.above)
}

/** Atraviesa el plano de los anillos de Saturno, entre sus fragmentos. */
export function crossRings(): void {
  if (world.mode === 'compare') { changeScale(returnScale, 'saturn'); setTimeout(crossRings, 700); return }
  leaveEpoch()
  S.setState({ ...clearModes, tour: null, selected: 'saturn', panelOpen: false, hovered: null, drawer: null, ...(isCompact() ? { menuOpen: false } : {}) })
  sfx('warp')
  rig.crossRings()
}

/** Lleva la simulación a una fecha y la deja a tiempo real. */
export function jumpTo(jd: number): void {
  clock.set(jd)
  world.update(0)
  S.getState().setRate(0, false)
  S.setState({ jd: clock.jd, live: false })
}

/** Coloca reloj y cámara en un momento del paso de Apofis o del impacto de DART. */
export function playEncounter(id: EncounterId, moment = 0): void {
  if (S.getState().free) exitFree(false)
  if (world.mode === 'compare') { changeScale(returnScale); setTimeout(() => playEncounter(id, moment), 700); return }
  const e = ENCOUNTERS[id], m = e.moments[moment] ?? e.moments[0], again = S.getState().event === id
  const last = S.getState().closeUp
  if (!S.getState().mission && !S.getState().event) fromNow = clock.live
  S.setState({ ...clearModes, tour: null, light: null, event: id, closeUp: m.crater === true, selected: id === 'apophis' ? 'earth' : e.body, panelOpen: false, hovered: null, searchOpen: false, modal: null, drawer: null, ...(isCompact() ? { menuOpen: false } : {}) })
  sfx('warp')
  jumpTo(m.crater ? craterNoon(m.jd) : m.jd)
  S.getState().setRate(m.rate, false)
  // Al cambiar de momento se respeta el ángulo elegido por el usuario.
  // Con los cometas no: entre un momento y otro cambian la dirección del Sol y el tamaño de la cola.
  if (again && !m.crater && !last && (id === 'apophis' || id === 'dart')) return
  if (id === 'apophis') {
    // Desde un lado de la trayectoria, para que se vea entera, y con la Tierra más bien iluminada.
    const p = new Vector3(...toScene(apophisFromEarth(APOPHIS_CLOSEST)!)), q = new Vector3(...toScene(apophisFromEarth(APOPHIS_CLOSEST + 0.02)!)), sun = world.get('earth').sunDir
    const n = p.clone().cross(q).normalize()
    rig.flyToView('earth', n.multiplyScalar(n.dot(sun) < 0 ? -1 : 1).addScaledVector(sun, 0.45), world.mode === 'real' ? 26 : 13)
  } else if (id !== 'dart') {
    // De lado respecto al Sol y algo por encima del plano de la órbita, para ver la cola entera.
    const s = world.get(id), v = new Vector3(...toScene(motion(id, clock.jd).v)), n = v.cross(s.sunDir).normalize()
    if (n.y < 0) n.negate()
    const tail = activity(id, Math.hypot(...s.au))
    rig.flyToView(id, n.addScaledVector(s.sunDir, 0.35), COMET_MODELS[id]!.strength === 0 ? 11 : tail < 0.03 ? 16 : world.mode === 'real' ? (1.5 * COMET_MODELS[id]!.tailAu * tail * REAL_AU) / s.radius : 70 + 420 * tail)
  } else {
    const s = world.get('dimorphos')
    const u = m.crater ? craterDir() : new Vector3(...toScene(DART_VELOCITY)).negate().normalize()
    const side = s.sunDir.clone().addScaledVector(u, -s.sunDir.dot(u)).normalize()
    if (m.crater) rig.flyToView('dimorphos', u.multiplyScalar(0.8).add(side.multiplyScalar(0.6)), 4.4)
    else {
      // Algo por encima de la órbita, para que Didymos no quede detrás de la nave.
      const pole = new Vector3(0, 1, 0).applyQuaternion(world.get('didymos').quat)
      rig.flyToView('dimorphos', side.addScaledVector(pole, side.dot(pole) < 0 ? -0.9 : 0.9).addScaledVector(u, 0.25), 9)
    }
  }
}
/** Coloca reloj y cámara para ver un suceso del calendario desde el espacio. */
export function watchSky(kind: SkyKind, jd: number, who: string, spot?: { lat: number; lon: number }): void {
  if (kind === 'asteroid') { playEncounter('apophis'); return }
  if (kind === 'solar' || kind === 'lunar') mark(`eclipse:${kind}`)
  if (S.getState().free) exitFree(false)
  if (world.mode === 'compare') { changeScale(returnScale); setTimeout(() => watchSky(kind, jd, who, spot), 700); return }
  // Se llega un poco antes, para verlo ocurrir.
  const lead = kind === 'solar' ? 0.06 : kind === 'lunar' ? 0.08 : 0
  const id = kind === 'solar' || kind === 'season' || kind === 'meteors' ? 'earth' : kind === 'lunar' || kind === 'phase' ? 'moon' : kind === 'comet' ? who : null
  // Hacia dónde queda la sombra de la Luna en el máximo.
  const dir = world.get(id ?? 'earth').sunDir.clone()
  if (spot) { jumpTo(jd); dir.copy(new Vector3(...localDirection(spot.lon, spot.lat)).applyQuaternion(world.get('earth').quat)).addScaledVector(world.get('earth').sunDir, 0.35) }
  jumpTo(jd - lead)
  if (!spot) dir.copy(world.get(id ?? 'earth').sunDir)
  if (!id) { goOverview(); return }
  selectBody(id)
  S.setState({ panelOpen: false })
  if (id === 'earth' || kind === 'lunar') rig.flyToView(id, dir.add(new Vector3(0, 0.1, 0)).normalize(), 4.6)
  if (lead) S.getState().setRate(2, false)
}
export function leaveEncounter(): void {
  const id = S.getState().event
  if (id) selectBody(ENCOUNTERS[id].body)
}

/** Enseña una región: enciende su capa y coloca la cámara donde se entiende mejor. */
export function visitRegion(id: RegionId, step = 0): void {
  if (S.getState().free) exitFree(false)
  if (world.mode === 'compare') { changeScale(returnScale); setTimeout(() => visitRegion(id, step), 700); return }
  leaveEpoch()
  const v = REGIONS[id].views[step] ?? REGIONS[id].views[0], again = S.getState().region === id
  S.setState({ ...clearModes, tour: null, light: null, region: id, regionStep: step, selected: v.body ?? null, panelOpen: false, hovered: null, searchOpen: false, modal: null, ...(isCompact() ? { drawer: null, menuOpen: false } : {}) })
  sfx(again ? 'select' : 'warp')
  const to = v.body ?? CENTER, sun = v.body ? world.get(v.body).sunDir : null
  const { yaw } = rig.cur, now = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), up = new Vector3(0, 1, 0)
  // Desde arriba, con el planeta que manda a la izquierda: sus puntos de Lagrange quedan libres de paneles.
  const lead = id === 'trojans' || (id === 'lagrange' && step === 3) ? 'jupiter' : id === 'lagrange' && step === 0 ? 'earth' : null
  if (lead) now.set(...toScene(world.get(lead).au)).normalize().cross(up).negate()
  // De lado, con el Sol a la izquierda: se ven a la vez la parte aplastada y la cola.
  const side = (d: Vector3, lift: number): Vector3 => new Vector3().crossVectors(d, up).normalize().addScaledVector(up, lift)
  const dir = v.from === 'above' ? up.clone().addScaledVector(now, 0.22) : v.from === 'nose' ? side(new Vector3(...toScene(NOSE)), 0.3) : v.from === 'side' ? side(sun!, 0.22).addScaledVector(sun!, 0.25) : now.addScaledVector(up, 0.42)
  const reach = v.body ? (world.mode === 'real' ? v.span : squeeze(v.span)) : Math.hypot(...heliocentricToScene([v.span, 0, 0], world.mode)) / rig.targetRadius(CENTER)
  rig.flyToView(to, dir, reach * (v.from === 'above' ? 3.25 : 3))
}
/* ---------- Más allá del sistema solar ---------- */
/** Distancia desde la que se ve entero un cúmulo, en veces su tamaño. */
const CLUSTER_FIT = 1.9
// Al alejarse con la rueda, la cámara suelta el cuerpo que seguía: su ficha se cierra.
rig.onLeave = () => { const s = S.getState(); if (s.selected || s.place || s.sat || s.mission || s.event) S.setState({ ...clearModes, region: s.region, deep: s.deep, selected: null, hovered: null }) }
/** Vuelo en marcha a través de una nebulosa o una galaxia. */
let crossing: gsap.core.Tween | null = null
export function stopCrossing(): void { crossing?.kill(); crossing = null; if (S.getState().crossing) S.setState({ crossing: false }) }
function goDeep(target: DeepTarget | null, pc: number, id: string | null, pitch?: number, yaw?: number): void {
  const r = ride
  stopCrossing()
  if (S.getState().free) exitFree(false)
  if (world.mode === 'compare') { changeScale(returnScale); setTimeout(() => goDeep(target, pc, id, pitch, yaw), 700); return }
  leaveEpoch()
  S.setState({ ...clearModes, ...(r?.travel ? { travel: S.getState().travel } : {}), tour: null, light: null, deep: id, deepCard: true, selected: null, panelOpen: false, hovered: null, searchOpen: false, modal: null, ...(isCompact() ? { drawer: null, menuOpen: false } : {}) })
  if (!r) sfx('warp')
  rig.flyDeep(target, pc * rig.aspectFit, { pitch, yaw, ...r })
}
/** Viaja a una estrella, una galaxia o un cúmulo. */
export function visitDeep(id: string): void {
  if (S.getState().holeShow) { stopShow(); S.setState({ holeShow: null }) }
  const p = deepPlace(id), dwarf = p?.kind === 'galaxy' ? swarmOf(id) : undefined
  if (p && dwarf) { const fit = clusterReach(dwarf) * 1.25; goDeep({ id, pos: p.pos, radius: dwarf.half * 0.05, fit }, fit, id, 0.3); return }
  if (p?.kind === 'star') { const r = starBody(p).radius * RSUN_PC; goDeep({ id, pos: p.pos, radius: r }, r * 6.5, id, id === 'star-hl-tauri' ? 0.62 : 0.16); return }
  const n = nebulaOf(id)
  // Se llega por el lado de la Tierra, como en las fotos, y se puede entrar hasta el centro.
  if (p && n) { const { yaw, pitch } = nebulaView(n), fit = n.radius * NEBULA_FIT; goDeep({ id, pos: p.pos, radius: n.radius * 0.03, fit }, fit, id, pitch, yaw); return }
  const c = starClusterOf(id)
  if (p && c) { const fit = clusterReach(c) * CLUSTER_FIT; goDeep({ id, pos: p.pos, radius: c.half * 0.05, fit }, fit, id, 0.12); return }
  if (p?.kind === 'void') { goDeep({ id, pos: p.pos, radius: p.radius * 0.1 }, p.radius * 3.6, id); return }
  if (p?.kind === 'blackhole') { goDeep({ id, pos: p.pos, radius: p.radius, fit: p.radius * HOLE_FIT, close: 1.6 }, p.radius * (holeOf(id)?.merger ? 13 : HOLE_FIT), id, 0.14); return }
  const e = eventOf(id)
  if (p && e) { const x = e.views[0]!; goDeep({ id, pos: p.pos, radius: p.radius, fit: p.radius * x.dist, close: 0.3 }, p.radius * x.dist, id, x.pitch, x.yaw); return }
  const g = galaxyOf(id)
  if (p && g?.id === 'milkyway') { goDeep({ id, pos: p.pos, radius: 800 }, 42e3, id, 0.62); return }
  if (p && g) { const { yaw, pitch } = galaxyView(g), fit = g.radius * GALAXY_FIT; goDeep({ id, pos: p.pos, radius: g.radius * 0.02, fit }, fit, id, pitch, yaw); return }
  if (p?.kind === 'planet') {
    // Se llega por el lado iluminado, con la estrella a un costado.
    const s = systemOf(id)!, x = new Vector3(...planetAt(s, s.planets.find((q) => q.id === id)!))
    goDeep({ id, get pos() { return p.pos }, radius: p.radius }, p.radius * 4.4, id, 0.2, x.lengthSq() > 0 ? anglesOf(x.negate().normalize()).yaw + 0.85 : undefined)
    return
  }
  if (p) goDeep({ id, pos: p.pos, radius: p.kind === 'arm' ? 400 : p.radius * (p.kind === 'cluster' ? 0.05 : 0.4) }, p.radius * (p.kind === 'cluster' && id !== 'great-attractor' ? 1.7 : 2.9), id)
}
/** Distancia segura a un agujero negro, en radios del horizonte: cabe el disco entero. */
const HOLE_FIT = 34
/** Cambia la forma de mirar un agujero negro. */
export function holeView(how: 'orbit' | 'near' | 'safe'): void {
  const id = S.getState().deep, p = id ? deepPlace(id) : undefined
  if (!p || p.kind !== 'blackhole') return
  stopShow()
  S.setState({ holeShow: null })
  sfx('select')
  if (how === 'orbit') { rig.glide = rig.reduced ? null : { yaw: 0.13, pitch: 0, zoom: 0 }; return }
  rig.flyDeep({ id: p.id, pos: p.pos, radius: p.radius, fit: p.radius * HOLE_FIT, close: 1.6 }, p.radius * (how === 'near' ? 7 : holeOf(p.id)?.merger ? 13 : HOLE_FIT) * rig.aspectFit, { duration: how === 'near' ? 9 : 5, pitch: how === 'near' ? 0.2 : 0.14 })
}
/** Pone en marcha una caída, una sonda o una fusión. */
export function playHole(show: HoleShow): void {
  const p = deepPlace(S.getState().deep ?? '')
  if (!p || p.kind !== 'blackhole') return
  sfx('warp')
  // La sonda y la fusión se miran desde una distancia fija.
  if (show !== 'fall') rig.flyDeep({ id: p.id, pos: p.pos, radius: p.radius, fit: p.radius * HOLE_FIT, close: 1.6 }, p.radius * (show === 'merge' ? 11 : 24) * rig.aspectFit, { duration: 1.6, pitch: show === 'merge' ? 0.5 : 0.2 })
  startShow(show)
  S.setState({ holeShow: show })
}
/** Mira el evento que se visita desde otra de sus perspectivas. */
export function eventView(i: number): void {
  const p = deepPlace(S.getState().deep ?? ''), e = eventOf(p?.id), x = e?.views[i]
  if (!p || !e || !x) return
  sfx('select')
  rig.flyDeep({ id: p.id, pos: p.pos, radius: p.radius, fit: p.radius * e.views[0]!.dist, close: 0.3 }, p.radius * x.dist * (x.dist > 2 ? rig.aspectFit : 1), { duration: 2.4, pitch: x.pitch, yaw: x.yaw })
}
/** Entra en una nebulosa por un lado y sale por el otro. Mientras tanto se puede mirar alrededor. */
export function crossNebula(id: string): void {
  const n = nebulaOf(id)
  if (!n) return
  const path = { s: 0 }, { yaw, pitch } = nebulaView(n), target: DeepTarget = { id, get pos() { return crossingPoint(id, path.s) }, radius: n.radius * 0.03, fit: n.radius * NEBULA_FIT }
  goDeep(target, n.radius * 0.06, id, pitch, yaw)
  S.setState({ crossing: true, ...(isCompact() ? { deepCard: false } : {}) })
  crossing = gsap.to(path, { s: 1, delay: 3.5, duration: 40, ease: 'sine.inOut', onUpdate: () => { if (rig.mode !== 'deep') stopCrossing() }, onComplete: () => { stopCrossing(); if (deep.target === target) visitDeep(id) } })
}
/** Atraviesa un cúmulo de estrellas de lado a lado, cerca del centro. */
export function crossCluster(id: string): void {
  const c = starClusterOf(id), p = deepPlace(id)
  if (!c || !p) return
  const path = { s: 0 }, reach = clusterReach(c), dir = new Vector3(...p.pos).normalize(), side = new Vector3(0, 0, 1).cross(dir).normalize()
  const target: DeepTarget = { id, get pos(): [number, number, number] { const x = (path.s * 2 - 1) * reach, y = c.half * 0.35; return [p.pos[0] + dir.x * x + side.x * y, p.pos[1] + dir.y * x + side.y * y, p.pos[2] + dir.z * x + side.z * y] }, radius: c.half * 0.02, fit: reach * CLUSTER_FIT }
  const back = anglesOf(dir.clone().negate().applyMatrix3(GAL_TO_SCENE).applyQuaternion(deepFrame(c.half * 0.1, new Quaternion()).invert()).normalize())
  goDeep(target, c.half * 0.1, id, back.pitch, back.yaw)
  S.setState({ crossing: true, ...(isCompact() ? { deepCard: false } : {}) })
  crossing = gsap.to(path, { s: 1, delay: 3.5, duration: 36, ease: 'sine.inOut', onUpdate: () => { if (rig.mode !== 'deep') stopCrossing() }, onComplete: () => { stopCrossing(); if (deep.target === target) visitDeep(id) } })
}
/** Baja hasta el disco de una galaxia y pasa junto a su centro. En la nuestra, sigue hasta el Sol. */
export function enterGalaxy(id: string): void {
  const g = galaxyOf(id)
  if (!g) return
  if (g.id === 'milkyway') { goOverview(); return }
  const path = { s: 0 }, { yaw, pitch } = diveView(g), target: DeepTarget = { id, get pos() { return divePoint(g, path.s) }, radius: g.radius * 0.02, fit: g.radius * GALAXY_FIT }
  goDeep(target, g.radius * DIVE, id, pitch, yaw)
  S.setState({ crossing: true, ...(isCompact() ? { deepCard: false } : {}) })
  crossing = gsap.to(path, { s: 1, delay: 3.5, duration: 44, ease: 'sine.inOut', onUpdate: () => { if (rig.mode !== 'deep') stopCrossing() }, onComplete: () => { stopCrossing(); if (deep.target === target) visitDeep(id) } })
}
/** Se aleja hasta que cabe todo el sistema de una estrella. */
export function visitSystem(id: string): void {
  const s = systemOf(id)
  if (!s) return
  const r = s.star.radius * RSUN_PC
  goDeep({ id: s.place.id, pos: s.place.pos, radius: r }, Math.max(r * 8, (s.reach * 2.9) / PC_AU), s.place.id, 0.75)
}
/** Abre un planeta o una estrella del catálogo, que se descarga si hace falta. */
export function visitExo(id: string): Promise<void> {
  return loadExo().then(() => { if (deepPlace(id)) visitDeep(id); else S.getState().notify(t('exoMissing')) }).catch(() => S.getState().notify(t('exoError')))
}
export function leaveDeep(): void { S.setState({ deep: null }); sfx('back') }
/** Cambia a uno de los dieciséis niveles, del suelo al universo observable. */
export function visitLevel(level: Level): void {
  const pc = LEVEL_PC[level]
  if (pc) { goDeep(null, pc, null, level === 'arm' ? 1 : level === 'galaxy' ? 0.42 : undefined); return }
  if (level === 'kuiper' || level === 'heliosphere' || level === 'oort') { visitRegion(level); return }
  if (S.getState().free) exitFree(false)
  if (world.mode === 'compare') { changeScale(returnScale); setTimeout(() => visitLevel(level), 700); return }
  if (level === 'surface' || level === 'orbit') {
    const { lon, lat } = rig.mode === 'geo' && rig.geoBody === 'earth' ? rig.geo : { lon: -112.11, lat: 36.1 }
    goToEarth(lon, lat, level === 'surface' ? 12 : 420)
    return
  }
  if (level === 'moon') { selectBody('earth', { zoom: 5 }); S.setState({ panelOpen: false }); return }
  S.setState({ ...clearModes, tour: null, light: null, selected: null, hovered: null, searchOpen: false, modal: null, ...(isCompact() ? { drawer: null, menuOpen: false } : {}) })
  sfx('select')
  rig.flyToView(CENTER, new Vector3(Math.cos(rig.cur.yaw), 0.62, -Math.sin(rig.cur.yaw)), (Math.hypot(...heliocentricToScene([level === 'inner' ? 2.1 : 31, 0, 0], world.mode)) * 2.5) / rig.targetRadius(CENTER))
}
/** Baja sobre la Tierra hasta una altura en kilómetros. */
function goToEarth(lon: number, lat: number, km: number): void {
  S.setState({ ...clearModes, tour: null, light: null, selected: 'earth', panelOpen: false, hovered: null, searchOpen: false, modal: null, ...(isCompact() ? { drawer: null, menuOpen: false } : {}) })
  sfx('select')
  rig.flyToGround('earth', { lon, lat, alt: km / surfaceOf('earth').km })
}
/** Ya se ha salido del sistema solar. */
export const beyond = (): boolean => rig.mode === 'deep' && deep.pc > LEAVE_PC * 0.9

export function leaveRegion(): void {
  const { selected } = S.getState()
  if (selected) selectBody(selected)
  else goOverview()
}

/** Abre una misión en uno de sus momentos. Con `play` avanza sola hasta el último. */
export function playMission(id: MissionId, step = 0, play = S.getState().missionPlay): void {
  if (S.getState().free) exitFree(false)
  if (!orbitsReady()) { readyOrbits().then(() => playMission(id, step, play)).catch(() => S.getState().notify(t('msError'))); return }
  if (world.mode === 'compare') { changeScale(returnScale); setTimeout(() => playMission(id, step, play), 700); return }
  if (!S.getState().mission && !S.getState().event) fromNow = clock.live
  const again = S.getState().mission === id, k = Math.max(0, Math.min(MISSIONS[id].moments.length - 1, step))
  S.setState({ ...clearModes, tour: null, light: null, mission: id, missionStep: k, missionPlay: play, selected: id, panelOpen: false, hovered: null, searchOpen: false, modal: null, ...(isCompact() ? { drawer: null, menuOpen: false } : {}) })
  sfx(again ? 'select' : 'warp')
  showMoment(id, k)
}
export function toggleMission(): void {
  const { mission, missionStep, missionPlay } = S.getState()
  if (!mission) return
  // Desde el último momento se vuelve a empezar.
  if (!missionPlay && missionStep === MISSIONS[mission].moments.length - 1) playMission(mission, 0, true)
  else { S.setState({ missionPlay: !missionPlay }); sfx('click') }
}
export function leaveMission(): void {
  const id = S.getState().mission
  if (id && world.get(id).exists) { S.setState({ mission: null, missionPlay: false }); selectBody(id) }
  else goOverview()
}

const craterDir = (): Vector3 => {
  const [x, y, z] = impactSite()
  return new Vector3(x, z, -y).applyQuaternion(world.get('dimorphos').quat)
}
/** Hora cercana en la que el Sol ilumina de lado la cara del cráter, para que se aprecie. */
function craterNoon(jd: number): number {
  let best = jd, off = Infinity
  for (let i = 0; i < 80; i++) {
    clock.set(jd + i * 0.0125)
    world.update(0)
    const d = Math.abs(craterDir().dot(world.get('dimorphos').sunDir) - 0.5)
    if (d < off) { off = d; best = clock.jd }
  }
  return best
}

/** La Luna vista desde la Tierra o desde el lado contrario. */
export function viewMoon(face: Face): void {
  S.setState({ ...clearModes, tour: null, selected: 'moon', panelOpen: true, hovered: null })
  sfx('select')
  rig.flyTo('moon', { face })
  if (face === 'far' && moonPhase(clock.jd).lit > 0.75) S.getState().notify(t('farDark'))
}

/** De pie en Marte: el cielo calculado para ese lugar y ese momento. */
export type SkyMoment = 'dawn' | 'noon' | 'sunset' | 'night'
export function enterSky(place: Place): void {
  const go = (): void => {
    S.setState({ ...clearModes, sky: place, selected: 'mars', panelOpen: false, drawer: null, hovered: null, searchOpen: false, light: null, tour: null })
    rig.enterSky('mars', place.lon, place.lat, 270)
    skyMoment('sunset')
  }
  // Recién abierta la página, el cielo puede estar aún preparándose: mientras, se sigue viendo la escena.
  const s0 = S.getState(), left = (): boolean => { const s = S.getState(); return s.selected !== s0.selected || s.deep !== s0.deep || s.walk !== s0.walk || s.mission !== s0.mission || s.tour !== s0.tour || s.whatIf !== s0.whatIf || s.region !== s0.region }
  if (!deferred.done.has('mars-sky')) s0.notify(t('skyWait'))
  void deferred.wait('mars-sky', left).then((ok) => {
    if (!ok) { if (!left()) S.getState().notify(t('skyFail')); return }
    sfx('warp')
    S.setState({ veil: true })
    setTimeout(() => { go(); setTimeout(() => S.setState({ veil: false }), 220) }, 340)
  })
}
export function leaveSky(): void {
  const place = S.getState().sky
  if (!place) return
  sfx('back')
  S.setState({ veil: true })
  setTimeout(() => {
    S.setState({ sky: null, place })
    S.getState().setRate(0, false)
    rig.leaveSky()
    setTimeout(() => S.setState({ veil: false }), 160)
  }, 340)
}
/** Adelanta el reloj hasta la próxima vez que el Sol esté así y mira hacia él. */
export function skyMoment(m: SkyMoment): void {
  const { lon, lat } = rig.sky, now = clock.jd
  const goal = { dawn: [2.5, true], noon: [0, true], sunset: [5, false], night: [-14, false] } as const
  const [elevation, rising] = goal[m]
  let at = nextCrossing('mars', lon, lat, now, elevation, rising)
  if (at !== null && m === 'noon') {
    const set = nextCrossing('mars', lon, lat, at, 0, false)
    at = set === null ? at : (at + set) / 2
  }
  if (at === null) { S.getState().notify(t('skyNever')); return }
  clock.set(at)
  world.update(0)
  S.getState().setRate(m === 'noon' || m === 'night' ? 0 : 1, false)
  if (m !== 'night') lookAtSun()
  // A mediodía interesa el paisaje; de noche, el cielo sobre el horizonte.
  if (m === 'noon' || m === 'night') rig.sky.pitch = m === 'noon' ? 6 : 18
  S.setState({ jd: clock.jd, live: false })
}
/** Gira la vista hacia el Sol, con el horizonte en el tercio inferior. */
export function lookAtSun(): void {
  const { lon, lat } = rig.sky, s = subsolar('mars', clock.jd), D = Math.PI / 180, h = (s.lon - lon) * D
  const east = Math.cos(s.lat * D) * Math.sin(h), north = Math.sin(s.lat * D) * Math.cos(lat * D) - Math.cos(s.lat * D) * Math.sin(lat * D) * Math.cos(h)
  const up = Math.asin(Math.sin(s.lat * D) * Math.sin(lat * D) + Math.cos(s.lat * D) * Math.cos(lat * D) * Math.cos(h)) / D
  rig.sky.yaw = (Math.atan2(east, north) / D + 360) % 360
  rig.sky.pitch = Math.max(8, Math.min(75, up))
  rig.sky.fov = 55
}

/** Carga lo que piden las capas activas de la Tierra. */
let satRun = 0
async function syncLayers(): Promise<void> {
  const { geoView: g, phase } = S.getState()
  if (phase !== 'explore') return
  readyOrbits().catch(() => undefined)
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
