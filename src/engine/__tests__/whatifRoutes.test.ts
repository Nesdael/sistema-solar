import { describe, expect, it } from 'vitest'
import { packSystem, randomSystem, unpackSystem } from '@/data/maker'
import { SCENARIOS } from '@/data/whatIf'
import { pathOf, queryOf, routeOf, viewOf } from '../routes'

describe('direcciones del laboratorio', () => {
  it('cada escenario tiene la suya, en los dos idiomas', () => {
    for (const s of SCENARIOS) for (const l of ['es', 'en'] as const) expect(routeOf(pathOf({ kind: 'whatif', id: s.id }, l))).toEqual({ kind: 'whatif', id: s.id })
    expect(routeOf('que-pasaria-si/no-existe')).toBeNull()
  })
  it('un sistema creado viaja en el enlace', () => {
    for (const change of [false, true]) {
      const s = randomSystem('Ñu & 50 % = ~'), v = { route: { kind: 'whatif', id: 'creator' } as const }
      if (change) s.pieces[1]!.name = 'Añil'
      expect(unpackSystem(viewOf('que-pasaria-si/creator', queryOf({ ...v, system: packSystem(s) }))!.system!)).toEqual(s)
      expect(unpackSystem(viewOf('que-pasaria-si/creator', `?sistema=${packSystem(s)}`)!.system!)).toEqual(s)
    }
    expect(viewOf('que-pasaria-si/no-sun', '?sistema=abc')!.system).toBeUndefined()
  })
})
