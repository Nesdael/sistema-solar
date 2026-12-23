import { describe, expect, it } from 'vitest'
import { moonPhase, nextPhases } from '../phases'
import { nextCrossing, solarDay, subsolar, sunElevation } from '../sunlight'
import { jdFromMs } from '../time'

const jd = (s: string): number => jdFromMs(Date.parse(s))
const minutes = (a: number, b: number): number => Math.abs(a - b) * 1440

describe('fases de la Luna', () => {
  it.each([
    ['full', '2026-12-24T01:28Z'], ['new', '2025-01-29T12:36Z'], ['full', '2025-03-14T06:55Z'], ['new', '2026-08-12T17:37Z'],
  ])('acierta la fase %s de %s', (name, at) => {
    const n = nextPhases(jd(at) - 3, 1)[0]!
    expect(n.name).toBe(name)
    expect(minutes(n.jd, jd(at))).toBeLessThan(20)
    expect(moonPhase(jd(at)).name).toBe(name)
    expect(moonPhase(jd(at)).lit).toBeCloseTo(name === 'full' ? 1 : 0, 1)
  })
  it('las próximas fases van en orden y separadas una semana', () => {
    const list = nextPhases(jd('2026-12-23'), 4)
    expect(list.map((p) => p.name)).toEqual(['full', 'lastQuarter', 'new', 'firstQuarter'])
    for (let i = 1; i < 4; i++) expect(list[i]!.jd - list[i - 1]!.jd).toBeGreaterThan(6)
    expect(moonPhase(list[3]!.jd).lit).toBeCloseTo(0.5, 1)
  })
})

describe('el Sol en otros mundos', () => {
  it('el día solar dura lo conocido', () => {
    const at = jd('2026-06-01')
    expect(solarDay('mars', at) * 24).toBeCloseTo(24.66, 1)
    expect(solarDay('venus', at)).toBeGreaterThan(115)
    expect(solarDay('venus', at)).toBeLessThan(118)
  })
  it('en el equinoccio marciano de noviembre de 2024 el Sol está sobre el ecuador', () => {
    expect(Math.abs(subsolar('mars', jd('2024-11-12T12:00Z')).lat)).toBeLessThan(0.4)
  })
  it('Curiosity aterrizó hacia las tres de la tarde', () => {
    const hours = (137.44 - subsolar('mars', jd('2012-08-06T05:17Z')).lon) / 15 + 12
    expect(Math.abs(((hours % 24) + 24) % 24 - 15)).toBeLessThan(0.7)
  })
  it('encuentra el ocaso y el orto', () => {
    const at = jd('2026-12-23'), set = nextCrossing('mars', 137.44, -4.59, at, 0, false)!, rise = nextCrossing('mars', 137.44, -4.59, at, 0, true)!
    expect(sunElevation('mars', 137.44, -4.59, set)).toBeCloseTo(0, 2)
    expect(sunElevation('mars', 137.44, -4.59, set + 0.02)).toBeLessThan(0)
    expect(sunElevation('mars', 137.44, -4.59, rise + 0.02)).toBeGreaterThan(0)
    expect(Math.max(set, rise) - at).toBeLessThan(1.05)
  })
  it('en la noche polar no hay amanecer', () => {
    const at = jd('2026-12-23'), pole = subsolar('mars', at).lat > 0 ? -89 : 89
    expect(nextCrossing('mars', 0, pole, at, 0, true)).toBeNull()
  })
})
