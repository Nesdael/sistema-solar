import { describe, expect, it } from 'vitest'
import { Gravity, hostOf, orbitOf } from '@/astronomy/gravity'
import { buildSystem, makePiece, packSystem, parseSystem, randomSystem, review, unpackSystem, writeSystem, zoneOf, type Kind, type System } from '../maker'

const SEEDS = Array.from({ length: 60 }, (_, i) => `semilla ${i}`)
const only = (kinds: Kind[]): System => { const s: System = { name: 'Prueba', seed: '', pieces: [] }; for (const k of kinds) { const p = makePiece(s, k); if (p) s.pieces.push(p) } return s }

describe('creador de sistemas', () => {
  it('la misma semilla da el mismo sistema y otra, uno distinto', () => {
    expect(randomSystem('Ñandú 7')).toEqual(randomSystem('Ñandú 7'))
    expect(randomSystem('a')).not.toEqual(randomSystem('b'))
  })
  it('los sistemas al azar no tienen fallos evidentes', () => {
    for (const seed of SEEDS) {
      const s = randomSystem(seed), b = buildSystem(s)
      expect(review(s).notes.filter((n) => n.level === 'bad'), seed).toEqual([])
      expect(b.every((x) => [...x.p, ...x.v, x.m, x.r].every(Number.isFinite)), seed).toBe(true)
      expect(new Set(b.map((x) => x.id)).size).toBe(b.length)
      expect(s.pieces.length).toBeLessThanOrEqual(40)
    }
  })
  // Es un cálculo largo: en un equipo ocupado pasa de los 5 s habituales.
  it('y aguantan al calcularlos: nadie choca ni se escapa', { timeout: 30000 }, () => {
    for (const seed of SEEDS.slice(0, 12)) {
      const s = randomSystem(seed), g = new Gravity(buildSystem(s).filter((b) => b.m > 0 && b.look !== 'comet'))
      g.advance(1500, 400000)
      expect(g.impacts, seed).toEqual([])
      for (const p of s.pieces.filter((x) => x.kind === 'rock' || x.kind === 'gas' || x.kind === 'moon')) {
        const b = g.bodies.find((x) => x.id === p.id)!
        // Las lunas siguen atadas a su planeta; los planetas, a la distancia que les toca (con dos estrellas, desde su centro).
        if (p.around) { const h = hostOf(b, g.bodies)!; expect(h.id, `${seed} ${p.name}`).toBe(p.around); expect(orbitOf(b, h).a).toBeGreaterThan(0) } else expect(Math.abs(Math.hypot(...b.p) / p.a - 1), `${seed} ${p.name}`).toBeLessThan(0.3)
      }
    }
  })
  it('un planeta como la Tierra tarda un año y está a unos 255 K', () => {
    const s = only(['star', 'rock']), e = s.pieces[1]!
    Object.assign(e, { a: 1, e: 0, m: 1, spin: 23.934 })
    const l = review(s).looks.get(e.id)!
    expect(l.year).toBeCloseTo(365.25, 1)
    expect(l.day * 24).toBeCloseTo(24, 2)
    expect(l.temp).toBeCloseTo(254.8, 0)
    expect(l.zone).toBe(true)
  })
  it('avisa de cruces, lunas sueltas y estrellas demasiado cercanas', () => {
    const s = only(['star', 'rock', 'rock', 'moon']), [, a, b, m] = s.pieces
    const bad = (): number => review(s).notes.filter((n) => n.level === 'bad').length
    expect(bad()).toBe(0)
    a!.e = 0.6; expect(bad()).toBeGreaterThan(0); a!.e = 0
    b!.a = a!.a * 1.01; expect(bad()).toBeGreaterThan(0); b!.a = 1.6
    const near = m!.a; m!.a = 0.05; expect(bad()).toBeGreaterThan(0); m!.a = 1e-5; expect(bad()).toBeGreaterThan(0); m!.a = near
    expect(bad()).toBe(0)
    s.pieces.push({ ...s.pieces[0]!, id: 'x', a: 0.7 }); expect(bad()).toBeGreaterThan(0)
  })
  it('admite todos los tipos y dos estrellas', () => {
    const s = only(['star', 'star', 'rock', 'gas', 'moon', 'asteroid', 'belt', 'comet']), b = buildSystem(s)
    expect(s.pieces).toHaveLength(8)
    expect(b.filter((x) => x.look === 'asteroid').length).toBe(81)
    expect(zoneOf(b)).not.toBeNull()
  })
  it('guardar y abrir no cambia nada, tampoco en un enlace', () => {
    const s = randomSystem('ida y vuelta')
    expect(parseSystem(writeSystem(s))).toEqual({ ok: s })
    expect(packSystem(s).length).toBeLessThan(40)
    expect(unpackSystem(packSystem(s))).toEqual(s)
    s.pieces[2]!.name = 'Añil 🌍'
    expect(unpackSystem(packSystem(s))).toEqual(s)
    expect(packSystem(s).length).toBeLessThan(7000)
  })
  it('lo que viene de fuera se revisa', () => {
    for (const t of ['', 'nada', '[]', 'null', '{"format":"otro","pieces":[]}', '{"format":"orbita-sistema","pieces":[]}', '{"format":"orbita-sistema","pieces":[null,3,{"id":"a","kind":"rock"}]}']) expect('error' in parseSystem(t), t).toBe(true)
    const r = parseSystem(JSON.stringify({ format: 'orbita-sistema', name: 'x'.repeat(500), pieces: [{ id: 's', kind: 'star', m: 1e99 }, { id: 'a', kind: 'rock', m: -5, a: 'uno', e: 7, color: 'url(x)', ring: ['a', null] }, { id: 'a', kind: 'gas' }, { id: 'l', kind: 'moon', around: 's' }, { id: '__proto__', kind: 'rock' }] }))
    if (!('ok' in r)) throw new Error('no se ha leído')
    expect(r.ok.name).toHaveLength(40)
    expect(r.ok.pieces.map((p) => p.id)).toEqual(['s', 'a'])
    expect(r.ok.pieces[0]!.m).toBe(60)
    expect(r.ok.pieces[1]!.e).toBeLessThan(1)
    expect(r.ok.pieces[1]!.color).toMatch(/^#/)
    expect(buildSystem(r.ok).every((b) => [...b.p, ...b.v].every(Number.isFinite))).toBe(true)
    expect(unpackSystem('%%%')).toBeNull()
  })
})
