import { describe, expect, it } from 'vitest'
import { dailySun, daylight, marsSea, ringAltitude, stillSea, sunLatitude, yearSun } from '../whatIfWorlds'
import { solar } from '../labBodies'

describe('mundos cambiados', () => {
  it('con el día de 24 horas el mar se queda donde está', () => {
    const s = stillSea(24)
    expect(s.rise).toBeCloseTo(0, 6)
    expect(s.base).toBeCloseTo(0, 2)
  })
  it('sin rotación el mar sube en los polos y deja seco el ecuador', () => {
    const s = stillSea(8766)
    expect(s.rise + s.base).toBeGreaterThan(5)
    expect(s.shore).toBeGreaterThan(20)
    expect(s.shore).toBeLessThan(50)
    expect(stillSea(48).shore).toBeLessThan(s.shore)
  })
  it('la luz del año en los polos supera a la del ecuador a partir de unos 54 grados', () => {
    expect(yearSun(90, 23.4) / yearSun(0, 23.4)).toBeLessThan(0.5)
    expect(yearSun(90, 50)).toBeLessThan(yearSun(0, 50))
    expect(yearSun(90, 58)).toBeGreaterThan(yearSun(0, 58))
  })
  it('horas de luz y luz diaria', () => {
    expect(daylight(40, 0)).toBeCloseTo(12, 6)
    expect(daylight(40, 23.44)).toBeCloseTo(14.8, 1)
    expect(daylight(80, 23.44)).toBe(24)
    expect(daylight(80, -23.44)).toBe(0)
    expect(dailySun(0, 0)).toBeCloseTo(1 / Math.PI, 6)
  })
  it('el 1 de enero el Sol está sobre el sur', () => {
    const b = solar(['earth']), d = sunLatitude(b[1]!, b[0]!)
    expect(d).toBeLessThan(-22.5)
    expect(d).toBeGreaterThan(-23.5)
  })
  it('desde los polos no se ve un anillo cercano', () => {
    expect(ringAltitude(2.3, 0)).toBeCloseTo(90, 6)
    expect(ringAltitude(2.3, 40)).toBeGreaterThan(20)
    expect(ringAltitude(2.3, 85)).toBeLessThan(0)
  })
  it('el mar de Marte crece con el nivel', () => {
    expect(marsSea(-7).area).toBeLessThan(0.001)
    expect(marsSea(-2.5).area).toBeCloseTo(0.266, 3)
    expect(marsSea(1).depth).toBeGreaterThan(marsSea(0).depth)
  })
})
