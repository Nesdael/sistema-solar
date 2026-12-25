import { describe, expect, it } from 'vitest'
import type { Vec3 } from '../constants'
import { brakeSpeed, circularOrbit, heading } from '../flight'

describe('órbitas circulares', () => {
  it('la Estación Espacial da una vuelta en unos 92 minutos a 7,67 km/s', () => {
    const o = circularOrbit(5.972e24, 6371, 415)
    expect(o.speed).toBeCloseTo(7.66, 1)
    expect(o.hours * 60).toBeCloseTo(92.7, 0)
  })
  it('una órbita geoestacionaria dura un día sidéreo', () => expect(circularOrbit(5.972e24, 6378, 35786).hours).toBeCloseTo(23.93, 1))
  it('baja sobre la Luna, unas dos horas', () => expect(circularOrbit(7.342e22, 1737.4, 110).hours).toBeCloseTo(1.98, 1))
})

describe('rumbo', () => {
  it('va derecho si no hay nada en medio', () => expect(heading([0, 0, 0], [10, 0, 0], [{ c: [5, 9, 0], r: 2 }, { c: [-3, 0, 0], r: 2 }, { c: [14, 0, 0], r: 2 }])).toEqual([1, 0, 0]))
  it('llega sin tocar la esfera, aunque esté justo en la línea', () => {
    for (const c of [[50, 0, 0], [50, 6, 3], [30, -9, 0]] as Vec3[]) {
      let p: Vec3 = [0, 0, 0], near = Infinity, steps = 0
      const to: Vec3 = [100, 0, 0]
      while (Math.hypot(to[0] - p[0], to[1] - p[1], to[2] - p[2]) > 1 && steps++ < 1000) {
        const u = heading(p, to, [{ c, r: 12 }])
        p = [p[0] + u[0] * 0.5, p[1] + u[1] * 0.5, p[2] + u[2] * 0.5]
        near = Math.min(near, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))
      }
      expect(steps).toBeLessThan(400)
      expect(near).toBeGreaterThan(11)
    }
  })
})

it('frena a tiempo', () => { expect(brakeSpeed(8, 1)).toBe(4); expect(brakeSpeed(-1, 1)).toBe(0) })
