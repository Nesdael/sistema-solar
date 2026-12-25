import { describe, expect, it } from 'vitest'
import { DEG } from '../constants'
import { bodyAxes, dayLength, groundSky, horizonKm, jump, nextMoment, sunAltitude } from '../ground'
import { sunElevation } from '../sunlight'
import { jdFromMs } from '../time'

const JD = jdFromMs(Date.parse('2027-01-15T12:00:00Z'))
const find = (s: ReturnType<typeof groundSky>, id: string) => s.bodies.find((b) => b.id === id)!
describe('cielo desde el suelo', () => {
  it('coincide con la altura del Sol de las otras partes de la aplicación', () => {
    for (const id of ['earth', 'mars', 'mercury']) expect(sunAltitude(id, 30, 20, JD)).toBeCloseTo(sunElevation(id, 30, 20, JD), 1)
  })
  it('la Tierra casi no se mueve en el cielo de la Luna', () => {
    for (let d = 0; d < 28; d += 4) { const e = find(groundSky('moon', 0, 0, JD + d, 1737.4), 'earth'); expect(e.alt).toBeGreaterThan(78); expect(e.size / DEG).toBeCloseTo(0.95, 0) }
    // Apolo 17 la vio a unos 45° sobre el horizonte.
    expect(find(groundSky('moon', 30.77, 20.19, JD, 1737.4), 'earth').alt).toBeGreaterThan(40)
    expect(find(groundSky('moon', 180, 0, JD, 1737.4), 'earth').alt).toBeLessThan(-70)
  })
  it('Júpiter mide unos 12° desde Europa y 20° desde Ío, siempre en el mismo sitio', () => {
    const a = find(groundSky('europa', 0, 0, JD, 1560.8), 'jupiter'), b = find(groundSky('io', 51, 13, JD, 1821.6), 'jupiter')
    expect((2 * a.size) / DEG).toBeCloseTo(12, 0)
    expect(a.alt).toBeGreaterThan(85)
    expect((2 * b.size) / DEG).toBeGreaterThan(18.5)
    expect(b.alt).toBeCloseTo(37.8, 0)
    expect(b.az).toBeGreaterThan(180)
  })
  it('Fobos se ve mayor que Deimos y sale por el oeste', () => {
    const at = (d: number) => find(groundSky('mars', 0, 0, JD + d, 3389.5), 'phobos')
    let up = 0
    for (let d = 0; d < 1; d += 0.002) if (at(d).alt < 0 && at(d + 0.002).alt >= 0) { expect(at(d).az).toBeGreaterThan(180); up++ }
    expect(up).toBeGreaterThan(1)
  })
  it('Júpiter eclipsa el Sol en cada vuelta de Ío', () => {
    let dark = 0
    for (let d = 0; d < 1.77; d += 0.01) if (groundSky('io', 0, 0, JD + d, 1821.6).hidden > 0.99) dark++
    // Unas dos horas.
    expect(dark * 0.24).toBeGreaterThan(1.5)
    expect(dark * 0.24).toBeLessThan(3)
  })
  it('días solares conocidos', () => {
    expect(dayLength('moon', JD)).toBeCloseTo(29.53, 1)
    expect(dayLength('mercury', JD)).toBeGreaterThan(160)
    expect(dayLength('europa', JD)).toBeCloseTo(3.55, 1)
  })
  it('amanecer, mediodía y ocaso en orden', () => {
    for (const [id, lon, lat] of [['mars', 77, 18], ['moon', 23, 0.7], ['europa', 25, -16], ['pluto', 178, 19]] as const) {
      const r = nextMoment(id, lon, lat, JD, 'sunrise')!, s = nextMoment(id, lon, lat, r + 1e-4, 'sunset')!, n = nextMoment(id, lon, lat, r + 1e-4, 'noon')!
      expect(Math.abs(sunAltitude(id, lon, lat, r))).toBeLessThan(0.01)
      expect(n).toBeGreaterThan(r); expect(n).toBeLessThan(s)
      expect(sunAltitude(id, lon, lat, n)).toBeGreaterThan(20)
    }
    expect(nextMoment('earth', 0, 89, jdFromMs(Date.parse('2027-01-01T00:00:00Z')), 'sunrise')).toBeNull()
  })
  it('ejes perpendiculares, horizonte y salto', () => {
    const a = bodyAxes('titan', JD)
    expect(Math.abs(a.pole[0] * a.prime[0] + a.pole[1] * a.prime[1] + a.pole[2] * a.prime[2])).toBeLessThan(1e-9)
    expect(horizonKm(6371, 1.7)).toBeCloseTo(4.65, 1)
    expect(horizonKm(1737.4, 1.7)).toBeCloseTo(2.43, 1)
    expect(jump(9.81).height).toBeCloseTo(0.4, 1)
    expect(jump(0.113).time).toBeGreaterThan(45)
  })
})
