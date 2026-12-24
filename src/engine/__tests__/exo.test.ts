import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEEP_PLACES, deepPlace } from '@/data/cosmos'
import { EXO_FEATURED } from '@/data/exoplanets'
import { CLASSES, FEATURED, HOST_OF, PROFILES } from '@/data/stars'
import { exoSlug, filterExo, NO_FILTER, orbitLine, orbitPoint, parseExo, starBody, type RawExo } from '../exo'
import { pathOf, routeOf } from '../routes'

const d = parseExo(JSON.parse(readFileSync('public/data/exoplanets.json', 'utf8')) as RawExo)
const get = (n: string) => d.byId.get(`exo-${exoSlug(n)}`)!

describe('catálogo de exoplanetas', () => {
  it('tiene todos los planetas de la lista inicial, y cada nombre es único', () => {
    for (const n of [...EXO_FEATURED]) expect(get(n)?.name, n).toBe(n)
    expect(d.byId.size).toBe(d.planets.length)
    expect(d.planets.length).toBeGreaterThan(6000)
  })
  it('las estrellas con nombre propio que tienen planetas están en el catálogo', () => {
    for (const [id, host] of Object.entries(HOST_OF)) { expect(deepPlace(id), id).toBeDefined(); expect(d.hosts.get(host)?.planets.length, host).toBeGreaterThan(0) }
    for (const id of [...FEATURED, ...Object.values(CLASSES).map((c) => c.example)]) { expect(deepPlace(id), id).toBeDefined(); expect(PROFILES[id], id).toBeDefined() }
  })
  it('clasifica y sitúa los conocidos', () => {
    expect(d.hosts.get('TRAPPIST-1')!.planets.map((p) => p.name.slice(-1)).join('')).toBe('bcdefgh')
    expect(d.hosts.get('TRAPPIST-1')!.planets.filter((p) => p.habitable).map((p) => p.name.slice(-1))).toEqual(['e', 'f', 'g'])
    expect(get('Proxima Cen b')).toMatchObject({ habitable: true, massKind: 2, kind: 'rocky' })
    expect(get('55 Cnc e').kind).toBe('lava')
    expect(get('HD 209458 b')).toMatchObject({ kind: 'hot', habitable: false })
    expect(get('Kepler-16 b')).toMatchObject({ kind: 'giant', circumbinary: true })
    expect(get('Kepler-22 b').habitable).toBe(true)
  })
  it('filtra por nombre, distancia, tipo, estrella, año y zona habitable', () => {
    expect(filterExo(d, { ...NO_FILTER, text: 'trappist-1e' }).map((p) => p.name)).toEqual(['TRAPPIST-1 e'])
    expect(filterExo(d, { ...NO_FILTER, text: 'Kepler-16 b' })[0]!.name).toBe('Kepler-16 b')
    const near = filterExo(d, { ...NO_FILTER, far: 20 })
    expect(near[0]!.host).toBe('Proxima Cen')
    expect(near.every((p) => p.pc < 6.14)).toBe(true)
    expect(filterExo(d, { ...NO_FILTER, kind: 'circumbinary' }).some((p) => p.name === 'Kepler-16 b')).toBe(true)
    const cool = filterExo(d, { ...NO_FILTER, star: 'red', habitable: true, size: 'small', from: 2017 })
    expect(cool.map((p) => p.name)).toContain('TRAPPIST-1 e')
    expect(cool.every((p) => p.year! >= 2017 && p.size < 1.25)).toBe(true)
  })
  it('todas las estrellas con nombre tienen un cuerpo creíble', () => {
    for (const p of DEEP_PLACES.filter((x) => x.kind === 'star')) {
      const b = starBody(p)
      expect(b.temp, p.id).toBeGreaterThan(1000)
      if (p.loose || PROFILES[p.id]) continue
      expect(b.radius, p.id).toBeGreaterThan(0.05)
      expect(b.radius, p.id).toBeLessThan(1500)
    }
    expect(starBody(deepPlace('star-pollux')!).radius).toBeGreaterThan(7)
    expect(starBody(deepPlace('star-pollux')!).radius).toBeLessThan(11)
  })
  it('un planeta va por la línea de su órbita y vuelve al mismo sitio tras un periodo', () => {
    const a = orbitPoint('x', 1, 0.4, 100, 2460000), b = orbitPoint('x', 1, 0.4, 100, 2460100), line = orbitLine('x', 1, 0.4, 4096)
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6))
    let near = 9
    for (let i = 0; i < line.length; i += 3) near = Math.min(near, Math.hypot(line[i]! - a[0], line[i + 2]! - a[2]))
    expect(near).toBeLessThan(2e-3)
  })
  it('tienen dirección propia', () => {
    expect(routeOf('exoplanetas/trappist-1-e')).toEqual({ kind: 'exo', id: 'trappist-1-e' })
    expect(pathOf({ kind: 'exo', id: 'trappist-1-e' }, 'en')).toBe('exoplanets/trappist-1-e')
  })
})
