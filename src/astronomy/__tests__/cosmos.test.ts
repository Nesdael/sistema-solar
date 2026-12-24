import { describe, expect, it } from 'vitest'
import { comoving, CMB_MPC, convert, eclipticToGalactic, equatorialDir, FRAMES, galacticDir, LEVEL_PC, levelAt, lookback, LY_PC, PC_AU, redshiftAt, roundLength, unitFor, type FrameId } from '../cosmos'
import type { Vec3 } from '../constants'

const close = (a: Vec3, b: Vec3, d = 6): void => a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, d))
describe('marcos de referencia', () => {
  it('ida y vuelta entre todos los marcos', () => {
    const ids = Object.keys(FRAMES) as FrameId[]
    for (const a of ids) for (const b of ids) {
      const p: Vec3 = [1.25, -3.5, 0.75], q = convert(convert(p, a, b), b, a)
      // Bajar de megapársecs a UA pierde precisión: por eso cada escala usa su marco.
      const loss = a === 'solar' && b === 'universe' ? 1 : 5
      close(q, p, loss)
    }
  })
  it('el Sol está a 8,18 kpc del centro y una UA no se pierde a escala estelar', () => {
    expect(Math.hypot(...convert([0, 0, 0], 'stars', 'galaxy'))).toBeCloseTo(8.178, 3)
    close(convert([0, 0, 0], 'solar', 'universe'), [0, 0, 0], 12)
    expect(convert([1, 0, 0], 'solar', 'stars')[0] * PC_AU).toBeCloseTo(1, 12)
  })
  it('direcciones conocidas', () => {
    // Centro galáctico, polo norte galáctico y Próxima Centauri (l 313,94, b −1,93).
    close(equatorialDir(266.40499, -28.93617), [1, 0, 0], 3)
    close(equatorialDir(192.85948, 27.12825), [0, 0, 1], 5)
    close(equatorialDir(217.42895, -62.67948), galacticDir(313.94, -1.93), 3)
    // Polo norte de la eclíptica: l 96,38, b 29,81.
    close(eclipticToGalactic([0, 0, 1]), galacticDir(96.38, 29.81), 3)
  })
})
describe('niveles y unidades', () => {
  it('cada encuadre cae en su nivel', () => { for (const [k, pc] of Object.entries(LEVEL_PC)) expect(levelAt(pc)).toBe(k) })
  it('la barra de escala usa números redondos', () => {
    expect(roundLength(3.7e3)).toMatchObject({ value: 2, unit: 'kpc' })
    expect(roundLength(6 * LY_PC)).toMatchObject({ value: 5, unit: 'ly' })
    expect(roundLength(12 / PC_AU)).toMatchObject({ value: 10, unit: 'AU' })
    expect(unitFor(2e9)).toBe('Gpc')
  })
})
describe('cosmología', () => {
  it('coincide con los valores de Planck 2018', () => {
    expect(comoving(1)).toBeGreaterThan(3350); expect(comoving(1)).toBeLessThan(3450)
    expect(Math.abs(comoving(1090) - CMB_MPC)).toBeLessThan(60)
    expect(lookback(1)).toBeCloseTo(7.95, 1)
    expect(lookback(5000)).toBeGreaterThan(13.7); expect(lookback(5000)).toBeLessThan(13.85)
    expect(redshiftAt(comoving(2.5))).toBeCloseTo(2.5, 3)
  })
})
