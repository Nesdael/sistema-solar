import { describe, expect, it } from 'vitest'
import { depthScale, overlaps, placeLabel, SLOT, type Area, type Slot } from '../labelLayout'

const SIDE: Slot[] = [SLOT.right, SLOT.left, SLOT.below, SLOT.above]
const area = (p: Partial<Area> = {}): Area => ({ w: 1000, h: 600, taken: [], discs: [], ...p })
const at = (x: number, y: number, r = 4) => ({ x, y, r, rx: r })

describe('colocación de los nombres', () => {
  it('usa el lado preferido si está libre', () => {
    expect(placeLabel(at(500, 300), 60, 20, SIDE, null, area())?.slot).toBe(SLOT.right)
  })
  it('pasa a la izquierda junto al borde derecho', () => {
    expect(placeLabel(at(980, 300), 60, 20, SIDE, null, area())?.slot).toBe(SLOT.left)
  })
  it('nunca pisa un panel ni otro nombre', () => {
    const taken = [{ x: 505, y: 200, w: 300, h: 200 }, { x: 380, y: 285, w: 110, h: 30 }]
    const s = placeLabel(at(500, 300), 60, 20, SIDE, null, area({ taken }))
    expect(s === null || taken.every((q) => !overlaps(s.box, q))).toBe(true)
  })
  it('se oculta si no queda sitio', () => {
    expect(placeLabel(at(500, 300), 60, 20, SIDE, null, area({ taken: [{ x: 300, y: 200, w: 400, h: 200 }] }))).toBeNull()
  })
  it('evita tapar otro cuerpo, pero lo admite si no hay alternativa', () => {
    const near = { x: 530, y: 300, r: 4 }
    expect(placeLabel(at(500, 300), 60, 20, SIDE, null, area({ discs: [near] }))?.slot).toBe(SLOT.left)
    expect(placeLabel(at(500, 300), 60, 20, [SLOT.right], null, area({ discs: [near] }))?.slot).toBe(SLOT.right)
  })
  it('no se pone sobre un cuerpo grande ajeno, salvo que el suyo esté delante', () => {
    const big = { x: 560, y: 300, r: 40 }
    expect(placeLabel(at(500, 300), 60, 20, [SLOT.right], null, area({ discs: [big] }))).toBeNull()
    expect(placeLabel(at(540, 300), 60, 20, [SLOT.right], null, area({ discs: [big] }))?.slot).toBe(SLOT.right)
  })
  it('no oscila: conserva su sitio donde uno nuevo no cabría', () => {
    // El vecino queda a 3 px: basta para quedarse, no para entrar.
    const taken = [{ x: 572, y: 290, w: 50, h: 20 }]
    expect(placeLabel(at(500, 300), 60, 20, SIDE, SLOT.right, area({ taken }))?.slot).toBe(SLOT.right)
    expect(placeLabel(at(500, 300), 60, 20, SIDE, null, area({ taken }))?.slot).toBe(SLOT.left)
  })
  it('corre el texto hacia dentro bajo un cuerpo cercano al borde', () => {
    const s = placeLabel(at(20, 300, 30), 120, 20, [SLOT.below], null, area())
    expect(s?.box.x).toBe(8)
  })
  it('reduce el tamaño con la distancia, dentro de unos límites', () => {
    expect(depthScale(100, 100)).toBe(1)
    expect(depthScale(1, 100)).toBe(1.14)
    expect(depthScale(1e9, 100)).toBe(0.86)
  })
})
