import { describe, expect, it } from 'vitest'
import { apsides, helioElements, type Apsis } from '../apsides'
import { AU_KM } from '../constants'
import { relativePosition } from '../ephemeris'
import { jdFromMs } from '../time'

const jd = (s: string): number => jdFromMs(Date.parse(s))
const hours = (a: number, b: number): number => Math.abs(a - b) * 24

describe('perihelio y afelio', () => {
  it('acierta los de la Tierra en 2026 y 2027 con pocas horas de error', () => {
    const a = apsides('earth', jd('2026-01-01'))!
    expect(hours(a.peri.jd, jd('2026-01-03T17:15Z'))).toBeLessThan(4)
    expect(hours(a.aph!.jd, jd('2026-07-06T17:30Z'))).toBeLessThan(4)
    expect(a.peri.au).toBeCloseTo(0.9833, 3)
    expect(hours(apsides('earth', jd('2026-12-22'))!.peri.jd, jd('2027-01-03T02:33Z'))).toBeLessThan(4)
  })
  it('acierta el perigeo lunar del 1 de enero de 2026', () => {
    const a = apsides('moon', jd('2026-01-01'))!
    expect(hours(a.peri.jd, jd('2026-01-01T21:44Z'))).toBeLessThan(3)
    expect(Math.abs(a.peri.au * AU_KM - 360_348)).toBeLessThan(300)
  })
  it('sitúa Marte, Júpiter y los cometas dentro de la precisión anunciada', () => {
    const days = (id: string, from: string, real: string): number => hours(apsides(id, jd(from))!.peri.jd, jd(real)) / 24
    expect(days('mars', '2022-01-01', '2022-06-21')).toBeLessThan(1.5)
    expect(days('jupiter', '2022-06-01', '2023-01-21')).toBeLessThan(20)
    expect(days('encke', '2026-12-22', '2027-02-10')).toBeLessThan(2)
    expect(days('halley', '2026-12-22', '2061-07-28')).toBeLessThan(1)
  })
  it.each(['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'ceres', 'churyumov', 'moon', 'io', 'titan'])('en %s devuelve fechas futuras y extremos reales', (id) => {
    const from = jd('2026-12-22')
    const a = apsides(id, from) as { peri: Apsis; aph: Apsis }
    const r = (t: number): number => Math.hypot(...relativePosition(id, t)!)
    expect(a.peri.jd).toBeGreaterThanOrEqual(from)
    expect(a.aph.jd).toBeGreaterThanOrEqual(from)
    const step = Math.abs(a.aph.jd - a.peri.jd) * 0.1
    for (const s of [-step, step]) {
      expect(r(a.peri.jd + s)).toBeGreaterThan(a.peri.au)
      // Júpiter alarga la órbita de 67P justo en su próximo afelio: después de él sigue alejándose un poco.
      if (id !== 'churyumov' || s < 0) expect(r(a.aph.jd + s)).toBeLessThan(a.aph.au)
    }
  })
  it('no los da donde no tienen sentido', () => {
    expect(apsides('voyager1', jd('2026-12-22'))).toBeNull()
    expect(apsides('iss', jd('2026-12-22'))).toBeNull()
    expect(helioElements('moon', jd('2026-12-22'))).toBeNull()
  })
})
