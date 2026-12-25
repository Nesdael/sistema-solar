/** Botones y palancas de un mando: reparto, zona muerta y foco. Cálculo puro. */
import type { L } from '@/data/types'

export type PadSet = 'both' | 'look' | 'ship' | 'walk'
export type PadAction = 'menu' | 'back' | 'open' | 'pause' | 'free' | 'home' | 'prev' | 'next' | 'faster' | 'slower' | 'orbits' | 'labels'
  | 'up' | 'down' | 'rollL' | 'rollR' | 'focus' | 'auto' | 'brake' | 'view' | 'jump' | 'sink' | 'fly' | 'lamp'
interface Def { set: PadSet; name: L; button: number }
/** Numeración del «mando estándar» de la Gamepad API. Los botones se reparten por conjuntos: uno vale para cosas distintas al volar y al mirar. */
export const PAD_ACTIONS: Record<PadAction, Def> = {
  menu: { set: 'both', name: ['Moverse por los menús', 'Move through the menus'], button: 9 }, back: { set: 'both', name: ['Volver o cerrar', 'Back or close'], button: 1 },
  open: { set: 'look', name: ['Abrir la ficha o los menús', 'Open the panel or menus'], button: 0 }, pause: { set: 'look', name: ['Pausar el tiempo', 'Pause time'], button: 2 }, free: { set: 'look', name: ['Cámara libre', 'Free camera'], button: 3 }, home: { set: 'look', name: ['Vista general', 'Overview'], button: 8 },
  prev: { set: 'look', name: ['Mundo anterior', 'Previous world'], button: 14 }, next: { set: 'look', name: ['Mundo siguiente', 'Next world'], button: 15 }, faster: { set: 'look', name: ['Tiempo más rápido', 'Faster time'], button: 12 }, slower: { set: 'look', name: ['Tiempo más lento', 'Slower time'], button: 13 },
  orbits: { set: 'look', name: ['Líneas de las órbitas', 'Orbit lines'], button: 4 }, labels: { set: 'look', name: ['Nombres', 'Names'], button: 5 },
  up: { set: 'ship', name: ['Subir', 'Go up'], button: 5 }, down: { set: 'ship', name: ['Bajar', 'Go down'], button: 4 }, rollL: { set: 'ship', name: ['Ladear a la izquierda', 'Roll left'], button: 14 }, rollR: { set: 'ship', name: ['Ladear a la derecha', 'Roll right'], button: 15 },
  focus: { set: 'ship', name: ['Mirar al destino', 'Face the destination'], button: 12 }, auto: { set: 'ship', name: ['Piloto automático', 'Autopilot'], button: 0 }, brake: { set: 'ship', name: ['Frenar en seco', 'Full stop'], button: 2 }, view: { set: 'ship', name: ['Dentro o fuera de la nave', 'Inside or outside view'], button: 3 },
  jump: { set: 'walk', name: ['Saltar o subir', 'Jump or go up'], button: 0 }, sink: { set: 'walk', name: ['Bajar', 'Go down'], button: 4 }, fly: { set: 'walk', name: ['Volar o caminar', 'Fly or walk'], button: 3 }, lamp: { set: 'walk', name: ['Linterna', 'Torch'], button: 2 },
}
export const PAD_SETS: { id: PadSet; name: L }[] = [{ id: 'both', name: ['Siempre', 'Always'] }, { id: 'look', name: ['Al mirar mundos', 'Looking at worlds'] }, { id: 'ship', name: ['Cámara libre y nave', 'Free camera and spacecraft'] }, { id: 'walk', name: ['En la superficie', 'On the surface'] }]
export type PadMap = Record<PadAction, number>
export const PAD_IDS = Object.keys(PAD_ACTIONS) as PadAction[]
export const DEFAULT_MAP = Object.fromEntries(PAD_IDS.map((a) => [a, PAD_ACTIONS[a].button])) as PadMap

/** Los gatillos aceleran y frenan siempre: no se pueden repartir. */
export const TRIGGERS = [6, 7] as const
const meet = (a: PadSet, b: PadSet): boolean => a === b || a === 'both' || b === 'both'

/** Asigna un botón. Si ya lo usaba otra acción del mismo conjunto, se intercambian; si con eso chocara otra más, no cambia nada. */
export function assign(map: PadMap, action: PadAction, button: number): PadMap {
  if (button < 0 || button > 16 || (TRIGGERS as readonly number[]).includes(button) || map[action] === button) return map
  const out = { ...map, [action]: button }, set = PAD_ACTIONS[action].set
  for (const o of PAD_IDS) if (o !== action && map[o] === button && meet(PAD_ACTIONS[o].set, set)) out[o] = map[action]
  return clash(out) ? map : out
}
export function clash(map: PadMap): boolean {
  return PAD_IDS.some((a, i) => PAD_IDS.slice(i + 1).some((b) => map[a] === map[b] && meet(PAD_ACTIONS[a].set, PAD_ACTIONS[b].set)))
}
/** Reparto guardado, solo si sigue siendo válido. */
export function readMap(v: unknown): PadMap {
  const m = { ...DEFAULT_MAP }
  if (typeof v !== 'object' || v === null) return m
  for (const a of PAD_IDS) { const b = (v as Record<string, unknown>)[a]; if (typeof b === 'number' && Number.isInteger(b) && b >= 0 && b <= 16 && b !== 6 && b !== 7) m[a] = b }
  return clash(m) ? { ...DEFAULT_MAP } : m
}

/** Zona muerta circular con respuesta suave: poco recorrido, poco movimiento. */
export function shape(x: number, y: number, dead: number): [number, number] {
  const r = Math.hypot(x, y)
  if (!(r > dead)) return [0, 0]
  const k = Math.min(1, (r - dead) / (1 - dead)) ** 1.6 / r
  return [x * k, y * k]
}

const XBOX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Xbox']
const SONY = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS']
const SWITCH = ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→', 'Home']
export type PadBrand = 'xbox' | 'sony' | 'switch'
export const brandOf = (id: string): PadBrand => (/054c|dualshock|dualsense|playstation|sony/i.test(id) ? 'sony' : /057e|nintendo|switch|joy-con/i.test(id) ? 'switch' : 'xbox')
export const buttonName = (n: number, brand: PadBrand): string => (brand === 'sony' ? SONY : brand === 'switch' ? SWITCH : XBOX)[n] ?? String(n)

export interface Rect { x: number; y: number; w: number; h: number }
/** El siguiente control en una dirección: el más cercano que quede de ese lado y mejor alineado. */
export function nextRect(from: Rect, list: readonly Rect[], dx: number, dy: number): number {
  let best = -1, score = Infinity
  const cx = from.x + from.w / 2, cy = from.y + from.h / 2
  list.forEach((r, i) => {
    const x = r.x + r.w / 2 - cx, y = r.y + r.h / 2 - cy, along = x * dx + y * dy
    if (along < 4) return
    // Lo que sobresale de la banda del control actual cuenta como desvío.
    const off = dx ? Math.max(0, Math.abs(y) - (from.h + r.h) / 2) : Math.max(0, Math.abs(x) - (from.w + r.w) / 2)
    const s = along + off * 3 + (dx ? Math.abs(y) : Math.abs(x)) * 0.15
    if (s < score) { score = s; best = i }
  })
  return best
}
