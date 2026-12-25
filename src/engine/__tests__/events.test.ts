import { afterEach, describe, expect, it } from 'vitest'
import { deepPlace } from '@/data/cosmos'
import { eventOf, EVENTS } from '@/data/events'
import { openStage, phaseAt, seek, stage, stepStage, togglePlay } from '../stage'

afterEach(() => openStage(null))
describe('eventos cósmicos', () => {
  it('cada evento está completo en los dos idiomas', () => {
    for (const e of EVENTS) {
      const p = deepPlace(`ev-${e.id}`)!
      expect(eventOf(p.id)).toBe(e)
      expect(p.pos.every(Number.isFinite)).toBe(true)
      expect(e.phases[0]!.at).toBe(0)
      for (let i = 1; i < e.phases.length; i++) expect(e.phases[i]!.at).toBeGreaterThan(e.phases[i - 1]!.at)
      expect(e.views.length).toBeGreaterThanOrEqual(3)
      expect(e.data.length).toBeGreaterThan(0)
      for (const x of [e.name, e.text, e.real, e.seen, e.note, ...e.phases.flatMap((f) => [f.name, f.when, f.text]), ...e.views.map((v) => v.name), ...e.data.flat()]) expect(x[0] && x[1]).toBeTruthy()
      if (e.more) expect(deepPlace(e.more.place), e.more.place).toBeDefined()
    }
  })
  it('el reproductor avanza, se frena, termina y repite', () => {
    const e = EVENTS[0]!
    openStage(e.id)
    stepStage(e, e.seconds / 2)
    expect(stage.at).toBeCloseTo(0.5, 9)
    stage.slow = 0.25
    stepStage(e, e.seconds / 5)
    expect(stage.at).toBeCloseTo(0.55, 9)
    seek(0.99, true); stage.slow = 1
    stepStage(e, e.seconds)
    expect(stage.at).toBe(1); expect(stage.playing).toBe(false)
    togglePlay()
    expect(stage.at).toBe(0); expect(stage.playing).toBe(true)
  })
  it('la fase corresponde al momento', () => {
    const e = EVENTS[0]!
    e.phases.forEach((p, i) => expect(phaseAt(e, p.at)).toBe(i))
    expect(phaseAt(e, 1)).toBe(e.phases.length - 1)
  })
  it('la llamarada equivale a unos 165 000 años de Sol', () => {
    expect(2e39 / 3.828e26 / 31557600 / 1000).toBeCloseTo(165, -1)
  })
})
