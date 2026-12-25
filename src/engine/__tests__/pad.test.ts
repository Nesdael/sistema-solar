import { describe, expect, it } from 'vitest'
import { assign, brandOf, buttonName, clash, DEFAULT_MAP, nextRect, PAD_IDS, readMap, shape } from '../padMap'

describe('mandos', () => {
  it('el reparto inicial no tiene botones repetidos', () => expect(clash(DEFAULT_MAP)).toBe(false))
  it('cambia un botón y lo intercambia con quien lo usaba', () => {
    const m = assign(DEFAULT_MAP, 'pause', DEFAULT_MAP.free)
    expect(m.pause).toBe(DEFAULT_MAP.free); expect(m.free).toBe(DEFAULT_MAP.pause); expect(m.view).toBe(DEFAULT_MAP.view); expect(clash(m)).toBe(false)
  })
  it('nunca deja dos acciones con el mismo botón', () => {
    for (let b = -1; b < 20; b++) for (const a of PAD_IDS) { const m = assign(DEFAULT_MAP, a, b); expect(clash(m), `${a} ${b}`).toBe(false); expect(m[a]).not.toBe(6) }
  })
  it('descarta un reparto guardado que no vale', () => {
    expect(readMap(null)).toEqual(DEFAULT_MAP); expect(readMap({ menu: 1, back: 1 })).toEqual(DEFAULT_MAP); expect(readMap({ pause: 'x', free: 99 })).toEqual(DEFAULT_MAP); expect(readMap({ pause: 10 }).pause).toBe(10)
  })
  it('la zona muerta quita el temblor y conserva el tope y la dirección', () => {
    expect(shape(0.1, -0.05, 0.14)).toEqual([0, 0]); expect(shape(NaN, 0, 0.14)).toEqual([0, 0])
    expect(shape(1, 0, 0.14)[0]).toBeCloseTo(1); expect(Math.hypot(...shape(0.9, 0.9, 0.14))).toBeCloseTo(1)
    const [x, y] = shape(0.3, 0.6, 0.14); expect(y / x).toBeCloseTo(2); expect(Math.hypot(x, y)).toBeLessThan(0.67)
  })
  it('usa los nombres de cada marca', () => {
    expect(buttonName(0, brandOf('Xbox 360 Controller (XInput STANDARD GAMEPAD)'))).toBe('A')
    expect(buttonName(0, brandOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'))).toBe('✕')
    expect(buttonName(0, brandOf('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'))).toBe('B')
  })
  it('el foco va al control más cercano en esa dirección', () => {
    const at = (x: number, y: number) => ({ x, y, w: 40, h: 40 }), list = [at(100, 0), at(60, 200), at(0, 50), at(-80, 0)]
    expect(nextRect(at(0, 0), list, 1, 0)).toBe(0); expect(nextRect(at(0, 0), list, 0, 1)).toBe(2); expect(nextRect(at(0, 0), list, -1, 0)).toBe(3); expect(nextRect(at(0, 0), list, 0, -1)).toBe(-1)
  })
})
