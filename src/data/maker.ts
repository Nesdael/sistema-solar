/** Creador de sistemas: diseño, generación con semilla, análisis y formato de archivo. Cálculo puro, sin pantalla. */
import { AU_KM, type Vec3 } from '@/astronomy/constants'
import { binaryLimit, density, EARTH_SUN, equilibrium, G, habitable, recenter, roche, starLum, starRadius, starTemp, stateOf } from '@/astronomy/gravity'
import { same, sum, type LabBody } from './labBodies'
import type { L } from './types'

export const KINDS = ['star', 'rock', 'gas', 'moon', 'asteroid', 'belt', 'comet'] as const
export type Kind = (typeof KINDS)[number]
export const KIND_NAME: Record<Kind, L> = { star: ['Estrella', 'Star'], rock: ['Planeta rocoso', 'Rocky planet'], gas: ['Gigante gaseoso', 'Gas giant'], moon: ['Luna', 'Moon'], asteroid: ['Asteroide', 'Asteroid'], belt: ['Cinturón de asteroides', 'Asteroid belt'], comet: ['Cometa', 'Comet'] }
/** Una pieza del sistema. Los ángulos van en grados y las distancias, en UA. */
export interface Piece {
  id: string
  kind: Kind
  /** Vacío: el nombre de su tipo. */
  name: string
  /** Las lunas, su planeta. Vacío: las estrellas que queden dentro de su órbita. */
  around: string
  /** Soles en las estrellas, Tierras en lo demás. */
  m: number
  /** Radio en km. En las estrellas sale de la masa. */
  r: number
  a: number
  e: number
  i: number
  node: number
  peri: number
  nu: number
  /** Horas por vuelta. */
  spin: number
  tilt: number
  color: string
  ring: [number, number] | null
  /** Aire, comparado con el de la Tierra. */
  air: number
  /** Parte de la superficie cubierta de agua. */
  sea: number
  seaColor: string
  /** Semilla de sus continentes. */
  seed: number
}
export interface System { name: string; /** Semilla con la que se generó, si no se ha cambiado. */ seed: string; pieces: Piece[] }
export const MAX_PIECES = 40, FORMAT = 'orbita-sistema'
/** El sistema abierto en el creador. Lo escribe `engine/maker.ts`. */
export const design: { def: System } = { def: { name: '', seed: '', pieces: [] } }
export const label = (p: Piece): L => (p.name ? same(p.name) : KIND_NAME[p.kind])

const EARTH_KM = 6371, clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** Radio habitual para una masa en Tierras, ajustado a los planetas del sistema solar. */
export const radiusFor = (kind: Kind, m: number): number => EARTH_KM * (kind === 'gas' ? Math.min(11.2, 3.88 * (m / 17.15) ** 0.52) : m ** 0.28)
/** Azar con semilla: la misma palabra da siempre el mismo sistema. */
export function dice(seed: string): () => number {
  let s = 2166136261
  for (const c of seed) s = Math.imul(s ^ c.codePointAt(0)!, 16777619)
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

const BASE: Piece = { id: '', kind: 'rock', name: '', around: '', m: 1, r: EARTH_KM, a: 1, e: 0, i: 0, node: 0, peri: 0, nu: 0, spin: 24, tilt: 0, color: '#a58a6a', ring: null, air: 0, sea: 0, seaColor: '#12406b', seed: 1 }
const starsOf = (s: System): Piece[] => s.pieces.filter((p) => p.kind === 'star')
const lumOf = (s: System): number => starsOf(s).reduce((t, p) => t + starLum(p.m), 0)
/** Estrellas que quedan dentro de una órbita: la primera siempre, y las demás si están más cerca. */
const inside = (s: System, a: number): Piece[] => starsOf(s).filter((p, i) => i === 0 || p.a < a)
const massOf = (p: Piece): number => (p.kind === 'star' ? p.m : p.m * EARTH_SUN)
const loops = (p: Piece): boolean => p.kind === 'rock' || p.kind === 'gas'
/** Masa en torno a la que gira algo. */
const hub = (s: System, p: Piece): number => { const h = s.pieces.find((x) => x.id === p.around); return h ? massOf(h) : inside(s, p.a).reduce((t, x) => t + x.m, 0) }
export const periodOf = (s: System, p: Piece): number => 2 * Math.PI * Math.sqrt(p.a ** 3 / (G * (hub(s, p) + massOf(p) || 1e-12)))
/** Distancia media a cada estrella, para saber cuánta luz llega. */
function lights(s: System, p: Piece): { lum: number; d: number }[] {
  const h = s.pieces.find((x) => x.id === p.around), a = h ? h.a : p.a
  return starsOf(s).map((x, i) => ({ lum: starLum(x.m), d: i === 0 ? a : Math.max(a, x.a) }))
}
/** Temperatura media sin efecto invernadero, en K. */
export const heatOf = (s: System, p: Piece): number => equilibrium(lights(s, p))

const LAND = ['#5d7a45', '#8c7a4f', '#a5834f', '#7d5a41', '#6f7f63', '#94714f'], ROCK = ['#8d8379', '#a08063', '#76706c', '#b07a55', '#6d6660', '#9c8f7a'], GAS = ['#d8b48a', '#c99f6e', '#e3cf9f', '#7fb4c8', '#4f77c9', '#c98f74', '#9fc7c4'], SEAS = ['#12406b', '#0f4f63', '#1b3a7a', '#1d5a55']
const idFor = (s: System): string => { let n = s.pieces.length + 1; while (s.pieces.some((p) => p.id === `p${n}`)) n++; return `p${n}` }
/** Pieza nueva de un tipo, puesta en un hueco razonable. `near`: el planeta elegido, para una luna. */
export function makePiece(s: System, kind: Kind, near?: string): Piece | null {
  const id = idFor(s), d = dice(`${id}${s.pieces.length}${s.name}`), pick = (c: string[]): string => c[Math.floor(d() * c.length)]!, lum = Math.sqrt(lumOf(s) || 1), far = Math.max(0, ...s.pieces.filter(loops).map((p) => p.a)), seed = Math.floor(d() * 9999), nu = Math.floor(d() * 360)
  if (s.pieces.length >= MAX_PIECES) return null
  if (kind === 'star') { const n = starsOf(s).length; return { ...BASE, id, kind, m: n ? 0.6 : 1, a: n ? Math.max(20, far * 6) : 1, spin: 600, color: '#ffd9a0', nu, seed } }
  if (kind === 'moon') {
    const host = s.pieces.find((p) => p.id === near && loops(p)) ?? s.pieces.filter(loops).sort((a, b) => b.m - a.m)[0]
    if (!host) return null
    const reach = host.a * (1 - host.e) * Math.cbrt(massOf(host) / (3 * hub(s, host))), sisters = s.pieces.filter((p) => p.around === host.id), a = sisters.length ? Math.max(...sisters.map((p) => p.a)) * 1.7 : Math.max((host.r * 5) / AU_KM, reach * 0.05), m = Math.min(0.012, host.m * 0.01)
    return { ...BASE, id, kind, around: host.id, m, r: radiusFor(kind, m), a: Math.min(a, reach * 0.45), nu, spin: 200, color: pick(ROCK), seed }
  }
  if (kind === 'comet') { const q = 0.6 * lum, a = 9 * lum; return { ...BASE, id, kind, m: 5e-11, r: 5, a, e: 1 - q / a, i: 20, node: nu, peri: Math.floor(d() * 360), nu: 215, spin: 12, color: '#cfe3ee', seed } }
  const a = +(far ? far * 1.6 : lum).toPrecision(3)
  if (kind === 'asteroid') return { ...BASE, id, kind, m: 1.5e-4, r: 470, a: 2.7 * lum, e: 0.08, i: 8, nu, spin: 9, color: '#8f8779', seed }
  if (kind === 'belt') return { ...BASE, id, kind, m: 0, r: 5, a: 2.7 * lum, e: 0.1, i: 8, spin: 9, color: '#9a8f80', seed }
  if (kind === 'gas') return { ...BASE, id, kind, m: 200, r: radiusFor('gas', 200), a, nu, spin: 10, tilt: 5, color: pick(GAS), air: 1, seed }
  const p: Piece = { ...BASE, id, kind, a, nu, tilt: 20, color: pick(LAND), air: 1, seaColor: pick(SEAS), seed }, t = heatOf(s, p)
  return t > 200 && t < 300 ? { ...p, sea: 0.65 } : { ...p, color: pick(ROCK), air: 0.3 }
}

const START = ['Ve', 'Ka', 'Lu', 'Or', 'Ta', 'Ni', 'Sa', 'Mi', 'Ar', 'El', 'Ze', 'Tho', 'Ri', 'Hy', 'Co'], MID = ['lo', 'ri', 'na', 'ther', 'mi', 'ra', 'ven', 'du', 'li', 'so'], END = ['ra', 'n', 'dis', 'mar', 'lia', 'x', 'tis', 'ron', 'neth', 'os']
/** Sistema al azar, con órbitas separadas lo bastante para que suelan durar. La misma semilla da siempre el mismo. */
export function randomSystem(seed: string): System {
  const d = dice(seed), pick = (c: readonly string[]): string => c[Math.floor(d() * c.length)]!, name = pick(START) + (d() < 0.55 ? pick(MID) : '') + pick(END), s: System = { name, seed, pieces: [] }, round = (v: number): number => +v.toPrecision(4)
  const add = (p: Partial<Piece> & { kind: Kind }): Piece => { const x: Piece = { ...BASE, id: `p${s.pieces.length + 1}`, node: Math.floor(d() * 360), peri: Math.floor(d() * 360), nu: Math.floor(d() * 360), seed: Math.floor(d() * 9999), ...p }; s.pieces.push(x); return x }
  const m = round(0.3 + d() ** 1.6 * 1.5), twin = d() < 0.3
  add({ kind: 'star', name: twin ? `${name} A` : name, m, spin: 600, color: '#ffd9a0' })
  let a = (0.22 + 0.25 * d()) * Math.sqrt(starLum(m))
  if (twin) {
    const m2 = round(m * (0.4 + 0.6 * d())), e = round(0.3 * d()), sep = round(0.06 + 0.2 * d())
    add({ kind: 'star', name: `${name} B`, m: m2, a: sep, e, i: 0, node: 0, spin: 600, color: '#ffd9a0' })
    a = Math.max(a, sep * binaryLimit(e, m2 / (m + m2)) * 1.6)
  }
  const lum = lumOf(s), root = Math.sqrt(lum), snow = 2.7 * root, count = 3 + Math.floor(d() * 6), belt = d() < 0.45 ? 1 + Math.floor(d() * (count - 1)) : -1, total = starsOf(s).reduce((t, p) => t + p.m, 0)
  let last: Piece | null = null
  // Más allá de unas 60 UA (con la luz del Sol) ya no se añaden planetas.
  for (let k = 0; k < count && (k < 3 || a < 60 * root); k++) {
    const gas = d() < (a < snow ? 0.08 : 0.78), mass = round(gas ? 10 ** (1.1 + 1.5 * d()) : 10 ** (-1.1 + 1.8 * d())), e = round(0.08 * d() ** 2)
    // Se aleja hasta dejar al menos 14 radios de Hill mutuos con el anterior.
    while (last) { const h = ((a + last.a) / 2) * Math.cbrt(((mass + last.m) * EARTH_SUN) / (3 * total)); if (a * (1 - e) - last.a * (1 + last.e) > 14 * h) break; a *= 1.04 }
    const p: Piece = add({ kind: gas ? 'gas' : 'rock', name: `${name} ${'bcdefghijk'[k]}`, m: mass, r: Math.round(radiusFor(gas ? 'gas' : 'rock', mass) * (0.94 + 0.12 * d())), a: round(a), e, i: round(3 * d() ** 2), spin: round(gas ? 9 + 9 * d() : 12 + 60 * d() ** 2), tilt: Math.round(gas ? 30 * d() : 45 * d() ** 1.5), color: pick(gas ? GAS : ROCK), air: gas ? 1 : 0 })
    if (gas) { if (d() < 0.38) p.ring = [round(1.25 + 0.3 * d()), round(1.8 + 0.6 * d())] } else {
      const t = heatOf(s, p)
      if (mass > 0.25) p.air = round(0.2 + 1.4 * d())
      if (t > 205 && t < 285 && mass > 0.25) Object.assign(p, { sea: round(0.2 + 0.7 * d()), seaColor: pick(SEAS), color: pick(LAND), air: round(0.7 + 0.6 * d()) })
      else if (t > 285 && d() < 0.3) p.air = round(2 + d())
    }
    const reach = p.a * (1 - p.e) * Math.cbrt((mass * EARTH_SUN) / (3 * total)), moons = gas ? Math.floor(d() * 3.4) : d() < 0.3 ? 1 : 0
    let ma = Math.max((p.r * 9) / AU_KM, reach * 0.05)
    for (let j = 0; j < moons && ma < reach * 0.28; j++, ma *= 1.7 + 0.5 * d()) { const mm = round(Math.min(0.03, mass * 10 ** (-4.6 + 1.6 * d()) * (gas ? 1 : 60))); add({ kind: 'moon', name: `${name} ${'bcdefghijk'[k]} ${'I'.repeat(j + 1)}`, around: p.id, m: mm, r: Math.round(radiusFor('moon', mm)), a: +ma.toPrecision(4), e: round(0.02 * d()), i: round(2 * d()), spin: 100, color: pick(ROCK) }) }
    last = p
    a *= 1.4 + 0.65 * d()
    if (k + 1 === belt) { add({ kind: 'belt', m: 0, r: 5, a: round(a), e: 0.08, i: 7, spin: 9, color: '#9a8f80' }); a *= 1.55 }
  }
  for (let k = Math.floor(d() * 2.6); k > 0; k--) { const q = (0.35 + 0.8 * d()) * root + (twin ? s.pieces[1]!.a * 4 : 0), ca = Math.max(a * 0.5, (7 + 12 * d()) * root); add({ kind: 'comet', m: 5e-11, r: 5, a: round(ca), e: +(1 - q / ca).toFixed(4), i: Math.round(60 * d()), spin: 12, nu: Math.round(200 + 60 * d()), color: '#cfe3ee' }) }
  return s
}

const BELT = 80
/** Cuerpos del laboratorio para un diseño, con su posición y velocidad de partida. */
export function buildSystem(s: System): LabBody[] {
  const out: LabBody[] = [], at = new Map<string, LabBody>(), stars = starsOf(s)
  const centre = (list: readonly LabBody[]): { m: number; p: Vec3; v: Vec3 } => { const m = list.reduce((t, b) => t + b.m, 0) || 1; let p: Vec3 = [0, 0, 0], v: Vec3 = [0, 0, 0]; for (const b of list) { p = sum(p, b.p, b.m / m); v = sum(v, b.v, b.m / m) } return { m, p, v } }
  const put = (b: LabBody, x: Piece, c: { m: number; p: Vec3; v: Vec3 }): void => { const o = stateOf({ q: x.a * (1 - x.e), e: x.e, i: x.i, node: x.node, peri: x.peri, nu: x.nu }, G * (c.m + b.m)); b.p = sum(c.p, o.p); b.v = sum(c.v, o.v); out.push(b); at.set(x.id, b) }
  stars.forEach((x, i) => {
    const lum = starLum(x.m), r = starRadius(x.m), b: LabBody = { id: x.id, m: x.m, r: r * 695700, p: [0, 0, 0], v: [0, 0, 0], name: label(x), look: 'star', color: x.color, spin: x.spin, tilt: x.tilt, lum, temp: starTemp(lum, r) }
    if (i) put(b, x, centre(out)); else { out.push(b); at.set(x.id, b) }
  })
  const rest = s.pieces.filter((x) => x.kind !== 'star').sort((a, b) => +(a.kind === 'moon') - +(b.kind === 'moon'))
  for (const x of rest) {
    const host = at.get(x.around), c = host ? { m: host.m, p: host.p, v: host.v } : centre(inside(s, x.a).map((y) => at.get(y.id)!))
    const look = x.kind === 'gas' ? 'gas' : x.kind === 'comet' ? 'comet' : x.kind === 'asteroid' || x.kind === 'belt' ? 'asteroid' : 'rock'
    const b: LabBody = { id: x.id, m: x.m * EARTH_SUN, r: x.r, p: [0, 0, 0], v: [0, 0, 0], name: label(x), look, color: x.color, spin: x.spin, tilt: x.tilt, lum: 0, temp: 0 }
    if (x.kind === 'belt') {
      const d = dice(`${x.id}${x.seed}`)
      for (let k = 0; k < BELT; k++) put({ ...b, id: `${x.id}.${k}`, m: 0 }, { ...x, id: `${x.id}.${k}`, a: x.a * (0.88 + 0.24 * d()), e: x.e * d(), i: x.i * d(), node: 360 * d(), peri: 360 * d(), nu: 360 * d() }, c)
      continue
    }
    if (look === 'rock' || look === 'gas') {
      // Hielo: del todo por debajo de unos 215 K en la superficie, y solo en los polos hasta unos 290 K.
      const warm = heatOf(s, x) + 33 * Math.min(1.5, x.air)
      b.world = { air: x.air, made: { gas: look === 'gas', sea: look === 'gas' ? 0 : x.sea, seaColor: x.seaColor, seed: x.seed, ice: x.sea > 0 ? clamp((292 - warm) / 77, 0, 1) : 0 }, ...(x.ring ? { ring: x.ring } : {}) }
    }
    put(b, x, c)
  }
  recenter(out)
  return out
}

/** Zona habitable de un grupo de estrellas: de todas juntas si están muy cerca entre sí o, si no, de la más brillante. */
export function zoneOf(stars: readonly LabBody[]): { p: Vec3; near: number; far: number } | null {
  const lit = stars.filter((b) => b.lum > 0).sort((a, b) => b.lum - a.lum), one = lit[0]
  if (!one) return null
  const all = habitable(lit.reduce((t, b) => t + b.lum, 0)), wide = Math.max(0, ...lit.map((b) => Math.hypot(b.p[0] - one.p[0], b.p[1] - one.p[1], b.p[2] - one.p[2])))
  if (wide > all[0] * 0.5) { const [near, far] = habitable(one.lum); return { p: one.p, near, far } }
  const m = lit.reduce((t, b) => t + b.m, 0)
  let p: Vec3 = [0, 0, 0]
  for (const b of lit) p = sum(p, b.p, b.m / m)
  return { p, near: all[0], far: all[1] }
}

export interface Note { level: 'info' | 'warn' | 'bad'; text: L; ids: string[] }
export interface Look2 { id: string; /** Días. */ year: number; /** De un mediodía al siguiente, en días; infinito si siempre enseña la misma cara. */ day: number; /** K, sin efecto invernadero. */ temp: number; zone: boolean }
/** Órbita estable más lejana en torno a una estrella con compañera, en separaciones (Holman y Wiegert, 1999). */
export const innerLimit = (e: number, mu: number): number => 0.464 - 0.38 * mu - 0.631 * e + 0.586 * mu * e + 0.15 * e * e - 0.198 * mu * e * e

/** Repasa el diseño con reglas generales: años, temperaturas, cruces y órbitas que no durarían. */
export function review(s: System): { looks: Map<string, Look2>; notes: Note[] } {
  const looks = new Map<string, Look2>(), notes: Note[] = [], stars = starsOf(s), nm = (p: Piece): L => label(p)
  const say = (level: Note['level'], ids: string[], es: string, en: string): void => { notes.push({ level, ids, text: [es, en] }) }
  const lum = lumOf(s), z = zoneOf(buildSystem({ ...s, pieces: stars })), first = stars[0]
  if (!first) { say('bad', [], 'Falta una estrella: sin ella no hay nada en torno a lo que girar.', 'A star is missing: without it there is nothing to orbit.'); return { looks, notes } }
  for (const p of s.pieces) {
    if (p === first) { looks.set(p.id, { id: p.id, year: NaN, day: Math.abs(p.spin) / 24, temp: NaN, zone: false }); continue }
    const year = periodOf(s, p), host = s.pieces.find((x) => x.id === p.around), round = host ? periodOf(s, host) : year, turn = p.spin / 24, k = Math.abs(1 / turn - 1 / round), a = host ? host.a : p.a
    looks.set(p.id, { id: p.id, year, day: k < 1e-9 ? Infinity : 1 / k, temp: p.kind === 'star' ? NaN : heatOf(s, p), zone: p.kind !== 'star' && z !== null && a > z.near && a < z.far })
    const [es, en] = nm(p), q = p.a * (1 - p.e)
    if (host) {
      const reach = host.a * (1 - host.e) * Math.cbrt(massOf(host) / (3 * hub(s, host))), h = { id: '', m: massOf(host), r: host.r, p: [0, 0, 0] as Vec3, v: [0, 0, 0] as Vec3 }, self = { ...h, m: massOf(p), r: p.r }
      if (q * AU_KM < host.r + p.r) say('bad', [p.id, host.id], `${es} choca con ${nm(host)[0]} en su primera vuelta.`, `${en} hits ${nm(host)[1]} on its first orbit.`)
      else if (p.m > 0 && density(self) > 0 && q * AU_KM < roche(h, self)) say('bad', [p.id], `${es} está tan cerca que la marea la rompería.`, `${en} is so close that tides would tear it apart.`)
      if (p.a * (1 + p.e) > 0.49 * reach) say('bad', [p.id], `${es} está tan lejos de su planeta que se escaparía.`, `${en} is so far from its planet that it would escape.`)
      continue
    }
    if (p.kind === 'star') continue
    const mine = inside(s, p.a), twin = mine.length > 1 ? mine.at(-1)! : null
    if (twin) {
      const before = mine.slice(0, -1).reduce((t, x) => t + x.m, 0), limit = twin.a * binaryLimit(twin.e, Math.min(before, twin.m) / (before + twin.m))
      if (p.kind !== 'comet' && q < limit) say('bad', [p.id], `${es} está demasiado cerca de las estrellas: su órbita no duraría.`, `${en} is too close to the stars: its orbit would not last.`)
    } else if (q * AU_KM < starRadius(first.m) * 695700 * 1.1) say('bad', [p.id, first.id], `${es} choca con su estrella.`, `${en} hits its star.`)
    const outer = stars.find((x) => x !== first && x.a >= p.a)
    if (outer && p.a * (1 + p.e) > outer.a * innerLimit(outer.e, outer.m / (outer.m + hub(s, p)))) say('bad', [p.id], `La otra estrella acabaría arrancando a ${es}.`, `The other star would end up pulling ${en} away.`)
  }
  // Vecinos en torno a un mismo centro.
  for (const h of ['', ...s.pieces.filter(loops).map((p) => p.id)]) {
    const row = s.pieces.filter((p) => (h ? p.around === h : loops(p))).sort((a, b) => a.a - b.a)
    for (let k = 1; k < row.length; k++) {
      const p = row[k - 1]!, n = row[k]!, M = hub(s, n), rh = ((p.a + n.a) / 2) * Math.cbrt((massOf(p) + massOf(n)) / (3 * M)), [a, b] = [nm(p), nm(n)], ids = [p.id, n.id]
      if (n.a * (1 - n.e) <= p.a * (1 + p.e)) say('bad', ids, `Las órbitas de ${a[0]} y ${b[0]} se cruzan: pueden chocar.`, `The orbits of ${a[1]} and ${b[1]} cross: they could collide.`)
      else if (n.a - p.a < 3.46 * rh) say('bad', ids, `${a[0]} y ${b[0]} están tan juntos que se desviarían.`, `${a[1]} and ${b[1]} are so close that they would deflect each other.`)
      else if (row.length > 2 && n.a - p.a < 10 * rh) say('warn', ids, `${a[0]} y ${b[0]} están algo juntos: a la larga podrían desordenarse.`, `${a[1]} and ${b[1]} are rather close: in the long run they could become unstable.`)
    }
  }
  for (const c of s.pieces.filter((p) => p.kind === 'comet' || p.kind === 'asteroid')) { const n = s.pieces.filter((p) => loops(p) && c.a * (1 - c.e) < p.a && c.a * (1 + c.e) > p.a).length; if (n) say('info', [c.id], `${label(c)[0]} cruza la distancia de ${n === 1 ? 'un planeta' : `${n} planetas`}: hay un riesgo pequeño de choque.`, `${label(c)[1]} crosses the distance of ${n === 1 ? 'one planet' : `${n} planets`}: there is a small risk of collision.`) }
  if (lum > 0 && !s.pieces.some((p) => loops(p) && looks.get(p.id)!.zone) && s.pieces.some(loops)) say('info', [], 'Ningún planeta está en la zona habitable.', 'No planet is in the habitable zone.')
  const rank = { bad: 0, warn: 1, info: 2 }
  return { looks, notes: notes.sort((a, b) => rank[a.level] - rank[b.level]) }
}

/** Distancia de cámara (UA), velocidad (días por segundo) y estela que encajan con un diseño. */
export function framing(s: System): { dist: number; rate: number; trail: number } {
  const ps = s.pieces.filter((p) => loops(p) || p.kind === 'belt').sort((a, b) => a.a - b.a), stars = starsOf(s).slice(1), mid = ps[Math.floor(ps.length / 2)] ?? stars[0], far = ps.at(-1) ?? stars[0]
  if (!mid || !far) return { dist: 1, rate: 10, trail: 200 }
  return { dist: Math.max(0.1, mid.a * 2.6, Math.min(far.a * 1.1, mid.a * 5)), rate: Math.max(0.1, periodOf(s, mid) / 14), trail: Math.max(5, periodOf(s, mid) * 0.8) }
}

const LIMITS: Record<'m' | 'r' | 'a' | 'e' | 'i' | 'node' | 'peri' | 'nu' | 'spin' | 'tilt' | 'air' | 'sea' | 'seed', [number, number]> = { m: [0, 1e5], r: [0.1, 1e6], a: [1e-5, 5000], e: [0, 0.99], i: [0, 180], node: [-360, 360], peri: [-360, 360], nu: [-360, 360], spin: [-1e5, 1e5], tilt: [0, 180], air: [0, 3], sea: [0, 1], seed: [0, 99999] }
const num = (v: unknown, k: keyof typeof LIMITS, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, ...LIMITS[k]) : or)
const tint = (v: unknown, or: string): string => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : or)
const word = (v: unknown, n: number): string => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, n) : '')
/** Deja una pieza dentro de lo que el laboratorio puede calcular. */
export function tidyPiece(p: Piece): Piece {
  const x = { ...p }
  for (const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) x[k] = num(x[k], k, BASE[k])
  x.m = p.kind === 'star' ? clamp(x.m, 0.08, 60) : p.kind === 'belt' ? 0 : clamp(x.m, 1e-12, 4000)
  x.spin ||= 24
  if (x.ring) { const a = clamp(Number(x.ring[0]) || 1.3, 1.05, 2.8); x.ring = [a, clamp(Number(x.ring[1]) || 2.2, a + 0.05, 3)] }
  return x
}
const WRONG: L = ['Este archivo no es un sistema de ORBITA.', 'This file is not an ORBITA system.'], EMPTY: L = ['El sistema no tiene ninguna estrella.', 'The system has no star.']
/** Lee un sistema que viene de fuera. No se fía de nada: descarta lo que no entiende y acota cada valor. */
export function readSystem(v: unknown): { ok: System } | { error: L } {
  if (typeof v !== 'object' || v === null) return { error: WRONG }
  const o = v as Record<string, unknown>
  if (o.format !== FORMAT || !Array.isArray(o.pieces)) return { error: WRONG }
  const pieces: Piece[] = [], ids = new Set<string>()
  for (const raw of o.pieces.slice(0, MAX_PIECES) as unknown[]) {
    if (typeof raw !== 'object' || raw === null) continue
    const x = raw as Record<string, unknown>, id = word(x.id, 12), kind = KINDS.find((k) => k === x.kind)
    if (!kind || !/^[a-z0-9]+$/i.test(id) || ids.has(id)) continue
    ids.add(id)
    const n = (k: keyof typeof LIMITS): number => num(x[k], k, BASE[k])
    pieces.push(tidyPiece({ id, kind, name: word(x.name, 40), around: word(x.around, 12), m: n('m'), r: num(x.r, 'r', radiusFor(kind, n('m') || 1)), a: n('a'), e: n('e'), i: n('i'), node: n('node'), peri: n('peri'), nu: n('nu'), spin: n('spin'), tilt: n('tilt'), color: tint(x.color, BASE.color), ring: Array.isArray(x.ring) && x.ring.length === 2 ? [Number(x.ring[0]), Number(x.ring[1])] : null, air: n('air'), sea: n('sea'), seaColor: tint(x.seaColor, BASE.seaColor), seed: Math.round(n('seed')) }))
  }
  // Solo las lunas giran en torno a otra pieza, y tiene que ser un planeta.
  const planets = new Set(pieces.filter(loops).map((p) => p.id)), kept = pieces.filter((p) => p.kind !== 'moon' || planets.has(p.around)).map((p) => (p.kind === 'moon' ? p : { ...p, around: '' }))
  if (!kept.some((p) => p.kind === 'star')) return { error: EMPTY }
  return { ok: { name: word(o.name, 40), seed: word(o.seed, 40), pieces: kept } }
}
export function parseSystem(text: string): { ok: System } | { error: L } {
  try { return readSystem(JSON.parse(text)) } catch { return { error: WRONG } }
}
export const writeSystem = (s: System): string => JSON.stringify({ format: FORMAT, version: 1, name: s.name, seed: s.seed, pieces: s.pieces }, null, 2)

/** Texto a base64 con signos válidos en una dirección, y al revés. */
function toUrl(s: string): string {
  let t = ''
  for (const b of new TextEncoder().encode(s)) t += String.fromCharCode(b)
  return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromUrl = (t: string): string => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))
/** Para la dirección web: solo lo que difiere de una pieza corriente. Un sistema generado cabe en su semilla. */
export function packSystem(s: System): string {
  if (s.seed && JSON.stringify(randomSystem(s.seed)) === JSON.stringify(s)) return `~${toUrl(s.seed)}`
  const short = s.pieces.map((p) => Object.fromEntries(Object.entries(p).filter(([k, v]) => v !== BASE[k as keyof Piece])))
  return toUrl(JSON.stringify([s.name, s.seed, short]))
}
export function unpackSystem(t: string): System | null {
  try {
    if (t.startsWith('~')) { const seed = word(fromUrl(t.slice(1)), 40); return seed ? randomSystem(seed) : null }
    const raw: unknown = JSON.parse(fromUrl(t))
    if (!Array.isArray(raw) || !Array.isArray(raw[2])) return null
    const r = readSystem({ format: FORMAT, name: raw[0], seed: raw[1], pieces: (raw[2] as unknown[]).map((p) => ({ ...BASE, ...(p as object) })) })
    return 'ok' in r ? r.ok : null
  } catch { return null }
}
