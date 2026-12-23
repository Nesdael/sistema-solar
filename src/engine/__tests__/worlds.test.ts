import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PLUMES } from '@/data/plumes'
import { SITES } from '@/data/sites'
import { canVisit, groundView, SURFACES } from '../surfaces'
import { FEATURE_TYPES, parseFeatures, placesOf, searchWorlds, type RawFeatures } from '../worlds'

const file = (f: string): string => readFileSync(new URL(`../../../public/data/${f}`, import.meta.url), 'utf8')
const raw = JSON.parse(file('features.json')) as RawFeatures
const features = parseFeatures(raw)
const first = (q: string): string => searchWorlds(q, features)[0]?.id ?? ''

describe('lugares de otros mundos', () => {
  it('las fichas son únicas, bilingües y con datos válidos', () => {
    expect(new Set(SITES.map((s) => `${s.body}-${s.id}`)).size).toBe(SITES.length)
    for (const s of SITES) {
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180)
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90)
      expect(s.note.every((x) => x.length > 15), s.id).toBe(true)
      if (s.kind === 'region') expect(s.km, s.id).toBeGreaterThan(0)
      else expect(Number.isNaN(Date.parse(s.date!)), s.id).toBe(false)
    }
  })
  it('la nomenclatura tiene traducción y coordenadas válidas', () => {
    for (const t of raw.types) expect(FEATURE_TYPES).toContain(t)
    for (const [body, list] of Object.entries(features)) {
      expect(list.length, body).toBeGreaterThan(['moon', 'mars', 'venus', 'mercury'].includes(body) ? 500 : 3)
      expect(canVisit(body), body).toBe(true)
      expect(list.every((p) => Math.abs(p.lon) <= 180 && Math.abs(p.lat) <= 90 && (p.km ?? 1) > 0), body).toBe(true)
    }
  })
  it('las regiones con ficha no se repiten', () => {
    for (const body of Object.keys(features)) for (const p of placesOf(body).filter((x) => x.site!.kind === 'region')) expect(features[body]!.some((f) => f.name[1] === p.name[1]), p.id).toBe(false)
  })
  it('se buscan sin acentos, en ambos idiomas', () => {
    expect(first('apolo 11')).toBe('moon-apollo11')
    expect(first('apollo 11')).toBe('moon-apollo11')
    expect(first('olimpo')).toBe('mars-olympus')
    expect(first('change 4')).toBe('moon-change4')
    expect(first('tycho')).toBe('moon-tycho')
    expect(first('curiosity')).toBe('mars-curiosity')
    expect(first('mancha roja')).toBe('jupiter-redspot')
    expect(first('kraken')).toBe('titan-kraken')
    expect(first('huygens')).toBe('titan-huygens')
    expect(searchWorlds('x', features)).toEqual([])
  })
  it('los recorridos de los rovers empiezan junto a su aterrizaje', () => {
    const tracks = JSON.parse(file('tracks.json')) as Record<string, { pts: number[] }>
    for (const id of ['curiosity', 'perseverance']) {
      const s = SITES.find((x) => x.id === id)!, [lon, lat] = tracks[id]!.pts
      expect(Math.hypot(lon! - s.lon, lat! - s.lat), id).toBeLessThan(0.03)
    }
  })
  it('de lejos no cambia nada y a la altura mínima solo quedan las imágenes', () => {
    for (const [id, s] of Object.entries(SURFACES)) {
      expect(groundView(2, id)).toEqual({ tiles: 0, flat: 0, clouds: 1, air: 1, relief: 1 })
      // Sin imágenes de cerca, el mapa general se queda como está.
      expect(groundView(s.minKm / s.km, id)).toMatchObject(s.url ? { tiles: 1, flat: 1, relief: s.relief[1] > 0 ? 0 : 1 } : { tiles: 0, flat: 0, relief: 1 })
    }
  })
  it('el mosaico de Titán empieza en el meridiano 0', () => {
    expect(SURFACES.titan!.url!({ z: 1, x: 2, y: 0 })).toMatch(/\/1\/0\/0\.png$/)
    expect(SURFACES.titan!.url!({ z: 1, x: 0, y: 1 })).toMatch(/\/1\/1\/2\.png$/)
  })
  it('los penachos están en su mundo y los de Encélado, en el polo sur', () => {
    for (const [body, list] of Object.entries(PLUMES)) for (const p of list) {
      expect(canVisit(body)).toBe(true)
      expect(Math.abs(p.lon)).toBeLessThanOrEqual(180)
      expect(p.h * p.w * p.k).toBeGreaterThan(0)
    }
    expect(PLUMES.enceladus!.every((p) => p.lat < -65)).toBe(true)
  })
})
