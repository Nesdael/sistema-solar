import { describe, expect, it } from 'vitest'
import { GIANTS } from '@/data/grounds'
import { WALK_GAS, WALK_SOLID } from '../surfaces'
import { airNow, gr, land, useGround } from '../walk'

describe('llegada a otro mundo', () => {
  it('antes de llegar no hay mundo, y el panel no debe pedir medidas', () => {
    expect(useGround.getState().body).toBe('')
    expect(gr.sky).toBeNull()
  })
  it.each([...WALK_GAS, ...WALK_SOLID])('%s: al llegar ya hay aire que medir', (id) => {
    land(id)
    expect(useGround.getState().body).toBe(id)
    const a = airNow()
    expect(Number.isFinite(a.pressure) && a.temp > 0).toBe(true)
    expect(!!gr.spot).toBe(!(id in GIANTS))
  })
})
