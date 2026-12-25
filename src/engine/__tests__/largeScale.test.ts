import { describe, expect, it } from 'vitest'
import { AGE, ageAt, comoving, eventHorizon, growth, H0, HORIZON_MPC, hubble, lookback, scaleAt } from '@/astronomy/cosmos'
import { BOOTES, DEEP_LABELS, DEEP_PLACES, deepPlace } from '@/data/cosmos'
import { clusterReach, STAR_CLUSTERS } from '@/data/starClusters'
import { pathOf, routeOf } from '../routes'
import { clusterStars } from '../starClusterGen'
import { webSlice } from '../webSlice'

describe('cosmología con los valores de Planck 2018', () => {
  it('edad de hoy y de la recombinación', () => {
    expect(AGE).toBeCloseTo(13.79, 1)
    expect(ageAt(1089) * 1e6).toBeGreaterThan(355)
    expect(ageAt(1089) * 1e6).toBeLessThan(390)
  })
  it('el viaje de la luz y la edad de entonces suman la edad de hoy', () => { for (const z of [0.1, 1, 6, 14]) expect(lookback(z) + ageAt(z)).toBeCloseTo(AGE, 3) })
  it('el factor de escala es el inverso de la edad', () => {
    expect(scaleAt(AGE)).toBeCloseTo(1, 6)
    for (const z of [0.5, 2, 9]) expect(scaleAt(ageAt(z))).toBeCloseTo(1 / (1 + z), 5)
    expect(scaleAt(26)).toBeGreaterThan(1.8)
  })
  it('horizontes: 46,5 y unos 16,7 miles de millones de años luz', () => {
    const gly = (mpc: number): number => (mpc * 3.26156) / 1000
    expect(gly(HORIZON_MPC)).toBeCloseTo(46.5, 0)
    expect(gly(eventHorizon())).toBeCloseTo(16.7, 0)
    expect(comoving(1089)).toBeLessThan(HORIZON_MPC)
  })
  it('la expansión fue más rápida en el pasado y los grumos, menores', () => {
    expect(hubble(0)).toBeCloseTo(H0, 6)
    expect(hubble(1)).toBeGreaterThan(110)
    expect(growth(0)).toBeCloseTo(1, 9)
    // Al principio crecen como el factor de escala.
    expect(growth(1)).toBeCloseTo(0.61, 1)
    expect(growth(20) / growth(10)).toBeCloseTo(11 / 21, 1)
  })
})
describe('cúmulos de estrellas y grandes estructuras', () => {
  it('ocho cúmulos en su sitio, con ruta propia y sin repetir identificadores', () => {
    expect(STAR_CLUSTERS).toHaveLength(8)
    for (const c of STAR_CLUSTERS) {
      const id = `sc-${c.id}`
      expect(Math.hypot(...deepPlace(id)!.pos)).toBeCloseTo(c.pc, 2)
      expect(routeOf(pathOf({ kind: 'deep', id }))).toEqual({ kind: 'deep', id })
    }
    expect(new Set(DEEP_PLACES.map((p) => p.id)).size).toBe(DEEP_PLACES.length)
    expect(new Set(DEEP_LABELS.map((p) => p.id)).size).toBe(DEEP_LABELS.length)
    for (const id of ['void-bootes', 'great-attractor']) expect(routeOf(pathOf({ kind: 'deep', id }))).toEqual({ kind: 'deep', id })
  })
  it('las estrellas caben en el cúmulo y se agolpan en el centro', () => {
    for (const c of STAR_CLUSTERS) {
      const { pos } = clusterStars(c, 600), d = Array.from({ length: 600 }, (_, i) => Math.hypot(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!))
      expect(Math.max(...d)).toBeLessThan(clusterReach(c) + 20)
      if (!c.twin) { const inside = d.filter((x) => x < c.half).length / 600; expect(inside).toBeGreaterThan(0.42); expect(inside).toBeLessThan(0.62) }
    }
    expect(clusterStars(STAR_CLUSTERS[0]!, 50).pos).toEqual(clusterStars(STAR_CLUSTERS[0]!, 50).pos)
  })
  it('el vacío de Boötes está a unos 700 millones de años luz', () => { expect(Math.hypot(...BOOTES.at) * 3.26156).toBeCloseTo(701, 0) })
  it('la rebanada de red forma nudos y vacíos', () => {
    const { crowd, pts } = webSlice(60)
    expect(pts.every(Number.isFinite)).toBe(true)
    expect(crowd.filter((x) => x > 0.6).length).toBeGreaterThan(20)
    expect(crowd.filter((x) => x < 0.25).length).toBeGreaterThan(200)
  })
})
