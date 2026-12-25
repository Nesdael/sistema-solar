import type { SpeedId } from '@/data/speeds'
import type { HolePart } from '@/data/blackHoles'
import type { HoleShow } from '@/engine/hole'
import type { Level } from '@/astronomy/cosmos'
import { create } from 'zustand'
import type { PlanetId } from '@/astronomy/planets'
import { clock, RATES } from '@/engine/clock'
import type { EncounterId } from '@/data/encounters'
import type { Stop } from '@/data/cine'
import type { L } from '@/data/types'
import type { MissionId } from '@/data/missions'
import type { RegionId } from '@/data/regions'
import type { LabelGroup } from '@/engine/labelLayout'
import type { Place } from '@/engine/geo'
import type { SatGroup } from '@/engine/satellites'
import type { QualityName, QualitySetting } from '@/engine/quality'
import type { ScaleMode } from '@/engine/scale'

export type Lang = 'es' | 'en'
export type MenuCategory = 'explore' | 'experiences' | 'science' | 'learning' | 'personal' | 'view'
export type Drawer = MenuCategory | 'history' | 'cine' | 'cameras' | 'photos' | 'planets' | 'moons' | 'asteroids' | 'missions' | 'favorites' | 'lab' | 'orbits' | 'labels' | 'earth' | 'world' | 'regions' | 'scales' | 'stars' | 'exo' | 'nebulae' | 'galaxies' | 'structures' | 'cosmology' | 'trips' | 'holes' | 'events' | 'almanac' | 'orion' | null
export type Modal = 'settings' | 'app' | 'pad' | 'help' | 'date' | 'credits' | 'share' | null
export type Lab = 'weight' | 'age' | 'birth' | 'jump' | 'light' | 'align'

/** Qué se dibuja sobre las órbitas. `span`: días de los tramos anterior y futuro; 0 es una órbita completa. */
export interface OrbitView { direction: boolean; incline: boolean; apsides: boolean; past: boolean; future: boolean; span: number }
/** Aspecto de los nombres. `off`: categorías ocultas; `hidden`: cuerpos ocultos uno a uno. */
export interface LabelView { size: number; backdrop: boolean; off: LabelGroup[]; hidden: string[] }
/** Capas de la Tierra. `groups`: grupos de satélites artificiales visibles. */
export interface GeoView { borders: boolean; cities: boolean; grid: boolean; sats: boolean; groups: SatGroup[] }
/** Rótulos de los demás mundos: aterrizajes y nombres del terreno. */
export interface WorldView { sites: boolean; names: boolean; grid: boolean }
export interface Travel { from: string; to: string; km: number; progress: number; speed: SpeedId; /** Lo que duraría a esa velocidad; nulo si no se llegaría. */ seconds: number | null }
export interface LightRun { from: string; target: string; speed: number; startedAt: number; seconds: number; total: number }
export interface AudioPrefs { enabled: boolean; music: number; fx: number; voice: number }

/** Lo último elegido en el buscador; los lugares se guardan enteros. */
export interface Recent { id: string; place?: Place }

/** Posición de cámara guardada: ruta y parámetros, como en un enlace. */
export interface SavedView { id: number; name: string; link: string }
export interface MyTour { id: number; name: string; stops: { ref: string; seconds: number }[] }
/** Recorrido cinematográfico en marcha. */
export interface Cine { name: L; stops: readonly Stop[]; step: number; playing: boolean; saver: boolean }
export interface Visit { id: string; at: number }

interface Persisted {
  recent: Recent[]; visited: Visit[]; views: SavedView[]; tours: MyTour[]; textSize: number; /** Ya se ha visto la guía inicial. */ guided: boolean
  lang: Lang; quality: QualitySetting; favorites: string[]; showOrbits: boolean; orbitView: OrbitView; showLabels: boolean; labelView: LabelView; geoView: GeoView; worldView: WorldView; regionView: RegionId[]; reducedMotion: boolean; audioLevels: Omit<AudioPrefs, 'enabled'>; weight: number; /** Nebulosas con colores parecidos a los naturales. */ nebulaScience: boolean
}
const KEY = 'orbita:v1'
const defaults: Persisted = {
  recent: [], visited: [], views: [], tours: [], textSize: 1, guided: false, lang: 'es', quality: 'auto', favorites: [], showOrbits: true, orbitView: { direction: true, incline: false, apsides: false, past: false, future: false, span: 365.25 }, showLabels: true, labelView: { size: 1, backdrop: true, off: [], hidden: [] }, geoView: { borders: false, cities: true, grid: false, sats: false, groups: ['visual', 'gnss', 'weather', 'geo'] }, worldView: { sites: true, names: true, grid: false }, regionView: ['mainbelt', 'trojans', 'kuiper'], audioLevels: { music: 0.6, fx: 0.5, voice: 1 }, weight: 70, nebulaScience: false,
  reducedMotion: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
}
function readPersisted(): Persisted {
  try {
    return { ...defaults, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Persisted>) }
  } catch {
    return defaults
  }
}

export interface AppState extends Persisted {
  phase: 'loading' | 'welcome' | 'explore'
  /** Descarga inicial y sombreadores compilados, de 0 a 1. */
  progress: number
  compiled: number
  /** Hay datos suficientes para montar la escena 3D. */
  stage: boolean
  /** Panel de diagnóstico (F3). */
  diagnostics: boolean
  resolved: QualityName
  scale: ScaleMode
  compareIds: string[]
  compareData: boolean
  selected: string | null
  hovered: string | null
  /** Cuerpos vistos en esta sesión, para volver al anterior. */
  trail: string[]
  /** Sin interfaz (H), modo foto y recorrido cinematográfico. */
  clean: boolean
  photo: boolean
  cine: Cine | null
  /** Paso de la guía inicial, si está abierta. */
  tutorial: number | null
  panelOpen: boolean
  drawer: Drawer
  lab: Lab
  menuOpen: boolean
  modal: Modal
  searchOpen: boolean
  free: boolean
  /** Con la nave o fuera de ella: una cámara libre con mandos propios. */
  pilot: boolean
  veil: boolean
  travel: Travel | null
  /** Recién llegado de un viaje. */
  arrival: Omit<Travel, 'progress'> | null
  tripPlan: { from: string; to: string }
  tripSpeed: SpeedId
  /** Fenómenos que se dibujan alrededor de un agujero negro. */
  holeView: Record<HolePart, boolean>
  holeShow: HoleShow | null
  tour: { step: number; playing: boolean } | null
  narration: boolean
  xray: { body: string; layer: number | null; angle: number } | null
  venusRadar: boolean
  /** Titán sin su bruma. */
  titanClear: boolean
  /** Relámpagos hipotéticos de Venus y exosfera realzada de Mercurio. */
  venusBolts: boolean
  exosphere: boolean
  /** Lugar de Marte desde el que se mira el cielo. */
  sky: Place | null
  light: LightRun | null
  /** Suceso que se está viendo: el paso de Apofis o el impacto de DART. */
  event: EncounterId | null
  /** Escenario del laboratorio abierto, que ocupa toda la pantalla y detiene la simulación principal. */
  whatIf: string | null
  /** El observatorio está abierto. */
  observatory: boolean
  /** Mundo que se explora a pie. */
  walk: string | null
  /** Abierta la vida de una estrella. */
  life: boolean
  /** Abierta la historia del universo. */
  history: boolean
  /** Tema abierto de «Más allá de lo conocido». */
  beyond: string | null
  /** Comparador del universo a pantalla completa. */
  versus: boolean
  /** Academia abierta: vacío, su portada; si no, el curso o la pestaña. */
  academy: string | null
  /** Región que se está visitando y vista elegida. */
  region: RegionId | null
  regionStep: number
  /** La galaxia visitada gira. */
  galaxySpin: boolean
  /** Se está atravesando una nebulosa o una galaxia. */
  crossing: boolean
  /** Lugar visitado fuera del sistema solar, nivel de escala actual y distancia de la cámara a lo que mira, en pársecs. */
  deep: string | null
  /** Ficha del lugar o del nivel a la vista. */
  deepCard: boolean
  level: Level
  camPc: number
  /** Misión que se está viendo, su momento y si avanza sola. */
  mission: MissionId | null
  missionStep: number
  missionPlay: boolean
  /** Ya se conocen los años en órbita de Galileo, Cassini y Juno. */
  orbits: boolean
  /** El suceso muestra el cráter de cerca. */
  closeUp: boolean
  rateIndex: number
  reverse: boolean
  paused: boolean
  /** Copia de baja frecuencia del reloj para la interfaz. */
  jd: number
  live: boolean
  limited: boolean
  camDistKm: number | null
  /** Vista del suelo: mundo, punto central y altura. Nula fuera de ella. */
  geo: { body: string; lon: number; lat: number; km: number; imagery: boolean; failed: boolean } | null
  /** Lugar elegido en el buscador. */
  place: Place | null
  /** Satélite artificial elegido o señalado. */
  sat: string | null
  satHover: string | null
  satStatus: 'idle' | 'loading' | 'ready' | 'error'
  audio: boolean
  toast: { id: number; text: string } | null
  alignIds: PlanetId[]

  set: (p: Partial<AppState>) => void
  setRate: (i: number, reverse?: boolean) => void
  togglePause: () => void
  toggleFavorite: (id: string) => void
  toggleCompare: (id: string) => void
  notify: (text: string) => void
}

let toastId = 0

export const useApp = create<AppState>()((set, get) => ({
  ...readPersisted(),
  phase: 'loading', progress: 0, compiled: 0, stage: false, diagnostics: false, resolved: 'medium', scale: 'visual',
  compareIds: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
  compareData: false,
  selected: null, hovered: null, trail: [], tutorial: null, clean: false, photo: false, cine: null, panelOpen: true, drawer: null, lab: 'weight', menuOpen: typeof innerWidth === 'number' ? innerWidth > 900 : true, modal: null, searchOpen: false,
  free: false, pilot: false, whatIf: null, observatory: false, walk: null, life: false, history: false, beyond: null, versus: false, academy: null, veil: false, travel: null, arrival: null, tripPlan: { from: 'earth', to: 'mars' }, tripSpeed: 'light', holeView: { lens: true, disc: true, doppler: true, shift: true, jets: true, grid: false }, holeShow: null, tour: null, narration: false, xray: null, venusRadar: false, titanClear: false, venusBolts: false, exosphere: false, sky: null, light: null, event: null, crossing: false, galaxySpin: false, region: null, regionStep: 0, deep: null, deepCard: true, level: 'outer', camPc: 1e-3, mission: null, missionStep: 0, missionPlay: false, orbits: false, closeUp: false,
  rateIndex: 0, reverse: false, paused: false, jd: clock.jd, live: true, limited: false, camDistKm: null, geo: null, place: null, sat: null, satHover: null, satStatus: 'idle', audio: false, toast: null,
  alignIds: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn'],

  set: (p) => set(p),
  setRate: (i, reverse = get().reverse) => {
    const k = Math.max(0, Math.min(RATES.length - 1, i))
    clock.rate = RATES[k]! * (reverse ? -1 : 1)
    if (clock.rate !== 1) clock.live = false
    clock.paused = false
    set({ rateIndex: k, reverse, paused: false })
  },
  togglePause: () => {
    clock.paused = !clock.paused
    if (clock.paused) clock.live = false
    set({ paused: clock.paused })
  },
  toggleFavorite: (id) => set((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] })),
  toggleCompare: (id) => set((s) => {
    const on = s.compareIds.includes(id)
    if (on && s.compareIds.length <= 2) return s
    return { compareIds: on ? s.compareIds.filter((c) => c !== id) : [...s.compareIds, id] }
  }),
  notify: (text) => set({ toast: { id: ++toastId, text } }),
}))

/** Se apunta cada cuerpo que se abre, salvo los que pasan solos en el recorrido. */
useApp.subscribe((s, p) => {
  if (!s.selected || s.selected === p.selected || s.tour || s.cine) return
  const id = s.selected, trail = s.trail.at(-1) === id ? s.trail : [...s.trail, id].slice(-40)
  useApp.setState({ trail, visited: [{ id, at: Date.now() }, ...s.visited.filter((v) => v.id !== id)].slice(0, 40) })
})

useApp.subscribe((s, p) => {
  const keys = Object.keys(defaults) as (keyof Persisted)[]
  if (keys.every((k) => s[k] === p[k])) return
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keys.map((k) => [k, s[k]]))))
  } catch { /* almacenamiento no disponible */ }
})
