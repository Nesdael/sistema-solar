/** «Más allá de lo conocido»: dieciocho misterios con su grado de certeza y un dibujo que se maneja. */
import { ArrowLeft, Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { annihilate, cruise, drake, dysonTemp, kardashev, kinetic, KT_TNT, nearest, ripIn, rotation, spread, SUN_WATTS, torch } from '@/astronomy/frontier'
import { CLASSES, GROUPS, topicOf, TOPICS, type Control, type Topic, type TopicId } from '@/data/beyond'
import { hasTrack, momentOf, reset, setValue, tickBeyond, trackOf, useBeyond, valuesOf } from '@/engine/beyond'
import { isLite } from '@/engine/quality'
import { useT } from '@/i18n'
import { BeyondView } from '@/scene/beyond'
import { useApp } from '@/store/useApp'
import { IconButton, useMedia } from './common'
import { num, sci, years } from './format'
import { Row } from './labParts'

type Lang = 'es' | 'en'
const leave = (): void => useApp.setState({ beyond: null })
const open = (id: TopicId): void => { useApp.setState({ beyond: id }); if (topicOf(id)!.plays) { setValue(id, 0, 0); useBeyond.setState({ playing: true }) } }
const curve = (t: Topic, v: number[]): ReturnType<typeof trackOf> => trackOf(t.id, t.id === 'dark-energy' || t.id === 'crunch' || t.id === 'rip' ? v[1]! : 0)

export default function Beyond() {
  const { l } = useT(), id = useApp((s) => s.beyond ?? 'dark-matter') as TopicId, low = useMedia('(max-height: 500px)'), wide = useMedia('(min-width: 1100px) and (min-height: 501px)'), side = useMedia('(min-width: 860px)') || low
  const gl = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), free = useRef<HTMLDivElement>(null), view = useRef<BeyondView | null>(null), drag = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => {
    const v = (view.current = new BeyondView(gl.current!, over.current!)), el = box.current!, hole = free.current!
    const fit = (): void => { v.resize(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, isLite(useApp.getState().resolved) ? 0.6 : 1)); const b = hole.getBoundingClientRect(); v.rect = { x: b.left, y: b.top, w: b.width, h: b.height } }
    const watch = new ResizeObserver(fit)
    watch.observe(el); watch.observe(hole); fit()
    let frame = 0, last = performance.now()
    const loop = (now: number): void => {
      frame = requestAnimationFrame(loop)
      const now_ = (useApp.getState().beyond ?? 'dark-matter') as TopicId
      tickBeyond(now_, Math.min(0.1, (now - last) / 1000)); last = now
      v.frame(now / 1000, now_, useApp.getState().reducedMotion)
    }
    frame = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); v.dispose(); view.current = null }
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if ((e.target as HTMLElement).closest('input,select,textarea')) return
      if (e.key === 'Escape') leave()
      else if (e.code === 'Space' && topicOf(useApp.getState().beyond ?? '')?.plays && !(e.target as HTMLElement).matches('button:focus-visible')) { e.preventDefault(); toggle() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  const move = (e: ReactPointerEvent): void => { const p = drag.current, v = view.current; if (!p || !v) return; v.look.x -= (e.clientX - p.x) * 0.005; v.look.y = Math.max(-1.3, Math.min(1.3, v.look.y - (e.clientY - p.y) * 0.005)); drag.current = { x: e.clientX, y: e.clientY } }
  const end = (): void => { drag.current = null }
  const pick = <Picker id={id} wide={wide} />
  return (
    <div role="main" className="fixed inset-0 z-30 bg-void">
      <div ref={box} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY } }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <canvas ref={gl} role="img" aria-label={l(topicOf(id)!.name)} className="absolute inset-0 size-full" /><canvas ref={over} aria-hidden className="absolute inset-0 size-full" />
      </div>
      <div className={`pointer-events-none absolute inset-0 flex gap-3 p-3 pb-[max(12px,env(safe-area-inset-bottom))] min-[860px]:p-4 ${side ? '' : 'flex-col'}`}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
          <div className="glass pointer-events-auto flex max-w-full items-center gap-1 self-start rounded-xl p-0.5 pr-3"><IconButton icon={ArrowLeft} label={l(['Volver al universo', 'Back to the universe'])} onClick={leave} /><h1 className="truncate font-display text-base font-medium">{l(['Más allá de lo conocido', 'Beyond the known'])}</h1></div>
          <div className="flex min-h-0 flex-1 gap-3">{wide && pick}<div ref={free} className="min-w-0 flex-1" /></div>
          {!wide && side && pick}
        </div>
        {!side && pick}
        <aside className={`glass pointer-events-auto overflow-y-auto rounded-2xl p-4 text-[0.8125rem] ${low ? 'w-[42vw] shrink-0' : side ? 'max-h-full w-[min(360px,36vw)] shrink-0 self-start' : 'max-h-[46dvh] shrink-0'}`}><Panel key={id} topic={topicOf(id)!} /></aside>
      </div>
    </div>
  )
}
const toggle = (): void => { const id = useApp.getState().beyond ?? '', s = useBeyond.getState(), c = topicOf(id)!.controls[0]!; if (!s.playing && s.values[id]![0]! >= c.max) setValue(id, 0, c.min); useBeyond.setState({ playing: !s.playing }) }

function Picker({ id, wide }: { id: TopicId; wide: boolean }) {
  const { l } = useT(), here = useRef<HTMLButtonElement>(null)
  useEffect(() => { here.current?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [id])
  const item = (t: Topic): React.ReactNode => <button key={t.id} ref={t.id === id ? here : undefined} type="button" aria-current={t.id === id ? 'page' : undefined} onClick={() => open(t.id)} className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-lg text-left whitespace-nowrap transition-colors ${wide ? 'w-full px-2.5 py-1.5' : 'h-9 px-3'} ${t.id === id ? 'bg-cyan/12 text-[#a5f0fc]' : 'text-snow/85 hover:bg-white/7'}`}><span className="size-2 shrink-0 rounded-full" style={{ background: CLASSES[t.kind].color }} />{l(t.name)}</button>
  return wide ? (
    <nav aria-label={l(['Temas', 'Topics'])} className="glass pointer-events-auto max-h-full w-56 shrink-0 self-start overflow-y-auto rounded-2xl p-2 text-[0.8125rem]">{GROUPS.map((g) => <div key={g.id} className="mb-1.5 last:mb-0"><h2 className="px-2.5 py-1 text-xs text-mist">{l(g.name)}</h2>{TOPICS.filter((t) => t.group === g.id).map(item)}</div>)}</nav>
  ) : <nav aria-label={l(['Temas', 'Topics'])} className="glass pointer-events-auto flex shrink-0 gap-0.5 overflow-x-auto rounded-xl p-1 text-[0.8125rem] [scrollbar-width:none]">{GROUPS.flatMap((g) => TOPICS.filter((t) => t.group === g.id)).map(item)}</nav>
}

function Panel({ topic: t }: { topic: Topic }) {
  const { l, lang } = useT(), raw = useBeyond((s) => s.values[t.id]!), playing = useBeyond((s) => s.playing), k = CLASSES[t.kind], v = valuesOf(t, raw), rows = facts(t, v, lang), [tip, setTip] = useState(false)
  return (
    <div className="space-y-3">
      <header>
        <h2 className="font-display text-lg font-medium">{l(t.name)}</h2>
        <button type="button" aria-expanded={tip} onClick={() => setTip(!tip)} className="mt-1.5 flex cursor-pointer flex-wrap gap-1.5 text-left text-xs">{[k, ...(t.fiction ? [CLASSES.fiction] : [])].map((x, i) => <span key={x.color} className="rounded-full border px-2.5 py-1" style={{ borderColor: `${x.color}80`, color: x.color, background: `${x.color}14` }}>{i ? l(['Dibujo: ciencia ficción', 'Picture: science fiction']) : l(x.name)}</span>)}</button>
        {tip && <ul className="mt-2 space-y-1.5 text-xs text-mist">{Object.values(CLASSES).map((x) => <li key={x.color}><span style={{ color: x.color }}>{l(x.name)}.</span> {l(x.text)}</li>)}</ul>}
      </header>
      <p className="leading-relaxed text-pretty">{l(t.idea)}</p>
      <div className="space-y-2.5 border-t border-white/8 pt-3">
        {t.controls.map((c, i) => <Knob key={i} topic={t} c={c} i={i} raw={raw[i]!} v={v} />)}
        <div className="flex gap-1.5">{t.plays && <button type="button" className="chip h-8 px-2.5 text-xs" onClick={toggle}>{playing ? <Pause size={14} /> : <Play size={14} />}{l(playing ? ['Pausar', 'Pause'] : ['Reproducir', 'Play'])}</button>}<button type="button" className="chip h-8 px-2.5 text-xs" onClick={() => reset(t.id)}><RotateCcw size={14} />{l(['Restablecer', 'Reset'])}</button></div>
      </div>
      {rows.length > 0 && <dl className="space-y-1.5 border-t border-white/8 pt-3">{rows.map(([name, value, hot]) => <Row key={name} label={name} value={value} hot={hot} />)}</dl>}
      <div className="space-y-2.5 border-t border-white/8 pt-3 leading-relaxed text-pretty"><div><h3 className="text-[#a5f0fc]">{l(['Lo que sabemos', 'What we know'])}</h3><p className="mt-0.5">{l(t.known)}</p></div><div><h3 className="text-[#ffd08a]">{l(['Lo que no sabemos', 'What we do not know'])}</h3><p className="mt-0.5">{l(t.open)}</p></div></div>
    </div>
  )
}

function Knob({ topic: t, c, i, raw, v }: { topic: Topic; c: Control; i: number; raw: number; v: number[] }) {
  const { l, lang } = useT(), plays = !!t.plays && i === 0
  if (c.options) return <div className="flex flex-wrap items-center justify-between gap-2"><span>{l(c.name)}</span><span role="group" aria-label={l(c.name)} className="flex gap-1.5">{c.options.map((o, k) => <button key={k} type="button" aria-pressed={raw === k} className="chip h-8 px-2.5 text-xs" onClick={() => setValue(t.id, i, k)}>{l(o)}</button>)}</span></div>
  const shown = write(t, c, v[i]!, v, lang)
  return <label className="block"><span className="flex justify-between gap-2"><span>{l(c.name)}</span><span className="tnum shrink-0 text-cyan">{shown}</span></span><input type="range" min={c.min} max={c.max} step={c.step ?? 1} value={raw} aria-valuetext={shown} onChange={(e) => setValue(t.id, i, +e.target.value, plays)} className="mt-1 w-full" /></label>
}
/** Valor de un mando en palabras. */
function write(t: Topic, c: Control, x: number, v: number[], lang: Lang): string {
  const es = lang === 'es'
  if (c.unit === 'gyr') { const g = momentOf(curve(t, v), x); return Math.abs(g) < 0.15 ? (es ? 'Hoy' : 'Today') : g < 0 ? (es ? `Hace ${years(-g * 1e9, lang)}` : `${years(-g * 1e9, lang)} ago`) : (es ? `Dentro de ${years(g * 1e9, lang)}` : `In ${years(g * 1e9, lang)}`) }
  if (c.unit === 'percent') { if (t.id === 'fermi') return years(x * spread(v[1]!, v[2]!), lang); const p = c.log || c.max <= 1 ? x * 100 : x; return p < 0.01 && p > 0 ? (es ? `1 de cada ${big(1 / x, lang)}` : `1 in ${big(1 / x, lang)}`) : `${num(p, lang)} %` }
  if (c.unit === 'grams') return x < 1e-6 ? `${num(x * 1e9, lang)} ng` : x < 1e-3 ? `${num(x * 1e6, lang)} µg` : x < 1 ? `${num(x * 1e3, lang)} mg` : `${num(x, lang)} g`
  if (c.unit === 'c') return `${x > 0.999 && x < 1 ? `${x.toFixed(Math.min(6, Math.ceil(-Math.log10(1 - x)) + 1)).replace('.', es ? ',' : '.')}` : num(x, lang)} c`
  if (c.unit === 'years') return years(x, lang)
  if (c.unit === 'ly') return `${big(x, lang)} ${es ? 'años luz' : 'light-years'}`
  if (c.unit === 'power') return `${sci(x, lang)} W`
  if (c.unit === 'au') return `${num(x, lang)} ${es ? 'UA' : 'AU'}`
  if (c.unit === 'degrees') return `${num(x, lang)}°`
  if (t.id === 'wormholes' && c.unit === 'plain') return Math.abs(x) < 0.4 ? (es ? 'En la garganta' : 'In the throat') : x > 0 ? (es ? 'En nuestro lado' : 'On our side') : (es ? 'Al otro lado' : 'On the other side')
  return num(x, lang)
}
/** Números grandes redondeados y en palabras. */
function big(x: number, lang: Lang): string {
  const n = x >= 1000 ? +x.toPrecision(2) : x, es = lang === 'es'
  if (n >= 1e12) return sci(n, lang)
  if (n >= 1e9) return es ? `${num(n / 1e6, lang)} millones` : `${num(n / 1e9, lang)} billion`
  if (n >= 1e6) return `${num(n / 1e6, lang)} ${es ? (n === 1e6 ? 'millón' : 'millones') : 'million'}`
  return num(n, lang)
}

/** Resultados que cambian con los mandos. */
function facts(t: Topic, v: number[], lang: Lang): [string, string, boolean?][] {
  const es = lang === 'es', w = (a: string, b: string): string => (es ? a : b)
  switch (t.id) {
    case 'dark-matter': { const s = rotation(20, v[0]! / 100); return [[w('Velocidad lejos del centro', 'Speed far from the center'), `${num(Math.round(s), lang)} km/s`, s < 175], [w('La que se mide', 'What is measured'), `≈ ${num(Math.round(rotation(20, 1)), lang)} km/s`]] }
    case 'antimatter': { const j = annihilate(v[0]!), kt = j / KT_TNT; return [[w('Energía liberada', 'Energy released'), kt >= 1 ? `${num(kt, lang)} ${w('kilotones', 'kilotons')}` : kt >= 1e-3 ? `${num(kt * 1000, lang)} ${w('t de TNT', 't of TNT')}` : kt >= 1e-6 ? `${num(kt * 1e6, lang)} ${w('kg de TNT', 'kg of TNT')}` : `${num(kt * 1e9, lang)} ${w('g de TNT', 'g of TNT')}`, kt > 1], [w('En electricidad', 'As electricity'), `${big(j / 3.6e6, lang)} kWh`]] }
    case 'dimensions': { const n = Math.round(v[0]!); return [[w('Esquinas', 'Corners'), String(2 ** n)], [w('Aristas', 'Edges'), String(n * 2 ** (n - 1))]] }
    case 'parallel': return [[w('Mundos', 'Worlds'), num(2 ** Math.round(v[0]!), lang)], [w('Con 300 mediciones', 'With 300 measurements'), w('más que átomos en el universo visible', 'more than atoms in the visible universe')]]
    case 'fermi': { const y = spread(v[1]!, v[2]!); return [[w('Recorrer toda la galaxia', 'Crossing the whole galaxy'), years(+y.toPrecision(2), lang), true], [w('Parte de la edad de la galaxia', 'Share of the galaxy’s age'), `${num((y / 1.3e10) * 100, lang)} %`]] }
    case 'drake': { const n = drake({ stars: v[0]!, planets: v[1]!, worlds: v[2]!, life: v[3]!, mind: v[4]!, signal: v[5]!, years: v[6]! }), d = nearest(n); return [[w('Civilizaciones en la galaxia', 'Civilizations in the galaxy'), n < 1 ? w(`menos de una (${num(n, lang)})`, `fewer than one (${num(n, lang)})`) : big(n, lang), true], ...(n >= 1 ? [[w('Distancia a la más cercana', 'Distance to the nearest'), `≈ ${big(+d.toPrecision(2), lang)} ${w('años luz', 'light-years')}`] as [string, string]] : [])] }
    case 'kardashev': return [[w('Nivel', 'Level'), num(kardashev(v[0]!), lang), true], [w('Comparado con hoy', 'Compared with today'), v[0]! >= 2e13 ? `× ${big(v[0]! / 2e13, lang)}` : `${num((v[0]! / 2e13) * 100, lang)} %`]]
    case 'dyson': { const p = (v[0]! / 100) * SUN_WATTS; return [[w('Energía recogida', 'Energy collected'), p > 0 ? `${sci(p, lang)} W` : '0 W'], ...(p > 0 ? [[w('Veces lo que usamos hoy', 'Times what we use today'), big(p / 2e13, lang)] as [string, string]] : []), [w('Luz visible que queda', 'Visible light left'), `${num(100 - v[0]!, lang)} %`], [w('Temperatura de los paneles', 'Panel temperature'), `≈ ${num(Math.round(dysonTemp(v[1]!)), lang)} K`, true]] }
    case 'travel': { const b = v[0]!, d = v[1]!, far = (x: number): string => years(+x.toPrecision(3), lang), g = torch(d); return [...(b > 0.001 ? [[w('En la Tierra pasan', 'Time on Earth'), far(cruise(d, b).earth)], [w('En la nave pasan', 'Time on the ship'), far(cruise(d, b).ship), true], [w('Energía por kilo de nave', 'Energy per kilo of ship'), `${sci(kinetic(b), lang)} J`]] as [string, string, boolean?][] : []), [w('Acelerando a 1 g y frenando', 'Speeding up at 1 g, then braking'), w(`${far(g.ship)} a bordo`, `${far(g.ship)} on board`)]] }
    case 'warp': return [[w('Llegar a Próxima', 'Reaching Proxima'), v[0]! > 0.02 ? years(4.24 / v[0]!, lang) : w('nunca', 'never')], ...(v[0]! > 1 ? [[w('Energía negativa', 'Negative energy'), w('imprescindible', 'essential'), true] as [string, string, boolean]] : [])]
    case 'rip': return [[w('Cuándo sería', 'When it would be'), w(`en unos ${num(Math.round(ripIn(v[1]!)), lang)} 000 millones de años`, `in about ${num(Math.round(ripIn(v[1]!)), lang)} billion years`), true]]
    default: { if (!hasTrack(t.id)) return []; const tr = curve(t, v), a = tr.at(momentOf(tr, v[0]!)); return [[w('Distancias respecto a hoy', 'Distances compared with today'), a > 1000 ? w('más de 1000 veces', 'over 1,000 times') : `× ${num(a, lang)}`, true]] }
  }
}
