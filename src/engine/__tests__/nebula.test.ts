import { describe, expect, it } from 'vitest'
import { deepPlace } from '@/data/cosmos'
import { NEBULAE, nebulaOf, paletteOf } from '@/data/nebulae'
import { crossingPoint, nebulaAxes } from '../nebula'
import { detailVolume, lattice, NEBULA_IDS, nebulaVolume } from '../nebulaGen'
import { pathOf, routeOf } from '../routes'

describe('nebulosas', () => {
  it('las quince tienen datos, lugar, forma y dirección propia', () => {
    expect(NEBULAE.map((n) => n.id).sort()).toEqual([...NEBULA_IDS].sort())
    for (const n of NEBULAE) {
      const id = `neb-${n.id}`, p = deepPlace(id)!
      expect(Math.hypot(...p.pos)).toBeCloseTo(n.pc, 3)
      // El tamaño citado cabe en el cubo y lo llena en buena parte.
      expect(n.span * 0.3066).toBeLessThan(n.radius * 2.6)
      expect(n.span * 0.3066).toBeGreaterThan(n.radius * 0.35)
      expect(routeOf(pathOf({ kind: 'deep', id }))).toEqual({ kind: 'deep', id })
      for (const c of [...paletteOf(n, true), ...paletteOf(n, false)]) expect(c).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
  it('los Pilares están dentro del Águila', () => {
    const a = deepPlace('neb-eagle')!, b = deepPlace('neb-pillars')!
    expect(Math.hypot(...a.pos.map((x, i) => x - b.pos[i]!))).toBeLessThan(a.radius)
  })
  it('el cubo sale siempre igual, tiene gas y no toca los bordes', () => {
    const n = 24
    for (const id of NEBULA_IDS) {
      const { data, exposure } = nebulaVolume(id, n)
      expect(data.length).toBe(n ** 3 * 4)
      expect(exposure).toBeGreaterThan(0.3)
      expect(exposure).toBeLessThan(80)
      let gas = 0
      for (let o = 0; o < data.length; o += 4) gas += data[o]! + data[o + 1]!
      expect(gas / n ** 3).toBeGreaterThan(3)
      // Primera capa: el borde se desvanece.
      for (let o = 0; o < n * n * 4; o += 4) expect(data[o]!).toBeLessThan(140)
    }
    expect(nebulaVolume('crab', n).data).toEqual(nebulaVolume('crab', n).data)
  })
  it('el polvo da sombra', () => {
    const n = 48, { data } = nebulaVolume('pillars', n), light = (x: number, y: number, z: number): number => data[(x + (y + z * n) * n) * 4 + 3]!
    // Debajo de la cabeza del pilar izquierdo llega menos luz que al lado, a la misma altura.
    expect(light(8, 14, 24)).toBeLessThan(light(30, 34, 24) * 0.7)
  })
  it('el ruido está entre 0 y 1 y el de detalle casa por los bordes', () => {
    const g = lattice(3)
    for (let i = 0; i < 300; i++) for (const v of [g.f(i * 0.37, i * 0.11, i * 0.23, 4), g.r(i * 0.37, i * 0.11, i * 0.23, 4)]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
    const s = 48, d = detailVolume(s)
    let edge = 0, inside = 0
    for (let j = 0; j < s * s; j++) { edge += Math.abs(d[j * s]! - d[j * s + s - 1]!); inside += Math.abs(d[j * s + 20]! - d[j * s + 21]!) }
    expect(edge).toBeLessThan(inside * 1.6)
  })
  it('el vuelo entra por el lado de la Tierra y sale por el contrario', () => {
    const p = deepPlace('neb-orion')!, away = (s: number): number => Math.hypot(...crossingPoint('neb-orion', s))
    expect(away(0)).toBeLessThan(Math.hypot(...p.pos))
    expect(away(1)).toBeGreaterThan(Math.hypot(...p.pos))
    expect(Math.abs(nebulaAxes(nebulaOf('neb-orion')!).determinant())).toBeCloseTo(1, 6)
  })
})
