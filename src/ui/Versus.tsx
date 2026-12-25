/** Comparador del universo: planetas, lunas, estrellas, agujeros negros y galaxias a la misma escala. */
import { ArrowLeft, Check, Plus, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { fits, LOOSE } from '@/astronomy/personal'
import { SPEEDS } from '@/data/speeds'
import { QUESTS, THING_GROUPS, THINGS, type Thing, type ThingGroup } from '@/data/versus'
import { loadExo } from '@/engine/exo'
import { isLite } from '@/engine/quality'
import { norm } from '@/engine/geo'
import { ask, chosen, exoThings, fillPair, focusOn, MAX_THINGS, thingOf, toggleThing, useVersus, VALUE, type Metric } from '@/engine/versus'
import { useT } from '@/i18n'
import { long, touch, VersusView } from '@/scene/versus'
import { useApp, type Lang } from '@/store/useApp'
import { Bar, BodyIcon, IconButton, useMedia } from './common'
import { anyTime, num, sci } from './format'
import { Row } from './labParts'

const leave = (): void => useApp.setState({ versus: false })
const METRICS: readonly { id: Metric; name: readonly [string, string] }[] = [
  { id: 'size', name: ['Tamaño', 'Size'] }, { id: 'volume', name: ['Volumen', 'Volume'] }, { id: 'mass', name: ['Masa', 'Mass'] }, { id: 'gravity', name: ['Gravedad', 'Gravity'] }, { id: 'density', name: ['Densidad', 'Density'] },
  { id: 'temp', name: ['Temperatura', 'Temperature'] }, { id: 'lum', name: ['Luminosidad', 'Luminosity'] }, { id: 'speed', name: ['Velocidad', 'Speed'] }, { id: 'escape', name: ['Velocidad de escape', 'Escape velocity'] }, { id: 'dist', name: ['Distancia al Sol', 'Distance to the Sun'] },
]
const NOTES: Partial<Record<Metric, readonly [string, string]>> = {
  gravity: ['En la superficie. En un agujero negro, la que se calcula en su horizonte.', 'At the surface. For a black hole, the one worked out at its horizon.'], speed: ['La de su órbita. En una galaxia, la de giro de sus estrellas.', 'That of its orbit. For a galaxy, how fast its stars go around.'],
  temp: ['Media de la superficie. En una estrella, la de la capa que se ve.', 'Surface average. For a star, that of the layer we see.'], escape: ['La que hay que alcanzar para no volver a caer.', 'The speed needed to never fall back.'], lum: ['Luz total que emite, comparada con la del Sol. Solo las estrellas brillan por sí mismas.', 'Total light given off, compared with the Sun. Only stars shine on their own.'],
}
/** Un número con las cifras justas; en potencias de diez si es enorme o minúsculo. */
const tidy = (v: number, lang: Lang): string => (v !== 0 && (v >= 1e7 || v < 1e-3) ? sci(v, lang) : num(+v.toPrecision(3), lang))
function write(m: Metric, v: number, t: Thing, lang: Lang): string {
  switch (m) {
    case 'size': case 'dist': return long(v, lang)
    case 'mass': return `${tidy(v, lang)} kg`
    case 'volume': return `${tidy(v, lang)} km³`
    case 'gravity': return `${tidy(v, lang)} m/s²`
    case 'density': return `${tidy(v, lang)} kg/m³`
    case 'temp': { if (v < 0.001) return `${sci(v, lang)} K`; const c = (k: number): string => num(Math.round(k - 273.15), lang); return v > 5000 ? `${tidy(v, lang)} K` : t.range ? `${c(t.range[0])} / ${c(t.range[1])} °C` : `${c(v)} °C` }
    case 'lum': return `${tidy(v, lang)} ${lang === 'es' ? (v === 1 ? 'Sol' : 'soles') : v === 1 ? 'Sun' : 'suns'}`
    default: return `${tidy(v, lang)} km/s`
  }
}
/** Cuántas veces, en palabras. */
function times(x: number, lang: Lang): string {
  const n = +x.toPrecision(x < 10 ? 2 : 3), es = lang === 'es'
  if (n >= 1e15) return sci(n, lang)
  if (n >= 1e12) return `${num(n / 1e12, lang)} ${es ? (n < 2e12 ? 'billón' : 'billones') : 'trillion'}`
  if (n >= 1e9) return es ? `${num(n / 1e6, lang)} millones` : `${num(n / 1e9, lang)} billion`
  if (n >= 1e6) return `${num(n / 1e6, lang)} ${es ? (n === 1e6 ? 'millón' : 'millones') : 'million'}`
  return num(n, lang)
}
const Dot = ({ t, size = 22 }: { t: Thing; size?: number }): React.ReactNode => t.shape === 'map' || t.id === 'sun' ? <BodyIcon id={t.id} size={size} /> : (
  <span aria-hidden className="grid shrink-0 place-items-center" style={{ width: size, height: size }}><span className="rounded-full" style={{ width: size * 0.72, height: size * 0.72, background: t.shape === 'hole' ? '#000' : t.group === 'galaxy' ? `radial-gradient(ellipse at center,#fff3dc,${t.color} 22%,#5b7bd0 55%,transparent 72%)` : `radial-gradient(circle at 34% 30%,#ffffffb0,${t.color} 42%,${t.group === 'star' ? t.color : '#05070f'} 115%)`, boxShadow: t.shape === 'hole' ? '0 0 0 1.5px #ffb066' : t.group === 'star' ? `0 0 6px ${t.color}` : undefined }} /></span>
)

export default function Versus() {
  const { l } = useT(), low = useMedia('(max-height: 500px)'), side = useMedia('(min-width: 860px)') || low, [tab, setTab] = useState<'data' | 'pick'>('data')
  const gl = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), free = useRef<HTMLDivElement>(null), view = useRef<VersusView | null>(null)
  const fingers = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0), names = useVersus((s) => s.ids)
  useEffect(() => {
    const v = (view.current = new VersusView(gl.current!, over.current!)), el = box.current!, hole = free.current!
    const fit = (): void => { v.resize(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, isLite(useApp.getState().resolved) ? 0.75 : 1.5)); const b = hole.getBoundingClientRect(); v.rect = { x: b.left, y: b.top, w: b.width, h: b.height } }
    const watch = new ResizeObserver(fit)
    watch.observe(el); watch.observe(hole); fit()
    const wheel = (e: WheelEvent): void => { e.preventDefault(); v.zoom(Math.exp(e.deltaY * 0.0016), e.clientX, e.clientY) }
    el.addEventListener('wheel', wheel, { passive: false })
    let frame = 0
    const loop = (now: number): void => { frame = requestAnimationFrame(loop); v.frame(now / 1000, useApp.getState().reducedMotion) }
    frame = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); el.removeEventListener('wheel', wheel); v.dispose(); view.current = null }
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if ((e.target as HTMLElement).closest('input,select,textarea')) return
      const s = useVersus.getState(), list = chosen(s.ids), i = list.findIndex((t) => t.id === s.focus)
      if (e.key === 'Escape') { if (s.focus) focusOn(null); else leave() }
      else if (e.key === 'ArrowRight') focusOn(list[Math.min(list.length - 1, i + 1)]!.id)
      else if (e.key === 'ArrowLeft') focusOn(i > 0 ? list[i - 1]!.id : null)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  const down = (e: ReactPointerEvent): void => { e.currentTarget.setPointerCapture(e.pointerId); if (!fingers.current.size) moved.current = 0; fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) }
  const move = (e: ReactPointerEvent): void => {
    const m = fingers.current, p = m.get(e.pointerId), v = view.current
    if (!p || !v) return
    const other = [...m].find(([id]) => id !== e.pointerId)?.[1], n = { x: e.clientX, y: e.clientY }
    if (other) { v.zoom(Math.hypot(p.x - other.x, p.y - other.y) / Math.max(10, Math.hypot(n.x - other.x, n.y - other.y)), (n.x + other.x) / 2, (n.y + other.y) / 2); moved.current = 99 }
    else { moved.current += Math.hypot(n.x - p.x, n.y - p.y); if (moved.current > 5) v.pan(n.x - p.x, n.y - p.y) }
    m.set(e.pointerId, n)
  }
  const up = (e: ReactPointerEvent): void => { fingers.current.delete(e.pointerId); if (moved.current <= 5 && view.current && e.type === 'pointerup') touch(view.current, e.clientX, e.clientY) }
  const quests = <nav aria-label={l(['Preguntas', 'Questions'])} className="pointer-events-auto flex max-w-full shrink-0 gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]"><Quests /></nav>
  return (
    <div role="main" className="fixed inset-0 z-30 bg-void">
      <div ref={box} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <canvas ref={gl} role="img" aria-label={`${l(['Comparación de tamaños', 'Size comparison'])}: ${chosen(names).map((t) => l(t.name)).join(', ')}`} className="absolute inset-0 size-full" /><canvas ref={over} aria-hidden className="absolute inset-0 size-full" />
      </div>
      <div className={`pointer-events-none absolute inset-0 flex gap-3 p-3 pb-[max(12px,env(safe-area-inset-bottom))] min-[860px]:p-4 ${side ? '' : 'flex-col'}`}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
          <div className="glass pointer-events-auto flex max-w-full items-center gap-1 self-start rounded-xl p-0.5 pr-3"><IconButton icon={ArrowLeft} label={l(['Volver al universo', 'Back to the universe'])} onClick={leave} /><h1 className="truncate font-display text-base font-medium">{l(['Comparador del universo', 'Universe comparison'])}</h1></div>
          <div ref={free} className="min-h-0 flex-1" />
          {quests}
        </div>
        <aside className={`glass pointer-events-auto flex flex-col rounded-2xl text-[0.8125rem] ${low ? 'w-[44vw] shrink-0' : side ? 'max-h-full w-[min(370px,38vw)] shrink-0 self-start' : 'h-[46dvh] shrink-0'}`}>
          <div role="tablist" className="flex shrink-0 gap-1.5 p-3 pb-2">{([['data', ['Comparar', 'Compare']], ['pick', ['Elegir', 'Choose']]] as const).map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={tab === k} aria-pressed={tab === k} className="chip h-9 flex-1 justify-center" onClick={() => setTab(k)}>{l(n)}{k === 'pick' && <span className="tnum text-mist">{names.length}/{MAX_THINGS}</span>}</button>)}</div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">{tab === 'data' ? <Data /> : <Pick />}</div>
        </aside>
      </div>
    </div>
  )
}
function Quests() {
  const { l } = useT(), on = useVersus((s) => s.quest)
  return QUESTS.map((q) => <button key={q.id} type="button" aria-pressed={on === q.id} className="chip glass h-9 shrink-0 whitespace-nowrap" onClick={() => ask(q)}>{l(q.name)}</button>)
}

function Data() {
  const { l, lang } = useT(), { ids, focus, metric, mode } = useVersus(), list = chosen(ids).reverse(), get = VALUE[metric], vals = list.map(get), known = vals.filter((v): v is number => !!v), max = Math.max(...known), min = Math.min(...known), log = max / min > 200
  // Con diferencias enormes, una barra normal dejaría a todos menos uno en nada.
  const part = (v: number): number => (log ? 0.06 + 0.94 * (Math.log(v / min) / Math.log(max / min)) : v / max)
  const t = focus ? thingOf(focus) : undefined
  return (
    <>
      <div role="group" aria-label={l(['Medida', 'Measure'])} className="flex flex-wrap gap-1.5">{METRICS.map((m) => <button key={m.id} type="button" className="chip h-7 px-2 text-xs" aria-pressed={metric === m.id} onClick={() => useVersus.setState({ metric: m.id })}>{l(m.name)}</button>)}</div>
      <ul className="mt-3 space-y-1">
        {list.map((x, i) => { const v = vals[i]; return (
          <li key={x.id}><button type="button" aria-pressed={focus === x.id} onClick={() => focusOn(focus === x.id ? null : x.id)} className={`grid w-full cursor-pointer grid-cols-[22px_minmax(0,1fr)] items-center gap-x-2.5 rounded-lg px-2 py-1.5 text-left transition-colors ${focus === x.id ? 'bg-cyan/12' : 'hover:bg-white/6'}`}>
            <Dot t={x} /><span className="min-w-0"><span className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2"><span>{l(x.name)}</span><span className="tnum ml-auto whitespace-nowrap text-mist">{v === undefined ? l(['no se conoce o no tiene', 'unknown or none']) : write(metric, v, x, lang)}</span></span><Bar value={v ? part(v) : 0} color={x.group === 'star' || x.group === 'hole' || x.group === 'galaxy' ? '#ffcf8a' : 'var(--color-electric)'} /></span>
          </button></li>) })}
      </ul>
      {(log || NOTES[metric]) && <p className="mt-2 text-xs leading-relaxed text-pretty text-mist">{NOTES[metric] && l(NOTES[metric])} {log && l(['Hay tanta diferencia que cada tramo igual de barra multiplica por la misma cantidad.', 'The gap is so large that each equal stretch of bar multiplies by the same amount.'])}</p>}
      {t ? <Close t={t} mode={mode} /> : <p className="mt-3 border-t border-white/8 pt-3 leading-relaxed text-mist">{l(['Toca algo para acercarte. Con la rueda o dos dedos cambias de tamaño.', 'Tap something to get closer. Scroll or pinch to change size.'])}</p>}
    </>
  )
}

/** Lo que se está mirando: cuánto mayor es que lo anterior, cuántos caben y cuánto se tarda en cruzarlo. */
function Close({ t, mode }: { t: Thing; mode: string }) {
  const { l, lang } = useT(), ids = useVersus((s) => s.ids), speed = useVersus((s) => s.speed), list = chosen(ids), prev = list[list.findIndex((x) => x.id === t.id) - 1], pair = fillPair(ids, t.id), n = pair ? fits(pair.big.radius, pair.small.radius) : 0
  return (
    <section className="mt-3 space-y-2.5 border-t border-white/8 pt-3">
      <div className="flex items-center gap-2"><h2 className="flex-1 font-display text-base font-medium">{l(t.name)}</h2><button type="button" className="chip h-8 px-2.5 text-xs" onClick={() => focusOn(null)}>{l(['Ver todo', 'See all'])}</button></div>
      {prev && t.radius > prev.radius * 1.001 && <Row label={`${l(['Más ancho que', 'Wider than'])}: ${l(prev.name)}`} value={`× ${times(t.radius / prev.radius, lang)}`} hot />}
      {pair && <>
        <button type="button" aria-pressed={mode === 'fill'} className="chip h-auto min-h-9 w-full justify-center py-1.5 text-center" onClick={() => useVersus.setState({ mode: mode === 'fill' ? 'none' : 'fill' })}>{l(['Rellenar con', 'Fill with'])}: {l(pair.small.name)}</button>
        {mode === 'fill' && <p className="leading-relaxed text-pretty">{l(['Por volumen caben', 'By volume, it holds'])} <b className="font-medium text-[#ffd08a]">{times(n, lang)}</b>. {n > 20 ? l([`Como bolas enteras, con sus huecos, unas ${times(n * LOOSE, 'es')}.`, `As whole balls, with the gaps between them, about ${times(n * LOOSE, 'en')}.`]) : l(['Es como si se pudieran fundir para no dejar huecos.', 'It is as if they could be melted to leave no gaps.'])}</p>}
      </>}
      <button type="button" aria-pressed={mode === 'cross'} className="chip h-9 w-full justify-center" onClick={() => useVersus.setState({ mode: mode === 'cross' ? 'none' : 'cross' })}>{l(['Cruzarlo de lado a lado', 'Cross it from side to side'])}</button>
      {mode === 'cross' && <><div role="group" aria-label={l(['Velocidad', 'Speed'])} className="flex flex-wrap gap-1.5">{SPEEDS.filter((s) => ['walk', 'plane', 'voyager', 'parker', 'light'].includes(s.id)).map((s) => <button key={s.id} type="button" className="chip h-7 px-2 text-xs" aria-pressed={speed === s.id} onClick={() => useVersus.setState({ speed: s.id })}>{l(s.name)}</button>)}</div>
        <Row label={l(['Tardaría', 'It would take'])} value={anyTime((t.radius * 2) / SPEEDS.find((s) => s.id === speed)!.kms / 31557600, lang)} hot /></>}
      {t.note && <p className="text-xs leading-relaxed text-pretty text-mist">{l(t.note)}</p>}
    </section>
  )
}

function Pick() {
  const { l } = useT(), ids = useVersus((s) => s.ids), [group, setGroup] = useState<ThingGroup>('planet'), [text, setText] = useState(''), [exo, setExo] = useState<readonly Thing[]>(exoThings()), [bad, setBad] = useState(false)
  useEffect(() => { if (!exo.length && (group === 'exo' || text.length > 1)) void loadExo().then(() => setExo(exoThings())).catch(() => setBad(true)) }, [group, text, exo.length])
  const found = useMemo(() => {
    const q = norm(text.trim()), all = [...THINGS, ...exo]
    if (!q) return group === 'exo' ? exo.slice(0, 60) : THINGS.filter((t) => t.group === group)
    return all.filter((t) => t.name.some((n) => norm(n).includes(q))).sort((a, b) => Math.min(...a.name.map((n) => (norm(n).startsWith(q) ? 0 : 1))) - Math.min(...b.name.map((n) => (norm(n).startsWith(q) ? 0 : 1)))).slice(0, 60)
  }, [text, group, exo])
  const full = ids.length >= MAX_THINGS
  return (
    <>
      <div className="flex flex-wrap gap-1.5">{chosen(ids).map((t) => <button key={t.id} type="button" disabled={ids.length === 1} aria-label={`${l(['Quitar', 'Remove'])}: ${l(t.name)}`} className="chip h-8 px-2 text-xs" onClick={() => toggleThing(t.id)}>{l(t.name)}<X size={13} /></button>)}</div>
      <label className="mt-3 flex items-center gap-2 rounded-lg border border-white/12 bg-void/50 px-2.5"><Search size={15} className="shrink-0 text-mist" /><input value={text} onChange={(e) => setText(e.target.value)} placeholder={l(['Buscar', 'Search'])} aria-label={l(['Buscar', 'Search'])} className="h-9 w-full bg-transparent outline-none" />{text && <button type="button" aria-label={l(['Borrar', 'Clear'])} className="cursor-pointer p-1 text-mist" onClick={() => setText('')}><X size={14} /></button>}</label>
      {!text && <div role="group" aria-label={l(['Tipo', 'Type'])} className="mt-2.5 flex flex-wrap gap-1.5">{THING_GROUPS.map((g) => <button key={g.id} type="button" className="chip h-7 px-2 text-xs" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>{l(g.name)}</button>)}</div>}
      {full && <p className="mt-2 text-xs text-[#ffd08a]">{l([`Caben ${MAX_THINGS} a la vez: quita alguno para añadir otro.`, `Up to ${MAX_THINGS} at once: remove one to add another.`])}</p>}
      <ul className="mt-2">{found.map((t) => { const on = ids.includes(t.id); return <li key={t.id}><button type="button" aria-pressed={on} disabled={on ? ids.length === 1 : full} onClick={() => toggleThing(t.id)} className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-white/6 disabled:cursor-default disabled:opacity-45"><Dot t={t} /><span className="min-w-0 flex-1 truncate">{l(t.name)}</span>{on ? <Check size={15} className="text-cyan" /> : <Plus size={15} className="text-mist" />}</button></li> })}</ul>
      {!found.length && <p className="mt-3 text-mist">{bad ? l(['No se ha podido cargar el catálogo de exoplanetas.', 'The exoplanet catalogue could not be loaded.']) : group === 'exo' && !text ? l(['Cargando el catálogo…', 'Loading the catalogue…']) : l(['Nada con ese nombre.', 'Nothing by that name.'])}</p>}
    </>
  )
}
