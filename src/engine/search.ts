/** Búsqueda aproximada: orden de los resultados y tolerancia a errores. Cálculo puro. */
import { norm } from './geo'

/** Errores de escritura entre dos palabras: letra de más, de menos, cambiada o dos intercambiadas. */
export function typos(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let two: number[] = [], one = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let least = i
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1]
      let v = Math.min(one[j]! + 1, row[j - 1]! + 1, one[j - 1]! + (same ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, two[j - 2]! + 1)
      row[j] = v
      least = Math.min(least, v)
    }
    if (least > max) return max + 1
    two = one
    one = row
  }
  return one[b.length]!
}

/** Errores que se perdonan: ninguno en palabras muy cortas, que se parecen todas. */
const allowed = (n: number): number => (n < 4 ? 0 : n < 8 ? 1 : 2)
/** Palabras que no distinguen nada: «cinturón de asteroides» busca «cinturón» y «asteroides». */
const EMPTY = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'a', 'en', 'y', 'of', 'the', 'in', 'on', 'to', 'and'])
const words = (s: string): string[] => s.split(/[\s/·()«»'’.,:-]+/).filter(Boolean)

export const NO_MATCH = 99
/**
 * Lo lejos que está una consulta de unos nombres; menos es mejor y `NO_MATCH` es que no coincide.
 * 0 igual · 1 empieza igual · 2 empieza alguna palabra · 3 todas las palabras · 4 contiene · 5+ con errores.
 */
export function rank(query: string, names: readonly string[]): number {
  const q = norm(query.trim())
  if (!q) return NO_MATCH
  const parts = words(q)
  let best = NO_MATCH
  for (const raw of names) {
    const name = norm(raw), ws = words(name)
    let v = NO_MATCH
    if (name === q) v = 0
    else if (name.startsWith(q)) v = 1
    else if (ws.some((w) => w.startsWith(q))) v = 2
    else if (parts.length > 1 && parts.every((p) => ws.some((w) => w.startsWith(p)))) v = 3
    else if (q.length > 2 && name.includes(q)) v = 4
    else {
      // Con errores: cada palabra escrita debe parecerse a alguna del nombre o a su comienzo.
      let sum = 0
      for (const p of parts) {
        const max = allowed(p.length)
        let e = max + 1
        for (const w of ws) e = Math.min(e, typos(p, w, max), w.length > p.length ? typos(p, w.slice(0, p.length), max) + 0.25 : max + 1)
        if (e > max) { sum = NO_MATCH; break }
        sum += e
      }
      if (parts.length && sum < NO_MATCH) v = 5 + sum
    }
    best = Math.min(best, v)
  }
  return best
}

export interface Entry<T> { item: T; names: readonly string[]; /** Palabras con el mismo sentido: valen algo menos que el nombre. */ also?: readonly string[] }
/** Cada palabra con peso empieza alguna de las del nombre o de sus sinónimos, aunque estén repartidas. */
function spread(query: string, e: Entry<unknown>): boolean {
  const parts = words(norm(query)).filter((w) => !EMPTY.has(w)), ws = [...e.names, ...(e.also ?? [])].flatMap((n) => words(norm(n)))
  return parts.length > 1 && parts.every((p) => ws.some((w) => w.startsWith(p)))
}
/** Mejores coincidencias, de más a menos parecida. Con errores solo se ofrece algo si no hay nada escrito igual. */
export function find<T>(query: string, entries: readonly Entry<T>[], limit = 12): { item: T; rank: number }[] {
  const all = entries.map((e) => ({ item: e.item, rank: Math.min(rank(query, e.names), e.also ? rank(query, e.also) + 0.5 : NO_MATCH, spread(query, e) ? 4.8 : NO_MATCH) })).filter((r) => r.rank < NO_MATCH)
  all.sort((a, b) => a.rank - b.rank)
  const exact = all.filter((r) => r.rank < 5)
  return (exact.length ? exact : all).slice(0, limit)
}

/** «viajar a marte», «compare earth»: separa la orden del nombre. */
export type Verb = 'travel' | 'compare'
const VERBS: [Verb, RegExp][] = [
  ['travel', /^(?:viajar?|volar|vuela|ir|travel|fly|go)\s+(?:(?:hacia|hasta|al?|to)\s+)?(.+)$/i],
  ['compare', /^(?:comparar?|compare)\s+(?:con\s+|with\s+)?(.+)$/i],
]
export function command(query: string): { verb: Verb | null; rest: string } {
  for (const [verb, re] of VERBS) {
    const m = re.exec(query.trim())
    if (m) return { verb, rest: m[1]! }
  }
  return { verb: null, rest: query }
}
