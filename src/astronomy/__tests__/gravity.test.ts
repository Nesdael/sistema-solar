import { describe, expect, it } from 'vitest'
import { AU_KM } from '../constants'
import { binaryLimit, density, EARTH_SUN, energy, equilibrium, escapeKms, G, Gravity, hill, horizonKm, hostOf, KMS, momentum, orbitOf, recenter, roche, stateOf, surfaceG, type Mass } from '../gravity'

const sun = (): Mass => ({ id: 'sun', m: 1, r: 695700, p: [0, 0, 0], v: [0, 0, 0] })
const planet = (id: string, a: number, m = EARTH_SUN, r = 6371, e = 0): Mass => ({ id, m, r, p: [a * (1 - e), 0, 0], v: [0, Math.sqrt((G * (1 + m) * (1 + e)) / (a * (1 - e))), 0] })
const moon = (earth: Mass, km = 384400): Mass => { const d = km / AU_KM, m = EARTH_SUN * 0.0123; return { id: 'moon', m, r: 1737.4, p: [earth.p[0] + d, 0, 0], v: [0, earth.v[1] + Math.sqrt((G * (earth.m + m)) / d), 0] } }

describe('motor de gravedad', () => {
  it('la Tierra da una vuelta en un año', () => {
    const g = new Gravity([sun(), planet('earth', 1)]); recenter(g.bodies)
    const year = orbitOf(g.bodies[1]!, g.bodies[0]!).period
    expect(year).toBeCloseTo(365.256, 1)
    const p = [...g.bodies[1]!.p]
    g.advance(year)
    expect(Math.hypot(g.bodies[1]!.p[0] - p[0]!, g.bodies[1]!.p[1] - p[1]!)).toBeLessThan(1e-5)
    expect(Math.hypot(...g.bodies[1]!.v) * KMS).toBeCloseTo(29.78, 1)
  })
  it('conserva la energía y el momento durante un siglo, también con órbitas alargadas', () => {
    const g = new Gravity([sun(), planet('a', 1, 0.001, 70000, 0.5), planet('b', 5.2, 0.001, 70000)]); recenter(g.bodies)
    const e = energy(g.bodies).total, l = momentum(g.bodies).angular[2]
    g.advance(36525, 1e6)
    expect(g.t).toBeCloseTo(36525, 6)
    expect(Math.abs(energy(g.bodies).total / e - 1)).toBeLessThan(1e-5)
    expect(Math.abs(momentum(g.bodies).angular[2] / l - 1)).toBeLessThan(1e-9)
    expect(Math.hypot(...momentum(g.bodies).linear)).toBeLessThan(1e-12)
  })
  it('la Luna sigue atada a la Tierra', () => {
    const e = planet('earth', 1), g = new Gravity([sun(), e, moon(e)])
    expect(hostOf(g.bodies[2]!, g.bodies)!.id).toBe('earth')
    expect(hostOf(g.bodies[1]!, g.bodies)!.id).toBe('sun')
    g.advance(3652, 1e6)
    const d = Math.hypot(...g.bodies[2]!.p.map((x, i) => x - g.bodies[1]!.p[i]!)) * AU_KM
    expect(d).toBeGreaterThan(330000)
    expect(d).toBeLessThan(440000)
  })
  it('volver atrás en el tiempo devuelve al principio', () => {
    const g = new Gravity([sun(), planet('earth', 1), planet('j', 5.2, 0.001)]), p = [...g.bodies[1]!.p]
    g.advance(500); g.advance(-500)
    expect(Math.hypot(...g.bodies[1]!.p.map((x, i) => x - p[i]!))).toBeLessThan(1e-6)
  })
  it('sin Sol, los planetas siguen en línea recta', () => {
    const g = new Gravity([planet('earth', 1)]), v = g.bodies[0]!.v[1]
    g.advance(100)
    expect(g.bodies[0]!.p[0]).toBe(1)
    expect(g.bodies[0]!.p[1]).toBeCloseTo(v * 100, 10)
  })
  it('con menos de la mitad de la masa del Sol, la Tierra se escapa', () => {
    for (const [m, bound] of [[0.45, false], [0.55, true]] as const) {
      const s = sun(), e = planet('earth', 1); s.m = m
      expect(orbitOf(e, s).a > 0).toBe(bound)
    }
  })
  it('un choque conserva masa y momento, y calienta', () => {
    const g = new Gravity([{ id: 'a', m: 1e-6, r: 6000, p: [0, 0, 0], v: [0, 0, 0] }, { id: 'b', m: 5e-7, r: 3000, p: [0.01, 0, 0], v: [-0.01, 0, 0] }]), p = momentum(g.bodies).linear[0]
    g.advance(3)
    expect(g.bodies).toHaveLength(1)
    expect(g.impacts[0]).toMatchObject({ into: 'a', gone: 'b' })
    expect(g.impacts[0]!.speed).toBeGreaterThan(17)
    expect(g.bodies[0]!.m).toBeCloseTo(1.5e-6, 12)
    expect(momentum(g.bodies).linear[0]).toBeCloseTo(p, 14)
    expect(g.heat).toBeGreaterThan(0)
  })
  it('un cuerpo rápido no atraviesa a otro sin chocar', () => {
    const g = new Gravity([{ id: 'a', m: 1e-12, r: 6000, p: [0, 0, 0], v: [0, 0, 0] }, { id: 'b', m: 0, r: 10, p: [1, 0, 0], v: [-0.5, 0, 0] }])
    g.advance(4)
    expect(g.bodies).toHaveLength(1)
  })
  it('la predicción coincide con lo que pasa y no cambia el estado', () => {
    const g = new Gravity([sun(), planet('earth', 1)]), path = g.predict(100, 11).get('earth')!
    expect(g.t).toBe(0)
    g.advance(100)
    expect(path[30]).toBeCloseTo(g.bodies[1]!.p[0], 5)
  })
  it('magnitudes conocidas de la Tierra, la Luna y el Sol', () => {
    const s = sun(), e = planet('earth', 1), m = moon(e)
    expect(density(e)).toBeCloseTo(5.51, 1)
    expect(surfaceG(e)).toBeCloseTo(9.82, 1)
    expect(escapeKms(e)).toBeCloseTo(11.19, 1)
    expect(horizonKm(1)).toBeCloseTo(2.95, 2)
    expect(hill(e, s) * AU_KM).toBeGreaterThan(1.45e6)
    expect(hill(e, s) * AU_KM).toBeLessThan(1.55e6)
    expect(roche(e, m)).toBeGreaterThan(18000)
    expect(roche(e, m)).toBeLessThan(18800)
    expect(equilibrium([{ lum: 1, d: 1 }])).toBeCloseTo(255, 0)
    expect(binaryLimit(0, 0.5)).toBeCloseTo(2.39, 2)
  })
  it('los cuerpos sin masa siguen la misma órbita que uno diminuto, adelante y atrás', () => {
    const make = (m: number): Gravity => new Gravity([{ id: 's', m: 1, r: 7e5, p: [0, 0, 0], v: [0, 0, 0] }, { id: 'j', m: 1e-3, r: 7e4, ...stateOf({ q: 5.2, e: 0 }, G) }, { id: 'a', m, r: 1, ...stateOf({ q: 2.5, e: 0.1, i: 5, nu: 90 }, G) }])
    const a = make(1e-20), b = make(0), at = (g: Gravity): number[] => g.bodies[2]!.p
    for (let k = 0; k < 300; k++) { a.advance(10); b.advance(10) }
    expect(a.t).toBeCloseTo(b.t, 9)
    expect(Math.hypot(...at(a).map((x, i) => x - at(b)[i]!))).toBeLessThan(0.02)
    for (let k = 0; k < 300; k++) b.advance(-10)
    expect(Math.hypot(...at(b).map((x, i) => x - make(0).bodies[2]!.p[i]!))).toBeLessThan(0.02)
  })
  it('un cuerpo sin masa también choca', () => {
    const g = new Gravity([{ id: 's', m: 1, r: 7e5, p: [0, 0, 0], v: [0, 0, 0] }, { id: 'a', m: 0, r: 1, p: [1, 0, 0], v: [0, 0, 0] }])
    g.advance(80)
    expect(g.impacts.map((i) => i.gone)).toEqual(['a'])
    expect(g.bodies).toHaveLength(1)
  })
})
