import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { eclipticToGalactic, galacticDir, LEVELS } from '@/astronomy/cosmos'
import { DEEP_LABELS, DEEP_PLACES, deepPlace, LEVEL_INFO } from '@/data/cosmos'
import { cosmicWeb, galaxyMap, galaxyStars } from '../cosmosGen'
import { deep, deepFrame, focusAt, homeFocus, pcOf, sceneDist, SCENE_TO_GAL, setDeep } from '../deep'
import { pathOf, routeOf } from '../routes'
import { toScene } from '../scale'

describe('cámara más allá del sistema solar', () => {
  it('pasa de escena a ejes galácticos y vuelve', () => {
    const e: [number, number, number] = [0.3, -0.8, 0.52], a = new THREE.Vector3(...toScene(e)).applyMatrix3(SCENE_TO_GAL), b = eclipticToGalactic(e)
    a.toArray().forEach((x, i) => expect(x).toBeCloseTo(b[i]!, 9))
  })
  it('convierte distancias en los dos modos sin saltos', () => {
    for (const mode of ['visual', 'real'] as const) for (const pc of [1e-4, 0.01, 1.4]) expect(pcOf(sceneDist(pc, mode), mode) / pc).toBeCloseTo(1, 9)
  })
  it('mira al Sol de cerca y a la galaxia de lejos', () => {
    expect(homeFocus(100)).toEqual([0, 0, 0])
    expect(homeFocus(5e4)[0]).toBeCloseTo(8178, 0)
    const p = deepPlace('gal-andromeda')!, t = { id: p.id, pos: p.pos, radius: p.radius }
    expect(focusAt(t, 1e5)).toEqual(p.pos)
    setDeep(p.pos, 1000, new THREE.Vector3(0, 1, 0))
    expect(Math.hypot(...deep.cam.map((x, i) => x - p.pos[i]!))).toBeCloseTo(1000, 3)
  })
  it('el norte galáctico queda arriba a escala de la galaxia', () => {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(deepFrame(4e4, new THREE.Quaternion())).applyMatrix3(SCENE_TO_GAL)
    expect(up.z).toBeCloseTo(1, 6)
  })
})

describe('lugares lejanos', () => {
  it('no repite identificadores y todos los rótulos y niveles tienen textos', () => {
    expect(new Set(DEEP_PLACES.map((p) => p.id)).size).toBe(DEEP_PLACES.length)
    for (const p of DEEP_LABELS) expect(p.name.every(Boolean) && p.from < p.to && p.pos.every(Number.isFinite)).toBe(true)
    for (const l of LEVELS) expect(LEVEL_INFO[l].text.every(Boolean)).toBe(true)
  })
  it('sitúa Andrómeda donde se ve en el cielo', () => {
    const p = deepPlace('gal-andromeda')!.pos, d = Math.hypot(...p), g = galacticDir(121.17, -21.57)
    expect((p[0] * g[0] + p[1] * g[1] + p[2] * g[2]) / d).toBeGreaterThan(0.9999)
    expect(d).toBeGreaterThan(7.5e5)
    expect(d).toBeLessThan(8.1e5)
  })
  it('cada lugar y cada nivel tiene su dirección en los dos idiomas', () => {
    for (const lang of ['es', 'en'] as const) {
      for (const p of DEEP_PLACES) expect(routeOf(pathOf({ kind: 'deep', id: p.id }, lang))).toEqual({ kind: 'deep', id: p.id })
      for (const id of LEVELS) expect(routeOf(pathOf({ kind: 'level', id }, lang))).toEqual({ kind: 'level', id })
    }
  })
})

describe('generadores', () => {
  it('son deterministas y conservan los límites', () => {
    const m = galaxyMap(64), s = galaxyStars(m, 64, 500)
    expect(galaxyMap(64)).toEqual(m)
    expect(galaxyStars(m, 64, 500).pos).toEqual(s.pos)
    expect(s.count).toBe(500)
  })
  it('la red cósmica agrupa la materia: hay más densidad y más vacíos que con puntos al azar', () => {
    const n = 32, w = cosmicWeb(n), cells = new Uint16Array(512)
    for (let i = 0; i < w.length; i += 4) cells[((w[i]! >> 13) << 6) | ((w[i + 1]! >> 13) << 3) | (w[i + 2]! >> 13)]!++
    const mean = n ** 3 / 512, v = cells.reduce((a, c) => a + (c - mean) ** 2, 0) / 512
    expect(v / mean).toBeGreaterThan(3)
  })
})
