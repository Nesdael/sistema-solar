import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { equatorialDir } from '@/astronomy/cosmos'
import { DEEP_LABELS, deepPlace } from '@/data/cosmos'
import { GALAXIES, galaxyOf, type GalaxyInfo } from '@/data/galaxies'
import { divePoint, galaxyAxes, lapOf } from '../galaxy'
import { GALAXY_IDS, GALAXY_SHAPES, galaxyVolume } from '../galaxyGen'
import { pathOf, routeOf } from '../routes'

const get = (id: string): GalaxyInfo => GALAXIES.find((g) => g.id === id)!
/** Dirección en el cielo con un ángulo de posición: del norte hacia el este. */
const sky = (g: GalaxyInfo, pa: number): THREE.Vector3 => {
  const n = new THREE.Vector3(...deepPlace(g.place)!.pos).normalize(), pole = new THREE.Vector3(...equatorialDir(0, 90)), east = pole.clone().cross(n).normalize(), north = n.clone().cross(east), a = (pa * Math.PI) / 180
  return north.multiplyScalar(Math.cos(a)).addScaledVector(east, Math.sin(a))
}

describe('galaxias', () => {
  it('son doce, cada una con su lugar, su ruta y su forma', () => {
    expect(GALAXIES).toHaveLength(12)
    expect(GALAXIES.filter((g) => g.id !== 'milkyway').map((g) => g.id).sort()).toEqual([...GALAXY_IDS].sort())
    for (const g of GALAXIES) {
      const p = deepPlace(g.place)!
      expect(p.kind).toBe('galaxy')
      expect(galaxyOf(g.place)).toBe(g)
      expect(routeOf(pathOf({ kind: 'deep', id: g.place }))).toEqual({ kind: 'deep', id: g.place })
      // El diámetro citado cabe en el cubo, salvo en las Antenas, cuyas colas se recorren curvadas.
      expect(g.span * 0.3066).toBeLessThan(g.radius * (g.id === 'antennae' ? 4 : 2.4))
      expect(g.span * 0.3066).toBeGreaterThan(g.radius * 0.7)
    }
    expect(new Set(DEEP_LABELS.map((l) => l.id)).size).toBe(DEEP_LABELS.length)
  })
  it('están los siete tipos que pide el proyecto', () => {
    const kinds = new Set(GALAXIES.map((g) => g.cls))
    for (const k of ['spiral', 'barred', 'elliptical', 'irregular', 'lenticular', 'interacting'] as const) expect(kinds.has(k)).toBe(true)
    expect(GALAXIES.some((g) => g.active)).toBe(true)
  })
  it('las distancias respecto a nosotros son las publicadas', () => {
    const mpc = (id: string): number => Math.hypot(...deepPlace(get(id).place)!.pos) / 1e6
    expect(mpc('andromeda')).toBeCloseTo(0.78, 1)
    expect(mpc('lmc')).toBeCloseTo(0.05, 2)
    expect(mpc('m87')).toBeCloseTo(16.4, 5)
  })
  it('los ejes son un giro puro y miran hacia aquí con la inclinación de cada una', () => {
    for (const g of GALAXIES) {
      const m = galaxyAxes(g), z = new THREE.Vector3(0, 0, 1).applyMatrix3(m), here = new THREE.Vector3(...deepPlace(g.place)!.pos).normalize().negate()
      expect(m.determinant()).toBeCloseTo(1, 6)
      expect(z.dot(here)).toBeCloseTo(Math.cos((g.tilt * Math.PI) / 180), 6)
      expect(new THREE.Vector3(1, 0, 0).applyMatrix3(m).dot(sky(g, g.pa))).toBeCloseTo(1, 6)
    }
  })
  it('Andrómeda se acerca por el suroeste y su lado noroeste es el más cercano', () => {
    const g = get('andromeda'), m = galaxyAxes(g), away = new THREE.Vector3(...deepPlace(g.place)!.pos).normalize()
    // Giro contrario a las agujas del reloj: en el extremo +X la velocidad es +Y.
    const v = new THREE.Vector3(0, 1, 0).applyMatrix3(m)
    expect(v.dot(away)).toBeGreaterThan(0.5)
    const near = v.clone().multiplyScalar(g.near)
    expect(near.dot(away)).toBeLessThan(0)
    expect(near.dot(sky(g, g.pa - 90))).toBeGreaterThan(0)
  })
  it('una vuelta a la altura del Sol dura unos 220 millones de años', () => {
    const t = lapOf(get('milkyway'), 8178)
    expect(t).toBeGreaterThan(210)
    expect(t).toBeLessThan(235)
  })
  it('el volumen sale igual cada vez, con las estrellas dentro y el borde vacío', () => {
    for (const id of GALAXY_IDS) {
      const { data, dims: [x, y, z], exposure, pos, col, size } = galaxyVolume(id, 32, 400, 20), flat = GALAXY_SHAPES[id].flat
      expect(data.length).toBe(x * y * z * 4)
      expect(Number.isFinite(exposure) && exposure > 0).toBe(true)
      expect([pos.length, col.length, size.length]).toEqual([1260, 1260, 420])
      for (let i = 0; i < 400; i++) { expect(Math.max(Math.abs(pos[i * 3]!), Math.abs(pos[i * 3 + 1]!))).toBeLessThanOrEqual(1); expect(Math.abs(pos[i * 3 + 2]!)).toBeLessThanOrEqual(flat) }
      let rim = 0
      for (let j = 0; j < x * y; j++) rim = Math.max(rim, data[j * 4]!, data[j * 4 + 1]!)
      expect(rim).toBeLessThan(110)
    }
    expect(galaxyVolume('m87', 24, 50, 5).pos).toEqual(galaxyVolume('m87', 24, 50, 5).pos)
  })
  it('el vuelo empieza fuera del disco y acaba dentro', () => {
    const g = get('whirlpool'), c = deepPlace(g.place)!.pos, off = (s: number): number => { const p = divePoint(g, s); return Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) / g.radius }
    expect(off(0)).toBeGreaterThan(1)
    expect(off(1)).toBeLessThan(0.6)
  })
})
