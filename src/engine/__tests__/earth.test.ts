import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { jdFromMs } from '@/astronomy/time'
import { BASINS, cyclonesAt, localDirection, MAX_CYCLONES } from '../cyclones'
import { monthMap, seasonAt } from '../seasons'
import { TIERS } from '../textures'

const jd = (y: number, m: number, d: number, h = 0): number => jdFromMs(Date.UTC(y, m - 1, d, h))

describe('estaciones de la Tierra', () => {
  it('a mitad de mes usa el mapa de ese mes', () => {
    const s = seasonAt(jd(2026, 7, 16, 12))
    expect([s.from, s.to]).toEqual([6, 7])
    expect(s.t).toBeCloseTo(0, 3)
  })
  it('pasa de diciembre a enero', () => {
    const s = seasonAt(jd(2026, 1, 1))
    expect([s.from, s.to]).toEqual([11, 0])
    expect(s.t).toBeCloseTo(0.5, 1)
  })
  it('avanza sin saltos durante un año bisiesto', () => {
    let prev = seasonAt(jd(2024, 1, 1))
    for (let k = 1; k <= 366 * 4; k++) {
      const s = seasonAt(jd(2024, 1, 1, k * 6))
      const step = (s.from + s.t - prev.from - prev.t + 12) % 12
      expect(Math.min(step, 12 - step)).toBeLessThan(0.05)
      prev = s
    }
  })
  it('están los doce mapas publicados', () => {
    for (let m = 0; m < 12; m++) for (const t of TIERS[monthMap(m)]!) expect(existsSync(`public/textures/${monthMap(m)}_${t / 1024}k.webp`)).toBe(true)
  })
})

describe('huracanes representativos', () => {
  const year = Array.from({ length: 365 * 3 }, (_, k) => cyclonesAt(jd(2025, 1, 1) + k))
  it('una fecha da siempre los mismos', () => expect(cyclonesAt(jd(2026, 9, 10))).toEqual(cyclonesAt(jd(2026, 9, 10))))
  it('respetan las latitudes donde se forman y el máximo de los sombreadores', () => {
    for (const day of year) {
      expect(day.length).toBeLessThanOrEqual(MAX_CYCLONES)
      for (const c of day) {
        expect(Math.abs(c.lat)).toBeGreaterThan(5)
        expect(Math.abs(c.lat)).toBeLessThan(45)
        expect(c.power).toBeGreaterThanOrEqual(0)
        expect(c.power).toBeLessThanOrEqual(1)
      }
    }
  })
  it('solo aparecen dentro de la temporada de su cuenca', () => {
    year.forEach((day, k) => {
      const doy = k % 365
      for (const c of day) {
        const [a, , b] = BASINS.find((x) => x.id === c.basin)!.season
        expect((doy >= a - 1 && doy <= b + 1) || (doy + 365 >= a - 1 && doy + 365 <= b + 1), `${c.basin} día ${doy}`).toBe(true)
      }
    })
  })
  it('septiembre tiene huracanes en el Atlántico y febrero, en el sur', () => {
    const near = (m: number): string[] => Array.from({ length: 28 }, (_, d) => cyclonesAt(jd(2026, m, d + 1))).flat().map((c) => c.basin)
    expect(near(9)).toContain('atlantic')
    expect(near(2).every((b) => b.startsWith('south'))).toBe(true)
    expect(near(2).length).toBeGreaterThan(0)
  })
  it('nunca se dibujan dos superpuestos', () => {
    for (const day of year) day.forEach((a, i) => day.slice(i + 1).forEach((b) => expect(Math.hypot(a.lon - b.lon, a.lat - b.lat)).toBeGreaterThan(12)))
  })
  it('se mueven de forma continua', () => {
    const a = cyclonesAt(jd(2026, 9, 10)), b = cyclonesAt(jd(2026, 9, 10, 1))
    for (const c of a) expect(Math.min(...b.map((x) => Math.hypot(x.lon - c.lon, x.lat - c.lat)))).toBeLessThan(1)
  })
  it('coloca las coordenadas en los ejes del modelo', () => {
    expect(localDirection(0, 0)[0]).toBeCloseTo(1)
    expect(localDirection(90, 0)[2]).toBeCloseTo(-1)
    expect(localDirection(0, 90)[1]).toBeCloseTo(1)
  })
})
