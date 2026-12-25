/**
 * ORION: responde con textos escritos y con los datos de la aplicación, sin salir del dispositivo.
 * Una IA se conectaría como otro `Adapter`, a través de un servidor que guarde la clave.
 */
import { create } from 'zustand'
import { AU_KM, LIGHT_KM_S } from '@/astronomy/constants'
import { LEVELS, PC_KM, type Level } from '@/astronomy/cosmos'
import { BODIES, childrenOf, findBody, meanSpeed, physical, type BodyData } from '@/data'
import { DEEP_PLACES, deepPlace, LEVEL_INFO } from '@/data/cosmos'
import { KNOWN, type Known } from '@/data/orion'
import { speedOf } from '@/data/speeds'
import type { L } from '@/data/types'
import { useApp, type AppState, type Lang } from '@/store/useApp'
import { anyTime, duration, km, num, sci, span } from '@/ui/format'
import { norm } from './geo'
import type { Route } from './routes'
import { typos } from './search'
import { spotDistance, spotExists, spotName, travelSeconds } from './trips'

export interface Link { name: L; to: Route }
/** De dónde sale una respuesta: un texto escrito, los datos de los cuerpos, una IA o nada. */
export type Origin = 'text' | 'data' | 'ai' | 'none'
export interface Answer { from: Origin; text: string; links: readonly Link[]; /** Preguntas para seguir. */ next: readonly string[]; /** Lugar del que se ha hablado. */ about: string | null }
export interface Context { /** Cuerpo o lugar que se tiene delante. */ here: string | null; /** Del que se habló antes. */ about: string | null; level: Level; lang: Lang; /** Explicación avanzada. */ deep: boolean; /** Pregunta anterior: un «¿por qué?» suelto se refiere a ella. */ before?: string }
export interface Adapter { ask(question: string, ctx: Context, signal: AbortSignal): Promise<Answer> }

/* ---------- Entender la pregunta ---------- */
const clean = (s: string): string => ` ${norm(s).replace(/[^a-z0-9*\s-]/g, ' ').replace(/\s+/g, ' ').trim()} `
/** Nombres que también son palabras corrientes: no cuentan. */
const COMMON = new Set(['dia', 'pan', 'mira', 'ran', 'ain', 'hope', 'web', 'dawn', 'cursa', 'centro', 'supernova', 'pulsar', 'magnetar', 'nebula', 'galaxy', 'nebulosa', 'galaxia', 'exoplaneta', 'exoplanet', 'agujero negro', 'black hole', 'planeta', 'planet', 'estrella', 'star', 'cometa', 'comet'])
let names: Map<string, string> | null = null
function index(): Map<string, string> {
  if (names) return names
  const map = new Map<string, string>()
  const put = (n: string, id: string): void => { for (const part of [n, ...n.split('·')]) { const k = clean(part.replace(/\(.*?\)/g, ' ')).trim(); if (k.length > 1 && !COMMON.has(k) && !map.has(k)) map.set(k, id) } }
  for (const b of BODIES) for (const n of b.name) put(n, b.id)
  for (const [k, id] of [['iss', 'iss'], ['estacion espacial', 'iss'], ['space station', 'iss'], ['via lactea', 'gal-milky-way'], ['milky way', 'gal-milky-way'], ['andromeda', 'gal-andromeda'], ['nebulosa de orion', 'neb-orion'], ['orion nebula', 'neb-orion']] as const) if (findBody(id) ?? deepPlace(id)) map.set(k, id)
  for (const p of DEEP_PLACES) if (p.kind !== 'event') for (const n of p.name) put(n, p.id)
  for (const p of DEEP_PLACES) if (p.kind !== 'event') for (const n of p.also) if (n.length > 3) put(n, p.id)
  return (names = map)
}
/** Lugares que se nombran en un texto, en orden. El nombre más largo gana. */
export function mentions(text: string): string[] {
  const q = clean(text), w = q.trim().split(' '), at = index(), out: string[] = []
  for (let i = 0; i < w.length; i++) for (let n = Math.min(6, w.length - i); n > 0; n--) {
    const id = at.get(w.slice(i, i + n).join(' '))
    if (id) { if (!out.includes(id)) out.push(id); i += n - 1; break }
  }
  // «The largest moon of Jupiter» y «la luna más grande de Júpiter» no hablan de la Luna.
  if (out.length > 1 && out.includes('moon') && (/ moons? of /.test(q) || / luna (mas|mayor|menor) /.test(q))) return out.filter((x) => x !== 'moon')
  if (out.length) return out
  // Con un error de escritura, solo se prueba con los mundos principales.
  for (const word of w) if (word.length > 4) for (const b of MAIN) if (b.name.some((n) => { const k = clean(n).trim(); return k.length > 4 && typos(word, k, 1) <= 1 })) return [b.id]
  return []
}
const MAIN = BODIES.filter((b) => b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon')
/** Valen los principios de palabra; un espacio al final pide la palabra entera. */
const has = (q: string, words: readonly string[]): boolean => words.some((x) => q.includes(` ${x}`))

/** El texto escrito que mejor encaja, si encajan todos sus grupos de palabras. */
export function known(question: string, ctx: Pick<Context, 'here' | 'about'>): Known | null {
  const q = clean(question), named = mentions(question), told = named.length ? named : [ctx.about ?? ctx.here ?? '']
  let best: Known | null = null, top = 0
  for (const k of KNOWN) {
    if (!k.when.every((g) => has(q, g)) || (k.on && !(k.clear && !named.length) && !k.on.some((id) => told.includes(id)))) continue
    // A igualdad de grupos gana la palabra más larga, que es la más concreta.
    const score = k.when.length + (k.on ? 1.5 : 0) + Math.max(...k.when.flat().filter((x) => has(q, [x])).map((x) => x.length)) / 12
    if (score > top) { best = k; top = score }
  }
  return best
}

/* ---------- Respuestas con datos ---------- */
type Topic = 'temp' | 'gravity' | 'size' | 'mass' | 'far' | 'day' | 'year' | 'moons' | 'made' | 'speed' | 'missions' | 'found' | 'named' | 'fun' | 'tilt'
const ABOUT: readonly (readonly [Topic, readonly string[]])[] = [
  ['named', ['por que se llama', 'nombre', 'se llama', 'called', 'name']], ['found', ['descubri', 'discover']], ['missions', ['mision', 'sonda', 'mission', 'probe', 'visitado', 'visited', 'explorad', 'explored']],
  ['fun', ['curios', 'interesante', 'sorprend', 'interesting', 'fun fact', 'surpris']], ['temp', ['temperatura', 'calor', 'frio', 'caliente', 'temperature', 'hot ', 'cold', 'warm', 'grados', 'degrees']], ['gravity', ['gravedad', 'gravity', 'pesaria', 'mi peso', 'weigh', 'saltar', 'jump']],
  ['tilt', ['inclina', 'tilt', 'eje ', 'axis']], ['moons', ['lunas', 'satelites', 'moons', 'satellites', 'luna tiene']], ['made', ['composicion', 'compuest', 'de que esta', 'hecho', 'hecha', 'atmosfera', 'aire', 'made of', 'composition', 'atmosphere', 'air ']],
  ['day', ['dia', 'rotacion', 'gira', 'day', 'rotat', 'spin']], ['year', ['ano ', 'year', 'orbita', 'orbit', 'vuelta']], ['speed', ['velocidad', 'rapido', 'speed', 'fast']],
  ['mass', ['masa', 'pesa ', 'mass', 'heavy']], ['far', ['distancia', 'lejos', 'cerca', 'donde esta', 'distance', 'far ', 'close', 'where is']], ['size', ['tamano', 'grande', 'mide', 'diametro', 'radio', 'ancho', 'size', 'big', 'large', 'diameter', 'radius', 'wide']],
]
const join = (s: string): string => s.replace(/\b([ad]) el (?=\p{L})/gu, '$1l ').replace(/\bde el (?=\p{L})/gu, 'del ')
/** «La Tierra», «el Sol», «Marte». */
export function called(id: string, lang: Lang, start = false): string {
  const n = spotName(id)[lang === 'es' ? 0 : 1].split('·')[0]!.trim(), art = lang === 'es' ? { sun: 'el', earth: 'la', moon: 'la', iss: 'la', 'gal-milky-way': 'la' }[id] : ['sun', 'earth', 'moon', 'iss', 'gal-milky-way'].includes(id) ? 'the' : undefined
  // «La nebulosa de Orión», «the Crab Nebula»: lo que no es un nombre propio a secas lleva artículo.
  const kind = art ? null : lang === 'es' ? (/^(Nebulosa|Galaxia|Gran Nube|Pequeña Nube)\b/.test(n) ? 'la' : /^(Cúmulo|Supercúmulo|Centro|Brazo|Vacío|Cometa|Telescopio)(?=\s|$)/.test(n) ? 'el' : null) : /(Nebula|Cluster|Supercluster|Cloud|Galaxy|centre|Arm|Void|Telescope)$/.test(n) ? 'the' : null
  const s = art ? `${art} ${n}` : kind ? `${kind} ${lang === 'es' || /^Galactic/.test(n) ? n[0]!.toLowerCase() + n.slice(1) : n}` : n
  return start ? s[0]!.toUpperCase() + s.slice(1) : s
}
const see = (id: string): Link => ({ name: [`Ver ${called(id, 'es')}`, `See ${called(id, 'en')}`], to: findBody(id) ? { kind: 'body', id } : id.startsWith('exo-') ? { kind: 'exo', id: id.slice(4) } : { kind: 'deep', id } })
const sentence = (s: string): string => (/[.!?…]$/.test(s) ? s : `${s}.`)

function bodyFact(b: BodyData, t: Topic, lang: Lang, deep: boolean): string | null {
  const es = lang === 'es', i = es ? 0 : 1, N = called(b.id, lang, true), it = called(b.id, lang), p = physical(b), earth = findBody('earth')!, n = (v: number): string => num(v, lang), home = b.id === 'earth'
  switch (t) {
    case 'temp': return b.tempC ? sentence(`${N}: ${b.tempC[0] === b.tempC[1] ? `${n(b.tempC[0])} °C` : es ? `de ${n(b.tempC[0])} a ${n(b.tempC[1])} °C` : `from ${n(b.tempC[0])} to ${n(b.tempC[1])} °C`}${b.tempNote ? ` (${b.tempNote[i]})` : ''}`) : null
    case 'gravity': {
      if (!p.gravity) return null
      const g = n(+p.gravity.toPrecision(3)), w = n(+((60 * p.gravity) / 9.80665).toPrecision(2))
      return es ? `La gravedad de ${it} es de ${g} m/s².${home ? '' : ` Una persona de 60 kg se sentiría allí como si pesara ${w} kg en la Tierra.`}` : `The gravity of ${it} is ${g} m/s².${home ? '' : ` A 60 kg person would feel there like ${w} kg does on Earth.`}`
    }
    case 'size': {
      const r = b.radiusKm / earth.radiusKm, less = n(+(1 / r).toPrecision(2)), more = n(+r.toPrecision(3)), d = km(b.radiusKm * 2, lang)
      return `${es ? `${N} mide ${d} de ancho` : `${N} is ${d} wide`}${home ? '' : r >= 1 ? (es ? `, ${more} veces la Tierra` : `, ${more} times the Earth`) : r > 0.0008 ? (es ? `. A lo ancho de la Tierra cabrían ${less}` : `. ${less} would fit across the Earth`) : ''}.`
    }
    case 'mass': return b.massKg ? `${N} ${es ? 'tiene una masa de' : 'has a mass of'} ${sci(b.massKg, lang)} kg${home ? '' : `, ${n(+(b.massKg / earth.massKg!).toPrecision(2))} ${es ? 'veces la de la Tierra' : 'times the Earth’s'}`}.` : null
    case 'far': {
      const own = b.distKm && b.parent ? (es ? `${N} está a unos ${km(b.distKm, lang)} de ${called(b.parent, lang)}.` : `${N} is about ${km(b.distKm, lang)} from ${called(b.parent, lang)}.`)
        : b.distAu ? (es ? `${N} está de media a ${n(b.distAu)} UA del Sol, ${km(+(b.distAu * AU_KM).toPrecision(4), lang)}.` : `${N} is on average ${n(b.distAu)} AU from the Sun, ${km(+(b.distAu * AU_KM).toPrecision(4), lang)}.`) : ''
      if (home || b.id === 'moon' || !spotExists(b.id)) return own || null
      const d = spotDistance('earth', b.id), x = km(+d.toPrecision(3), lang), light = anyTime(d / LIGHT_KM_S / 31557600, lang)
      return `${own} ${es ? `En la fecha de la simulación, ${own ? '' : `${it} `}está a ${x} de la Tierra, y su luz tarda ${light}.` : `On the simulation date, ${own ? 'it' : it} is ${x} from the Earth, and its light takes ${light}.`}`.trim()
    }
    case 'day': return b.rotationH ? `${es ? `${N} tarda ${duration(Math.abs(b.rotationH) / 24, lang)} en girar sobre su eje${b.rotationH < 0 ? ', y lo hace al revés que casi todos' : ''}.${b.tidallyLocked ? ' Siempre enseña la misma cara.' : ''}` : `${N} takes ${duration(Math.abs(b.rotationH) / 24, lang)} to spin on its axis${b.rotationH < 0 ? ', the opposite way to most' : ''}.${b.tidallyLocked ? ' It always shows the same side.' : ''}`}` : null
    case 'year': return b.yearDays ? (es ? `${N} tarda ${duration(b.yearDays, lang)} en dar una vuelta alrededor de ${called(b.parent ?? 'sun', lang)}.` : `${N} takes ${duration(b.yearDays, lang)} to go around ${called(b.parent ?? 'sun', lang)}.`) : null
    case 'speed': { const v = meanSpeed(b); return v ? `${N} ${es ? 'se mueve en su órbita a unos' : 'moves along its orbit at about'} ${n(+v.toPrecision(3))} km/s, ${n(+(v * 3600).toPrecision(2))} km/h.` : null }
    case 'moons': {
      const own = childrenOf(b.id).filter((m) => m.kind === 'moon'), c = b.moons ?? own.length
      if (!c) return es ? `${N} no tiene ninguna luna conocida.` : `${N} has no known moons.`
      return `${es ? `${N} tiene ${n(c)} ${c === 1 ? 'luna conocida' : 'lunas conocidas'}` : `${N} has ${n(c)} known ${c === 1 ? 'moon' : 'moons'}`}${own.length ? `${es ? '. En ORBITA puedes ver' : '. In ORBITA you can see'} ${own.map((m) => m.name[i]).join(', ')}` : ''}.`
    }
    case 'made': return b.composition?.length ? sentence(`${N}: ${b.composition.map((c) => `${c.name[i].toLowerCase()}, ${n(c.pct)}${es ? ' ' : ''}%`).join('; ')}${b.compositionNote ? ` (${b.compositionNote[i]})` : ''}`) : b.compositionNote ? sentence(b.compositionNote[i]) : null
    case 'missions': return b.missions?.length ? sentence(`${es ? 'Misiones' : 'Missions'}: ${(deep ? b.missions : b.missions.slice(-4)).map((m) => `${typeof m.name === 'string' ? m.name : m.name[i]} (${m.year})`).join(', ')}`) : null
    case 'found': return b.discovery ? sentence(`${N}: ${b.discovery[i]}`) : null
    case 'named': return b.origin ? sentence(b.origin[i]) : null
    case 'tilt': return b.tilt === undefined ? null : es ? `El eje de ${it} está inclinado ${n(b.tilt)}°.` : `The axis of ${it} is tilted by ${n(b.tilt)}°.`
    case 'fun': return b.facts.length ? (deep ? b.facts.slice(0, 3) : [b.facts[Math.floor(Math.random() * b.facts.length)]!]).map((f) => sentence(f[i])).join(' ') : null
  }
}
const KIND: Partial<Record<string, L>> = { star: ['es una estrella', 'is a star'], planet: ['es un planeta de otra estrella', 'is a planet of another star'], galaxy: ['es una galaxia', 'is a galaxy'], cluster: ['es un cúmulo de galaxias', 'is a galaxy cluster'], starcluster: ['es un cúmulo de estrellas', 'is a star cluster'], nebula: ['es una nebulosa', 'is a nebula'], blackhole: ['es un agujero negro', 'is a black hole'] }
const deepFar = (id: string, lang: Lang): string => { const p = deepPlace(id)!, d = span(Math.hypot(...p.pos) * PC_KM, lang); return lang === 'es' ? `Está a ${p.loose ? 'unos ' : ''}${d}.` : `It is ${p.loose ? 'about ' : ''}${d} away.` }
function describe(id: string, lang: Lang, deep: boolean): string {
  const i = lang === 'es' ? 0 : 1, b = findBody(id), p = deepPlace(id)
  if (b) return [sentence(b.desc[i]), ...(deep ? [bodyFact(b, 'size', lang, true), bodyFact(b, 'temp', lang, true), ...(b.findings ?? []).slice(0, 2).map((f) => sentence(f[i]))] : [])].filter(Boolean).join(' ')
  if (!p) return ''
  const N = called(id, lang, true)
  return [p.text ? sentence(p.text[i]) : KIND[p.kind] ? `${N} ${KIND[p.kind]![i]}.` : '', p.here || id === 'gal-milky-way' || Math.hypot(...p.pos) < 1e-3 ? '' : deepFar(id, lang), deep && p.spectral ? `${lang === 'es' ? 'Tipo espectral' : 'Spectral type'}: ${p.spectral}.` : ''].filter(Boolean).join(' ')
}

/** «El planeta más grande», «the coldest moon». */
interface Best { of: (b: BodyData) => number | undefined; big: readonly string[]; small: readonly string[]; topic: Topic }
const BESTS: readonly Best[] = [
  { of: (b) => b.tempC && (b.tempC[0] + b.tempC[1]) / 2, big: ['mas calient', 'mas calid', 'hottest', 'warmest'], small: ['mas fri', 'coldest'], topic: 'temp' },
  { of: (b) => b.massKg, big: ['mas masa', 'mas pesad', 'mas masiv', 'heaviest', 'most massive'], small: ['menos masa', 'mas liger', 'lightest', 'least massive'], topic: 'mass' },
  { of: (b) => (b.kind === 'moon' ? undefined : b.distAu), big: ['mas lejan', 'mas alejad', 'farthest', 'furthest', 'most distant'], small: ['mas cercan', 'mas proxim', 'closest', 'nearest'], topic: 'far' },
  { of: meanSpeed, big: ['mas rapid', 'fastest'], small: ['mas lent', 'slowest'], topic: 'speed' }, { of: (b) => b.moons, big: ['mas lunas', 'mas satelites', 'most moons'], small: ['menos lunas', 'fewest moons'], topic: 'moons' },
  { of: (b) => physical(b).gravity, big: ['mas gravedad', 'mayor gravedad', 'strongest gravity', 'most gravity', 'highest gravity'], small: ['menos gravedad', 'menor gravedad', 'weakest gravity', 'lowest gravity', 'least gravity'], topic: 'gravity' },
  { of: (b) => b.rotationH && Math.abs(b.rotationH), big: ['dia mas larg', 'longest day'], small: ['dia mas cort', 'shortest day'], topic: 'day' },
  { of: (b) => b.radiusKm, big: ['mas grande', 'mayor', 'largest', 'biggest'], small: ['mas pequen', 'mas chic', 'menor', 'smallest'], topic: 'size' },
]
function superlative(q: string): { id: string; topic: Topic } | null {
  const kind = has(q, ['planeta enano', 'dwarf']) ? 'dwarf' : has(q, ['planeta', 'planet']) ? 'planet' : has(q, ['luna', 'moon', 'satelite', 'satellite']) ? 'moon' : has(q, ['asteroid']) ? 'asteroid' : null
  // «¿Es la Luna más grande que Plutón?» compara dos cosas, no busca la mayor de todas.
  if (!kind || has(q, ['que la ', 'que el ', 'than '])) return null
  for (const b of BESTS) {
    const up = has(q, b.big)
    if (!up && !has(q, b.small)) continue
    // «La luna más grande de Júpiter» busca solo entre las suyas.
    const owner = kind === 'moon' ? mentions(q).find((id) => id !== 'moon' && childrenOf(id).some((m) => m.kind === 'moon')) : undefined
    const list = BODIES.filter((x) => x.kind === kind && (!owner || x.parent === owner) && b.of(x) !== undefined).sort((x, y) => (up ? b.of(y)! - b.of(x)! : b.of(x)! - b.of(y)!))
    if (list[0]) return { id: list[0].id, topic: b.topic }
  }
  return null
}

/* ---------- Respuesta ---------- */
const PICKS: readonly string[] = ['saturn', 'io', 'neb-orion', 'gal-andromeda', 'enceladus', 'centre', 'jupiter', 'titan', 'pluto', 'star-trappist-1', 'mars', 'halley']
const QUERY: readonly (readonly [Topic, (n: string) => L])[] = [
  ['temp', (n) => [`¿Qué temperatura hace en ${n}?`, `What is the temperature of ${n}?`]], ['fun', (n) => [`Cuéntame algo curioso de ${n}`, `Tell me something curious about ${n}`]], ['day', (n) => [`¿Cuánto tarda en girar ${n}?`, `How long does ${n} take to spin?`]],
  ['gravity', (n) => [`¿Qué gravedad tiene ${n}?`, `How strong is the gravity of ${n}?`]], ['size', (n) => [`¿Qué tamaño tiene ${n}?`, `How big is ${n}?`]],
]
/** Preguntas que vienen a cuento con lo que se tiene delante. */
export function suggest(id: string | null, lang: Lang, skip: readonly string[] = [], n = 4): string[] {
  const i = lang === 'es' ? 0 : 1, b = findBody(id), out: string[] = []
  if (id) {
    const it = called(id, lang), written = KNOWN.filter((k) => k.on?.includes(id)).map((k) => k.ask[i])
    out.push(...written.slice(0, 2))
    if (b) for (const [t, ask] of QUERY) if (bodyFact(b, t, lang, false)) out.push(join(ask(it)[i]))
    if (id !== 'earth' && id !== 'gal-milky-way') out.push(lang === 'es' ? join(`¿Cuánto se tarda en llegar a ${it}?`) : `How long does it take to reach ${it}?`)
    out.push(...written.slice(2))
  }
  const general = KNOWN.filter((k) => !k.on && k.id !== 'help' && k.id !== 'who' && k.deep[0]), at = Math.floor(Math.random() * general.length)
  for (let k = 0; k < general.length; k++) out.push(general[(at + k * 7) % general.length]!.ask[i])
  return [...new Set(out)].filter((x) => !skip.includes(x)).slice(0, n)
}
/** Lo que se ve ahora mismo. */
function watching(ctx: Context): string {
  const es = ctx.lang === 'es', i = es ? 0 : 1, start = es ? 'Estás viendo' : 'You are looking at'
  if (ctx.here) return `${start} ${called(ctx.here, ctx.lang)}. ${describe(ctx.here, ctx.lang, ctx.deep)}`.trim()
  if (LEVELS.indexOf(ctx.level) > LEVELS.indexOf('heliosphere')) return `${start}: ${LEVEL_INFO[ctx.level].name[i]}. ${LEVEL_INFO[ctx.level].text[i]}`
  return es ? 'Estás viendo el sistema solar: el Sol en el centro y los planetas en sus órbitas, donde están en la fecha de la simulación. Toca uno para acercarte.' : 'You are looking at the solar system: the Sun in the centre and the planets along their orbits, where they are on the simulation date. Tap one to get closer.'
}
function trip(id: string, from: string, lang: Lang): string {
  const es = lang === 'es', d = spotDistance(from, id), time = (s: 'voyager' | 'light'): string => { const t = travelSeconds(d, speedOf(s).kms); return t === null ? (es ? 'no llegaría nunca, porque el universo crece más deprisa' : 'never, because the universe grows faster') : anyTime(t / 31557600, lang) }
  const way = es ? `De ${called(from, lang)} a ${called(id, lang)} hay` : `From ${called(from, lang)} to ${called(id, lang)} it is`
  return `${way} ${span(+d.toPrecision(3), lang)}. ${es ? `A la velocidad de la Voyager 1, 17 km/s y en línea recta: ${time('voyager')}. La luz: ${time('light')}. Un viaje de verdad sigue una curva.` : `At the speed of Voyager 1, 17 km/s in a straight line: ${time('voyager')}. Light: ${time('light')}. A real trip follows a curve.`}`
}
const LOOKING = ['observando', 'estoy viendo', 'estoy mirando', 'que veo ', 'donde estoy', 'que es esto', 'looking at', 'am i seeing', 'what do i see', 'where am i', 'what is this ', 'observing']
const ADVICE = ['recomiend', 'recomend', 'que puedo ver', 'que visito', 'que deberia', 'sugier', 'recommend', 'suggest', 'what should i', 'where should i', 'what can i see']
const TRAVEL = ['tardar', 'tarda', 'llegar', 'llego', 'ir a ', 'ir hasta', 'go to ', 'viajar', 'viaje', 'how long', 'reach', 'get to', 'travel to', 'trip to']
const EXPLAIN = ['que es ', 'que son ', 'hablame', 'cuentame', 'como es ', 'explica', 'what is ', 'what are ', 'tell me', 'about', 'describe', 'explain', 'informacion', 'mas sobre']

export function reply(question: string, ctx: Context): Answer {
  const a = answerTo(question, ctx)
  return ctx.lang === 'es' ? { ...a, text: join(a.text), links: a.links.map((x) => ({ ...x, name: [join(x.name[0]), x.name[1]] })) } : a
}
function answerTo(question: string, ctx: Context): Answer {
  const q = clean(question), { lang, deep } = ctx, es = lang === 'es', i = es ? 0 : 1, named = mentions(question), id = named[0] ?? ctx.about ?? ctx.here, [n0, n1] = named
  const say = (from: Origin, text: string, about: string | null, links: readonly Link[] = []): Answer => ({ from, text, about, links: links.length ? links : about && about !== ctx.here ? [see(about)] : [], next: suggest(about ?? ctx.here, lang, [question.trim()], 3) })
  if (has(q, LOOKING)) return say('data', watching(ctx), ctx.here)
  if (named.length && has(q, TRAVEL) && !has(q, ['gira', 'vuelta', 'spin', 'orbit', 'day', 'year', 'rotat', 'mas rapido', 'faster'])) {
    const to = named.at(-1)!, from = named.length > 1 ? n0! : to === 'earth' ? (ctx.here ?? 'sun') : 'earth'
    if (to !== from && spotExists(to) && spotExists(from)) return say('data', trip(to, from, lang), to)
  }
  if (ctx.before && /^ (y )?(por que|why)( es asi| is that| so)? $/.test(q)) {
    const k = known(`${es ? 'por que' : 'why'} ${ctx.before}`, { here: ctx.here, about: ctx.about })
    if (k?.deep[0] && !k.ask.includes(ctx.before)) return say('text', deep && k.deep[i] ? `${k.simple[i]}\n\n${k.deep[i]}` : k.simple[i], ctx.about, k.links)
    if (k?.deep[0]) return say('text', k.deep[i], ctx.about, k.links)
  }
  const best = superlative(q)
  if (best) { const f = bodyFact(findBody(best.id)!, best.topic, lang, deep) ?? '', it = called(best.id, lang, true); return say('data', `${es ? 'Es' : 'It is'} ${called(best.id, lang)}${f.startsWith(`${it}:`) ? f.slice(it.length) : `. ${f}`}`.trim(), best.id) }
  const k = known(question, ctx)
  if (k) return say('text', deep && k.deep[i] ? `${k.simple[i]}\n\n${k.deep[i]}` : k.simple[i], n0 ?? k.on?.[0] ?? null, k.links)
  if (n0 && n1 && has(q, ['distancia', 'lejos', 'distance', 'far ', 'entre ', 'between ']) && spotExists(n0) && spotExists(n1)) {
    const d = span(+spotDistance(n0, n1).toPrecision(3), lang), when = findBody(n0) && findBody(n1)
    return say('data', es ? `Entre ${called(n0, lang)} y ${called(n1, lang)} hay ${d}${when ? ' en la fecha de la simulación' : ''}.` : `There are ${d} between ${called(n0, lang)} and ${called(n1, lang)}${when ? ' on the simulation date' : ''}.`, n1)
  }
  const a = findBody(n0), b = findBody(n1)
  if (a && b) {
    const [x, y] = a.radiusKm >= b.radiusKm ? [a, b] : [b, a], r = num(+(x.radiusKm / y.radiusKm).toPrecision(3), lang), m = x.massKg && y.massKg ? num(+(x.massKg / y.massKg).toPrecision(2), lang) : null
    return say('data', es ? `${called(x.id, lang, true)} mide ${r} veces lo que ${called(y.id, lang)} de ancho${m ? ` y tiene ${m} veces su masa` : ''}.` : `${called(x.id, lang, true)} is ${r} times as wide as ${called(y.id, lang)}${m ? ` and has ${m} times its mass` : ''}.`, x.id, [see(x.id), see(y.id), { name: ['Comparador del universo', 'Universe comparison'], to: { kind: 'versus' } }])
  }
  if (has(q, ADVICE)) {
    const at = Math.floor(Math.random() * PICKS.length), list = [0, 1, 2, 3].map((x) => PICKS[(at + x * 5) % PICKS.length]!).filter((x) => x !== ctx.here).slice(0, 3)
    return say('data', `${es ? 'Prueba con estos tres' : 'Try these three'}: ${list.map((x) => called(x, lang)).join(', ')}. ${called(list[0]!, lang, true)}: ${describe(list[0]!, lang, false)}`, null, list.map(see))
  }
  if (id) {
    const world = findBody(id), t = ABOUT.find(([, w]) => has(q, w))?.[0]
    if (world && t) { const f = bodyFact(world, t, lang, deep); return say(f ? 'data' : 'none', f ?? (es ? `No tengo ese dato de ${called(id, lang)}, o no se conoce.` : `I do not have that fact about ${called(id, lang)}, or it is not known.`), id) }
    if (!world && t === 'far') return say('data', deepFar(id, lang), id)
    // Con el nombre a secas o un «háblame de…» se describe; si no, es mejor reconocer que no se entiende.
    if (n0 && (has(q, EXPLAIN) || q.trim().split(' ').length <= spotName(n0)[i].split(' ').length + 1)) { const d = describe(id, lang, deep); if (d) return say('data', d, id) }
  }
  const words = q.trim().split(' ').filter((w) => w.length > 3), near = KNOWN.map((x) => ({ ask: x.ask[i], n: words.filter((w) => clean(x.ask[i]).includes(` ${w.slice(0, 6)}`)).length })).filter((x) => x.n).sort((x, y) => y.n - x.n).slice(0, 3).map((x) => x.ask)
  return { from: 'none', about: ctx.about, links: named.slice(0, 2).map(see), next: near.length ? near : suggest(ctx.here, lang, [], 3), text: es ? 'Eso no lo sé responder. Solo tengo respuestas ya escritas y los datos de los mundos de ORBITA.' : 'I cannot answer that. I only have answers written in advance and the data of the worlds in ORBITA.' }
}
export const local: Adapter = { ask: (q, ctx) => Promise.resolve(reply(q, ctx)) }

/** Dirección de un servidor propio con una IA. Sin ella, que es lo normal, ORION es solo local. La clave vive en ese servidor, nunca aquí. */
export const REMOTE = (import.meta.env.VITE_ORION_URL as string | undefined) ?? ''
export const remote = (url: string): Adapter => ({
  async ask(question, ctx, signal) {
    const here = ctx.here ?? ctx.about, r = await fetch(url, { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, lang: ctx.lang, level: ctx.deep ? 'advanced' : 'simple', object: here ? { id: here, name: spotName(here)[1], facts: describe(here, 'en', true) } : null }) })
    if (!r.ok) throw new Error(String(r.status))
    const d = (await r.json()) as { text?: unknown }
    if (typeof d.text !== 'string' || !d.text.trim()) throw new Error('empty')
    // Los enlaces salen de los lugares que nombra el texto, no de lo que diga el servidor.
    const about = mentions(d.text).filter((x) => x !== ctx.here).slice(0, 3)
    return { from: 'ai', text: d.text.trim().slice(0, 4000), about: about[0] ?? here, links: about.map(see), next: suggest(here, ctx.lang, [question], 3) }
  },
})

/* ---------- Conversación ---------- */
export interface Turn { id: number; question: string; answer: Answer | null }
export const useOrion = create<{ turns: readonly Turn[]; deep: boolean; voice: boolean; ai: boolean; /** La IA no contestó y se usó la base local. */ failed: boolean }>()(() => ({ turns: [], deep: false, voice: false, ai: REMOTE !== '', failed: false }))
export const hereOf = (s: AppState): string | null => s.deep ?? s.selected
let turn = 0, running: AbortController | null = null, lastHere: string | null = null
export async function askOrion(question: string): Promise<void> {
  const text = question.trim().slice(0, 300)
  if (!text) return
  running?.abort()
  const stop = (running = new AbortController()), s = useApp.getState(), here = hereOf(s), o = useOrion.getState(), id = ++turn
  // Al cambiar de lugar se olvida de lo que se hablaba.
  const about = here === lastHere ? (o.turns.at(-1)?.answer?.about ?? null) : null, ctx: Context = { here, about, level: s.level, lang: s.lang, deep: o.deep, ...(o.turns.at(-1) ? { before: o.turns.at(-1)!.question } : {}) }
  lastHere = here
  useOrion.setState({ turns: [...o.turns.filter((t) => t.answer).slice(-19), { id, question: text, answer: null }], failed: false })
  let a: Answer
  try { a = await (o.ai && REMOTE ? remote(REMOTE) : local).ask(text, ctx, stop.signal) } catch { if (stop.signal.aborted) return; a = reply(text, ctx); useOrion.setState({ failed: true }) }
  if (!stop.signal.aborted) useOrion.setState((x) => ({ turns: x.turns.map((t) => (t.id === id ? { ...t, answer: a } : t)) }))
}
export const clearOrion = (): void => { running?.abort(); useOrion.setState({ turns: [], failed: false }) }
