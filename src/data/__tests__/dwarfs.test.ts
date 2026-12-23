import { describe, expect, it } from 'vitest'
import { relativePosition } from '@/astronomy/ephemeris'
import { DEG, J2000, type Vec3 } from '@/astronomy/constants'
import { poleFrame, ROTATION } from '@/astronomy/rotation'
import { BODIES, childrenOf, getBody, reachOf, thumbOf } from '@/data'
import { evidenceOf, SOURCES } from '@/data/evidence'
import { compareLayout } from '@/engine/scale'

const unit = (v: Vec3): Vec3 => { const n = Math.hypot(...v); return [v[0] / n, v[1] / n, v[2] / n] }
const angle = (a: Vec3, b: Vec3): number => { const p = unit(a), q = unit(b); return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) / DEG }
/** Polo de una órbita, a partir de dos posiciones separadas menos de media vuelta. */
const orbitPole = (id: string, step: number): Vec3 => {
  const a = relativePosition(id, J2000)!, b = relativePosition(id, J2000 + step)!
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

describe('mundos lejanos', () => {
  it('Eris y Makemake giran en el plano de sus lunas, y el anillo de Haumea coincide con la órbita de Hiʻiaka', () => {
    for (const [body, moon, step, max] of [['eris', 'dysnomia', 4, 0.1], ['makemake', 'mk2', 4, 0.1], ['haumea', 'hiiaka', 12, 2]] as const) expect(angle(poleFrame(ROTATION[body]!).pole, orbitPole(moon, step)), body).toBeLessThan(max)
  })

  it('la órbita de MK2 se ve casi de canto desde la Tierra, como midió el Hubble en 2015', () => {
    const jd = 2457140.5, m = relativePosition('makemake', jd)!, e = relativePosition('earth', jd)!
    expect(angle(orbitPole('mk2', 4), [m[0] - e[0], m[1] - e[1], m[2] - e[2]])).toBeCloseTo(83.7, 0)
  })

  it('los semiejes son compatibles con el radio medio', () => {
    // Eros parece un plátano y Ryugu, una peonza: con ellos el elipsoide solo es una aproximación.
    for (const b of BODIES) if (b.axesKm) expect(Math.abs(Math.cbrt(b.axesKm[0] * b.axesKm[1] * b.axesKm[2]) / b.radiusKm - 1), b.id).toBeLessThan(b.id === 'churyumov' ? 0.2 : b.kind === 'asteroid' || b.kind === 'comet' ? 0.15 : 0.05)
  })

  it('en el comparador, Haumea ocupa el sitio de su eje mayor', () => {
    const { slots, width } = compareLayout(['haumea', 'pluto'])
    const r = (id: string): number => (getBody(id).radiusKm / 6371) * reachOf(getBody(id))
    expect(slots[1]!.x - slots[0]!.x).toBeGreaterThan(r('haumea') + r('pluto'))
    expect(width).toBeGreaterThan(2 * (r('haumea') + r('pluto')))
    expect(reachOf(getBody('haumea'))).toBeCloseTo(1.455, 2)
  })
})

describe('datos por cuerpo', () => {
  it('ordena los satélites de dentro afuera', () => {
    expect(childrenOf('pluto').map((b) => b.id)).toEqual(['charon', 'styx', 'nix', 'kerberos', 'hydra'])
    expect(childrenOf('haumea').map((b) => b.id)).toEqual(['namaka', 'hiiaka'])
    expect(childrenOf('sun')).toEqual([])
  })

  it('todos los cuerpos declaran de dónde sale lo que se ve', () => {
    for (const b of BODIES) {
      const { reviewed, items } = evidenceOf(b)
      expect(Number.isNaN(Date.parse(reviewed)), b.id).toBe(false)
      expect(items.map((x) => x.aspect), b.id).toEqual(expect.arrayContaining(b.id === 'sun' ? ['look', 'data'] : ['look', 'position', 'data']))
      for (const x of items) {
        expect(x.certainty, `${b.id}.${x.aspect}`).toBeDefined()
        expect(x.sources.length > 0 || x.note !== undefined, `${b.id}.${x.aspect}`).toBe(true)
        for (const s of x.sources) expect(SOURCES[s], s).toBeDefined()
      }
      // Lo que nadie ha cartografiado nunca puede presentarse como observado.
      if (b.noMap) { expect(items[0]!.certainty, b.id).toBe('artistic'); expect(thumbOf(b.id)).toBeNull() }
    }
  })

  it('el número de lunas de la ficha no es menor que el de lunas dibujadas', () => {
    for (const b of BODIES) if (b.moons !== undefined) expect(b.moons, b.id).toBeGreaterThanOrEqual(childrenOf(b.id).filter((c) => c.kind === 'moon').length)
  })
})
