/** «Desde el Big Bang hasta la actualidad»: escenas, narración y línea temporal. */
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Captions, Mic, MicOff, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { KNOWN_FROM, NOW, scaleAt, tempAt, YEAR_S } from '@/astronomy/expansion'
import { speak } from '@/audio/audio'
import { ERAS, SURE } from '@/data/history'
import type { L } from '@/data/types'
import { ageNow, goEra, progress, tickHistory, useHistory, type ScaleKind } from '@/engine/history'
import { sunToday } from '@/engine/life'
import { isLite } from '@/engine/quality'
import { useT } from '@/i18n'
import { HistoryView } from '@/scene/history'
import { useApp } from '@/store/useApp'
import { IconButton, useMedia } from './common'
import { anyTime, num } from './format'
import { Row } from './labParts'

const leave = (): void => useApp.setState({ history: false })
const index = (): 0 | 1 => (useApp.getState().lang === 'es' ? 0 : 1)
const toggle = (): void => { const s = useHistory.getState(), end = !s.playing && s.era === ERAS.length - 1 && progress(index(), s) >= 1; useHistory.setState(end ? { era: 0, t: 0, playing: true } : { playing: !s.playing }) }

export default function UniverseHistory() {
  const { l } = useT(), low = useMedia('(max-height: 500px)'), roomy = useMedia('(min-width: 860px) and (min-height: 501px)')
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), view = useRef<HistoryView | null>(null)
  useEffect(() => {
    const v = (view.current = new HistoryView(canvas.current!)), el = box.current!
    const fit = (): void => { const lite = isLite(useApp.getState().resolved); v.resize(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, lite ? 0.6 : 1), lite ? 22 : 40) }
    const watch = new ResizeObserver(fit)
    watch.observe(el); fit()
    let frame = 0, last = performance.now()
    const loop = (now: number): void => {
      frame = requestAnimationFrame(loop)
      tickHistory(Math.min(0.1, (now - last) / 1000), index()); last = now
      v.frame(now / 1000, useHistory.getState().era, progress(index()), useApp.getState().reducedMotion)
    }
    frame = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); v.dispose(); view.current = null }
  }, [])
  useEffect(() => { if (view.current) view.current.shift = low ? { x: 0.32, y: 0.1 } : roomy ? { x: 0.12, y: 0.12 } : { x: 0, y: 0.38 } }, [low, roomy])
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if ((e.target as HTMLElement).closest('input,select,textarea')) return
      const s = useHistory.getState()
      if (e.key === 'Escape') leave()
      else if (e.code === 'Space' && !(e.target as HTMLElement).matches('button:focus-visible')) { e.preventDefault(); toggle() }
      else if (e.code === 'ArrowRight') goEra(s.era + 1)
      else if (e.code === 'ArrowLeft') goEra(s.t > 2 ? s.era : s.era - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  const drag = useRef<{ x: number; y: number } | null>(null)
  const move = (e: ReactPointerEvent): void => { const p = drag.current, v = view.current; if (!p || !v) return; v.look.x -= (e.clientX - p.x) * 0.004; v.look.y = Math.max(-1.3, Math.min(1.3, v.look.y - (e.clientY - p.y) * 0.004)); drag.current = { x: e.clientX, y: e.clientY } }
  const end = (): void => { drag.current = null }
  return (
    <div role="main" className="fixed inset-0 z-30 bg-void">
      <div ref={box} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY } }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><canvas ref={canvas} role="img" aria-label={l(['Escena de la etapa', 'Scene of this stage'])} className="absolute inset-0 size-full" /></div>
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between gap-3 p-3 pb-[max(12px,env(safe-area-inset-bottom))] min-[860px]:p-4">
        <header className="flex items-start justify-between gap-2">
          <div className="glass pointer-events-auto flex min-w-0 items-center gap-1 rounded-xl p-0.5 pr-3"><IconButton icon={ArrowLeft} label={l(['Volver al universo', 'Back to the universe'])} onClick={leave} /><h1 className="truncate font-display text-base font-medium">{l(roomy ? ['Desde el Big Bang hasta la actualidad', 'From the Big Bang to today'] : ['Historia del universo', 'History of the universe'])}</h1></div>
          {(roomy || low) && <Facts />}
        </header>
        <div className="min-h-0 space-y-2"><Story low={low} roomy={roomy} /><Bar low={low} roomy={roomy} /></div>
      </div>
    </div>
  )
}

function Facts() {
  const { l, lang } = useT(), i = lang === 'es' ? 0 : 1
  useHistory((s) => Math.round(progress(i, s) * 50) + s.era * 100)
  const age = ageNow(i), back = NOW - age, size = scaleAt(age), known = age >= KNOWN_FROM, T = tempAt(age)
  return (
    <dl className="glass w-[min(330px,44vw)] space-y-1 rounded-2xl px-4 py-3 text-[0.8125rem] max-[859px]:w-auto max-[859px]:text-xs">
      <Row label={l(['Desde el Big Bang', 'Since the Big Bang'])} value={anyTime(age, lang)} />
      {age > 1e6 && Math.abs(back) > 1 && <Row hot label={l(back > 0 ? ['Hace', 'Years ago'] : ['Dentro de', 'From now'])} value={anyTime(Math.abs(back), lang)} />}
      <Row label={l(['Temperatura del espacio', 'Temperature of space'])} value={!known ? l(['Desconocida', 'Unknown']) : T > 1e6 ? `≈ 10${String(Math.round(Math.log10(T))).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]!)} K` : T < 0.01 ? l(['Casi 0 K', 'Almost 0 K']) : `${num(T, lang)} K`} />
      {known && size < 0.95 && <Row label={l(['El espacio era', 'Space was'])} value={`${anySize(1 / size, lang)} ${l(['veces menor', 'times smaller'])}`} />}
    </dl>
  )
}
const anySize = (v: number, lang: 'es' | 'en'): string => (v > 1e7 ? `10${String(Math.round(Math.log10(v))).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]!)}` : num(v >= 1000 ? +v.toPrecision(2) : v, lang))

function Story({ low, roomy }: { low: boolean; roomy: boolean }) {
  const { l, lang } = useT(), era = useHistory((s) => s.era), captions = useHistory((s) => s.captions), playing = useHistory((s) => s.playing), narration = useApp((s) => s.narration), e = ERAS[era]!, text = l(e.text), fact = l(e.fact), sure = SURE[e.sure]
  useEffect(() => {
    if (!playing || !narration) return
    useHistory.setState({ voice: true })
    const stop = speak(`${text} ${fact}`, lang, () => useHistory.setState({ voice: false }))
    return () => { stop(); useHistory.setState({ voice: false }) }
  }, [playing, narration, text, fact, lang])
  return (
    <AnimatePresence mode="wait">
      <motion.section key={era} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} aria-live="polite" className={`glass pointer-events-auto max-w-[600px] overflow-y-auto rounded-2xl px-5 py-4 max-[859px]:px-4 max-[859px]:py-3 ${low ? 'max-h-[calc(100dvh-9.5rem)] w-[52vw]' : roomy ? 'max-h-[46dvh]' : 'max-h-[40dvh]'}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="font-display text-xl font-medium">{l(e.name)}</h2><span className="flex items-center gap-1.5 text-xs text-mist"><span className="size-2 rounded-full" style={{ background: sure.color }} />{l(sure.name)}</span></div>
        {!roomy && !low && <When />}
        {captions && <><p className="mt-1.5 leading-relaxed text-pretty">{text}</p><p className="mt-2 text-[0.875rem] leading-relaxed text-pretty text-[#a5f0fc]">{fact}</p></>}
        {e.id === 'sun' && <button type="button" className="chip mt-3 h-9" onClick={() => { sunToday(); useApp.setState({ history: false, life: true }) }}>{l(['Ver el futuro del Sol paso a paso', 'See the Sun’s future step by step'])}</button>}
      </motion.section>
    </AnimatePresence>
  )
}
/** Fecha en una línea, para pantallas estrechas. */
function When() {
  const { l, lang } = useT(), i = lang === 'es' ? 0 : 1
  useHistory((s) => Math.round(progress(i, s) * 50))
  const age = ageNow(i), back = NOW - age, recent = age > 1.5e9
  return <p className="tnum mt-1 text-xs text-[#ffcf9a]">{!recent ? `${anyTime(age, lang)} ${l(['después del Big Bang', 'after the Big Bang'])}` : Math.abs(back) < 1 ? l(['Hoy', 'Today']) : back > 0 ? (lang === 'es' ? `Hace ${anyTime(back, lang)}` : `${anyTime(back, lang)} ago`) : (lang === 'es' ? `Dentro de ${anyTime(-back, lang)}` : `${anyTime(-back, lang)} from now`)}</p>
}

const lg = Math.log10
interface Axis { name: L; pos: (years: number) => number; ticks: [number, L][] }
const clamp = (v: number): number => Math.max(0, Math.min(1, v))
/** Tres maneras de repartir el tiempo en la línea. */
const AXES: Record<Exclude<ScaleKind, 'auto'>, Axis> = {
  start: { name: ['Logarítmica, desde el Big Bang', 'Logarithmic, from the Big Bang'], pos: (y) => clamp((lg(y * YEAR_S) + 43) / 64), ticks: [[1e-36 / YEAR_S, ['10⁻³⁶ s', '10⁻³⁶ s']], [1e-24 / YEAR_S, ['10⁻²⁴ s', '10⁻²⁴ s']], [1e-12 / YEAR_S, ['10⁻¹² s', '10⁻¹² s']], [1 / YEAR_S, ['1 s', '1 s']], [1e4, ['10 000 años', '10,000 years']], [NOW, ['Hoy', 'Today']]] },
  back: { name: ['Logarítmica, hacia atrás desde hoy', 'Logarithmic, back from today'], pos: (y) => clamp((lg(NOW) - lg(Math.max(1e3, NOW - y))) / (lg(NOW) - 3)), ticks: [[0, ['Big Bang', 'Big Bang']], [NOW - 1e9, ['1000 millones', '1 billion']], [NOW - 1e8, ['100 millones', '100 million']], [NOW - 1e6, ['1 millón', '1 million']], [NOW - 1e4, ['10 000 años', '10,000 years ago']]] },
  real: { name: ['Tiempo real, sin deformar', 'Real time, undistorted'], pos: (y) => clamp(y / 2.2e10), ticks: [[0, ['Big Bang', 'Big Bang']], [5e9, ['5000 millones', '5 billion']], [NOW, ['Hoy', 'Today']], [2e10, ['20 000 millones', '20 billion']]] },
}
function Bar({ low, roomy }: { low: boolean; roomy: boolean }) {
  const { l, lang } = useT(), i = lang === 'es' ? 0 : 1, era = useHistory((s) => s.era), f = useHistory((s) => progress(i, s)), playing = useHistory((s) => s.playing), captions = useHistory((s) => s.captions), scale = useHistory((s) => s.scale), narration = useApp((s) => s.narration)
  const kind = scale === 'auto' ? (era < 10 ? 'start' : era < 19 ? 'back' : 'real') : scale, axis = AXES[kind], x = axis.pos(ageNow(i))
  return (
    <footer className={`glass pointer-events-auto rounded-2xl px-3 ${low ? 'py-1.5' : 'py-2.5'}`}>
      {!low && <div className="relative mx-1 mb-1.5 h-9" aria-hidden>
        <div className="absolute inset-x-0 top-2 h-px bg-white/25" />
        {axis.ticks.map(([y, name], k) => { const p = axis.pos(y); return <span key={k} className="absolute top-1 h-2 w-px bg-white/40" style={{ left: `${p * 100}%` }}>{(roomy || k === axis.ticks.length - 1 || (k % 2 === 0 && k !== axis.ticks.length - 2)) && <span className={`absolute top-3 text-xs whitespace-nowrap text-mist ${p < 0.06 ? 'left-0' : p > 0.92 ? 'right-0' : '-translate-x-1/2'}`}>{l(name)}</span>}</span> })}
        {ERAS.map((e, k) => <span key={e.id} className="absolute top-2 size-1.5 -translate-1/2 rounded-full" style={{ left: `${axis.pos(e.from) * 100}%`, background: e.color, opacity: k <= era ? 1 : 0.45 }} />)}
        <span className="absolute top-2 size-3 -translate-1/2 rounded-full border-2 border-void bg-cyan shadow-[0_0_10px_#22d3ee]" style={{ left: `${x * 100}%` }} />
      </div>}
      <div className="flex gap-0.5">{ERAS.map((e, k) => <button key={e.id} type="button" title={l(e.name)} aria-label={l(e.name)} aria-current={k === era ? 'step' : undefined} className="group min-w-0 flex-1 cursor-pointer py-1.5" onClick={() => goEra(k)}><span className="relative block h-1.5 overflow-hidden rounded-full bg-white/14 group-hover:bg-white/30"><span className="absolute inset-y-0 left-0" style={{ width: `${k < era ? 100 : k === era ? f * 100 : 0}%`, background: e.color }} /></span></button>)}</div>
      <div className="mt-0.5 flex items-center gap-1">
        <IconButton side="top" icon={SkipBack} label={l(['Etapa anterior', 'Previous stage'])} disabled={era === 0} onClick={() => goEra(era - 1)} />
        <IconButton side="top" icon={playing ? Pause : Play} label={l(playing ? ['Pausar', 'Pause'] : ['Reproducir', 'Play'])} onClick={toggle} />
        <IconButton side="top" icon={SkipForward} label={l(['Etapa siguiente', 'Next stage'])} disabled={era === ERAS.length - 1} onClick={() => goEra(era + 1)} />
        <span className={`tnum mx-1 text-xs whitespace-nowrap text-mist ${roomy || low ? '' : 'max-sm:hidden'}`}>{era + 1} / {ERAS.length}</span>
        <span className="flex-1" />
        {!low && <label className="min-w-0"><span className="sr-only">{l(['Escala de tiempo', 'Time scale'])}</span><select value={kind} onChange={(e) => useHistory.setState({ scale: e.target.value as ScaleKind })} className="chip h-8 w-full max-w-64 truncate px-2 text-xs">{(Object.keys(AXES) as (keyof typeof AXES)[]).map((k) => <option key={k} value={k} className="bg-deep">{l(AXES[k].name)}</option>)}</select></label>}
        {typeof speechSynthesis !== 'undefined' && <IconButton side="top" icon={narration ? Mic : MicOff} label={l(['Narración', 'Narration'])} on={narration} onClick={() => useApp.setState({ narration: !narration })} />}
        <IconButton side="top" icon={Captions} label={l(['Subtítulos', 'Subtitles'])} on={captions} onClick={() => useHistory.setState({ captions: !captions })} />
      </div>
    </footer>
  )
}
