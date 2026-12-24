import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { AU_KM } from '@/astronomy/constants'
import { distance, relativePosition } from '@/astronomy/ephemeris'
import { planetAt, probeEnd, probeLaunch, probeLeg, probeState, useOrbits } from '@/astronomy/probes'
import { surfaceRel } from '@/astronomy/rotation'
import { jdFromMs } from '@/astronomy/time'
import { findBody, getBody } from '@/data'
import { MISSION_GROUPS, MISSION_IDS, MISSIONS, momentJd } from '@/data/missions'
import { bodyRadius, heliocentricToScene, probeToScene } from '@/engine/scale'

beforeAll(() => {
  const read = (n: string): ArrayBuffer => { const f = readFileSync(`public/data/${n}.bin`); return f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer }
  useOrbits(read('missions'), read('near'))
})

describe.each(MISSION_IDS)('misión %s', (id) => {
  const { moments, status } = MISSIONS[id]
  it('sus momentos están en orden y dentro de la trayectoria', () => {
    let before = probeLaunch(id) - 1e-6
    for (const m of moments) {
      const jd = momentJd(m)
      expect(jd, m.name[1]).toBeGreaterThan(before)
      expect(jd, m.name[1]).toBeLessThan(probeEnd(id))
      expect(probeState(id, jd), m.name[1]).not.toBeNull()
      before = jd
    }
  })
  it('en cada momento está junto al mundo que se enseña', () => {
    for (const m of moments) {
      const b = findBody(m.see)
      if (!b || b.id === 'sun') continue
      const planet = b.kind === 'moon' ? b.parent! : b.id
      expect(probeLeg(id, momentJd(m))?.planet, m.name[1]).toBe(planet)
      if (b.kind !== 'moon') continue
      const near = probeState(id, momentJd(m))!.near!.rel
      expect(distance(near, relativePosition(b.id, momentJd(m))!) * AU_KM, m.name[1]).toBeLessThan(60000)
    }
  })
  it('las que siguen están hoy en su sitio y las terminadas no, salvo que quedaran posadas', () => {
    const st = probeState(id, momentJd({ name: ['', ''], text: ['', ''], see: 'craft', rate: 0, lead: 0 }))
    expect(st === null).toBe(status === 'ended' && id !== 'ingenuity')
    if (id === 'ingenuity') expect(st!.ground).toBeDefined()
  })
  it('en la escala visual no atraviesa los mundos ni da saltos', () => {
    const at = (t: number): readonly number[] => probeToScene(probeState(id, t)!, t, 'visual')
    const end = Math.min(probeEnd(id) - 0.02, probeLaunch(id) + 6000)
    for (let t = probeLaunch(id) + 0.01; t < end; t += 1.7) {
      const p = at(t), q = at(t + 1e-3)
      expect(Math.hypot(...p), `${t}`).toBeGreaterThan(11.5)
      expect(Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!), `${t}`).toBeLessThan(0.4)
      const leg = probeLeg(id, t)
      // El suelo, que se ve con el relieve exagerado, lo pone engine/world.ts.
      if (!leg || leg.ground) continue
      const c = heliocentricToScene(planetAt(leg.planet, t), 'visual')
      expect(Math.hypot(p[0]! - c[0], p[1]! - c[1], p[2]! - c[2]) / bodyRadius(getBody(leg.planet), 'visual'), `${t} ${leg.planet}`).toBeGreaterThan(1)
    }
  })
})

describe('misiones a la Tierra, la Luna y Marte', () => {
  const at = (s: string): number => jdFromMs(Date.parse(`${s}Z`)), km = (v: readonly number[]): number => Math.hypot(...v) * AU_KM
  const earth = (id: string, t: string): number => km(probeState(id, at(t))!.near!.rel), moon = (id: string, t: string): number => km(probeState(id, at(t))!.near!.moon!.rel)
  const best = (from: string, to: string, f: (jd: number) => number): number => { let m = Infinity; for (let t = at(from); t < at(to); t += 1 / 1440) m = Math.min(m, f(t)); return m }
  it('Apolo 13 rodea la Luna y bate el récord de distancia', () => {
    expect(best('1970-04-14T20:00', '1970-04-15T04:00', (t) => km(probeState('apollo13', t)!.near!.moon!.rel)) - 1737).toBeGreaterThan(235)
    expect(best('1970-04-14T20:00', '1970-04-15T04:00', (t) => km(probeState('apollo13', t)!.near!.moon!.rel)) - 1737).toBeLessThan(275)
    // 400 171 km sobre la Tierra.
    expect(Math.abs(-best('1970-04-14T20:00', '1970-04-15T04:00', (t) => -km(probeState('apollo13', t)!.near!.rel)) - 6378 - 400171)).toBeLessThan(600)
  })
  it('Apolo 11 está en órbita lunar baja y se posa en el mar de la Tranquilidad', () => {
    expect(moon('apollo11', '1969-07-20T05:00') - 1737).toBeGreaterThan(80)
    expect(moon('apollo11', '1969-07-20T05:00') - 1737).toBeLessThan(130)
    const g = probeState('apollo11', at('1969-07-21T03:00'))!.ground!
    expect([g.body, g.w]).toEqual(['moon', 1])
    expect(g.lat).toBeCloseTo(0.67, 1)
    expect(g.lon).toBeCloseTo(23.47, 1)
  })
  it('Artemis II pasa a la distancia publicada y llega a 413 146 km del centro de la Tierra', () => {
    expect(Math.abs(moon('artemis2', '2026-04-06T23:01') - 8282)).toBeLessThan(20)
    expect(Math.abs(earth('artemis2', '2026-04-06T23:05') - 413146)).toBeLessThan(60)
  })
  it('Artemis I llega a 432 210 km y roza la Luna', () => {
    expect(Math.abs(earth('artemis1', '2022-11-28T21:05') - 6378 - 432210)).toBeLessThan(400)
    expect(best('2022-11-21T11:00', '2022-11-21T15:00', (t) => km(probeState('artemis1', t)!.near!.moon!.rel)) - 1737).toBeLessThan(150)
  })
  it('Vostok 1 despega de Baikonur, frena sobre África y baja junto a Engels', () => {
    const site = (lon: number, lat: number, t: string): number => { const a = surfaceRel('earth', lon, lat, at(t))!, p = probeState('vostok1', at(t))!.near!.rel; return (Math.acos((a[0] * p[0] + a[1] * p[1] + a[2] * p[2]) / Math.hypot(...a) / Math.hypot(...p)) * 180) / Math.PI }
    expect(site(63.34, 45.92, '1961-04-12T06:07:05')).toBeLessThan(1)
    expect(site(12, -5, '1961-04-12T07:25:48')).toBeLessThan(18)
    expect(site(45.997, 51.27, '1961-04-12T07:54:55')).toBeLessThan(1)
  })
  it('Sputnik 1 va bajando hasta caer', () => {
    const top = (t: string): number => -best(t, t.replace('T00', 'T04'), (jd) => -km(probeState('sputnik1', jd)!.near!.rel)) - 6378
    expect(top('1957-10-05T00:00')).toBeGreaterThan(900)
    expect(top('1957-12-01T00:00')).toBeLessThan(700)
    expect(top('1958-01-04T00:00')).toBeLessThan(260)
  })
  it('el Webb se queda a un millón y medio de kilómetros, al lado contrario del Sol', () => {
    const s = probeState('webb', at('2026-06-01T00:00'))!, r = s.near!.rel
    expect(km(r)).toBeGreaterThan(1.1e6)
    expect(km(r)).toBeLessThan(1.9e6)
    expect((r[0] * s.au[0] + r[1] * s.au[1] + r[2] * s.au[2]) / Math.hypot(...r) / Math.hypot(...s.au)).toBeGreaterThan(0.6)
  })
  it.each([['curiosity', '2012-08-07T00:00', 137.44, -4.59], ['perseverance', '2021-02-20T00:00', 77.45, 18.44], ['ingenuity', '2021-04-20T00:00', 77.45, 18.44]] as const)('%s aterriza en su cráter', (id, t, lon, lat) => {
    const g = probeState(id, at(t))!.ground!
    expect(g.lon).toBeCloseTo(lon, 1)
    expect(g.lat).toBeCloseTo(lat, 1)
  })
  it('todas las misiones están en un solo grupo del menú y tienen ficha', () => {
    expect(Object.values(MISSION_GROUPS).flat().toSorted()).toEqual([...MISSION_IDS].toSorted())
    for (const id of MISSION_IDS) expect(getBody(id).photos?.length, id).toBeGreaterThan(0)
  })
})

it('Voyager 1 estuvo a un día luz de la Tierra el 18 de noviembre de 2026', () => {
  const m = MISSIONS.voyager1.moments.find((x) => x.name[1] === 'One light-day away')!
  expect((distance(probeState('voyager1', m.jd!)!.au, relativePosition('earth', m.jd!)!) * AU_KM) / 299792.458 / 86400).toBeCloseTo(1, 2)
})
