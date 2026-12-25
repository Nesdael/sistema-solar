import { describe, expect, it } from 'vitest'
import { engulfed, life, mainYears, orbitThen, placeAt, stateAt, SUN_AGE, sunLife, whiteRadius, zams } from '../stellarLife'

const MASSES = [0.05, 0.079, 0.08, 0.1, 0.2, 0.25, 0.4, 0.5, 0.8, 1, 1.5, 2, 3, 5, 7.9, 8, 12, 19.9, 20, 29, 30, 40, 60]
describe('vida de las estrellas', () => {
  it('el Sol recién nacido brillaba un 30 % menos y era algo menor', () => { const z = zams(1); expect(z.L).toBeCloseTo(0.7, 2); expect(z.R).toBeCloseTo(0.888, 2) })
  it('las estrellas pesadas viven poco', () => {
    expect(mainYears(1) / 1e9).toBeCloseTo(11, 0)
    expect(mainYears(15) / 1e6).toBeGreaterThan(9); expect(mainYears(15) / 1e6).toBeLessThan(14)
    expect(mainYears(0.1) / 1e12).toBeGreaterThan(2); expect(mainYears(0.1) / 1e12).toBeLessThan(10)
  })
  it('el final depende de la masa', () => {
    const end = (m: number): string => life(m).at(-1)!.id
    expect(MASSES.map(end)).toEqual(['brown', 'brown', ...Array<string>(13).fill('white'), 'neutron', 'neutron', 'neutron', 'hole', 'hole', 'hole', 'hole', 'hole'])
    expect(life(0.2).some((s) => s.id === 'giant')).toBe(false)
    expect(life(5).some((s) => s.id === 'planetary')).toBe(true)
  })
  it.each(MASSES)('las etapas de %s masas solares van seguidas y sin valores raros', (m) => {
    const s = life(m)
    s.forEach((x, i) => {
      expect(x.end).toBeGreaterThan(x.start)
      if (i) expect(Math.abs(x.start - s[i - 1]!.end)).toBeLessThan(1 + Math.abs(x.start) * 1e-9)
      for (let f = 0; f <= 1; f += 0.05) { const n = stateAt(x, f); for (const v of [n.L, n.R, n.T, n.M]) { expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThan(0) } expect(n.M).toBeLessThanOrEqual(m + 1e-9) }
    })
  })
  it('una enana blanca es del tamaño de la Tierra', () => expect((whiteRadius(0.6) * 695700) / 6371).toBeCloseTo(1.4, 1))
})
describe('futuro del Sol', () => {
  const s = sunLife()
  it('hoy vale 1 en todo', () => { const p = placeAt(s, SUN_AGE), n = stateAt(s[p.stage]!, p.f); expect(s[p.stage]!.id).toBe('main'); expect(n.L).toBeCloseTo(1, 2); expect(n.R).toBeCloseTo(1, 2); expect(n.T).toBeCloseTo(5772, -1) })
  it('se traga Mercurio, Venus y la Tierra, pero no Marte', () => {
    const g = s.findIndex((x) => x.id === 'giant'), tip = stateAt(s[g]!, 1)
    expect(tip.R).toBeCloseTo(256, 0)
    expect([0.387, 0.723, 1, 1.1, 1.2, 1.524].map((a) => engulfed(s, g, 1, a))).toEqual([true, true, true, true, false, false])
    expect(engulfed(s, 3, 1, 0.387)).toBe(false)
    expect(orbitThen(1.524, 0.54)).toBeCloseTo(2.82, 1)
  })
})
