import { describe, expect, it } from 'vitest'
import { lookAt, lookFixed } from '../almanac'
import { altaz, back, constellationAt, dot, faintest, horizon, lens, mul, overlap, passes, project, radec, skyAt, toAltaz, unproject } from '../skyview'
import { jdFromMs } from '../time'

const at = (s: string): number => jdFromMs(Date.parse(s)), MAD = { lat: 40.4, lon: -3.7 }
describe('observatorio', () => {
  it('la matriz coincide con el cálculo directo y es reversible', () => {
    const jd = at('2027-03-01T22:00Z'), m = horizon(MAD, jd), sirius = radec(101.287, -16.716), h = toAltaz(mul(m, sirius)), ref = lookFixed(101.287, -16.716, MAD, jd)
    expect(h.az).toBeCloseTo(ref.az, 2)
    expect(Math.abs(h.alt - ref.alt)).toBeLessThan(0.05)
    expect(dot(back(m, mul(m, sirius)), sirius)).toBeCloseTo(1, 9)
  })
  it('la Estrella Polar está al norte, a la altura de la latitud', () => {
    const h = toAltaz(mul(horizon(MAD, at('2027-01-01T00:00Z')), radec(37.95, 89.264)))
    expect(Math.abs(h.alt - 40.4)).toBeLessThan(0.9)
    expect(Math.min(h.az, 360 - h.az)).toBeLessThan(1.3)
  })
  it('los astros están donde dice la biblioteca', () => {
    const jd = at('2027-08-12T10:00Z'), s = skyAt(MAD, jd)
    for (const id of ['sun', 'venus', 'jupiter'] as const) { const b = s.bodies.find((x) => x.id === id)!, r = lookAt(id, MAD, jd); expect(b.alt).toBeCloseTo(r.alt, 1); expect(b.az).toBeCloseTo(r.az, 1) }
    expect((s.bodies[1]!.size * 2 * 180) / Math.PI).toBeGreaterThan(0.48)
  })
  it('la Luna enseña siempre la misma cara', () => {
    const moon = skyAt(MAD, at('2027-05-05T00:00Z')).bodies[1]!
    expect(-dot(moon.prime, moon.dir)).toBeGreaterThan(0.98)
  })
  it('en el eclipse de 2026 el Sol queda tapado en Burgos', () => {
    expect(skyAt({ lat: 42.34, lon: -3.7 }, at('2026-08-12T18:29:09Z')).eclipse).toBe(1)
    expect(skyAt({ lat: 42.34, lon: -3.7 }, at('2026-08-12T17:00Z')).eclipse).toBe(0)
  })
  it('en un eclipse de Luna su centro está dentro de la sombra', () => {
    const s = skyAt({ lat: 0, lon: -170 }, at('2026-03-03T11:34Z')), moon = s.bodies[1]!, d = Math.acos(dot(moon.dir, s.shadow.dir))
    expect(d + moon.size).toBeLessThan(s.shadow.umbra)
  })
  it('la proyección va y vuelve', () => {
    const l = lens({ az: 130, alt: 35, fov: 100 }, 1200, 700), p = project(l, altaz(160, 20))!, d = unproject(l, p.x, p.y)
    expect(dot(d, altaz(160, 20))).toBeCloseTo(1, 9)
    expect(p.x).toBeGreaterThan(600)
    expect(project(l, altaz(130, 60))!.y).toBeLessThan(350)
  })
  it('el cielo se vacía con la ciudad, la Luna y el día', () => {
    expect(faintest(1, -30, -10, 0)).toBeCloseTo(7.8)
    expect(faintest(9, -30, -10, 0)).toBeLessThan(4.1)
    expect(faintest(1, -30, 60, 1)).toBeLessThan(6)
    expect(faintest(1, 30, -10, 0)).toBeLessThan(-4)
    expect(faintest(1, 30, 30, 0, 1)).toBeGreaterThan(0)
  })
  it('solapes, constelaciones y pasos', () => {
    expect(overlap(1, 1, 2)).toBe(0)
    expect(overlap(1, 1.05, 0)).toBe(1)
    expect(overlap(1, 1, 1)).toBeCloseTo(0.391, 2)
    expect(constellationAt(radec(101.287, -16.716))).toBe('CMa')
    expect(passes(radec(37.95, 89.264), MAD, at('2027-01-01T00:00Z')).set).toBeNull()
    expect(passes('sun', MAD, at('2027-06-21T00:00Z')).topAlt).toBeCloseTo(73, 0)
  })
})
