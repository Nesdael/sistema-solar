import { describe, expect, it } from 'vitest'
import { crash, FRAMES } from '@/engine/galaxyCrash'

const gap = (c: Float32Array, f: number): number => Math.hypot(c[f * 6 + 3]! - c[f * 6]!, c[f * 6 + 4]! - c[f * 6 + 1]!, c[f * 6 + 5]! - c[f * 6 + 2]!)

describe('choque de galaxias', () => {
  const s = crash(1500)
  it('es siempre la misma y no diverge', () => {
    expect(s.frames).toHaveLength(FRAMES)
    expect(s.frames.every((f) => f.every(Number.isFinite))).toBe(true)
    expect(crash(1500).frames[FRAMES - 1]).toEqual(s.frames[FRAMES - 1])
  })
  it('los centros se cruzan, se separan y acaban juntos', () => {
    const g = Array.from({ length: FRAMES }, (_, f) => gap(s.cores, f)), first = g.findIndex((x, i) => i > 0 && g[i + 1]! > x)
    expect(g[0]).toBeGreaterThan(1)
    expect(first / FRAMES).toBeGreaterThan(0.08)
    expect(first / FRAMES).toBeLessThan(0.28)
    expect(Math.max(...g.slice(first))).toBeGreaterThan(g[first]! * 1.5)
    expect(g[FRAMES - 1]).toBeLessThan(0.05)
  })
  it('la mayoría de las estrellas sigue en la galaxia final', () => {
    const p = s.frames[FRAMES - 1]!, c = s.cores.slice(-6)
    let near = 0
    for (let i = 0; i < s.n; i++) if (Math.hypot(p[i * 3]! - c[0]!, p[i * 3 + 1]! - c[1]!, p[i * 3 + 2]! - c[2]!) < 1.5) near++
    expect(near / s.n).toBeGreaterThan(0.8)
  })
})
