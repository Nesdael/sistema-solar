import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Orbit, Search, SlidersHorizontal } from 'lucide-react'
import { blackbody, type WorldKind } from '@/astronomy/starPhysics'
import { deepPlace, ly, type DeepPlace } from '@/data/cosmos'
import { EXO_FEATURED, EXO_NOTES, METHOD, TAGS, WORLD, type WorldTag } from '@/data/exoplanets'
import { CLASSES, FEATURED, HOST_OF, PROFILES, type ClassId, type Measure } from '@/data/stars'
import type { L } from '@/data/types'
import { visitDeep, visitExo, visitSystem } from '@/engine/actions'
import { exoNow, exoSlug, filterExo, hostPlace, loadExo, lookOf, NO_FILTER, starBody, systemOf, type Exo, type ExoFilter, type ExoPlanet } from '@/engine/exo'
import { useT } from '@/i18n'
import { useApp, type Lang } from '@/store/useApp'
import { duration, num } from './format'
import { farDistance } from './Scales'

const T = {
  stars: ['Estrellas', 'Stars'], starsIntro: ['Acércate a una estrella real y compárala con el Sol.', 'Get close to a real star and compare it with the Sun.'], known: ['Destacadas', 'Highlights'], classes: ['Clases', 'Classes'], example: ['Ver ejemplo', 'See example'],
  exo: ['Exoplanetas', 'Exoplanets'], exoIntro: ['Planetas de otras estrellas, del catálogo de la NASA. Su aspecto es una recreación.', 'Planets of other stars, from NASA’s catalogue. Their appearance is an artist’s recreation.'],
  temp: ['Temperatura', 'Temperature'], mass: ['Masa', 'Mass'], radius: ['Radio', 'Radius'], lum: ['Luminosidad', 'Luminosity'], dist: ['Distancia', 'Distance'], age: ['Edad', 'Age'], type: ['Tipo espectral', 'Spectral type'], state: ['Etapa', 'Stage'], matter: ['Composición', 'Composition'], planets: ['Planetas confirmados', 'Confirmed planets'], none: ['Ninguno', 'None'], cls: ['Clase', 'Class'],
  suns: ['soles', 'Suns'], guess: ['Cifras estimadas a partir de su brillo y su tipo espectral.', 'Figures estimated from its brightness and spectral type.'], range: ['Entre paréntesis, el intervalo de incertidumbre.', 'The uncertainty range is in brackets.'], sun: ['Sol', 'Sun'], earth: ['Tierra', 'Earth'], dot: ['El punto es a escala', 'The dot is to scale'],
  system: ['Ver el sistema', 'See the system'], star: ['Ver la estrella', 'See the star'], host: ['Estrella', 'Star'], found: ['Descubierto', 'Discovered'], period: ['Año', 'Year'], axis: ['Distancia a su estrella', 'Distance to its star'], zone: ['Zona habitable', 'Habitable zone'], inside: ['Dentro', 'Inside'], outside: ['Fuera', 'Outside'], unknown: ['Sin datos', 'No data'], light: ['Luz recibida', 'Light received'],
  air: ['Atmósfera', 'Atmosphere'], proof: ['Cómo se sabe', 'How we know'], min: ['mínima', 'minimum'], est: ['estimada', 'estimated'], estM: ['estimado', 'estimated'], max: ['como mucho', 'at most'],
  disputed: ['Algunos estudios ponen en duda este planeta.', 'Some studies question this planet.'],
  honest: ['Medido: lo que muestra la ficha. Supuesto: su sitio en la órbita y la orientación del sistema. Inventado: su aspecto.', 'Measured: what the card shows. Assumed: its place in the orbit and the system’s orientation. Invented: its appearance.'],
  zoneNote: ['La banda verde es la zona donde podría haber agua líquida, si el planeta tiene la atmósfera adecuada.', 'The green band is the zone where liquid water could exist, given a suitable atmosphere.'],
  find: ['Buscar por nombre', 'Search by name'], filters: ['Filtros', 'Filters'], reset: ['Quitar filtros', 'Clear filters'], more: ['Mostrar más', 'Show more'], loading: ['Cargando el catálogo…', 'Loading the catalogue…'], failed: ['No se pudo cargar el catálogo.', 'The catalogue could not be loaded.'], retry: ['Reintentar', 'Retry'], empty: ['Ningún planeta cumple esos filtros.', 'No planet matches those filters.'], only: ['Solo en la zona habitable', 'Only in the habitable zone'], start: ['Para empezar', 'To start with'], all: ['Todos', 'All'],
  prev: ['Planeta anterior', 'Previous planet'], next: ['Planeta siguiente', 'Next planet'],
} as const satisfies Record<string, L>

const css = (T: number): string => { const [r, g, b] = blackbody(T); return `rgb(${Math.round(r ** 1.6 * 255)} ${Math.round(g ** 1.6 * 255)} ${Math.round(b ** 1.6 * 255)})` }
const thin = (v: number, lang: Lang): string => num(+v.toPrecision(v >= 1e5 ? 3 : v >= 1000 ? 5 : 4), lang)
/** Cantidades de muchas cifras, con palabras. */
const words = (v: number, lang: Lang): string => (v >= 1e6 ? `${num(+(v / 1e6).toPrecision(3), lang)} ${lang === 'es' ? (v < 1.5e6 ? 'millón' : 'millones') : 'million'}` : v < 0.001 ? num(+v.toPrecision(2), lang, 8) : thin(v, lang))
function measure([v, a, b]: Measure, lang: Lang, unit = ''): string {
  // Con millones en las tres cifras, la palabra se dice una vez.
  if (a !== undefined && b !== undefined && a >= 1e6) { const f = (x: number): string => num(+(x / 1e6).toPrecision(3), lang); return `${f(v)} (${f(a)}–${f(b)}) ${lang === 'es' ? 'millones' : 'million'}${unit}` }
  const same = a === undefined || b === undefined || a === b || (words(a, lang) === words(v, lang) && words(b, lang) === words(v, lang)), range = same ? '' : ` (${words(a, lang)}–${words(b, lang)})`
  return `${words(v, lang)}${range}${unit}`
}
function ageOf([v, a, b]: Measure, lang: Lang): string {
  const es = lang === 'es', big = v >= 1000, k = big ? 1000 : 1, f = (x: number): string => num(+(x / k).toPrecision(3), lang)
  if (v < 0.01) return `${num(Math.round(v * 1e6), lang)} ${es ? 'años' : 'years'}`
  return `${f(v)}${a !== undefined && b !== undefined && a !== b ? ` (${f(a)}–${f(b)})` : ''} ${es ? (big ? 'mil millones de años' : v === 1 ? 'millón de años' : 'millones de años') : big ? 'billion years' : 'million years'}`
}
export type Row = readonly [L, ReactNode]
function Rows({ rows }: { rows: readonly Row[] }) {
  const { l } = useT()
  return <dl className="mt-2 text-[0.8125rem]">{rows.map(([a, b]) => <div key={a[0]} className="flex justify-between gap-4 py-0.5"><dt className="shrink-0 text-mist">{l(a)}</dt><dd className="tnum min-w-0 text-right">{b}</dd></div>)}</dl>
}
/** Dos discos a la misma escala. El mayor ocupa el alto disponible. */
function Pair({ a, b }: { a: { name: string; r: number; color: string }; b: { name: string; r: number; color: string } }) {
  const { l } = useT(), H = 74, k = H / 2 / Math.max(a.r, b.r)
  const small = Math.min(a.r, b.r) * k < 0.9
  return (
    <figure className="mt-3 rounded-xl bg-void/45 px-3 py-2.5">
      <div className="flex items-end justify-evenly gap-3">
        {[a, b].map((x) => {
          const r = Math.max(0.6, x.r * k)
          return <div key={x.name} className="flex min-w-0 flex-col items-center gap-1.5"><svg width={Math.max(20, r * 2)} height={H} aria-hidden><circle cx={Math.max(10, r)} cy={H - Math.max(r, 1)} r={r} fill={x.color} /></svg><span className="max-w-32 truncate text-xs text-mist">{x.name}</span></div>
        })}
      </div>
      {small && <figcaption className="mt-1 text-center text-xs text-mist">{l(T.dot)}</figcaption>}
    </figure>
  )
}

/** Vuelve a dibujar cuando llega el catálogo. */
export function useExo(): { data: Exo | null; failed: boolean; retry: () => void } {
  const [data, setData] = useState<Exo | null>(exoNow), [failed, setFailed] = useState(false)
  const load = (): void => { setFailed(false); loadExo().then(setData).catch(() => setFailed(true)) }
  useEffect(() => { if (!data) load() }, [data])
  return { data, failed, retry: load }
}

/* ---------- Fichas ---------- */
export function StarCard({ place: p }: { place: DeepPlace }) {
  const { l, lang } = useT()
  useExo()
  const f = PROFILES[p.id], b = starBody(p), sys = systemOf(p.id), planets = sys?.planets ?? [], pc = Math.hypot(...p.pos), R = ` ${l(T.suns)}`
  const known = Boolean(HOST_OF[p.id] || p.host), approx = b.guess ? '≈ ' : ''
  const rows: Row[] = [
    [T.cls, l(CLASSES[b.cls].name)],
    [T.dist, `${p.loose ? '≈ ' : ''}${farDistance(pc, lang)}`],
    [T.temp, f ? measure(f.temp, lang, ' K') : `${approx}${num(Math.round(b.temp), lang)} K`],
    [T.radius, f?.radius ? (f.radius[0] < 0.001 ? `≈ ${num(+(f.radius[0] * 695700).toPrecision(2), lang)} km` : measure(f.radius, lang, R)) : `${approx}${num(+b.radius.toPrecision(3), lang)}${R}`],
    ...(f?.mass ? [[T.mass, measure(f.mass, lang, R)] as Row] : b.mass !== null ? [[T.mass, `${num(+b.mass.toPrecision(3), lang)}${R}`] as Row] : []),
    ...(f?.lum ? [[T.lum, measure(f.lum, lang, f.lum[0] >= 1e6 && lang === 'es' ? ' de soles' : R)] as Row] : b.lum !== null ? [[T.lum, `${approx}${words(+b.lum.toPrecision(2), lang)}${R}`] as Row] : []),
    ...(f?.age ? [[T.age, ageOf(f.age, lang)] as Row] : []),
    ...((f?.spectral ?? p.spectral) && f?.spectral !== '—' ? [[T.type, f?.spectral ?? p.spectral] as Row] : []),
  ]
  return (
    <>
      {f && <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:text-xs">{l(f.text)}</p>}
      {(known || f) && <h3 className="mt-3 text-xs text-mist">{l(T.planets)}{planets.length ? ` · ${planets.length}` : ''}</h3>}
      {planets.length > 0 ? (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <button type="button" className="chip chip-primary" onClick={() => visitSystem(p.id)}><Orbit size={15} />{l(T.system)}</button>
          {planets.map((x) => <button key={x.id} type="button" className="chip px-2.5" onClick={() => visitDeep(x.id)}>{x.name.slice(x.host.length).trim() || x.name}</button>)}
        </div>
      ) : (known || f) && <p className="text-[0.8125rem]">{l(T.none)}</p>}
      {planets.length === 0 && (b.disc || (b.companions.length > 0 && b.companions[0]!.a < 200)) && <button type="button" className="chip mt-2" onClick={() => visitSystem(p.id)}><Orbit size={15} />{l(T.system)}</button>}
      <Pair a={{ name: l(T.sun), r: 1, color: css(5772) }} b={{ name: l(p.name), r: b.radius, color: css(b.temp) }} />
      <Rows rows={rows} />
      {f && <dl className="mt-1.5 space-y-1.5 text-[0.8125rem]">{([[T.state, f.state], ...(f.matter ? [[T.matter, f.matter]] : [])] as [L, L][]).map(([a, x]) => <div key={a[0]}><dt className="text-xs text-mist">{l(a)}</dt><dd>{l(x)}</dd></div>)}</dl>}
      {(f?.doubt || p.loose) && <p className="mt-2 text-xs leading-relaxed text-[#fcd9a0]">{l(f?.doubt ?? ['Distancia poco segura: la medida tiene mucho margen de error.', 'Uncertain distance: the measurement has a large margin of error.'])}</p>}
      {planets.length > 0 && sys?.zone && <p className="mt-2 text-xs leading-relaxed text-mist">{l(T.zoneNote)}</p>}
      <p className="mt-2 text-xs leading-relaxed text-mist">{l(b.guess && !f ? T.guess : T.range)}</p>
    </>
  )
}

const tempText = (K: number, lang: Lang): string => `${num(Math.round(K - 273.15), lang).replace('-', '−')} °C`
export function PlanetCard({ place }: { place: DeepPlace }) {
  const { l, lang } = useT(), data = exoNow(), p = data?.byId.get(place.id)
  if (!data || !p) return null
  const host = data.hosts.get(p.host), list = host?.planets ?? [], i = list.indexOf(p), note = EXO_NOTES[p.name], look = lookOf(p), method = METHOD[p.method], es = lang === 'es', earths = es ? ' Tierras' : ' Earths'
  const mass = p.mass === null ? l(T.unknown) : `${words(+p.mass.toPrecision(3), lang)}${earths}${p.massKind === 2 ? ` (${l(T.min)})` : p.massKind === 3 ? ` (${l(T.est)})` : p.massKind === 4 ? ` (${l(T.max)})` : ''}`
  const rows: Row[] = [
    ...(host ? [[T.host, <button type="button" className="text-cyan hover:underline" onClick={() => visitDeep(hostPlace(p.host))}>{deepPlace(hostPlace(p.host))?.name[es ? 0 : 1] ?? p.host}</button>] as Row] : []),
    [T.dist, farDistance(p.pc, lang)],
    [T.radius, `${p.sizeGuess ? '≈ ' : ''}${num(+p.size.toPrecision(3), lang)}${earths}${p.sizeGuess ? ` (${l(T.estM)})` : p.radiusLimit ? ` (${l(T.max)})` : ''}`],
    [T.mass, mass],
    [T.temp, p.temp === null ? l(T.unknown) : `≈ ${tempText(p.temp, lang)}`],
    ...(p.period !== null ? [[T.period, duration(p.period, lang)] as Row] : []),
    ...(p.a !== null ? [[T.axis, `${num(+p.a.toPrecision(3), lang)} ${es ? 'UA' : 'AU'}`] as Row] : []),
    ...(p.insol !== null ? [[T.light, `${num(+p.insol.toPrecision(3), lang)} × ${l(T.earth)}`] as Row] : []),
    ...(host ? [[T.zone, p.habitable === null ? l(T.unknown) : l(p.habitable ? T.inside : T.outside)] as Row] : []),
    [T.found, `${p.year ?? '—'}${method ? ` · ${l(method[0])}` : ''}`],
  ]
  return (
    <>
      <p className="mt-0.5 text-xs text-mist">{[p.tags.includes('rogue') ? null : l(WORLD[p.kind]), ...p.tags.map((x) => l(TAGS[x]))].filter(Boolean).join(' · ')}</p>
      {note && <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:text-xs">{l(note.text)}</p>}
      {host && (
        <div className="mt-3 flex items-center gap-1.5">
          <button type="button" className="chip chip-primary" onClick={() => visitSystem(p.id)}><Orbit size={15} />{l(T.system)}</button>
          {list.length > 1 && <>
            <button type="button" className="chip px-2" aria-label={l(T.prev)} onClick={() => visitDeep(list[(i + list.length - 1) % list.length]!.id)}><ChevronLeft size={16} /></button>
            <button type="button" className="chip px-2" aria-label={l(T.next)} onClick={() => visitDeep(list[(i + 1) % list.length]!.id)}><ChevronRight size={16} /></button>
          </>}
        </div>
      )}
      <Pair a={{ name: l(T.earth), r: 1, color: '#3b82c4' }} b={{ name: p.name, r: p.size, color: look.colors[1] }} />
      <Rows rows={rows} />
      {note?.air && <div className="mt-1.5 text-[0.8125rem]"><h3 className="text-xs text-mist">{l(T.air)}</h3><p>{l(note.air)}</p></div>}
      {method && <div className="mt-1.5 text-[0.8125rem]"><h3 className="text-xs text-mist">{l(T.proof)}</h3><p>{l(method[1])}</p></div>}
      {p.disputed && <p className="mt-2 text-xs leading-relaxed text-[#fcd9a0]">{l(T.disputed)}</p>}
      <p className="mt-2 text-xs leading-relaxed text-mist">{l(T.honest)}</p>
    </>
  )
}

/* ---------- Cajones ---------- */
const Dot = ({ color, size = 12 }: { color: string; size?: number }) => <span aria-hidden className="grid w-6 shrink-0 place-items-center"><span className="rounded-full" style={{ width: size, height: size, background: color, boxShadow: `0 0 ${size * 0.8}px ${color}55` }} /></span>
export function StarPanel() {
  const { l, lang } = useT(), at = useApp((s) => s.deep), [tab, setTab] = useState<'known' | 'classes'>('known')
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{l(T.stars)}</h2>
      <p className="px-4 text-xs leading-relaxed text-mist">{l(T.starsIntro)}</p>
      <div className="flex gap-1.5 px-4 py-2.5">{(['known', 'classes'] as const).map((k) => <button key={k} type="button" className="chip flex-1 justify-center" aria-pressed={tab === k} onClick={() => setTab(k)}>{l(T[k])}</button>)}</div>
      <div className="overflow-y-auto px-2 pb-3">
        {tab === 'known' ? FEATURED.map((id) => {
          const p = deepPlace(id)!, f = PROFILES[id]!
          return (
            <button key={id} type="button" aria-current={at === id || undefined} onClick={() => visitDeep(id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 aria-[current]:bg-electric/20">
              <Dot color={css(f.temp[0])} size={dotSize(f.radius?.[0] ?? 1)} />
              <span className="min-w-0"><span className="block truncate">{l(p.name)}</span><span className="block truncate text-xs text-mist">{l(CLASSES[f.cls].name)} · {farDistance(Math.hypot(...p.pos), lang)}</span></span>
            </button>
          )
        }) : (Object.keys(CLASSES) as ClassId[]).map((k) => {
          const c = CLASSES[k], p = deepPlace(c.example)!
          return (
            <button key={k} type="button" aria-current={at === c.example || undefined} onClick={() => visitDeep(c.example)} className="flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/8 aria-[current]:bg-electric/20">
              <span className="pt-1"><Dot color={css(PROFILES[c.example]!.temp[0])} /></span>
              <span className="min-w-0"><span className="block">{l(c.name)}</span><span className="block text-xs leading-relaxed text-mist">{l(c.text)}</span><span className="block text-xs text-cyan">{l(T.example)}: {l(p.name)}</span></span>
            </button>
          )
        })}
      </div>
    </>
  )
}
/** Tamaño del punto en la lista: crece con el logaritmo del radio. */
const dotSize = (r: number): number => Math.max(5, Math.min(22, 11 + 3.4 * Math.log10(r)))

const SELECTS: readonly { key: 'kind' | 'size' | 'temp' | 'star' | 'far' | 'from' | 'sort'; name: L; options: readonly (readonly [string | number, L])[] }[] = [
  { key: 'kind', name: ['Tipo', 'Type'], options: [['all', T.all], ...(['rocky', 'superearth', 'neptune', 'giant', 'hot', 'lava', 'frozen'] as WorldKind[]).map((k) => [k, WORLD[k]] as const), ...(['ocean', 'circumbinary', 'locked', 'rogue'] as WorldTag[]).map((k) => [k, TAGS[k]] as const)] },
  { key: 'size', name: ['Tamaño', 'Size'], options: [['all', T.all], ['small', ['Como la Tierra o menor', 'Earth-sized or smaller']], ['medium', ['De 1,25 a 6 Tierras', '1.25 to 6 Earths']], ['large', ['Más de 6 Tierras', 'Over 6 Earths']]] },
  { key: 'temp', name: ['Temperatura', 'Temperature'], options: [['all', T.all], ['cold', ['Helado, menos de −83 °C', 'Frozen, below −83 °C']], ['mild', ['Templado, de −83 a 47 °C', 'Mild, −83 to 47 °C']], ['hot', ['Caliente, hasta 727 °C', 'Hot, up to 727 °C']], ['extreme', ['Extremo, más de 727 °C', 'Extreme, above 727 °C']]] },
  { key: 'star', name: ['Estrella', 'Star'], options: [['all', T.all], ['red', ['Enana roja, menos de 4000 K', 'Red dwarf, below 4,000 K']], ['orange', ['Naranja, de 4000 a 5300 K', 'Orange, 4,000–5,300 K']], ['sun', ['Como el Sol, de 5300 a 6100 K', 'Sun-like, 5,300–6,100 K']], ['hot', ['Más caliente que el Sol', 'Hotter than the Sun']]] },
  { key: 'far', name: ['Distancia', 'Distance'], options: [[0, T.all], [20, ['Hasta 20 años luz', 'Within 20 light-years']], [50, ['Hasta 50 años luz', 'Within 50 light-years']], [150, ['Hasta 150 años luz', 'Within 150 light-years']], [1000, ['Hasta 1000 años luz', 'Within 1,000 light-years']]] },
  { key: 'from', name: ['Descubierto', 'Discovered'], options: [[0, ['Cualquier año', 'Any year']], [2024, ['Desde 2024', 'Since 2024']], [2020, ['Desde 2020', 'Since 2020']], [2010, ['Desde 2010', 'Since 2010']]] },
  { key: 'sort', name: ['Ordenar', 'Sort'], options: [['near', ['Los más cercanos', 'Nearest first']], ['size', ['Los más grandes', 'Largest first']], ['temp', ['Los más calientes', 'Hottest first']], ['year', ['Los más recientes', 'Newest first']]] },
]
export function ExoPanel() {
  const { l, lang } = useT(), { data, failed, retry } = useExo(), at = useApp((s) => s.deep)
  const [f, setF] = useState<ExoFilter>(NO_FILTER), [open, setOpen] = useState(false), [n, setN] = useState(40)
  const change = (x: Partial<ExoFilter>): void => { setF((o) => ({ ...o, ...x })); setN(40) }
  const active = SELECTS.filter((s) => f[s.key] !== NO_FILTER[s.key]).length + (f.habitable ? 1 : 0), pristine = !active && !f.text.trim()
  const list = useMemo(() => (data ? filterExo(data, f) : []), [data, f])
  const first = useMemo(() => (data ? [...EXO_FEATURED, 'PSO J318.5-22'].map((x) => data.byId.get(`exo-${exoSlug(x)}`)).filter((x): x is ExoPlanet => x !== undefined) : []), [data])
  const row = (p: ExoPlanet) => (
    <button key={p.id} type="button" aria-current={at === p.id || undefined} onClick={() => void visitExo(p.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 aria-[current]:bg-electric/20">
      <Dot color={lookOf(p).colors[1]} size={Math.max(6, Math.min(22, 8 * p.size ** 0.42))} />
      <span className="min-w-0 flex-1"><span className="block truncate">{p.name}</span><span className="block truncate text-xs text-mist">{l(p.tags.includes('rogue') ? TAGS.rogue : WORLD[p.kind])} · {num(+ly(p.pc).toPrecision(3), lang)} {lang === 'es' ? 'años luz' : 'light-years'}</span></span>
      {p.habitable && <span title={l(T.zone)} aria-label={l(T.zone)} role="img" className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />}
    </button>
  )
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{l(T.exo)}{data && <span className="tnum ml-2 text-xs font-normal text-mist">{num(data.planets.length, lang)}</span>}</h2>
      <p className="px-4 text-xs leading-relaxed text-mist">{l(T.exoIntro)}</p>
      {failed ? <div className="p-4"><p className="mb-2">{l(T.failed)}</p><button type="button" className="chip" onClick={retry}>{l(T.retry)}</button></div> : !data ? <p className="p-4 text-mist" role="status">{l(T.loading)}</p> : (
        <>
          <div className="flex gap-1.5 px-4 py-2.5">
            <label className="flex h-[2.125rem] min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-white/15 bg-void/50 px-2.5"><Search size={14} className="shrink-0 text-mist" /><input value={f.text} onChange={(e) => change({ text: e.target.value })} placeholder={l(T.find)} aria-label={l(T.find)} className="w-full min-w-0 bg-transparent text-[0.8125rem] outline-none" autoComplete="off" spellCheck={false} /></label>
            <button type="button" className="chip px-2.5" aria-expanded={open} aria-pressed={active > 0} onClick={() => setOpen(!open)}><SlidersHorizontal size={15} />{l(T.filters)}{active > 0 && ` · ${active}`}</button>
          </div>
          <div className="overflow-y-auto px-2 pb-3">
            {open && (
              <div className="mx-2 mb-2 space-y-1.5 rounded-xl bg-void/35 p-2.5 text-[0.8125rem]">
                {SELECTS.map((s) => (
                  <label key={s.key} className="flex items-center justify-between gap-3"><span className="shrink-0 text-mist">{l(s.name)}</span>
                    <select value={f[s.key]} onChange={(e) => change({ [s.key]: typeof NO_FILTER[s.key] === 'number' ? +e.target.value : e.target.value })} className="h-8 w-[66%] min-w-0 rounded-lg border border-white/15 bg-deep px-2 text-ellipsis">{s.options.map(([v, name]) => <option key={v} value={v}>{l(name)}</option>)}</select>
                  </label>
                ))}
                <label className="flex items-center gap-2 pt-1"><input type="checkbox" checked={f.habitable} onChange={(e) => change({ habitable: e.target.checked })} className="accent-cyan" />{l(T.only)}</label>
                {active > 0 && <button type="button" className="text-xs text-cyan hover:underline" onClick={() => change({ ...NO_FILTER, text: f.text })}>{l(T.reset)}</button>}
              </div>
            )}
            {pristine && !open ? <><h3 className="px-2 pb-1 text-xs text-mist">{l(T.start)}</h3>{first.map(row)}<h3 className="px-2 pt-3 pb-1 text-xs text-mist">{l(T.all)}</h3></> : <p className="tnum px-2 pb-1 text-xs text-mist" role="status">{list.length ? `${num(list.length, lang)} ${lang === 'es' ? (list.length === 1 ? 'planeta' : 'planetas') : list.length === 1 ? 'planet' : 'planets'}` : l(T.empty)}</p>}
            {list.slice(0, n).map(row)}
            {list.length > n && <button type="button" className="chip mx-2 mt-2" onClick={() => setN(n + 60)}>{l(T.more)}</button>}
          </div>
        </>
      )}
    </>
  )
}

/** Nombres dentro de un sistema: estrellas y planetas. Los coloca `Labels`. */
export function SystemMarks() {
  const { l } = useT(), id = useApp((s) => s.deep), s = id ? systemOf(id) : null
  if (!s || (!s.planets.length && !s.star.companions.length)) return null
  const item = (key: string, name: L, go: (() => void) | undefined, here: boolean) => <button key={key} type="button" tabIndex={-1} data-key={`sys:${key}`} className={`label minor region-mark system-mark ${here ? 'chosen' : ''}`} onClick={go}><i /><span className="tag">{l(name)}</span></button>
  return (
    <>
      {s.place.kind === 'star' && item('star', s.place.name, () => visitDeep(s.place.id), id === s.place.id)}
      {s.star.companions.map((c) => item(c.id, c.name, c.place ? () => visitDeep(c.place!) : undefined, false))}
      {s.place.kind === 'star' && s.planets.map((p) => item(p.id, [p.name, p.name], () => visitDeep(p.id), id === p.id))}
    </>
  )
}
