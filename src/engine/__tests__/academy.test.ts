import { describe, expect, it } from 'vitest'
import { SCENARIOS } from '@/data/whatIf'
import { findBody } from '@/data'
import { BADGES, QUESTS_ED, RANKS, RIDDLES } from '@/data/academy'
import { deepPlace } from '@/data/cosmos'
import { COURSES, type Grade } from '@/data/courses'
import { MISSIONS } from '@/data/missions'
import { LEVELS } from '@/astronomy/cosmos'
import { TOPICS } from '@/data/beyond'
import { eventOf } from '@/data/events'
import { DEEP_PLACES } from '@/data/cosmos'
import { advance, FRESH, levelOf, needFor, record, XP, type Academy } from '../academy'
import { pathOf, viewOf, type Route } from '../routes'

const GRADES: Grade[] = ['beginner', 'middle', 'advanced']
/** Todas las claves existen: si cambia un identificador, la prueba avisa. */
function exists(key: string): boolean {
  if (key.endsWith('*') || ['trip', 'made', 'life', 'history', 'supernova'].includes(key)) return true
  const [k, id] = key.split(/:(.*)/) as [string, string]
  if (k === 'body' || k === 'walk') return !!findBody(id)
  if (k === 'deep') return !!deepPlace(id)
  if (k === 'mission') return id in MISSIONS
  if (k === 'level') return (LEVELS as readonly string[]).includes(id)
  if (k === 'topic') return TOPICS.some((t) => t.id === id)
  if (k === 'event') return DEEP_PLACES.some((p) => eventOf(p.id)?.id === id)
  if (k === 'course') return COURSES.some((c) => c.id === id)
  if (k === 'lab') return ['jump', 'birth'].includes(id)
  return false
}
const routes = [...COURSES.flatMap((c) => c.steps.flatMap((s) => (s.k === 'read' && s.see ? [s.see.to] : []))), ...QUESTS_ED.flatMap((q) => q.goals.flatMap((g) => (g.go && typeof g.go === 'object' ? [g.go] : [])))] as Route[]

describe('Academia: contenidos', () => {
  it('hay tres cursos por nivel, con preguntas bien formadas y en los dos idiomas', () => {
    for (const g of GRADES) { expect(COURSES.filter((c) => c.grade === g)).toHaveLength(3); expect(RIDDLES.filter((r) => r.grade === g)).toHaveLength(4); expect(QUESTS_ED.filter((q) => q.grade === g)).toHaveLength(2) }
    for (const c of COURSES) for (const s of c.steps) {
      const texts = s.k === 'read' ? [s.title, s.text] : [s.q, s.why]
      for (const t of texts) { expect(t[0].length, c.id).toBeGreaterThan(2); expect(t[1].length, c.id).toBeGreaterThan(2) }
      if (s.k === 'quiz') { expect(s.options).toHaveLength(4); for (const i of [0, 1] as const) expect(new Set(s.options.map((o) => o[i])).size, s.q[i]).toBe(4) }
      if (s.k === 'guess') { expect(s.answer).toBeGreaterThan(s.min); expect(s.answer).toBeLessThan(s.max); expect(s.within).toBeGreaterThan(1) }
    }
  })
  it('las claves y los enlaces existen', () => {
    for (const k of [...RIDDLES.flatMap((r) => r.key), ...[...QUESTS_ED, ...BADGES].flatMap((q) => q.goals.flatMap((g) => g.keys))]) expect(exists(k), k).toBe(true)
    for (const r of routes) { const v = viewOf(pathOf(r, 'es'), ''); expect(v?.route.kind, JSON.stringify(r)).toBe(r.kind); if ('id' in r) expect((v!.route as { id: string }).id).toBe(r.id) }
    expect(SCENARIOS.some((s) => s.id === 'no-sun')).toBe(true)
  })
})
describe('Academia: progreso', () => {
  const run = (keys: string[], from: Academy = FRESH): { s: Academy; won: string[] } => { let s = from; const won: string[] = []; for (const k of keys) { const r = record(s, k, 1000); s = r.next; won.push(...r.prizes.map((p) => p.id)) } return { s, won } }
  it('un descubrimiento solo cuenta una vez', () => {
    const { s } = run(['body:mars', 'body:mars'])
    expect(s.xp).toBe(XP.find)
  })
  it('los ocho planetas dan su insignia', () => {
    const { won, s } = run(['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus'].map((x) => `body:${x}`))
    expect(won).not.toContain('eight')
    expect(advance(s.marks, BADGES.find((b) => b.id === 'eight')!.goals)).toBeCloseTo(7 / 8)
    expect(run(['body:neptune'], s).won).toContain('eight')
  })
  it('un reto se resuelve aunque ya se conociera el sitio', () => {
    const a = run(['body:io']).s, b = run(['body:io'], { ...a, riddle: 'volcanoes' })
    expect(b.won).toContain('volcanoes')
    expect(b.s.riddle).toBeNull()
    expect(run(['body:mars'], { ...a, riddle: 'volcanoes' }).s.riddle).toBe('volcanoes')
  })
  it('una misión premia al cumplir todos sus objetivos', () => {
    expect(run(['body:moon', 'mission:apollo11', 'walk:moon']).won).not.toContain('apollo')
    expect(run(['body:moon', 'mission:apollo11', 'walk:moon', 'lab:jump']).won).toContain('apollo')
  })
  it('los niveles suben y se detienen en el último', () => {
    expect(levelOf(0)).toBe(1)
    expect(levelOf(needFor(2))).toBe(2)
    expect(levelOf(needFor(5) - 1)).toBe(4)
    expect(levelOf(1e9)).toBe(RANKS.length)
  })
})
