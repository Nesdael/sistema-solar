/** Colocación de los nombres en pantalla. Cálculo puro, en píxeles CSS. */
import type { BodyKind } from '@/data'

export type LabelGroup = 'planets' | 'dwarfs' | 'moons' | 'small' | 'craft'
export const GROUP_OF: Record<BodyKind, LabelGroup> = { star: 'planets', planet: 'planets', dwarf: 'dwarfs', tno: 'dwarfs', moon: 'moons', asteroid: 'small', comet: 'small', interstellar: 'small', probe: 'craft', station: 'craft' }

export interface Box { x: number; y: number; w: number; h: number }
export interface Disc { x: number; y: number; r: number }
export interface Anchor extends Disc {
  /** Medio ancho visible: mayor que `r` si el cuerpo tiene anillos. */
  rx: number
}
export const SLOT = { right: 0, left: 1, below: 2, above: 3 } as const
export type Slot = (typeof SLOT)[keyof typeof SLOT]
export interface Spot { slot: Slot; box: Box }
export interface Area { w: number; h: number; taken: readonly Box[]; discs: readonly Disc[] }

const EDGE = 8
const GAP = 5
/** Holgura extra para cambiar de lado: evita que un nombre salte sin parar entre dos sitios. */
const HOLD = 8

export const inside = (b: Box, x: number, y: number): boolean => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h
export const overlaps = (a: Box, b: Box, m = 0): boolean => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m
const covers = (b: Box, d: Disc): boolean => Math.hypot(d.x - Math.max(b.x, Math.min(d.x, b.x + b.w)), d.y - Math.max(b.y, Math.min(d.y, b.y + b.h))) < d.r

export function boxAt(a: Anchor, slot: Slot, w: number, h: number, W: number): Box {
  if (slot === SLOT.right) return { x: a.x + a.rx + GAP, y: a.y - h / 2, w, h }
  if (slot === SLOT.left) return { x: a.x - a.rx - GAP - w, y: a.y - h / 2, w, h }
  // Arriba y abajo el texto puede correrse para no salirse por los lados.
  const x = Math.max(EDGE, Math.min(W - EDGE - w, a.x - w / 2))
  return { x, y: slot === SLOT.below ? a.y + a.r + GAP : a.y - a.r - GAP - h, w, h }
}

/**
 * Primer lado libre según `order`. Prefiere no tapar otros cuerpos; si no hay
 * manera, admite los pequeños: sobre uno grande parecería el nombre de ese. Nunca pisa otro texto ni un panel, ni se sale de la pantalla.
 */
export function placeLabel(a: Anchor, w: number, h: number, order: readonly Slot[], last: Slot | null, area: Area): Spot | null {
  for (const strict of [true, false]) {
    for (const slot of order) {
      const box = boxAt(a, slot, w, h, area.w)
      if (box.x < EDGE || box.y < EDGE || box.x + w > area.w - EDGE || box.y + h > area.h - EDGE) continue
      const m = slot === last ? 0 : HOLD
      if (area.taken.some((q) => overlaps(box, q, m))) continue
      if (area.discs.some((d) => (d.x !== a.x || d.y !== a.y) && (strict || (d.r > 13 && Math.hypot(d.x - a.x, d.y - a.y) > d.r)) && covers(box, d))) continue
      return { slot, box }
    }
  }
  return null
}

/** Tamaño relativo según la distancia a la cámara, comparada con la del punto de mira. */
export const depthScale = (dist: number, ref: number): number => Math.max(0.86, Math.min(1.14, 1 - 0.09 * Math.log2(Math.max(dist, 1e-9) / Math.max(ref, 1e-9))))
