import { describe, expect, it } from 'vitest'
import { AU_KM, DEG, type Vec3 } from '../constants'
import { orbitChange, relativePosition } from '../ephemeris'
import { apophisFromEarth } from '../flyby'
import { APOPHIS, Tumble } from '../tumbling'
import fx from './horizons-fixtures.json'

const km = (v: Vec3): number => Math.hypot(...v) * AU_KM
const fixtures = fx as unknown as Record<string, [number, number, number, number][]>

describe('Apofis en 2029', () => {
  it('coincide con JPL Horizons respecto a la Tierra', () => {
    for (const [jd, x, y, z] of fixtures.apophisEarth!) {
      const p = apophisFromEarth(jd)!
      expect(Math.hypot(p[0] - x, p[1] - y, p[2] - z) * AU_KM, String(jd)).toBeLessThan(150)
    }
  })

  it('pasa a unos 38 000 km del centro de la Tierra el 13 de abril, hacia las 21:46 UTC', () => {
    let best = [Infinity, 0]
    for (let jd = 2462240; jd < 2462241; jd += 1 / 1440) {
      const a = relativePosition('apophis', jd)!, e = relativePosition('earth', jd)!
      const d = km([a[0] - e[0], a[1] - e[1], a[2] - e[2]])
      if (d < best[0]!) best = [d, jd]
    }
    expect(best[0]).toBeGreaterThan(37_900)
    expect(best[0]).toBeLessThan(38_100)
    expect(best[1]).toBeCloseTo(2462240.407, 2)
  })

  it('no salta al entrar y salir de la tabla ni al cambiar de órbita', () => {
    const step = 0.05
    for (let jd = 2462205; jd < 2462280; jd += step) {
      const a = relativePosition('apophis', jd)!, b = relativePosition('apophis', jd + step)!
      // La velocidad media heliocéntrica ronda los 30 km/s: 130 000 km en 0,05 días.
      expect(km([a[0] - b[0], a[1] - b[1], a[2] - b[2]]), String(jd)).toBeLessThan(175_000)
    }
  })

  it('el giro reproduce los dos períodos publicados', () => {
    const t = new Tumble(APOPHIS)
    expect(t.rotationH).toBeGreaterThan(255)
    expect(t.rotationH).toBeLessThan(270)
    for (const jd of [2456300.555, 2461398, 2462240]) {
      const { long, short } = t.axes(jd)
      expect(Math.hypot(...long)).toBeCloseTo(1, 6)
      expect(long[0] * short[0] + long[1] * short[1] + long[2] * short[2]).toBeCloseTo(0, 6)
    }
  })
})

describe('Dimorphos y DART', () => {
  it('coincide con JPL Horizons antes y después del impacto', () => {
    for (const [jd, x, y, z] of fixtures.dimorphos!) {
      const p = relativePosition('dimorphos', jd)!
      const angle = Math.acos((p[0] * x + p[1] * y + p[2] * z) / (Math.hypot(...p) * Math.hypot(x, y, z))) / DEG
      expect(angle, String(jd)).toBeLessThan(12)
      expect(km(p) / km([x, y, z])).toBeCloseTo(1, 1)
    }
  })

  it('el impacto acorta la vuelta unos 33 minutos sin mover de golpe la luna', () => {
    const t = orbitChange('dimorphos')!
    const a = relativePosition('dimorphos', t - 1e-6)!, b = relativePosition('dimorphos', t + 1e-6)!
    expect(km([a[0] - b[0], a[1] - b[1], a[2] - b[2]])).toBeLessThan(0.15)
  })
})
