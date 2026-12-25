import { describe, expect, it } from 'vitest'
import { clockRate, farFall, farRadius, fallShift, inspiralSeconds, ISCO, mergerAt, orbitSeconds, properFall, rsKm, rsSeconds, SHADOW, tideG } from '@/astronomy/blackHole'
import { BLACK_HOLES, holeOf } from '@/data/blackHoles'
import { deepPlace } from '@/data/cosmos'
import { FALL_FROM, fallRadius, mergeRange, mergeTime, probeRadius, readFall, readMerge, secondAt } from '../hole'

const get = (id: string) => BLACK_HOLES.find((h) => h.id === id)!

describe('agujeros negros', () => {
  it('el horizonte de un sol mide unos 2,95 km de radio', () => {
    expect(rsKm(1)).toBeCloseTo(2.953, 2)
    expect(rsKm(10)).toBeCloseTo(10 * rsKm(1), 6)
  })
  it('la sombra de M87* y Sagitario A* mide lo que se observó', () => {
    // Diámetro aparente en microsegundos de arco: unos 40 y unos 50.
    const uas = (id: string): number => { const h = get(id); return ((2 * SHADOW * rsKm(h.mass)) / (h.pc * 3.0856775814913673e13)) * 206264.806 * 1e6 }
    expect(uas('m87')).toBeGreaterThan(36); expect(uas('m87')).toBeLessThan(44)
    expect(uas('sgr-a')).toBeGreaterThan(48); expect(uas('sgr-a')).toBeLessThan(56)
  })
  it('el tiempo se frena al acercarse', () => {
    expect(clockRate(1)).toBe(0)
    expect(clockRate(4 / 3)).toBeCloseTo(0.5, 6)
    expect(clockRate(1e9)).toBeCloseTo(1, 6)
  })
  it('la órbita más cercana de Sagitario A* dura una media hora', () => {
    const m = orbitSeconds(ISCO, get('sgr-a').mass) / 60
    expect(m).toBeGreaterThan(28); expect(m).toBeLessThan(36)
  })
  it('la marea en el horizonte es mortal en los pequeños y nula en los enormes', () => {
    expect(tideG(1, 21)).toBeGreaterThan(1e4)
    expect(tideG(1, 6.5e9)).toBeLessThan(1e-6)
  })
  it('quien cae llega en un tiempo finito; desde lejos, nunca', () => {
    expect(properFall(10, 1)).toBeLessThan(25)
    expect(farFall(10, 1 + 1e-12)).toBeGreaterThan(farFall(10, 1 + 1e-6) + 10)
    expect(farRadius(9, farFall(9, 2))).toBeCloseTo(2, 4)
    expect(fallShift(1)).toBe(0)
  })
  it('la derivada del tiempo lejano coincide con la métrica', () => {
    const r = 4, d = 1e-5, dt = (farFall(9, r - d) - farFall(9, r + d)) / (2 * d)
    expect(dt).toBeCloseTo(Math.sqrt(r) / (1 - 1 / r), 4)
  })
  it('las animaciones de caída avanzan siempre hacia dentro', () => {
    for (const f of [fallRadius, probeRadius]) for (let i = 1; i <= 100; i++) { expect(f(i / 100)).toBeLessThanOrEqual(f((i - 1) / 100) + 1e-9); expect(f(i / 100)).toBeGreaterThan(1) }
    expect(fallRadius(0)).toBeCloseTo(FALL_FROM, 6)
    const x = readFall(get('sgr-a'), 'fall', 0.9)
    expect(x.far).toBeGreaterThan(x.own)
  })
})

describe('fusión GW150914', () => {
  const h = get('gw150914'), g = h.merger!, M = g.m1 + g.m2
  it('la separación sigue la fórmula de Peters', () => {
    // da/dt = −(64/5) G³ m₁m₂M / (c⁵a³): en rs y rs/c queda −(8/5) η / a³.
    const a = 3, d = 1e-4, rate = (2 * d) / ((inspiralSeconds(a + d, g) - inspiralSeconds(a - d, g)) / rsSeconds(M))
    expect(rate).toBeCloseTo((8 / 5) * (g.m1 * g.m2) / M ** 2 / a ** 3, 6)
  })
  it('la fase avanza al ritmo de la órbita', () => {
    const t = -0.05, d = 1e-6, w = (mergerAt(t + d, g).phase - mergerAt(t - d, g).phase) / (2 * d), { sep } = mergerAt(t, g)
    expect(w / (Math.sqrt(0.5 / sep ** 3) / rsSeconds(M))).toBeCloseTo(1, 4)
  })
  it('la onda sube de tono y se apaga al final', () => {
    const hz = (t: number): number => mergerAt(t, g).hz
    expect(hz(-0.2)).toBeGreaterThan(20); expect(hz(-0.2)).toBeLessThan(60)
    expect(hz(-0.01)).toBeGreaterThan(hz(-0.1))
    expect(hz(0.001)).toBeGreaterThan(200); expect(hz(0.001)).toBeLessThan(300)
    expect(Math.abs(mergerAt(0.05, g).strain)).toBeLessThan(1e-3)
  })
  it('la animación recorre todo el intervalo sin saltos', () => {
    const [a, b] = mergeRange(h)
    expect(mergeTime(h, 0)).toBeCloseTo(a, 9); expect(mergeTime(h, 1)).toBeCloseTo(b, 9)
    expect(readMerge(h, 0.5).merged).toBe(false); expect(readMerge(h, 0.9).merged).toBe(true)
    expect(Math.abs(mergerAt(1e-9, g).strain - mergerAt(-1e-9, g).strain)).toBeLessThan(0.01)
  })
})

it('cada agujero tiene su lugar y sus textos', () => {
  for (const h of BLACK_HOLES) {
    const p = deepPlace(`bh-${h.id}`)!
    expect(holeOf(p.id)).toBe(h)
    expect(p.pos.every(Number.isFinite)).toBe(true)
    for (const x of [h.name, h.text, h.massNote]) expect(x[0] && x[1]).toBeTruthy()
  }
})
it('el agujero menor de OJ 287 respeta su órbita', () => {
  const h = get('oj-287'), { a, e } = h.second!
  const r = Array.from({ length: 200 }, (_, i) => Math.hypot(...secondAt(h, i / 200)))
  expect(Math.min(...r)).toBeCloseTo(a * (1 - e), 0); expect(Math.max(...r)).toBeCloseTo(a * (1 + e), 0)
})
