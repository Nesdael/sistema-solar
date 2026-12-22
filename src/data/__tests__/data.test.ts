import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BODIES, byKind, thumbOf } from '@/data'
import { TOUR } from '@/data/tour'

const root = (p: string): string => new URL(`../../../public/${p}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

describe('fichas de los cuerpos', () => {
  it('no repite identificadores y todos los padres existen', () => {
    const ids = BODIES.map((b) => b.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const b of BODIES) if (b.parent) expect(ids).toContain(b.parent)
  })

  it('cada planeta tiene la ficha completa y entre 5 y 10 curiosidades', () => {
    for (const b of byKind('planet')) {
      expect(b.facts.length, b.id).toBeGreaterThanOrEqual(5)
      expect(b.facts.length, b.id).toBeLessThanOrEqual(10)
      for (const k of ['desc', 'origin', 'features', 'massKg', 'tempC', 'composition', 'distAu', 'rotationH', 'yearDays', 'tilt', 'moons', 'ecc', 'missions', 'photos', 'findings', 'layers'] as const) expect(b[k], `${b.id}.${k}`).toBeDefined()
    }
  })

  it('todos los textos están en los dos idiomas', () => {
    const walk = (v: unknown, path: string): void => {
      if (Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'string')) {
        for (const x of v) expect((x as string).trim(), path).not.toBe('')
      } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`)
    }
    for (const b of BODIES) walk(b, b.id)
    for (const s of TOUR) walk(s, s.target)
  })

  it('las fotos y miniaturas existen en public/', () => {
    for (const b of BODIES) {
      for (const p of b.photos ?? []) expect(existsSync(root(`photos/${p.id}.webp`)), p.id).toBe(true)
      const t = thumbOf(b.id)
      if (t) expect(existsSync(root(t.replace(import.meta.env.BASE_URL, ''))), t).toBe(true)
    }
  })
})
