import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AU_KM } from '../constants'
import { probeArrival, probeEnd, probeLaunch, probeLeg, probeSpeed, probeState, useOrbits } from '../probes'
import { jdFromMs } from '../time'

const jd = (s: string): number => jdFromMs(Date.parse(`${s}Z`))
const read = (n: string): ArrayBuffer => { const f = readFileSync(`public/data/${n}.bin`); return f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer }
const ALL = ['voyager1', 'voyager2', 'pioneer10', 'pioneer11', 'galileo', 'cassini', 'newhorizons', 'juno', 'parker']
const KMS = AU_KM / 86400
const near = (id: string, at: number): number => Math.hypot(...probeState(id, at)!.near!.rel) * AU_KM

describe('sondas del espacio profundo', () => {
  it('las que siguen en órbita no aparecen hasta cargar sus datos', () => {
    expect(probeState('cassini', jd('2010-01-01T00:00'))).toBeNull()
    useOrbits(read('missions'), read('near'))
    expect(probeState('cassini', jd('2010-01-01T00:00'))).not.toBeNull()
  })

  // Distancias al centro del planeta publicadas por la NASA.
  it.each([
    ['voyager1', 'jupiter', '1979-03-05T12:05', 348890], ['voyager1', 'saturn', '1980-11-12T23:46', 184300],
    ['voyager2', 'jupiter', '1979-07-09T22:29', 721670], ['voyager2', 'saturn', '1981-08-26T03:24', 161000], ['voyager2', 'uranus', '1986-01-24T17:59', 107000], ['voyager2', 'neptune', '1989-08-25T03:56', 29240],
    ['pioneer10', 'jupiter', '1973-12-04T02:26', 203200], ['pioneer11', 'jupiter', '1974-12-03T05:22', 113800], ['pioneer11', 'saturn', '1979-09-01T16:31', 79600],
    ['newhorizons', 'pluto', '2015-07-14T11:49', 13690], ['newhorizons', 'jupiter', '2007-02-28T05:43', 2304500],
    ['galileo', 'earth', '1990-12-08T20:34', 7330], ['cassini', 'earth', '1999-08-18T03:28', 7550], ['juno', 'earth', '2013-10-09T19:21', 6937],
  ])('%s pasa junto a %s el %s a la distancia publicada', (id, planet, at, km) => {
    const t = jd(at)
    expect(probeState(id, t)!.near).toMatchObject({ planet })
    let best = Infinity, when = 0
    for (let k = -240; k <= 240; k++) { const d = near(id, t + k / 1440); if (d < best) { best = d; when = k } }
    expect(Math.abs(best / km - 1)).toBeLessThan(0.02)
    expect(Math.abs(when)).toBeLessThan(25)
  })

  it('Parker roza el Sol a 9,86 radios solares y a unos 191 km/s', () => {
    const t = jd('2024-12-24T11:53'), p = probeState('parker', t)!
    expect((Math.hypot(...p.au) * AU_KM) / 695700).toBeCloseTo(9.86, 1)
    expect(probeSpeed('parker', t)! * KMS).toBeCloseTo(190.8, 0)
  })
  it('Voyager 1 se aleja del Sol a unos 17 km/s', () => expect(probeSpeed('voyager1', jd('2026-12-23T00:00'))! * KMS).toBeCloseTo(16.9, 0))

  it('Galileo, Cassini y Juno se quedan en su planeta', () => {
    for (const [id, planet, limit] of [['galileo', 'jupiter', 2.7e7], ['cassini', 'saturn', 1.1e7], ['juno', 'jupiter', 8.5e6]] as const) {
      const from = probeArrival(id)!.jd
      expect(probeArrival(id)!.planet).toBe(planet)
      for (let t = from + 1; t < probeEnd(id); t += 11.3) expect(near(id, t), `${id} ${t}`).toBeLessThan(limit)
    }
  })

  it('no dan saltos en ningún momento de la misión', () => {
    for (const id of ALL) {
      const a = probeLaunch(id), b = Math.min(probeEnd(id), a + 9000)
      let p = probeState(id, a)!.au
      const edges = new Set<number>()
      for (let t = a; t < b; t += 5) { const l = probeLeg(id, t); if (l) { edges.add(l.from); edges.add(l.to) } }
      for (const e of edges) if (e > a && e < b) {
        const u = probeState(id, e - 1e-4)!.au, v = probeState(id, e + 1e-4)!.au
        expect(Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]), `${id} ${e}`).toBeLessThan(1e-4)
      }
      for (let t = a + 1; t < b; t += 1) {
        const q = probeState(id, t)!.au, v = (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * KMS)
        expect(v, `${id} ${t}`).toBeLessThan(200)
        p = q
      }
    }
  })
  it('no existen antes del lanzamiento ni después del final', () => {
    for (const id of ALL) expect(probeState(id, probeLaunch(id) - 0.01)).toBeNull()
    expect(probeState('cassini', jd('2017-09-15T10:40'))).toBeNull()
    expect(probeState('galileo', jd('2003-09-22T00:00'))).toBeNull()
  })
})
