import { describe, expect, it } from 'vitest'
import { annihilate, bounce, bubble, cruise, drake, dysonTemp, fate, kardashev, KT_TNT, nearest, ripIn, rotation, sizeAt, spread, torch, warp } from '../frontier'

describe('más allá de lo conocido', () => {
  it('sin materia oscura, las estrellas de fuera irían mucho más despacio', () => {
    expect(rotation(8, 1)).toBeGreaterThan(205); expect(rotation(8, 1)).toBeLessThan(240)
    expect(rotation(25, 1) / rotation(8, 1)).toBeGreaterThan(0.88)
    expect(rotation(25, 0) / rotation(8, 0)).toBeLessThan(0.7)
  })
  it('un gramo de antimateria equivale a unos 43 kilotones', () => expect(annihilate(1) / KT_TNT).toBeCloseTo(43, 0))
  it('hoy vale 1 y el universo tiene unos 13,8 miles de millones de años', () => {
    const f = fate(0.685, -1, 0.315, 60)
    expect(f.t[0]).toBeGreaterThan(-14.3); expect(f.t[0]).toBeLessThan(-13.4); expect(sizeAt(f, 0)).toBeCloseTo(1, 2); expect(f.end).toBe('none')
  })
  it('con energía oscura negativa se vuelve a hundir', () => { const f = fate(-0.5, -1, 0.315, 200); expect(f.end).toBe('crunch'); expect(Math.max(...f.a)).toBeGreaterThan(1) })
  it('con w = −1,5 se desgarra dentro de unos 22 000 millones de años', () => {
    const f = fate(0.685, -1.5, 0.315, 200)
    expect(f.end).toBe('rip'); expect(ripIn(-1.5)).toBeCloseTo(23, 0); expect(f.t.at(-1)!).toBeGreaterThan(19); expect(f.t.at(-1)!).toBeLessThan(25)
  })
  it('el rebote no llega a cero', () => { expect(bounce(0, 0.1)).toBeCloseTo(0.1); expect(bounce(13.8, 0.1)).toBeCloseTo(1); expect(bounce(-5, 0.1)).toBeCloseTo(bounce(5, 0.1)) })
  it('Drake, Kardashev y Fermi', () => {
    expect(drake({ stars: 2, planets: 1, worlds: 0.2, life: 0.5, mind: 0.1, signal: 0.1, years: 1e4 })).toBeCloseTo(20)
    expect(nearest(100)).toBeCloseTo(5000); expect(nearest(0.4)).toBe(Infinity)
    expect(kardashev(2e13)).toBeCloseTo(0.73, 2); expect(kardashev(1e16)).toBeCloseTo(1); expect(kardashev(1e26)).toBeCloseTo(2)
    expect(spread(0.1, 100)).toBeCloseTo(1.54e6, -4)
    expect(dysonTemp(1)).toBeCloseTo(394, 0)
  })
  it('los viajes se acortan a bordo', () => {
    const c = cruise(4.24, 0.9); expect(c.earth).toBeCloseTo(4.71, 2); expect(c.ship).toBeCloseTo(2.05, 2)
    const t = torch(4.24); expect(t.ship).toBeCloseTo(3.5, 1); expect(t.earth).toBeCloseTo(5.9, 1); expect(torch(2.5e6).ship).toBeLessThan(30)
  })
  it('la burbuja encoge el espacio delante y lo estira detrás', () => { expect(bubble(0, 1, 4)).toBeCloseTo(1); expect(bubble(5, 1, 4)).toBeCloseTo(0); expect(warp(1, 0, 1, 1, 4)).toBeLessThan(0); expect(warp(-1, 0, 1, 1, 4)).toBeGreaterThan(0) })
})
