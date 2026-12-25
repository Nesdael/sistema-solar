import { describe, expect, it } from 'vitest'
import { AU_KM } from '@/astronomy/constants'
import { energy, Gravity, orbitOf } from '@/astronomy/gravity'
import { SCENARIOS, scenarioOf, type LabBody } from '../whatIf'

const run = (id: string, days: number, v?: number[]): LabBody[] => {
  const s = scenarioOf(id)!, val = v ?? (s.params ?? []).map((p) => p.value), g = new Gravity(s.build(val))
  if (s.event) { g.advance(s.event.at, 1e6); g.bodies = s.event.apply(g.bodies as LabBody[]) }
  g.advance(days, 1e6)
  return g.bodies as LabBody[]
}
const of = (b: LabBody[], id: string): LabBody => b.find((x) => x.id === id)!

describe('escenarios del laboratorio', () => {
  it('todos tienen textos en los dos idiomas, cuerpos válidos y datos', () => {
    for (const s of SCENARIOS) {
      const v = (s.params ?? []).map((p) => p.value), b = s.build(v)
      for (const x of [s.name, s.text, s.limits, ...(s.params ?? []).flatMap((p) => [p.name, p.unit]), ...s.facts(b, v).flatMap((f) => [f.label, f.value])]) for (const y of x) { expect(y.length, s.id).toBeGreaterThan(0); expect(y, s.id).not.toMatch(/NaN|undefined/) }
      expect(new Set(b.map((x) => x.id)).size).toBe(b.length)
      expect(b.every((x) => [...x.p, ...x.v, x.m, x.r].every(Number.isFinite))).toBe(true)
      expect(Number.isFinite(energy(b).total)).toBe(true)
      expect(s.focus === 'center' || b.some((x) => x.id === s.focus)).toBe(true)
      for (const p of s.params ?? []) { expect(p.value).toBeGreaterThanOrEqual(p.min); expect(p.value).toBeLessThanOrEqual(p.max) }
    }
  })
  it('sin Sol, la Tierra conserva la Luna y se aleja', () => {
    const b = run('no-sun', 300), e = of(b, 'earth'), m = of(b, 'moon')
    expect(Math.hypot(...e.p)).toBeGreaterThan(4)
    expect(Math.hypot(...e.p.map((x, i) => x - m.p[i]!)) * AU_KM).toBeLessThan(450000)
  })
  it('con un agujero negro de la misma masa, el año de la Tierra no cambia', () => {
    const b = run('black-hole', 365), o = orbitOf(of(b, 'earth'), of(b, 'sun'))
    expect(o.period).toBeGreaterThan(363)
    expect(o.period).toBeLessThan(368)
  })
  it('una estrella que pasa lejos no cambia nada; una que pasa a la distancia de Saturno, sí', () => {
    const far = run('passing-star', 60000, [100, 0.1, 60]), near = run('passing-star', 60000, [9, 1, 12])
    expect(orbitOf(of(far, 'jupiter'), of(far, 'sun')).e).toBeLessThan(0.07)
    expect(['saturn', 'uranus', 'neptune'].some((id) => { const x = near.find((b) => b.id === id); return !x || orbitOf(x, of(near, 'sun')).e > 0.2 || orbitOf(x, of(near, 'sun')).a < 0 })).toBe(true)
  })
  it('la estrella visitante pasa a la distancia pedida', () => {
    const s = scenarioOf('passing-star')!, all = s.build([12, 1, 12]), g = new Gravity(all.filter((b) => b.id === 'sun' || b.id === 'visitor'))
    let least = Infinity
    for (let i = 0; i < 4000; i++) { g.advance(15, 1000); least = Math.min(least, Math.hypot(...g.bodies[0]!.p.map((x, k) => x - g.bodies[1]!.p[k]!))) }
    expect(least).toBeGreaterThan(11)
    expect(least).toBeLessThan(13)
  })
  it('un Sol con menos de media masa pierde a la Tierra', () => {
    const b = run('sun-mass', 10, [0.4])
    expect(orbitOf(of(b, 'earth'), of(b, 'sun')).a).toBeLessThan(0)
  })
})
