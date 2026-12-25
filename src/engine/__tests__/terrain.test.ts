import { describe, expect, it } from 'vitest'
import { giantAir, GIANTS, GROUNDS, heightAt, WALKABLE } from '@/data/grounds'
import { routeOf } from '../routes'
import { WALK_GAS, WALK_SOLID } from '../surfaces'
import { landing, terrainOf } from '../terrain'

describe('terreno', () => {
  it('la lista ligera coincide con los datos', () => { expect([...WALK_SOLID]).toEqual([...WALKABLE]); expect([...WALK_GAS]).toEqual(Object.keys(GIANTS)); expect(routeOf('superficie/europa')).toEqual({ kind: 'walk', id: 'europa' }); expect(routeOf('surface/sun')).toBeNull() })
  const all = WALKABLE.flatMap((id) => GROUNDS[id]!.sites.map((s) => ({ id, s })))
  it('es igual cada vez, sin huecos ni escalones imposibles', () => {
    for (const { id, s } of all) {
      const a = terrainOf(`${id}-${s.id}`, s.recipe), b = terrainOf(`${id}-${s.id}`, s.recipe)
      let worst = 0
      for (let i = 0; i < 900; i++) {
        const x = Math.sin(i * 12.9) * 9000, z = Math.cos(i * 7.7) * 9000, h = a.height(x, z)
        expect(Number.isFinite(h)).toBe(true)
        expect(b.height(x, z)).toBe(h)
        worst = Math.max(worst, Math.abs(a.height(x + 0.01, z) - h))
      }
      expect(worst, `${id} ${s.id}`).toBeLessThan(0.12)
    }
  })
  it('se llega a un sitio llano y seco', () => {
    for (const { id, s } of all) {
      const t = terrainOf(`${id}-${s.id}`, s.recipe), p = landing(t, s.liquid?.level), h = t.height(p.x, p.z)
      expect(Math.abs(t.height(p.x + 1, p.z) - h), `${id} ${s.id}`).toBeLessThan(0.6)
      if (s.liquid) expect(h).toBeGreaterThan(s.liquid.level)
    }
  })
  it('las alturas son del orden de las reales', () => {
    for (const { id, s } of all) {
      const t = terrainOf(`${id}-${s.id}`, s.recipe)
      let lo = Infinity, hi = -Infinity
      for (let i = 0; i < 4000; i++) { const h = t.height(Math.sin(i * 3.3) * 20000, Math.cos(i * 1.9) * 20000); lo = Math.min(lo, h); hi = Math.max(hi, h) }
      expect(hi - lo, `${id} ${s.id}`).toBeLessThan(9000)
      expect(hi - lo, `${id} ${s.id}`).toBeGreaterThan(3)
    }
  })
})

describe('atmósferas de los gigantes', () => {
  it('Júpiter reproduce lo que midió Galileo', () => {
    const a = giantAir(GIANTS.jupiter!, -131)
    expect(a.t).toBeCloseTo(428, 0)
    expect(a.p).toBeGreaterThan(20); expect(a.p).toBeLessThan(24)
  })
  it('la presión siempre crece al bajar y la altura se invierte bien', () => {
    for (const g of Object.values(GIANTS)) {
      let old = 0
      for (let h = 80; h > -250; h -= 5) { const { p } = giantAir(g, h); expect(p).toBeGreaterThan(old); old = p; expect(heightAt(g, p)).toBeCloseTo(h, 3) }
    }
  })
})
