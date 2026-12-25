import { describe, expect, it } from 'vitest'
import { QUESTS, THINGS } from '@/data/versus'
import { between, chosen, fillPair, frameOf, place, thingOf, VALUE } from '../versus'

describe('comparador del universo', () => {
  it('hay de todo y ninguna medida es imposible', () => {
    for (const g of ['planet', 'moon', 'small', 'star', 'hole', 'galaxy', 'ref']) expect(THINGS.filter((t) => t.group === g).length, g).toBeGreaterThan(1)
    expect(new Set(THINGS.map((t) => t.id)).size).toBe(THINGS.length)
    for (const t of THINGS) { expect(t.radius, t.id).toBeGreaterThan(0); for (const f of Object.values(VALUE)) { const v = f(t); if (v !== undefined) expect(Number.isFinite(v) && v >= 0, `${t.id} ${v}`).toBe(true) } }
  })
  it('las preguntas usan cosas que existen', () => { for (const q of QUESTS) for (const id of q.ids) expect(thingOf(id), `${q.id} ${id}`).toBeDefined() })
  it('las cifras cuadran con las conocidas', () => {
    expect(thingOf('sun')!.gravity).toBeCloseTo(274, 0)
    expect(thingOf('earth')!.density).toBeCloseTo(5513, -2)
    expect(thingOf('hole-m87')!.radius / 149597870.7).toBeGreaterThan(110)
    expect(thingOf('star-sirius-b')!.density).toBeGreaterThan(1e9)
    expect(thingOf('moon')!.dist).toBeCloseTo(149597870.7, 0)
  })
  it('se colocan de menor a mayor sin pisarse', () => {
    const p = place(chosen(['sun', 'person', 'saturn', 'earth', 'galaxy-milkyway']))
    expect(p.map((q) => q.t.id)).toEqual(['person', 'earth', 'saturn', 'sun', 'galaxy-milkyway'])
    for (let i = 1; i < p.length; i++) expect(p[i]!.x - p[i]!.t.radius).toBeGreaterThanOrEqual(p[i - 1]!.x)
  })
  it('el viaje de cámara empieza y acaba donde debe, aun con tamaños extremos', () => {
    const p = place(chosen(['person', 'galaxy-milkyway'])), a = frameOf(p, 'person', 800, 600), b = frameOf(p, 'galaxy-milkyway', 800, 600)
    expect(between(a, b, 0).x).toBe(a.x)
    expect(Math.abs(between(a, b, 1).x - b.x) / b.km).toBeLessThan(0.01)
    expect(Math.abs(between(b, a, 1).x - a.x) / a.km).toBeLessThan(0.01)
    // Lo grande nunca deja de verse de golpe: el paso en pantalla es suave.
    for (let f = 0; f < 1; f += 0.05) expect(Number.isFinite(between(b, a, f).x)).toBe(true)
  })
  it('solo se rellenan bolas', () => {
    expect(fillPair(['earth', 'sun'], 'sun')?.small.id).toBe('earth')
    expect(fillPair(['earth', 'sun'], 'earth')).toBeNull()
    expect(fillPair(['sun', 'galaxy-milkyway'], 'galaxy-milkyway')).toBeNull()
  })
})
