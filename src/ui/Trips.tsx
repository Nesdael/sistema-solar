import { motion } from 'framer-motion'
import { ArrowUpDown, FastForward, MapPin, Rocket, Search, X, Zap } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { PC_KM } from '@/astronomy/cosmos'
import { BODIES, findBody } from '@/data'
import { DEEP_PLACES } from '@/data/cosmos'
import { SPEED_KIND, SPEEDS, speedOf, type SpeedId } from '@/data/speeds'
import { SYNONYMS } from '@/data/synonyms'
import type { L } from '@/data/types'
import { cancelTravel, finishTrip, startTrip } from '@/engine/actions'
import { exoNow, filterExo, loadExo, NO_FILTER, type Exo } from '@/engine/exo'
import { find } from '@/engine/search'
import { EXPANDING_PC, planTrip, spotExists, spotName, transferOf, type Transfer } from '@/engine/trips'
import { useT } from '@/i18n'
import { useApp, type Lang } from '@/store/useApp'
import { BodyIcon } from './common'
import { km, num } from './format'
import { big, farDistance } from './Scales'

const T = {
  title: ['Viajes espaciales', 'Space travel'], intro: ['Elige de dónde sales, adónde vas y a qué velocidad.', 'Choose where you start, where you go and how fast.'],
  from: ['Origen', 'From'], to: ['Destino', 'To'], swap: ['Intercambiar', 'Swap'], find: ['Buscar un lugar', 'Search for a place'], none: ['Nada con ese nombre', 'Nothing by that name'],
  speed: ['Velocidad y tiempo', 'Speed and time'], dist: ['Distancia', 'Distance'], light: ['La luz tardaría', 'Light would take'], time: ['Tardarías', 'You would take'], board: ['A bordo pasarían', 'On board, it would be'], life: ['En 80 años recorrerías', 'In 80 years you would cover'],
  never: ['Nunca llegarías', 'You would never arrive'], grows: ['El universo se expande: el destino se aleja y a esta velocidad no lo alcanzarías.', 'The universe is expanding: the destination recedes and at this speed you would never catch it.'], grown: ['Se tiene en cuenta que el universo se expande durante el viaje.', 'It takes into account that the universe expands during the journey.'],
  go: ['Viajar', 'Travel'], jump: ['Salto instantáneo', 'Instant jump'], show: ['El vuelo que verás es una animación: dura unos segundos y no respeta las velocidades.', 'The flight you will see is an animation: it lasts a few seconds and does not keep to these speeds.'],
  path: ['Trayectoria', 'Path'], straight: ['En línea recta', 'Straight line'], real: ['Cómo iría una nave de verdad', 'How a real spacecraft would go'], transfer: ['Media elipse alrededor del Sol, casi sin gastar combustible por el camino.', 'Half an ellipse around the Sun, using almost no fuel along the way.'], transferMoon: ['Media elipse entre una órbita baja y la luna.', 'Half an ellipse between a low orbit and the moon.'],
  takes: ['Duración', 'Duration'], next: ['Próxima ocasión de salir', 'Next chance to leave'], approx: ['Con órbitas circulares y en un mismo plano: es una aproximación.', 'With circular orbits in the same plane: an approximation.'],
  left: ['Faltan', 'Left'], spent: ['Tiempo de viaje', 'Travel time'], cancel: ['Cancelar', 'Cancel'], skip: ['Llegar ya', 'Arrive now'], arrived: ['Has llegado', 'You have arrived'], plan: ['Planificar un viaje', 'Plan a journey'], same: ['Elige dos lugares distintos.', 'Choose two different places.'], close: ['Cerrar', 'Close'],
} as const satisfies Record<string, L>

/** Duraciones, de segundos a billones de años. */
export function span(s: number, lang: Lang): string {
  const es = lang === 'es', n = (v: number): string => num(+v.toPrecision(3), lang), y = s / 31557600
  if (s < 1) return es ? 'menos de 1 segundo' : 'less than 1 second'
  if (s < 90) return `${n(s)} ${es ? 'segundos' : 'seconds'}`
  if (s < 5400) return `${n(s / 60)} ${es ? 'minutos' : 'minutes'}`
  if (s < 172800) return `${n(s / 3600)} ${es ? 'horas' : 'hours'}`
  if (y < 2) return `${n(s / 86400)} ${es ? 'días' : 'days'}`
  if (y >= 1e12) return `${n(y / 1e12)} ${es ? 'billones de años' : 'trillion years'}`
  return `${big(+y.toPrecision(3), lang)}${es && y >= 1e6 ? ' de' : ''} ${es ? 'años' : 'years'}`
}
const far = (d: number, lang: Lang): string => (d < 1.5e9 ? km(d, lang) : farDistance(d / PC_KM, lang))
function SpotIcon({ id, size = 24 }: { id: string; size?: number }) {
  return findBody(id) ? <BodyIcon id={id} size={size} /> : <span className="grid shrink-0 place-items-center text-cyan" style={{ width: size, height: size }}><MapPin size={size * 0.68} strokeWidth={1.6} /></span>
}

const ENTRIES = [...BODIES.map((b) => ({ item: b.id, names: b.name as readonly string[], also: SYNONYMS[b.id] ?? [] })), ...DEEP_PLACES.map((p) => ({ item: p.id, names: p.name as readonly string[], also: p.also }))]
const OFTEN = ['earth', 'moon', 'mars', 'jupiter', 'star-rigil-kentaurus', 'neb-orion', 'centre', 'gal-andromeda']

/** Campo para elegir un extremo del viaje. */
function Spot({ label, id, onPick }: { label: L; id: string; onPick: (id: string) => void }) {
  const { l } = useT(), [open, setOpen] = useState(false), [q, setQ] = useState(''), [exo, setExo] = useState<Exo | null>(exoNow)
  useEffect(() => { if (open && !exo) loadExo().then(setExo).catch(() => undefined) }, [open, exo])
  const hits = useMemo(() => (q.trim() ? [...find(q, ENTRIES, 8).map((r) => r.item), ...(exo && q.trim().length > 2 ? filterExo(exo, { ...NO_FILTER, text: q }).slice(0, 4).map((p) => p.id) : [])] : OFTEN).filter(spotExists), [q, exo])
  const pick = (x: string): void => { onPick(x); setOpen(false); setQ('') }
  return (
    <div>
      <button type="button" aria-expanded={open} aria-label={`${l(label)}: ${l(spotName(id))}`} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-white/12 px-3 py-1.5 text-left transition-colors hover:border-cyan/45">
        <SpotIcon id={id} /><span className="min-w-0 flex-1"><span className="block text-xs text-mist">{l(label)}</span><span className="block truncate">{l(spotName(id))}</span></span><Search size={14} className="shrink-0 text-mist" />
      </button>
      {open && (
        <div className="mt-1 rounded-xl border border-white/12 bg-void/60 p-1" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false) } }}>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) pick(hits[0]) }} placeholder={l(T.find)} aria-label={l(T.find)} className="w-full bg-transparent px-2 py-1.5 outline-none placeholder:text-mist" />
          <ul className="max-h-44 overflow-y-auto">
            {hits.map((x) => <li key={x}><button type="button" onClick={() => pick(x)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-white/8"><SpotIcon id={x} size={20} /><span className="truncate">{l(spotName(x))}</span></button></li>)}
            {!hits.length && <li className="px-2 py-1.5 text-xs text-mist">{l(T.none)}</li>}
          </ul>
        </div>
      )}
    </div>
  )
}

/** Las dos órbitas y la media elipse que las une. */
function TransferMap({ t, names }: { t: Transfer; names: [string, string] }) {
  const { l } = useT(), k = 42 / Math.max(t.from, t.to), low = t.around === 'planet', r1 = Math.max(low ? 5 : 2, t.from * k), r2 = Math.max(low ? 5 : 2, t.to * k), a = (r1 + r2) / 2, b = Math.sqrt(r1 * r2)
  return (
    <svg viewBox="-60 -47 120 94" role="img" aria-label={`${l(T.path)}: ${names[0]} → ${names[1]}`} className="mt-2 block max-h-44 w-full rounded-xl bg-void/60">
      <circle r={r1} fill="none" stroke="#64748b" strokeWidth={0.4} /><circle r={r2} fill="none" stroke="#64748b" strokeWidth={0.4} />
      <circle r={low ? 3 : 1.8} fill={low ? '#3b82f6' : '#ffd98a'} />
      <path d={`M${r1} 0A${a} ${b} 0 0 0 ${-r2} 0`} fill="none" stroke="#22d3ee" strokeWidth={1} strokeDasharray="2.4 1.4" />
      <circle cx={r1} r={1.7} fill="#f8fafc" /><circle cx={-r2} r={1.7} fill="#22d3ee" />
      <text x={r1 + 2.6} y={5.4} fontSize={4.4} textAnchor={r1 > 30 ? 'end' : 'start'} fill="#cbd5e1">{names[0]}</text><text x={-r2 + (r2 > 30 ? 2.6 : -2.6)} y={5.4} fontSize={4.4} textAnchor={r2 > 30 ? 'start' : 'end'} fill="#a5f0fc">{names[1]}</text>
    </svg>
  )
}

/** Cajón para preparar un viaje. */
export function TripPanel() {
  const { l, lang } = useT(), { from, to } = useApp((s) => s.tripPlan), speed = useApp((s) => s.tripSpeed), day = useApp((s) => Math.floor(s.jd))
  const set = (p: { from?: string; to?: string }): void => useApp.setState((s) => ({ tripPlan: { ...s.tripPlan, ...p } }))
  // Los mundos se mueven: basta con rehacer las cuentas una vez al día.
  const ready = from !== to && spotExists(from) && spotExists(to)
  const plans = useMemo(() => (ready ? SPEEDS.map((s) => planTrip(from, to, s.id)) : []), [from, to, ready, day])
  const route = useMemo(() => (ready ? transferOf(from, to) : null), [from, to, ready, day])
  const plan = plans.find((p) => p.speed === speed), kind = SPEED_KIND[speedOf(speed).kind], name = (id: string): string => l(spotName(id))
  const life = plan ? (speedOf(speed).kms * 80 * 31557600) / plan.km : 0
  const rows: [L, string][] = plan ? [[T.dist, far(plan.km, lang)], ...(speed === 'light' ? [] : [[T.light, plan.light === null ? l(T.never) : span(plan.light, lang)] as [L, string]]), [T.time, plan.seconds === null ? l(T.never) : span(plan.seconds, lang)],
    ...(plan.seconds !== null && plan.ship !== null && plan.seconds / plan.ship > 1.004 ? [[T.board, span(plan.ship, lang)] as [L, string]] : []),
    ...(life < 1 ? [[T.life, `${life < 1e-6 ? (lang === 'es' ? 'menos de 0,0001' : 'less than 0.0001') : num(life * 100, lang)} %`] as [L, string]] : [])] : []
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{l(T.title)}</h2>
      <p className="px-4 pb-2.5 text-xs leading-relaxed text-mist">{l(T.intro)}</p>
      <div className="overflow-y-auto px-4 pb-4 text-[0.8125rem]">
        <Spot label={T.from} id={from} onPick={(id) => set({ from: id })} />
        <div className="flex justify-center"><button type="button" className="icon-btn" aria-label={l(T.swap)} title={l(T.swap)} onClick={() => set({ from: to, to: from })}><ArrowUpDown size={15} /></button></div>
        <Spot label={T.to} id={to} onPick={(id) => set({ to: id })} />
        {!plan ? <p className="mt-3 text-mist">{l(T.same)}</p> : (
          <>
            <dl className="mt-3">{rows.map(([a, b]) => <div key={a[0]} className="flex justify-between gap-4 py-0.5"><dt className="shrink-0 text-mist">{l(a)}</dt><dd className="tnum text-right">{b}</dd></div>)}</dl>
            {plan.km > EXPANDING_PC * PC_KM && <p className="mt-1 text-xs leading-relaxed text-[#fcd9a0]">{l(plan.seconds === null ? T.grows : T.grown)}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="chip chip-primary" onClick={() => startTrip(from, to, speed)}><Rocket size={15} />{l(T.go)}</button>
              <button type="button" className="chip" onClick={() => startTrip(from, to, speed, true)}><Zap size={15} />{l(T.jump)}</button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-mist">{l(T.show)}</p>
            <h3 id="speeds" className="mt-4 mb-1 font-medium">{l(T.speed)}</h3>
            <ul aria-labelledby="speeds" className="-mx-2">
              {SPEEDS.map((s, i) => {
                const p = plans[i]!
                return <li key={s.id}><button type="button" aria-pressed={s.id === speed} onClick={() => useApp.setState({ tripSpeed: s.id as SpeedId })} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 aria-pressed:bg-electric/20"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: SPEED_KIND[s.kind].color }} /><span className="min-w-0 flex-1">{l(s.name)}</span><span className="tnum max-w-[46%] text-right text-xs text-mist">{p.seconds === null ? l(['nunca', 'never']) : span(p.seconds, lang)}</span></button></li>
              })}
            </ul>
            <p className="mt-2 text-xs leading-relaxed text-mist"><span className="font-medium" style={{ color: kind.color }}>{l(kind.name)}. </span>{l(kind.note)}</p>
            <h3 className="mt-4 font-medium">{l(route ? T.real : T.path)}</h3>
            {route ? (
              <>
                <TransferMap t={route} names={[name(from), name(to)]} />
                <dl className="mt-1.5"><div className="flex justify-between gap-4 py-0.5"><dt className="text-mist">{l(T.takes)}</dt><dd className="tnum">≈ {span(route.days * 86400, lang)}</dd></div>{route.wait !== undefined && <div className="flex justify-between gap-4 py-0.5"><dt className="text-mist">{l(T.next)}</dt><dd className="tnum text-right">≈ {l(['dentro de', 'in'])} {span(route.wait * 86400, lang)}</dd></div>}</dl>
                <p className="mt-1.5 text-xs leading-relaxed text-mist">{l(route.around === 'sun' ? T.transfer : T.transferMoon)} {l(T.approx)}</p>
              </>
            ) : (
              <div className="mt-2 flex items-center gap-2 text-xs"><SpotIcon id={from} size={20} /><span className="relative h-px flex-1 bg-linear-to-r from-snow/70 to-cyan">{life < 1 && life > 0.01 && <span aria-hidden className="absolute -top-1 h-2 w-0.5 bg-[#ffd98a]" style={{ left: `${life * 100}%` }} />}</span><SpotIcon id={to} size={20} /><span className="text-mist">{l(T.straight)}</span></div>
            )}
          </>
        )}
      </div>
    </>
  )
}

/** Abre el cajón de viajes hacia un lugar. */
export function openTrip(to: string): void {
  useApp.setState((s) => ({ tripPlan: to === s.tripPlan.from ? { from: to, to: to === 'earth' ? 'mars' : 'earth' } : { ...s.tripPlan, to }, drawer: 'trips', menuOpen: true, ...(innerWidth < 900 ? { panelOpen: false } : {}) }))
}
export function PlanButton({ to }: { to: string }) {
  const { l } = useT()
  return <button type="button" className="chip" onClick={() => openTrip(to)}><Rocket size={14} />{l(T.plan)}</button>
}

/** Mientras se viaja. */
export function TravelHud() {
  const { l, lang } = useT(), tr = useApp((s) => s.travel)
  if (!tr) return null
  const p = tr.progress, speed = speedOf(tr.speed), kind = SPEED_KIND[speed.kind]
  return (
    <motion.section aria-label={l(T.title)} className="pointer-events-auto absolute inset-x-0 bottom-[4dvh] mx-auto w-[min(560px,calc(100vw-24px))] bg-[radial-gradient(closest-side,rgb(3_7_18/.85),rgb(3_7_18/.62)_60%,transparent)] px-8 py-6 text-center max-sm:px-5" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <p className="text-mist">{l(T.to)}</p>
      <h2 className="font-display text-4xl font-medium text-balance max-sm:text-2xl short:text-2xl">{l(spotName(tr.to))}</h2>
      <div className="mt-4 flex items-center gap-3">
        <SpotIcon id={tr.from} size={26} />
        <div className="relative h-0.5 flex-1 rounded bg-white/20" role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={l(T.path)}>
          <div className="h-full rounded bg-cyan" style={{ width: `${p * 100}%` }} /><span className="absolute top-1/2 h-2.5 w-2.5 -translate-1/2 rounded-full bg-snow shadow-[0_0_14px_3px_#22d3ee]" style={{ left: `${p * 100}%` }} />
        </div>
        <SpotIcon id={tr.to} size={26} />
      </div>
      <dl className="tnum mt-3 grid grid-cols-2 gap-x-6 text-[0.8125rem]">
        <div><dt className="text-xs text-mist">{l(T.left)}</dt><dd>{far(tr.km * (1 - p), lang)}</dd></div>
        <div><dt className="text-xs text-mist">{l(T.spent)}</dt><dd>{tr.seconds === null ? l(T.never) : span(tr.seconds * p, lang)}</dd></div>
      </dl>
      <p className="mt-2 text-xs text-mist"><span style={{ color: kind.color }}>{l(kind.name)}</span> · {l(speed.name)}</p>
      <div className="mt-3 flex justify-center gap-2"><button type="button" className="chip glass" onClick={cancelTravel}><X size={15} />{l(T.cancel)}</button><button type="button" className="chip glass" onClick={finishTrip}><FastForward size={15} />{l(T.skip)}</button></div>
    </motion.section>
  )
}

/** Rótulo de llegada: se retira solo. */
export function ArrivalCard() {
  const { l, lang } = useT(), a = useApp((s) => s.arrival)
  useEffect(() => {
    if (!a) return
    const id = setTimeout(() => useApp.setState({ arrival: null }), 8000)
    return () => clearTimeout(id)
  }, [a])
  if (!a) return null
  return (
    <motion.div role="status" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="pointer-events-none absolute inset-x-0 top-[24dvh] mx-auto w-[min(420px,calc(100vw-120px))] bg-[radial-gradient(closest-side,rgb(3_7_18/.94),rgb(3_7_18/.78)_55%,transparent)] px-6 py-9 text-center [text-shadow:0_1px_8px_#000]">
      <p className="text-xs text-cyan">{l(T.arrived)}</p>
      <p className="font-display text-3xl font-medium text-balance max-sm:text-xl">{l(spotName(a.to))}</p>
      <p className="tnum mt-1 text-[0.8125rem]">{far(a.km, lang)}</p>
      <p className="tnum text-xs text-mist">{l(speedOf(a.speed).name)}: {a.seconds === null ? l(T.never).toLowerCase() : span(a.seconds, lang)}</p>
    </motion.div>
  )
}
