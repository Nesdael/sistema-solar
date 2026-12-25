/** Mandos de «Más allá de lo conocido»: valores por tema y avance automático. */
import { create } from 'zustand'
import { bounce, fate, sizeAt, type Fate } from '@/astronomy/frontier'
import { topicOf, TOPICS, type Control, type Topic, type TopicId } from '@/data/beyond'

interface BeyondState { values: Record<string, number[]>; playing: boolean }
const fresh = (): Record<string, number[]> => Object.fromEntries(TOPICS.map((t) => [t.id, t.controls.map((c) => c.value)]))
export const useBeyond = create<BeyondState>(() => ({ values: fresh(), playing: true }))

/** Posición del mando a valor real. */
export const real = (c: Control, raw: number): number => (c.log ? 10 ** raw : c.nines ? 1 - 10 ** -raw : raw)
export const rawOf = (id: string): number[] => useBeyond.getState().values[id]!
export const valuesOf = (t: Topic, raw = rawOf(t.id)): number[] => t.controls.map((c, i) => real(c, raw[i]!))
export function setValue(id: string, i: number, raw: number, stop = false): void {
  useBeyond.setState((s) => ({ values: { ...s.values, [id]: s.values[id]!.map((v, k) => (k === i ? raw : v)) }, ...(stop ? { playing: false } : {}) }))
}
export const reset = (id: string): void => useBeyond.setState((s) => ({ values: { ...s.values, [id]: topicOf(id)!.controls.map((c) => c.value) }, playing: true }))
/** El primer mando de algunos temas es el tiempo: avanza solo y se para al final. */
export function tickBeyond(id: string, dt: number): void {
  const t = topicOf(id), s = useBeyond.getState()
  if (!t?.plays || !s.playing) return
  const c = t.controls[0]!, x = s.values[id]![0]! + (dt / t.plays) * (c.max - c.min)
  if (x < c.max) setValue(id, 0, x)
  else { setValue(id, 0, c.max); useBeyond.setState({ playing: false }) }
}

/* ---------- Curvas de los finales ---------- */
export interface Track { from: number; to: number; at: (gyr: number) => number; end: Fate['end'] }
const cache = new Map<string, Track>()
/** Historia del tamaño del universo en cada tema, en miles de millones de años desde hoy. */
export function trackOf(id: TopicId, extra: number): Track {
  const k = `${id}:${extra}`, old = cache.get(k)
  if (old) return old
  let t: Track
  if (id === 'bounce') t = { from: -13.8 - 13.8, to: 0, at: (x) => bounce(x + 13.8, 0.06), end: 'none' }
  else {
    const f = id === 'dark-energy' ? fate(extra, -1, 0.315, 40) : id === 'crunch' ? fate(-extra, -1, 0.315, 400) : id === 'rip' ? fate(0.685, extra, 0.315, 400) : fate(0.685, -1, 0.315, 80)
    t = { from: f.t[0]!, to: f.t.at(-1)!, at: (x) => sizeAt(f, x), end: f.end }
  }
  if (cache.size > 40) cache.clear()
  cache.set(k, t)
  return t
}
export const hasTrack = (id: TopicId): boolean => id === 'dark-energy' || id === 'freeze' || id === 'crunch' || id === 'rip' || id === 'bounce'
/** Momento que señala el mando: 0 es el principio de la curva y 1, el final. */
export const momentOf = (t: Track, f: number): number => t.from + (t.to - t.from) * f
