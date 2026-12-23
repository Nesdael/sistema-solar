import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { REGION_GROUPS, REGION_IDS, REGIONS } from '@/data/regions'
import { SOURCES } from '@/data/evidence'
import meta from '@/data/regions.json'
import { bodyRadius, satelliteToScene, squeeze } from '@/engine/scale'
import { getBody } from '@/data'
import { AU_KM, type Vec3 } from '../constants'
import { relativePosition } from '../ephemeris'
import { collinear, heliopause, lagrangePoints, MAGNETS, magnetopause, MASS_RATIO, NOSE, PAUSE_AU, streamline, terminationShock } from '../regions'

const len = (p: Vec3): number => Math.hypot(...p)
const cosNose = (p: Vec3): number => (p[0] * NOSE[0] + p[1] * NOSE[1] + p[2] * NOSE[2]) / len(p)
const far = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

describe('heliosfera', () => {
  it.each([['voyager1', 2456164.5, 121.6], ['voyager2', 2458427.5, 119]] as const)('%s cruza la heliopausa donde se midió y el modelo pasa cerca', (id, jd, au) => {
    const p = relativePosition(id, jd)!
    expect(len(p)).toBeCloseTo(au, 0)
    expect(Math.abs(heliopause(cosNose(p)) / len(p) - 1)).toBeLessThan(0.06)
  })
  it.each([['voyager1', 2453355.5, 94], ['voyager2', 2454342.5, 84]] as const)('%s cruza el choque de terminación donde se midió', (id, jd, au) => {
    const p = relativePosition(id, jd)!
    expect(Math.abs(len(p) - au)).toBeLessThan(0.6)
    expect(Math.abs(terminationShock(cosNose(p)) / len(p) - 1)).toBeLessThan(0.13)
  })
  it('el choque queda siempre dentro de la heliopausa', () => {
    for (let c = -0.99; c <= 1; c += 0.01) expect(terminationShock(c)).toBeLessThan(heliopause(c))
  })
  it('la corriente interestelar rodea la heliopausa sin entrar', () => {
    const side: Vec3 = [-NOSE[1], NOSE[0], 0]
    for (const r of [15, 60, 200]) for (const p of streamline([NOSE[0] * 430 + side[0] * r, NOSE[1] * 430 + side[1] * r, NOSE[2] * 430], 9)) expect(len(p)).toBeGreaterThan(heliopause(cosNose(p)) * 0.97)
    expect(PAUSE_AU).toBeLessThan(119)
  })
})

describe('puntos de Lagrange', () => {
  it('L1 y L2 de la Tierra están a 1,5 millones de km', () => {
    expect(collinear(MASS_RATIO.earth, -1) * AU_KM).toBeCloseTo(1.4976e6, -3)
    expect(collinear(MASS_RATIO.earth, 1) * AU_KM).toBeCloseTo(1.5077e6, -3)
  })
  it('L1 de la Luna queda a unos 58 000 km de ella', () => { expect(collinear(MASS_RATIO.moon, -1) * 384400).toBeCloseTo(58019, -3) })
  it('L4 va por delante y L5 por detrás, en triángulo equilátero', () => {
    const jd = 2461398, p = relativePosition('jupiter', jd)!, q = lagrangePoints(p, relativePosition('jupiter', jd + 5)!, MASS_RATIO.jupiter), d = len(p)
    for (const k of ['L4', 'L5'] as const) { expect(len(q[k])).toBeCloseTo(d, 6); expect(far(q[k], p)).toBeCloseTo(d, 6) }
    // Dentro de unos dos años, Júpiter pasa cerca de donde hoy está L4.
    const later = relativePosition('jupiter', jd + 4332.6 / 6)!
    expect(far(later, q.L4)).toBeLessThan(0.8)
  })
})

describe('magnetosferas', () => {
  it('miden hacia el Sol lo publicado y se abren por detrás', () => {
    for (const m of Object.values(MAGNETS)) {
      expect(magnetopause(m, 1)).toBeCloseTo(m.pause, 9)
      expect(magnetopause(m, -0.5)).toBeGreaterThan(m.pause * 1.5)
      expect(m.shock).toBeGreaterThan(m.pause)
    }
  })
  it('la compresión visual coincide con la de las lunas y nunca invierte el orden', () => {
    for (let x = 1; x < 400; x *= 1.1) expect(squeeze(x * 1.1)).toBeGreaterThan(squeeze(x))
    const rel: Vec3 = [384400 / AU_KM, 0, 0], shown = Math.hypot(...satelliteToScene(rel, getBody('moon'), 'visual')) / bodyRadius(getBody('earth'), 'visual')
    expect(squeeze(384400 / 6371)).toBeCloseTo(shown, 1)
  })
})

describe('catálogo de regiones', () => {
  const file = readFileSync('public/data/regions.bin'), raw = new Uint16Array(file.buffer, file.byteOffset, file.byteLength / 2)
  it('tiene los objetos anunciados', () => {
    expect(raw.length).toBe((meta.trojans + meta.scattered) * 6)
    expect(meta.known.greeks + meta.known.trojansL5).toBe(meta.known.trojans)
  })
  it('los troyanos están a unos 60° de Júpiter', () => {
    const p = relativePosition('jupiter', meta.epoch)!, lon = (Math.atan2(p[1], p[0]) * 180) / Math.PI
    let near = 0
    for (let i = 0; i < meta.trojans; i++) {
      const v = (k: number): number => (raw[i * 6 + k]! / 65535) * 360, d = Math.abs(((v(3) + v(4) + v(5) - lon + 900) % 360) - 180)
      if (d > 35 && d < 95) near++
    }
    expect(near / meta.trojans).toBeGreaterThan(0.93)
  })
  it('el disco disperso se acerca al Sol a 30–40 UA', () => {
    for (let i = meta.trojans; i < meta.trojans + meta.scattered; i++) {
      const q = 50 * 40 ** (raw[i * 6]! / 65535) * (1 - raw[i * 6 + 1]! / 65535)
      expect(q).toBeGreaterThan(29.9)
      expect(q).toBeLessThan(40.1)
    }
  })
  it('todas las fichas tienen textos en los dos idiomas, fuentes y sitio en el menú', () => {
    expect([...REGION_GROUPS.flat(), 'nine'].sort()).toEqual([...REGION_IDS].sort())
    for (const id of REGION_IDS) {
      const r = REGIONS[id]
      for (const l of [r.name, r.text, r.note, ...r.views.map((v) => v.name), ...r.rows.flat()]) for (const s of l) expect(s.length).toBeGreaterThan(1)
      expect(r.sources.length).toBeGreaterThan(0)
      for (const s of r.sources) expect(SOURCES[s]).toBeDefined()
    }
    expect(REGIONS.nine.certainty).toBe('hypothesis')
  })
})
