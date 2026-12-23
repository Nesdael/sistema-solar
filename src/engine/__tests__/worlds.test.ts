import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SITES } from '@/data/sites'
import { groundView, SURFACES } from '../surfaces'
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
      expect(list.length, body).toBeGreaterThan(500)
      expect(list.every((p) => Math.abs(p.lon) <= 180 && Math.abs(p.lat) <= 90 && p.km! > 0)).toBe(true)
    }
  })
  it('las regiones con ficha no se repiten', () => {
    for (const body of ['moon', 'mars', 'venus', 'mercury']) for (const p of placesOf(body).filter((x) => x.site!.kind === 'region')) expect(features[body]!.some((f) => f.name[1] === p.name[1]), p.id).toBe(false)
  })
  it('se buscan sin acentos, en ambos idiomas', () => {
    expect(first('apolo 11')).toBe('moon-apollo11')
    expect(first('apollo 11')).toBe('moon-apollo11')
    expect(first('olimpo')).toBe('mars-olympus')
    expect(first('change 4')).toBe('moon-change4')
    expect(first('tycho')).toBe('moon-tycho')
    expect(first('curiosity')).toBe('mars-curiosity')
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
      expect(groundView(s.minKm / s.km, id)).toMatchObject({ tiles: 1, flat: 1, relief: 0 })
    }
  })
})
