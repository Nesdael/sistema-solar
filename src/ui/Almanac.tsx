/** Calendario de sucesos del cielo: qué ocurre cada año, cómo se ve desde un lugar y cómo verlo en la simulación. */
import { ChevronLeft, ChevronRight, LocateFixed, MapPin, Rocket, Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { fromHere, KINDS, skyNear, skyYear, type Local, type SkyEvent, type SkyKind } from '@/astronomy/almanac'
import { magnitude, perihelionJd } from '@/astronomy/comets'
import { dateFromJd, jdFromMs, nowJd } from '@/astronomy/time'
import APPROACHES from '@/data/approaches.json'
import { COMETS } from '@/data/comets'
import { HISTORIC, SHOWERS } from '@/data/showers'
import { KIND_LABEL, skyName, skyText } from '@/data/skyText'
import type { L } from '@/data/types'
import { watchSky } from '@/engine/actions'
import { loadAtlas, norm, parseCoords, searchPlaces, type Atlas } from '@/engine/geo'
import { locate, setSpot, useSpot } from '@/engine/spot'
import { useT } from '@/i18n'
import { IconButton } from './common'

const MIN = 1600, MAX = 2400
const DOT: Record<SkyKind, string> = { solar: '#ffb84d', lunar: '#e07a5f', transit: '#f8d57e', conjunction: '#8b5cf6', opposition: '#3b82f6', elongation: '#f0abfc', meteors: '#22d3ee', comet: '#a5f3fc', asteroid: '#a8a29e', season: '#6ee7a0', phase: '#e2e8f0', gathering: '#818cf8' }
const TIMES: Record<Local['times'][number]['name'], L> = { start: ['Empieza', 'Starts'], totalStart: ['Empieza la fase central', 'Central phase starts'], peak: ['Máximo', 'Maximum'], totalEnd: ['Acaba la fase central', 'Central phase ends'], end: ['Acaba', 'Ends'], rise: ['Sale', 'Rises'], set: ['Se pone', 'Sets'], best: ['Mejor momento', 'Best time'] }

function yearOf(y: number): SkyEvent[] {
  const list = skyYear(y, SHOWERS), mid = jdFromMs(Date.UTC(y, 6, 1))
  for (const c of COMETS) { const jd = perihelionJd(c.id, mid); if (dateFromJd(jd).getUTCFullYear() === y) list.push({ kind: 'comet', jd, who: [c.id], mag: magnitude(c.id, jd) }) }
  for (const a of APPROACHES.list) if (dateFromJd(a.jd).getUTCFullYear() === y) list.push({ kind: 'asteroid', jd: a.jd, who: [/^99942 /.test(a.name) ? 'apophis' : '', a.name], angle: a.km })
  return list.sort((x, z) => x.jd - z.jd)
}
type Item = { e: SkyEvent; name: L; text: L; key: string }
const itemOf = (e: SkyEvent): Item => ({ e, name: skyName(e), text: skyText(e), key: `${e.kind}${e.jd}${e.who.join()}` })
const historic = (): Item[] => HISTORIC.flatMap((h) => {
  const near = jdFromMs(Date.parse(`${h.near}T12:00Z`)), e: SkyEvent | undefined = h.kind === 'comet' ? { kind: 'comet', jd: near, who: ['halley'], mag: 2 } : skyNear(h.kind, near)
  return e ? [{ e, name: h.name, text: h.text, key: h.near }] : []
})

export default function AlmanacPanel() {
  const { l, lang } = useT(), now = nowJd(), here = new Date().getUTCFullYear()
  const [year, setYear] = useState(() => (skyYear(here, SHOWERS).some((e) => e.jd > now && e.kind !== 'phase') ? here : here + 1)), [pick, setPick] = useState(false), [past, setPast] = useState(false), [query, setQuery] = useState(''), [off, setOff] = useState<ReadonlySet<SkyKind>>(new Set(['phase'])), [open, setOpen] = useState('')
  const list = useMemo(() => (past ? historic() : yearOf(year).map(itemOf)), [past, year]), q = norm(query.trim())
  const shown = list.filter((x) => (q ? norm(`${x.name[0]} ${x.name[1]} ${x.text[0]} ${l(KIND_LABEL[x.e.kind])}`).includes(q) : past || !off.has(x.e.kind)))
  const next = !past && year >= here && year <= here + 1 ? shown.find((x) => x.e.jd > now) : undefined, soon = useRef<HTMLLIElement>(null), ul = useRef<HTMLUListElement>(null), locale = lang === 'es' ? 'es' : 'en-GB'
  // Al abrir, la lista empieza en lo próximo.
  useEffect(() => { if (!q) soon.current?.scrollIntoView({ block: 'start' }) }, [year, past]) // eslint-disable-line react-hooks/exhaustive-deps
  const day = (jd: number): string => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', ...(past ? { year: 'numeric' } : {}) }).format(dateFromJd(jd)), month = (jd: number): string => new Intl.DateTimeFormat(locale, { month: 'long' }).format(dateFromJd(jd))
  const go = (y: number): void => { if (Number.isFinite(y)) { setYear(Math.max(MIN, Math.min(MAX, Math.round(y)))); setOpen('') } }
  let last = ''
  return (
    <div className="flex min-h-0 flex-1 flex-col [@media(max-height:560px)]:block [@media(max-height:560px)]:overflow-y-auto">
      <h2 className="px-4 pt-4 pb-2 font-display text-base font-medium">{l(['Calendario del cielo', 'Sky calendar'])}</h2>
      <div className="space-y-2.5 px-4 pb-3 text-[0.8125rem]">
        <div className="flex flex-wrap items-center gap-1">
          <IconButton icon={ChevronLeft} label={l(['Año anterior', 'Previous year'])} disabled={past || year <= MIN} onClick={() => go(year - 1)} />
          <input type="number" aria-label={l(['Año', 'Year'])} min={MIN} max={MAX} disabled={past} value={year} onChange={(e) => { const y = +e.target.value; if (y >= MIN && y <= MAX) go(y) }} className="tnum h-9 w-16 rounded-lg border border-white/15 bg-black/25 text-center disabled:opacity-40" />
          <IconButton icon={ChevronRight} label={l(['Año siguiente', 'Next year'])} disabled={past || year >= MAX} onClick={() => go(year + 1)} />
                    <IconButton icon={SlidersHorizontal} label={l(['Elegir qué se muestra', 'Choose what is shown'])} disabled={past} aria-expanded={pick} onClick={() => { setPick(!pick); ul.current?.scrollTo({ top: 0 }) }} />
          <button type="button" className="chip ml-auto" aria-pressed={past} onClick={() => { setPast(!past); setOpen('') }}>{l(['Históricos', 'Historic'])}</button>
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/25 px-2.5"><Search size={14} className="shrink-0 text-mist" /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={l(['Buscar: eclipse, Marte, Perseidas…', 'Search: eclipse, Mars, Perseids…'])} aria-label={l(['Buscar sucesos', 'Search events'])} className="h-9 min-w-0 flex-1 bg-transparent" /></label>
        <SpotPicker />
      </div>
      <ul ref={ul} className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {pick && !past && !q && <li className="px-2 pb-1"><div role="group" aria-label={l(['Qué se muestra', 'What is shown'])} className="flex flex-wrap gap-1.5">{KINDS.map((k) => <button key={k} type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={!off.has(k)} onClick={() => setOff((o) => { const n = new Set(o); if (!n.delete(k)) n.add(k); return n })}><span className="size-2 rounded-full" style={{ background: DOT[k] }} />{l(KIND_LABEL[k])}</button>)}</div></li>}
        {!shown.length && <li className="px-2 py-3 text-mist">{l(['No hay sucesos así este año.', 'No such events this year.'])}</li>}
        {shown.map((x) => {
          const m = past ? '' : month(x.e.jd), head = m !== last; last = m
          return (
            <li key={x.key} ref={x === next ? soon : undefined} className="scroll-mt-1">
              {head && m && <h3 className="px-2 pt-2.5 pb-1 text-xs text-mist first-letter:uppercase">{m}</h3>}
              <button type="button" aria-expanded={open === x.key} onClick={() => setOpen(open === x.key ? '' : x.key)} className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-white/8 ${x.e.jd < now && !past ? 'text-snow/60' : ''}`}>
                <span className="size-2 shrink-0 rounded-full" style={{ background: DOT[x.e.kind] }} /><span className="min-w-0 flex-1 leading-snug">{l(x.name)}{x === next && <span className="block text-xs text-cyan">{until(x.e.jd - now, l)}</span>}</span><span className="tnum shrink-0 text-xs text-mist">{day(x.e.jd)}</span>
              </button>
              {open === x.key && <Detail x={x} locale={locale} />}
            </li>
          )
        })}
        <li className="px-2 pt-4 pb-1 text-xs leading-relaxed text-mist">{l([`Posiciones de Astronomy Engine, con menos de un minuto de arco de error. Lluvias: Organización Internacional de Meteoros, calendario de 2027. Asteroides: NASA, a menos de cinco distancias lunares, de ${APPROACHES.from} a ${APPROACHES.to}, datos del ${APPROACHES.updated}. Los cometas son los de la aplicación.`, `Positions from Astronomy Engine, within one arcminute. Showers: International Meteor Organization, 2027 calendar. Asteroids: NASA, within five lunar distances, from ${APPROACHES.from} to ${APPROACHES.to}, data from ${APPROACHES.updated}. The comets are those in the app.`])}</li>
      </ul>
    </div>
  )
}
const until = (d: number, l: (x: L) => string): string => (d < 1 ? l(['En menos de un día', 'In less than a day']) : d < 2 ? l(['Mañana', 'Tomorrow']) : l([`Dentro de ${Math.floor(d)} días`, `In ${Math.floor(d)} days`]))

function Detail({ x, locale }: { x: Item; locale: string }) {
  const { l, lang } = useT(), spot = useSpot((s) => s.spot), { e } = x
  const local = useMemo(() => (spot ? fromHere(e, spot, SHOWERS) : null), [e, spot])
  const hour = (jd: number): string => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(dateFromJd(jd)), pct = (v: number): string => `${Math.round(v * 100)} %`
  const sun = e.kind === 'solar' || e.kind === 'transit', matters = !['season', 'phase', 'comet', 'asteroid', 'gathering'].includes(e.kind)
  return (
    <div className="mx-2 mb-2 rounded-xl bg-white/5 px-3 py-2.5 text-[0.8125rem] leading-relaxed">
      <p>{l(x.text)}</p>
      <p className="tnum mt-1.5 text-mist">{hour(e.jd)} · {dateFromJd(e.jd).toISOString().slice(-13, -8)} UTC</p>
      {matters && (spot && local ? (
        <div className="mt-2.5 border-t border-white/10 pt-2">
          <p className="font-medium">{l(spot.name)}: {local.visible ? l(local.type === 'total' && sun ? ['se ve total', 'visible as total'] : local.type === 'annular' ? ['se ve anular', 'visible as annular'] : local.type === 'partial' ? ['se ve parcial', 'visible as partial'] : ['se puede ver', 'visible']) : l(['no se ve desde aquí', 'not visible from here'])}</p>
          {local.visible && <dl className="mt-1">{local.times.map((t) => <div key={t.name} className="flex justify-between gap-3"><dt className="text-mist">{l(TIMES[t.name])}</dt><dd className="tnum text-right">{hour(t.jd)} · {t.alt < 0 ? l(['bajo el horizonte', 'below the horizon']) : `${Math.round(t.alt)}°`}</dd></div>)}
            {local.cover !== undefined && <div className="flex justify-between gap-3"><dt className="text-mist">{l(['Sol tapado', 'Sun covered'])}</dt><dd className="tnum">{pct(local.cover)}</dd></div>}
            {local.rate !== undefined && <div className="flex justify-between gap-3"><dt className="text-mist">{l(['Meteoros por hora, con cielo oscuro', 'Meteors per hour, dark sky'])}</dt><dd className="tnum">{Math.max(1, Math.round(local.rate))}</dd></div>}</dl>}
          <p className="mt-1 text-xs text-mist">{l(['Los grados son la altura sobre el horizonte. Horas de tu dispositivo.', 'Degrees are height above the horizon. Times from your device.'])}</p>
        </div>
      ) : <p className="mt-2 text-xs text-mist">{l(['Elige un lugar arriba para saber si se ve desde allí.', 'Choose a place above to know if it is visible from there.'])}</p>)}
      {sun && <p className="mt-2 text-xs text-[#ffd79a]">{l(['No mires nunca al Sol sin un filtro homologado.', 'Never look at the Sun without a certified filter.'])}</p>}
      {(e.kind !== 'asteroid' || e.who[0]) && <button type="button" className="chip mt-2.5" onClick={() => watchSky(e.kind, e.jd, e.who[0] ?? '', e.spot)}><Rocket size={14} />{lang === 'es' ? 'Ver desde el espacio' : 'Watch from space'}</button>}
    </div>
  )
}

/** Elige el lugar desde el que se mira: por nombre, por coordenadas o con la ubicación del dispositivo. */
export function SpotPicker() {
  const { l } = useT(), spot = useSpot((s) => s.spot), [text, setText] = useState<string | null>(null), [atlas, setAtlas] = useState<Atlas | null>(null), [bad, setBad] = useState(false)
  useEffect(() => { if (text !== null && !atlas) void loadAtlas().then(setAtlas).catch(() => setBad(true)) }, [text, atlas])
  const at = text ? parseCoords(text) : null, found = text && atlas && !at ? searchPlaces(atlas, text, 5).filter((p) => p.kind === 'city' || p.kind === 'country') : []
  const pick = (name: L, lat: number, lon: number): void => { setSpot({ name, lat, lon }); setText(null) }
  if (text === null) return <div className="flex items-center gap-2"><MapPin size={14} className="shrink-0 text-cyan" /><span className="min-w-0 flex-1 truncate">{spot ? l(spot.name) : l(['Sin lugar elegido', 'No place chosen'])}</span><button type="button" className="chip h-8" onClick={() => setText('')}>{l(spot ? ['Cambiar', 'Change'] : ['Elegir lugar', 'Choose place'])}</button></div>
  return (
    <div>
      <div className="flex gap-1.5"><input autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setText(null) } else if (e.key === 'Enter') { const p = found[0]; if (at) pick([text, text], at.lat, at.lon); else if (p) pick(p.name, p.lat, p.lon) } }} placeholder={l(['Ciudad o coordenadas', 'City or coordinates'])} aria-label={l(['Lugar', 'Place'])} className="h-9 min-w-0 flex-1 rounded-lg border border-white/15 bg-black/25 px-2.5" /><IconButton icon={LocateFixed} label={l(['Usar mi ubicación', 'Use my location'])} onClick={() => void locate().then(() => setText(null)).catch(() => setBad(true))} /></div>
      {bad && <p role="alert" className="mt-1 text-xs text-[#fca5a5]">{l(['No se ha podido obtener. Escribe una ciudad.', 'Could not get it. Type a city.'])}</p>}
      <ul className="mt-1">{at && <li><button type="button" className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-white/8" onClick={() => pick([text, text], at.lat, at.lon)}>{text}</button></li>}{found.map((p) => <li key={p.id}><button type="button" className="w-full truncate rounded-lg px-2 py-1.5 text-left hover:bg-white/8" onClick={() => pick(p.name, p.lat, p.lon)}>{l(p.name)}{p.country && <span className="text-mist"> · {l(p.country)}</span>}</button></li>)}</ul>
    </div>
  )
}
