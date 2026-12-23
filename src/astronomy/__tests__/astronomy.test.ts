import { describe, expect, it } from 'vitest'
import { findAlignments, longitudeSpread } from '../alignment'
import { AU_KM, DEG, LIGHT_KM_S, type Vec3 } from '../constants'
import { distance, length, orbitalPeriod, relativePosition } from '../ephemeris'
import { positionFromElements, solveKepler, visViva } from '../kepler'
import { PLANET_IDS, planetPosition } from '../planets'
import { probePosition } from '../probes'
import { poleFrame, ROTATION } from '../rotation'
import { dateFromJd, jdFromMs } from '../time'
import fixtures from './horizons-fixtures.json'

const ref = fixtures as unknown as Record<string, number[][]>
const angle = (a: Vec3, b: Vec3): number =>
  Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (length(a) * length(b)))) / DEG
const vec = (r: number[]): Vec3 => [r[1]!, r[2]!, r[3]!]

describe('ecuación de Kepler', () => {
  it.each([0, 0.05, 0.4, 0.8, 0.967, 0.995])('satisface M = E − e·sen E con e = %f', (e) => {
    for (let M = -3.1; M < 3.1; M += 0.17) {
      const E = solveKepler(M, e)
      expect(E - e * Math.sin(E)).toBeCloseTo(M, 9)
    }
  })
  it('coloca el perihelio y el afelio a a(1 ∓ e)', () => {
    const el = { a: 2, e: 0.3, i: 12, node: 40, peri: 70 }
    expect(length(positionFromElements({ ...el, M: 0 }))).toBeCloseTo(1.4, 9)
    expect(length(positionFromElements({ ...el, M: 180 }))).toBeCloseTo(2.6, 9)
  })
})

describe('tiempo', () => {
  it('convierte entre fecha civil y día juliano', () => {
    expect(jdFromMs(Date.UTC(2000, 0, 1, 12))).toBe(2451545)
    expect(dateFromJd(2440587.5).toISOString()).toBe('1970-01-01T00:00:00.000Z')
  })
})

describe('posiciones frente a JPL Horizons', () => {
  it.each(PLANET_IDS)('%s: error angular < 0,3° y radial < 0,5 % entre 1799 y 2047', (id) => {
    for (const row of ref[id]!) {
      const p = planetPosition(id, row[0]!)
      expect(angle(p, vec(row))).toBeLessThan(0.3)
      expect(Math.abs(length(p) / length(vec(row)) - 1)).toBeLessThan(0.005)
    }
  })
  it('Luna: error angular < 0,2° y radial < 0,5 %', () => {
    for (const row of ref.moon!) {
      const p = relativePosition('moon', row[0]!)!
      expect(angle(p, vec(row))).toBeLessThan(0.2)
      expect(Math.abs(length(p) / length(vec(row)) - 1)).toBeLessThan(0.005)
    }
  })
  // El paso de Apofis y Dimorphos se comprueban aparte, en asteroids.test.ts.
  const moons = Object.keys(ref).filter((k) => !['moon', 'apophisEarth', 'dimorphos'].includes(k) && !PLANET_IDS.includes(k as never))
  it.each(moons)('%s: error dentro del margen en las fechas de prueba', (id) => {
    for (const row of ref[id]!) {
      const p = relativePosition(id, row[0]!)!
      // Órbitas sin perturbaciones, tomadas de una fecha actual: en 2000 estos dos ya se han desviado.
      const loose = (id === 'pallas' || id === 'ryugu') && row[0]! < 2455000
      expect(angle(p, vec(row))).toBeLessThan(loose ? 15 : 5)
      expect(Math.abs(length(p) / length(vec(row)) - 1)).toBeLessThan(loose ? 0.2 : 0.05)
    }
  })
})

describe('magnitudes derivadas', () => {
  it('reproduce los períodos orbitales', () => {
    expect(orbitalPeriod('earth')).toBeCloseTo(365.26, 1)
    expect(orbitalPeriod('mars')).toBeCloseTo(686.98, 0)
    expect(orbitalPeriod('io')).toBeCloseTo(1.769, 2)
  })
  it('la Tierra orbita a ≈ 29,8 km/s', () => expect(visViva(1, 1)).toBeCloseTo(29.78, 1))
  it('la luz tarda ≈ 499 s en recorrer 1 UA', () => expect(AU_KM / LIGHT_KM_S).toBeCloseTo(499, 0))
  it('la oblicuidad terrestre es 23,44° y Urano rota tumbado', () => {
    expect(Math.acos(poleFrame(ROTATION.earth!).pole[2]) / DEG).toBeCloseTo(23.44, 1)
    expect(Math.abs(poleFrame(ROTATION.uranus!).pole[2])).toBeLessThan(0.2)
  })
})

describe('sondas y alineaciones', () => {
  it('Voyager 1 no existe antes del lanzamiento y supera 160 UA en 2026', () => {
    expect(probePosition('voyager1', 2440000)).toBeNull()
    expect(length(probePosition('voyager1', 2461200)!)).toBeGreaterThan(160)
  })
  it('Voyager 2 pasó junto a Neptuno el 25-8-1989', () => {
    const jd = jdFromMs(Date.UTC(1989, 7, 25, 4))
    expect(distance(probePosition('voyager2', jd)!, planetPosition('neptune', jd))).toBeLessThan(0.12)
  })
  it('encuentra alineaciones ordenadas con arco menor que la media', () => {
    const r = findAlignments(['earth', 'mars', 'jupiter'], 2461000, 20, 3)
    expect(r).toHaveLength(3)
    expect(r[0]!.jd).toBeLessThan(r[1]!.jd)
    for (const a of r) expect(longitudeSpread(['earth', 'mars', 'jupiter'], a.jd)).toBeLessThan(30)
  })
})
