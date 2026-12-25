import { describe, expect, it } from 'vitest'
import { ageIn, fits, hawking, jump, nextBirthday, nextEarthBirthday, spinMass } from '../personal'
import { jdFromMs } from '../time'

const jd = (s: string): number => jdFromMs(Date.parse(s))
describe('cuentas personales', () => {
  it('la edad cambia con el año de cada mundo', () => {
    const born = jd('2000-01-01T00:00Z'), now = jd('2026-01-01T00:00Z')
    expect(ageIn(born, now, 365.256)).toBeCloseTo(26, 1)
    expect(ageIn(born, now, 87.969)).toBeCloseTo(107.95, 1)
    expect(ageIn(born, now, 60189)).toBeLessThan(0.16)
    const n = nextBirthday(born, now, 686.98)
    expect(n.age).toBe(14)
    expect(n.jd).toBeGreaterThan(now)
    expect(n.jd - now).toBeLessThanOrEqual(686.98)
  })
  it('en la Tierra cuenta el calendario', () => {
    const n = nextEarthBirthday(jd('2000-05-10T12:00Z'), jd('2026-05-10T13:00Z'))
    expect(n.age).toBe(27)
    expect(n.jd).toBeCloseTo(jd('2027-05-10T12:00Z'), 6)
    expect(nextEarthBirthday(jd('2000-02-29T00:00Z'), jd('2026-12-25T00:00Z')).jd).toBeCloseTo(jd('2027-03-01T00:00Z'), 6)
  })
  it('se salta seis veces más alto en la Luna', () => {
    const e = jump(3, 9.80665, 6.371e6), m = jump(3, 1.625, 1.7374e6)
    expect(e.height).toBeCloseTo(0.459, 3)
    expect(e.seconds).toBeCloseTo(0.612, 3)
    expect(m.height / e.height).toBeCloseTo(6.03, 1)
  })
  it('de un mundo diminuto se escapa', () => {
    expect(jump(3, 6e-5, 245).escapes).toBe(true)
    // Cerca del límite se sube mucho más que con gravedad constante.
    const g = 0.0057, r = 11000, v = 0.9 * Math.sqrt(2 * g * r), j = jump(v, g, r)
    expect(j.height).toBeGreaterThan(((v * v) / (2 * g)) * 3)
    expect(j.seconds).toBeGreaterThan((2 * v) / g)
    // Las dos fórmulas coinciden donde se juntan.
    const a = jump(Math.sqrt(2 * g * r * 0.99e-5), g, r), b = jump(Math.sqrt(2 * g * r * 1.01e-5), g, r)
    expect(b.seconds / a.seconds).toBeCloseTo(Math.sqrt(1.01 / 0.99), 3)
  })
  it('caben 1,3 millones de Tierras en el Sol', () => {
    expect(fits(695700, 6371)).toBeGreaterThan(1.3e6)
    expect(fits(695700, 6371)).toBeLessThan(1.31e6)
    expect(fits(69911, 6371)).toBeCloseTo(1321, 0)
  })
  it('la masa que mide el giro de la Vía Láctea ronda los 200 000 millones de soles', () => {
    expect(spinMass(230, 50000 * 9.4607e12) / 1.98847e30).toBeGreaterThan(1.7e11)
    expect(spinMass(230, 50000 * 9.4607e12) / 1.98847e30).toBeLessThan(2.1e11)
    expect(hawking(1)).toBeCloseTo(6.17e-8, 10)
  })
})
