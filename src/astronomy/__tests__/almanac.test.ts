import { describe, expect, it } from 'vitest'
import { HISTORIC, SHOWERS } from '@/data/showers'
import { fromHere, KINDS, skyNear, skyYear, type SkyEvent } from '../almanac'
import { jdFromMs } from '../time'

const at = (iso: string): number => jdFromMs(Date.parse(iso)), y26 = skyYear(2026, SHOWERS), y27 = skyYear(2027, SHOWERS)
const of = (l: SkyEvent[], k: string): SkyEvent[] => l.filter((e) => e.kind === k)
const min = (a: number, b: number): number => Math.abs(a - b) * 1440

describe('calendario astronómico', () => {
  it('eclipses de 2026 como los publica la NASA', () => {
    expect(of(y26, 'solar').map((e) => e.type)).toEqual(['annular', 'total'])
    const e = of(y26, 'solar')[1]!
    // 17:47:06 en tiempo dinámico, 69 segundos por delante del civil.
    expect(min(e.jd, at('2026-08-12T17:45:56Z'))).toBeLessThan(1)
    expect(e.spot!.lat).toBeCloseTo(65.2, 0)
    expect(e.spot!.lon).toBeCloseTo(-25.2, 0)
    expect(of(y26, 'lunar').map((x) => x.type)).toEqual(['total', 'partial'])
  })
  it('desde Burgos el eclipse de agosto es total; desde Bogotá no se ve', () => {
    const e = of(y26, 'solar')[1]!, b = fromHere(e, { lat: 42.34, lon: -3.7 }, SHOWERS)
    expect(b.type).toBe('total')
    const t = (n: string): number => b.times.find((x) => x.name === n)!.jd
    expect(min(t('totalEnd'), t('totalStart'))).toBeGreaterThan(1.4)
    expect(min(t('totalEnd'), t('totalStart'))).toBeLessThan(2.3)
    expect(fromHere(e, { lat: 4.6, lon: -74.1 }, SHOWERS).visible).toBe(false)
  })
  it('estaciones y fases', () => {
    expect(min(of(y26, 'season')[0]!.jd, at('2026-03-20T14:46Z'))).toBeLessThan(2)
    expect(of(y26, 'phase').length).toBeGreaterThan(48)
  })
  it('las lluvias caen en los días del calendario de la IMO de 2027', () => {
    const day: Record<string, string> = { qua: '2027-01-04', lyr: '2027-04-23', eta: '2027-05-06', sda: '2027-07-31', per: '2027-08-13', dra: '2027-10-09', ori: '2027-10-22', sta: '2027-11-06', nta: '2027-11-13', leo: '2027-11-18', gem: '2027-12-14', urs: '2027-12-23' }
    const list = of(y27, 'meteors')
    expect(list).toHaveLength(SHOWERS.length)
    for (const e of list) expect(Math.abs(e.jd - at(`${day[e.who[0]!]}T12:00Z`)), e.who[0]).toBeLessThan(1)
  })
  it('las Gemínidas se ven mejor desde Madrid que desde el sur de Chile', () => {
    const g = of(y27, 'meteors').find((e) => e.who[0] === 'gem')!
    expect(fromHere(g, { lat: 40.4, lon: -3.7 }, SHOWERS).rate!).toBeGreaterThan((fromHere(g, { lat: -53, lon: -70.9 }, SHOWERS).rate ?? 0) * 2)
  })
  it('los hechos históricos están donde se dice', () => {
    for (const h of HISTORIC) if (h.kind !== 'comet') { const e = skyNear(h.kind, at(`${h.near}T12:00Z`)); expect(e, h.near).toBeDefined(); expect(Math.abs(e!.jd - at(`${h.near}T12:00Z`)), h.near).toBeLessThan(1) }
    expect(skyNear('conjunction', at('2020-12-21T12:00Z'))!.angle! * 60).toBeCloseTo(6.1, 0)
  })
  it('todo queda dentro de su año y ordenado, también lejos de hoy', () => {
    for (const y of [1600, 2026, 2400]) {
      const l = skyYear(y, SHOWERS)
      expect(l.every((e, i) => KINDS.includes(e.kind) && (i === 0 || e.jd >= l[i - 1]!.jd))).toBe(true)
      expect(of(l, 'season')).toHaveLength(4)
    }
  })
})
