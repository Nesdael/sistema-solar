import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { constellationAt, radec } from '@/astronomy/skyview'
import { pathOf, routeOf } from '../routes'

const raw = JSON.parse(readFileSync('public/data/sky.json', 'utf8')) as { con: [string, string, string, string, number, number, number[][]][]; star: [string, string, number, number, number][]; deep: [string, string, string, string, number, number, number, number][] }
describe('datos del observatorio', () => {
  it('están las 88 constelaciones, con figura y nombre', () => {
    expect(new Set(raw.con.map((c) => c[0])).size).toBe(88)
    for (const c of raw.con) { expect(c[1] && c[2], c[0]).toBeTruthy(); expect(c[6].length, c[0]).toBeGreaterThan(0); expect(c[6].every((l) => l.length >= 4 && l.length % 2 === 0)).toBe(true) }
  })
  it('las estrellas caen en la constelación de su designación', () => {
    // Unas pocas cruzaron su límite después de recibir el nombre.
    const list = raw.star.filter((s) => s[1]), ok = list.filter((s) => constellationAt(radec(s[2], s[3])) === s[1].split(' ').at(-1))
    expect(ok.length / list.length).toBeGreaterThan(0.98)
  })
  it('los 110 objetos de Messier', () => {
    expect(raw.deep).toHaveLength(110)
    expect(constellationAt(radec(...(raw.deep.find((d) => d[0] === 'M31')!.slice(6) as [number, number])))).toBe('And')
  })
  it('tiene dirección propia', () => {
    expect(routeOf(pathOf({ kind: 'observatory' }, 'es'))).toEqual({ kind: 'observatory' })
    expect(routeOf('observatory')).toEqual({ kind: 'observatory' })
  })
})
