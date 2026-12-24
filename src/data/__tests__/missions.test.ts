import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { AU_KM } from '@/astronomy/constants'
import { distance, relativePosition } from '@/astronomy/ephemeris'
import { planetAt, probeEnd, probeLaunch, probeLeg, probeState, useOrbits } from '@/astronomy/probes'
import { findBody, getBody } from '@/data'
import { MISSION_IDS, MISSIONS, momentJd } from '@/data/missions'
import { bodyRadius, heliocentricToScene, probeToScene } from '@/engine/scale'

beforeAll(() => {
  const f = readFileSync('public/data/missions.bin')
  useOrbits(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer)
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
  it('las que siguen vuelan hoy y las terminadas no', () => {
    const now = momentJd({ name: ['', ''], text: ['', ''], see: 'craft', rate: 0, lead: 0 })
    expect(probeState(id, now) === null).toBe(status === 'ended')
  })
  it('en la escala visual no atraviesa los mundos ni da saltos', () => {
    const at = (t: number): readonly number[] => probeToScene(probeState(id, t)!, t, 'visual')
    const end = Math.min(probeEnd(id) - 0.02, probeLaunch(id) + 6000)
    for (let t = probeLaunch(id) + 0.01; t < end; t += 1.7) {
      const p = at(t), q = at(t + 1e-3)
      expect(Math.hypot(...p), `${t}`).toBeGreaterThan(11.5)
      expect(Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!), `${t}`).toBeLessThan(0.4)
      const leg = probeLeg(id, t)
      if (!leg) continue
      const c = heliocentricToScene(planetAt(leg.planet, t), 'visual')
      expect(Math.hypot(p[0]! - c[0], p[1]! - c[1], p[2]! - c[2]) / bodyRadius(getBody(leg.planet), 'visual'), `${t} ${leg.planet}`).toBeGreaterThan(1)
    }
  })
})

it('Voyager 1 estuvo a un día luz de la Tierra el 18 de noviembre de 2026', () => {
  const m = MISSIONS.voyager1.moments.find((x) => x.name[1] === 'One light-day away')!
  expect((distance(probeState('voyager1', m.jd!)!.au, relativePosition('earth', m.jd!)!) * AU_KM) / 299792.458 / 86400).toBeCloseTo(1, 2)
})
