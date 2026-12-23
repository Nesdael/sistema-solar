import { describe, expect, it } from 'vitest'
import { byKind } from '@/data'
import { ENCOUNTER_OF, ENCOUNTERS } from '@/data/encounters'
import { apsides } from '../apsides'
import { activity, COMET_MODELS, magnitude, motion, seenWith, sublimation } from '../comets'
import type { Vec3 } from '../constants'
import cometsRaw from '../data/comets.json'
import { distance, length, orbitalPeriod, relativePosition } from '../ephemeris'
import { positionFromElements, solveHyperbolic, visViva } from '../kepler'
import { jdFromMs } from '../time'
import fixtures from './horizons-fixtures.json'

const ref = fixtures as unknown as Record<string, number[][]>
const ids = Object.keys(COMET_MODELS)
const jd = (s: string): number => jdFromMs(Date.parse(s))
const at = (id: string, t: number): Vec3 => relativePosition(id, t)!
/** Fecha de mayor cercanía entre dos cuerpos alrededor de una dada. */
function closest(a: string, b: string, t: number): { jd: number; au: number } {
  let best = { jd: t, au: Infinity }
  for (let x = t - 60; x < t + 60; x += 0.1) { const au = distance(at(a, x), at(b, x)); if (au < best.au) best = { jd: x, au } }
  return best
}

describe('órbitas abiertas', () => {
  it.each([1.0001, 1.2, 3.36, 6.14])('satisface M = e·senh H − H con e = %f', (e) => {
    for (const M of [-900, -50, -1, 0, 0.01, 3, 200]) { const H = solveHyperbolic(M, e); expect(e * Math.sinh(H) - H).toBeCloseTo(M, 7) }
  })
  it('el perihelio queda a a(1 − e) y la distancia crece a ambos lados', () => {
    const el = { a: -1.5, e: 1.4, i: 30, node: 10, peri: 80 }
    expect(length(positionFromElements({ ...el, M: 0 }))).toBeCloseTo(0.6, 9)
    expect(length(positionFromElements({ ...el, M: 500 }))).toBeCloseTo(length(positionFromElements({ ...el, M: -500 })), 9)
  })
  it('los interestelares no vuelven y llegan con la velocidad publicada', () => {
    for (const [id, v] of [['oumuamua', 26.33], ['borisov', 32.3], ['atlas', 58]] as const) {
      expect(orbitalPeriod(id)).toBe(Infinity)
      expect(apsides(id, 2461398)!.aph).toBeNull()
      expect(Math.abs(visViva(Infinity, cometsRaw[id][0]!.a) - v), id).toBeLessThan(0.1)
    }
  })
})

describe('cometas frente a JPL Horizons', () => {
  it.each(ids)('%s: menos de 0,02 UA de error en todos los pasos comprobados', (id) => {
    for (const r of ref[id]!) expect(distance(at(id, r[0]!), [r[1]!, r[2]!, r[3]!]), String(r[0])).toBeLessThan(0.02)
  })
  it('no da saltos al cambiar de elementos entre un paso y el siguiente', () => {
    for (const [id, list] of Object.entries(cometsRaw)) for (const p of list.slice(1)) for (let t = p.from - 160; t < p.from + 160; t += 4) {
      // Avanza lo que corresponde a su velocidad, con un margen para el cambio de órbita.
      const v = visViva(length(at(id, t)), list.at(-1)!.a) / 1731.46
      expect(distance(at(id, t), at(id, t + 1)), `${id} ${t}`).toBeLessThan(v * 1.5 + 0.004)
    }
  })
  it('acierta los acercamientos publicados', () => {
    const cases: [string, string, string, number][] = [['halley', 'earth', '1986-04-11', 0.417], ['neowise', 'earth', '2020-07-23', 0.692], ['oumuamua', 'earth', '2017-10-14', 0.162], ['borisov', 'earth', '2019-12-28', 1.937], ['atlas', 'mars', '2025-10-03', 0.194], ['atlas', 'earth', '2025-12-19', 1.798], ['atlas', 'jupiter', '2026-03-16', 0.358]]
    for (const [a, b, day, au] of cases) {
      const c = closest(a, b, jd(day))
      expect(Math.abs(c.jd - jd(day) - 0.5), `${a}-${b}`).toBeLessThan(1.6)
      expect(Math.abs(c.au - au), `${a}-${b}`).toBeLessThan(0.004)
    }
  })
})

describe('brillo y actividad', () => {
  it('alcanza la magnitud observada, con una de margen', () => {
    for (const [id, day, mag] of [['halley', '1986-04-08', 2.1], ['halebopp', '1997-04-01', -1.3], ['neowise', '2020-07-05', 1], ['encke', '2027-02-08', 6]] as const) expect(Math.abs(magnitude(id, jd(day)) - mag), id).toBeLessThan(1)
    expect(seenWith(magnitude('halley', jd('1986-04-08')))).toBe('eye')
    expect(seenWith(magnitude('halley', jd('2026-12-23')))).toBe('none')
  })
  it('la curva de brillo no tiene escalones', () => {
    for (const id of ids) for (let t = -290; t < 290; t++) {
      const p = apsides(id, 2461398)!.peri.jd
      expect(Math.abs(magnitude(id, p + t + 1) - magnitude(id, p + t)), `${id} ${t}`).toBeLessThan(0.45)
    }
  })
  it('el hielo sublima más cerca del Sol, y los más volátiles aguantan más lejos', () => {
    expect(sublimation(1)).toBeCloseTo(1)
    expect(sublimation(0.5)).toBeGreaterThan(4)
    expect(activity('halley', 5)).toBe(0)
    // Hale-Bopp ya tenía coma cuando lo descubrieron, a 7 UA.
    expect(activity('halebopp', 7)).toBeGreaterThan(0.1)
    expect(activity('oumuamua', 0.3)).toBe(0)
  })
  it('la velocidad angular en el perihelio es la mayor', () => expect(motion('neowise', 2459034.18).omega).toBeGreaterThan(5 * motion('neowise', 2459064.18).omega))
})

it('cada cometa y objeto interestelar tiene modelo, elementos y suceso', () => {
  for (const b of byKind('comet', 'interstellar')) {
    expect(COMET_MODELS[b.id], b.id).toBeDefined()
    expect(b.id in cometsRaw, b.id).toBe(true)
    expect(ENCOUNTERS[ENCOUNTER_OF[b.id]!].body).toBe(b.id)
  }
})
