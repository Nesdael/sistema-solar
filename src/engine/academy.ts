/** Progreso de la Academia: descubrimientos, experiencia, retos, misiones y logros. Se guarda en este dispositivo. */
import { create } from 'zustand'
import { BADGES, QUESTS_ED, RANKS, RIDDLES, type Goal } from '@/data/academy'
import { COURSES, type Step } from '@/data/courses'
import type { L } from '@/data/types'

export interface CourseRun { /** Paso por el que se va. */ step: number; /** Pasos contestados: no se puede repetir una pregunta para sumar más. */ asked: number; /** Aciertos. */ right: number; /** Mejor nota, de 0 a 1; sin ella, no se ha acabado. */ best?: number }
export interface Academy {
  xp: number
  /** Todo lo hecho o visto por primera vez, con su fecha. Claves como `body:mars` o `course:moon`. */
  marks: Record<string, number>
  runs: Record<string, CourseRun>
  /** Logros ganados. */
  badges: Record<string, number>
  answers: number
  right: number
  trips: number
  km: number
  seconds: number
  /** Reto en marcha. */
  riddle: string | null
  /** Sin avisos al ganar algo. */
  quiet: boolean
}
export const FRESH: Academy = { xp: 0, marks: {}, runs: {}, badges: {}, answers: 0, right: 0, trips: 0, km: 0, seconds: 0, riddle: null, quiet: false }
export interface Prize { id: string; kind: 'badge' | 'quest' | 'riddle' | 'level'; xp: number; title: L; text: L }
export const XP = { find: 5, answer: 10, course: 50, perfect: 25, riddle: 30, quest: 80, badge: 40 } as const

/* ---------- Reglas ---------- */
/** Lo que cuenta como descubrir algo. Lo demás son tareas de la Academia u otro nombre de un lugar ya contado. */
const TASKS = /^(hole|galaxy|event|supernova$|course|riddle|quest|lab|trip$|made$|observatory$|versus$|pilot$)/
export const isFind = (key: string): boolean => !TASKS.test(key)
export function count(marks: Record<string, number>, g: Goal): number {
  let n = 0
  for (const k of g.keys) {
    if (k === '*') n += Object.keys(marks).filter(isFind).length
    else if (k.endsWith('*')) { const p = k.slice(0, -1); n += Object.keys(marks).filter((m) => m.startsWith(p)).length } else if (marks[k]) n++
  }
  return Math.min(n, g.need)
}
/** Avance de unos objetivos, de 0 a 1. */
export const advance = (marks: Record<string, number>, goals: readonly Goal[]): number => goals.reduce((s, g) => s + count(marks, g) / g.need, 0) / goals.length
const done = (marks: Record<string, number>, goals: readonly Goal[]): boolean => goals.every((g) => count(marks, g) >= g.need)
/** Experiencia para llegar a cada nivel, desde el 1. */
export const needFor = (level: number): number => 60 * level * (level - 1)
export const levelOf = (xp: number): number => { let n = 1; while (n < RANKS.length && xp >= needFor(n + 1)) n++; return n }

/** Apunta un suceso y calcula lo que se gana con él. No toca nada más: así se puede probar. */
export function record(s: Academy, key: string, now: number): { next: Academy; prizes: Prize[] } {
  const prizes: Prize[] = [], n: Academy = { ...s }, was = levelOf(s.xp)
  const put = (k: string): boolean => { if (n.marks[k]) return false; n.marks = { ...n.marks, [k]: now }; return true }
  if (put(key) && isFind(key)) n.xp += XP.find
  const r = RIDDLES.find((x) => x.id === n.riddle)
  if (r && r.key.includes(key)) { n.riddle = null; if (put(`riddle:${r.id}`)) { n.xp += XP.riddle; prizes.push({ id: r.id, kind: 'riddle', xp: XP.riddle, title: ['¡Lo encontraste!', 'You found it!'], text: r.answer }) } }
  for (const q of QUESTS_ED) if (!n.marks[`quest:${q.id}`] && done(n.marks, q.goals)) { put(`quest:${q.id}`); n.xp += XP.quest; prizes.push({ id: q.id, kind: 'quest', xp: XP.quest, title: q.name, text: ['Misión completada', 'Mission complete'] }) }
  for (const b of BADGES) if (!n.badges[b.id] && done(n.marks, b.goals)) { n.badges = { ...n.badges, [b.id]: now }; n.xp += XP.badge; prizes.push({ id: b.id, kind: 'badge', xp: XP.badge, title: b.name, text: b.text }) }
  const is = levelOf(n.xp)
  if (is > was) prizes.push({ id: `level${is}`, kind: 'level', xp: 0, title: [`Nivel ${is}`, `Level ${is}`], text: RANKS[is - 1]! })
  return { next: n, prizes }
}
export const marked = (st: Step): boolean => st.k !== 'read'
export const questionsOf = (id: string): number => COURSES.find((c) => c.id === id)!.steps.filter(marked).length

/* ---------- Estado ---------- */
const KEY = 'orbita:academia'
function read(): Academy {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Academy> | null
    if (!v || typeof v !== 'object') return FRESH
    const obj = <T,>(x: unknown, d: T): T => (x && typeof x === 'object' && !Array.isArray(x) ? (x as T) : d), num = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, x) : 0)
    return { xp: num(v.xp), marks: obj(v.marks, {}), runs: obj(v.runs, {}), badges: obj(v.badges, {}), answers: num(v.answers), right: num(v.right), trips: num(v.trips), km: num(v.km), seconds: num(v.seconds), riddle: RIDDLES.some((r) => r.id === v.riddle) ? v.riddle! : null, quiet: v.quiet === true }
  } catch { return FRESH }
}
export const useAcademy = create<Academy>()(read)
/** Avisos por enseñar y curso al que volver después de mirar algo en 3D. */
export const usePrizes = create<{ list: Prize[]; back: string | null }>()(() => ({ list: [], back: null }))
let timer: ReturnType<typeof setTimeout> | null = null
const save = (): void => { timer = null; try { localStorage.setItem(KEY, JSON.stringify(useAcademy.getState())) } catch { /* sin almacenamiento */ } }
useAcademy.subscribe(() => { timer ??= setTimeout(save, 400) })
/** Guarda ya lo pendiente: se llama al cerrar la página. */
export const flush = (): void => { if (timer) { clearTimeout(timer); save() } }

export function mark(key: string): void {
  const s = useAcademy.getState()
  if (s.marks[key] && !s.riddle) return
  const { next, prizes } = record(s, key, Date.now())
  if (next.xp !== s.xp || next.marks !== s.marks || next.riddle !== s.riddle) useAcademy.setState(next)
  if (prizes.length && !next.quiet) usePrizes.setState((p) => ({ list: [...p.list, ...prizes] }))
}
export const dropPrize = (): void => usePrizes.setState((p) => ({ list: p.list.slice(1) }))
export const resetAcademy = (): void => { useAcademy.setState({ ...FRESH, quiet: useAcademy.getState().quiet }); usePrizes.setState({ list: [], back: null }) }

/* ---------- Cursos ---------- */
export const runOf = (id: string): CourseRun => useAcademy.getState().runs[id] ?? { step: 0, asked: 0, right: 0 }
export function restartCourse(id: string): void { const r = runOf(id); useAcademy.setState((s) => ({ runs: { ...s.runs, [id]: { step: 0, asked: 0, right: 0, ...(r.best === undefined ? {} : { best: r.best }) } } })) }
/** Apunta una respuesta. La experiencia por acertar solo se da la primera vez que se hace el curso. */
export function answer(id: string, ok: boolean): void {
  const r = runOf(id)
  if (r.asked > r.step) return
  useAcademy.setState((s) => ({ answers: s.answers + 1, right: s.right + (ok ? 1 : 0), xp: s.xp + (ok && r.best === undefined ? XP.answer : 0), runs: { ...s.runs, [id]: { ...r, asked: r.step + 1, right: r.right + (ok ? 1 : 0) } } }))
}
/** Pasa al siguiente paso; al terminar, apunta la nota. */
export function nextStep(id: string): void {
  const c = COURSES.find((x) => x.id === id)!, r = runOf(id), step = r.step + 1
  if (step < c.steps.length) { useAcademy.setState((s) => ({ runs: { ...s.runs, [id]: { ...r, step } } })); return }
  const grade = r.right / questionsOf(id), first = r.best === undefined
  useAcademy.setState((s) => ({ xp: s.xp + (first ? XP.course : 0) + (grade === 1 && r.best !== 1 ? XP.perfect : 0), runs: { ...s.runs, [id]: { ...r, step, best: Math.max(grade, r.best ?? 0) } } }))
  mark(`course:${id}`)
}
