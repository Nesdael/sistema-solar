import { describe, expect, it } from 'vitest'
import { BODIES } from '@/data'
import { MISSION_IDS } from '@/data/missions'
import { REGION_IDS } from '@/data/regions'
import { pathOf, queryOf, routeOf, slug, viewOf, type View } from '../routes'

describe('direcciones', () => {
  it('quita acentos y signos', () => {
    expect(slug('67P/Churiúmov-Guerasimenko')).toBe('67p-churiumov-guerasimenko')
    expect(slug('ʻOumuamua')).toBe('oumuamua')
  })
  it.each(['es', 'en'] as const)('cada cuerpo, misión y región tiene una dirección propia que vuelve a él (%s)', (l) => {
    const seen = new Set<string>()
    for (const r of [...BODIES.map((b) => ({ kind: 'body' as const, id: b.id })), ...MISSION_IDS.map((id) => ({ kind: 'mission' as const, id, step: 2 })), ...REGION_IDS.map((id) => ({ kind: 'region' as const, id, step: 0 }))]) {
      const p = pathOf(r, l)
      expect(p).toMatch(/^[a-z]+\/[a-z0-9-]+(\/\d+)?$/)
      expect(seen.has(p)).toBe(false)
      seen.add(p)
      expect(routeOf(`/${p}`)).toEqual(r)
    }
  })
  it('admite el otro idioma y el identificador', () => {
    expect(routeOf('/explorar/saturn')).toEqual({ kind: 'body', id: 'saturn' })
    expect(routeOf('/explore/tierra/')).toEqual({ kind: 'body', id: 'earth' })
    expect(routeOf('/')).toEqual({ kind: 'home' })
    expect(routeOf('/comparar/tierra+marte')).toEqual({ kind: 'compare', ids: ['earth', 'mars'] })
  })
  it('rechaza lo que no existe', () => {
    for (const p of ['/explorar/vulcano', '/explorar', '/nada/tierra', '/misiones/saturno', '/comparar/tierra', '/%E0%A4%A']) expect(routeOf(p)).toBeNull()
  })
  it('un momento fuera de rango se queda en el último', () => expect(routeOf('/misiones/voyager-1/99')).toMatchObject({ id: 'voyager1' }))
  it('conserva fecha, cámara y opciones', () => {
    const v: View = { route: { kind: 'body', id: 'saturn' }, jd: 2451545, cam: { yaw: 1.234, pitch: -0.2, dist: 6.5 }, scale: 'real', orbits: false, labels: true }
    expect(viewOf(`/${pathOf(v.route)}`, `?${queryOf(v)}`)).toEqual(v)
    const g: View = { route: { kind: 'body', id: 'mars' }, ground: { lat: 18.44, lon: 77.45, km: 12.5 } }
    expect(viewOf('/explorar/marte', `?${queryOf(g)}`)).toEqual(g)
  })
  it('fechas antes de Cristo', () => {
    const jd = 1000000.5, q = queryOf({ route: { kind: 'home' }, jd })
    expect(viewOf('/', `?${q}`)!.jd).toBeCloseTo(jd, 3)
  })
  it('ignora los parámetros dañados sin perder los demás', () => {
    expect(viewOf('/explorar/luna', '?fecha=ayer&camara=1,2&suelo=95,0,3&nombres=0')).toEqual({ route: { kind: 'body', id: 'moon' }, labels: false })
    expect(viewOf('/explorar/luna', '?camara=1,,3')).toEqual({ route: { kind: 'body', id: 'moon' } })
  })
})
