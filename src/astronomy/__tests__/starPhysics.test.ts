import { describe, expect, it } from 'vitest'
import { axisOf, blackbody, equilibrium, habitableZone, luminosityOf, radiusFromMass, radiusOf, starClass, temperatureOf, worldKind } from '../starPhysics'

describe('física estelar', () => {
  it('reproduce el Sol', () => {
    expect(temperatureOf(0.65)).toBeGreaterThan(5650); expect(temperatureOf(0.65)).toBeLessThan(5900)
    expect(luminosityOf(4.83, 5772)).toBeCloseTo(1, 1)
    expect(radiusOf(1, 5772)).toBeCloseTo(1, 6)
  })
  it('acierta el tamaño de Sirio y de Arturo a partir de brillo y color', () => {
    const s = radiusOf(luminosityOf(1.45, 9850), 9850); expect(s).toBeGreaterThan(1.5); expect(s).toBeLessThan(1.9)
    const a = radiusOf(luminosityOf(-0.31, 4286), 4286); expect(a).toBeGreaterThan(22); expect(a).toBeLessThan(29)
  })
  it('sitúa la zona habitable del Sol y la Tierra dentro', () => {
    const [i, o] = habitableZone(1, 5780)!
    expect(i).toBeCloseTo(0.975, 2); expect(o).toBeCloseTo(1.706, 2)
    expect(habitableZone(1, 12000)).toBeNull()
  })
  it('cumple la tercera ley de Kepler y la temperatura de equilibrio de la Tierra', () => {
    expect(axisOf(365.25, 1)).toBeCloseTo(1, 6)
    expect(equilibrium(1, 1)).toBeCloseTo(255, -1)
    expect(radiusFromMass(1)).toBeCloseTo(1, 1)
    expect(radiusFromMass(317.8)).toBeGreaterThan(11)
  })
  it('clasifica mundos y estrellas', () => {
    expect([worldKind(1, 255), worldKind(1.6, 270), worldKind(1.875, 1958), worldKind(12.7, 1209), worldKind(8.4, 206), worldKind(2.4, 284), worldKind(0.75, 171)]).toEqual(['rocky', 'superearth', 'lava', 'hot', 'giant', 'neptune', 'frozen'])
    expect([starClass('M5.5Ve', 2900, 0.15), starClass('G2V', 5770, 1), starClass('K1.5III', 4286, 25), starClass('B8Ia', 12100, 78), starClass('M1-M2Ia-ab', 3600, 764), starClass('DA2', 25000, 0.008), starClass('T8', 750, 0.1), starClass('WN5h', 46000, 40)]).toEqual(['red', 'main', 'redgiant', 'super', 'super', 'white', 'brown', 'wolfrayet'])
    expect(blackbody(3000)[2]).toBeLessThan(0.6)
  })
})
