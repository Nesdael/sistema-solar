/** Vida de una estrella, de la nube al resto que deja, y el futuro del Sol. */
import { ArrowLeft, Orbit, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { equilibrium } from '@/astronomy/starPhysics'
import { engulfed, HEAVY, HOLE, MASS_MAX, MASS_MIN, orbitThen, stateAt, SUN_AGE, zams, type StageId } from '@/astronomy/stellarLife'
import type { L } from '@/data/types'
import { SAMPLES, STAGES } from '@/data/stellarLife'
import { choose, goStage, nowOf, span, sunToday, tickLife, useLife } from '@/engine/life'
import { isLite } from '@/engine/quality'
import { useT } from '@/i18n'
import { LifeView } from '@/scene/life'
import { useApp } from '@/store/useApp'
import { IconButton, useMedia } from './common'
import { km, num } from './format'
import { Part, Row } from './labParts'

type Lang = 'es' | 'en'
const leave = (): void => useApp.setState({ life: false })
const SPEEDS = [0.5, 1, 2, 4]

/** Años en palabras, sin exceso de cifras. */
export function years(v: number, lang: Lang): string {
  const n = Math.abs(v), es = lang === 'es', t = (x: number): string => num(x, lang)
  if (n >= 1e12) return `${t(n / 1e12)} ${es ? 'billones de años' : 'trillion years'}`
  if (n >= 1e9) return es ? `${t(n / 1e6)} millones de años` : `${t(n / 1e9)} billion years`
  if (n >= 1e6) return `${t(n / 1e6)} ${es ? (t(n / 1e6) === '1' ? 'millón de años' : 'millones de años') : 'million years'}`
  if (n >= 1) return `${t(Math.round(n))} ${es ? 'años' : 'years'}`
  return `${t(n * 365.25)} ${es ? 'días' : 'days'}`
}

/** «1 Sol», «2,5 soles». */
const suns = (v: number, lang: Lang, digits = 3): string => { const n = num(v, lang, digits); return `${n} ${n === '1' ? (lang === 'es' ? 'Sol' : 'Sun') : lang === 'es' ? 'soles' : 'Suns'}` }

export default function StarLife() {
  const { l } = useT(), low = useMedia('(max-height: 500px)'), roomy = useMedia('(min-width: 860px) and (min-height: 501px)')
  const gl = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), view = useRef<LifeView | null>(null), [open, setOpen] = useState(true)
  useEffect(() => {
    const v = (view.current = new LifeView(gl.current!, over.current!)), el = box.current!
    const fit = (): void => { const q = useApp.getState().resolved, lite = isLite(q); v.resize(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, lite ? 0.7 : 1), lite ? 26 : q === 'medium' ? 38 : 52) }
    const watch = new ResizeObserver(fit)
    watch.observe(el); fit()
    let frame = 0, last = performance.now()
    const loop = (now: number): void => { frame = requestAnimationFrame(loop); tickLife(Math.min(0.1, (now - last) / 1000)); last = now; v.frame(now / 1000, useApp.getState().reducedMotion) }
    frame = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); v.dispose(); view.current = null }
  }, [])
  useEffect(() => { if (view.current) view.current.shift = roomy ? { x: -0.23, y: 0.1 } : low ? { x: -0.36, y: 0.06 } : { x: 0, y: open ? 0.42 : 0.12 }; if (over.current) over.current.dataset.rule = String(roomy ? innerHeight - 130 : low ? innerHeight - 78 : 110) }, [roomy, low, open])
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if ((e.target as HTMLElement).closest('input,select,textarea')) return
      const s = useLife.getState()
      if (e.key === 'Escape') leave()
      else if (e.code === 'Space' && !(e.target as HTMLElement).matches('button:focus-visible')) { e.preventDefault(); toggle() }
      else if (e.code === 'ArrowRight') goStage(s.stage + 1)
      else if (e.code === 'ArrowLeft') goStage(s.f > 0.08 ? s.stage : s.stage - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  return (
    <div role="main" className="fixed inset-0 z-30 bg-void">
      <Drag view={view}><div ref={box} className="absolute inset-0"><canvas ref={gl} role="img" aria-label={l(['Estrella', 'Star'])} className="absolute inset-0 size-full" /><canvas ref={over} aria-hidden className="absolute inset-0 size-full" /></div></Drag>
      <div className="pointer-events-none absolute inset-0">
        <header className="absolute inset-x-3 top-3 flex items-start gap-2 min-[860px]:inset-x-4 min-[860px]:top-4">
          <div className="glass pointer-events-auto flex min-w-0 items-center gap-1 rounded-xl p-0.5 pr-3"><IconButton icon={ArrowLeft} label={l(['Volver al universo', 'Back to the universe'])} onClick={leave} /><h1 className="truncate font-display text-base font-medium">{l(['Vida de una estrella', 'Life of a star'])}</h1></div>
        </header>
        <aside className={`glass pointer-events-auto absolute overflow-y-auto rounded-2xl p-4 text-[0.8125rem] ${low ? 'top-3 right-3 bottom-21 w-[38vw]' : roomy ? 'top-4 right-4 max-h-[calc(100dvh-8.75rem)] w-[min(350px,34vw)]' : `inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+100px)] ${open ? 'max-h-[42dvh]' : 'max-h-14 overflow-hidden'}`}`}>
          {!roomy && !low && <button type="button" className="chip float-right ml-2 h-8" aria-expanded={open} onClick={() => setOpen(!open)}>{l(open ? ['Plegar', 'Collapse'] : ['Abrir', 'Open'])}</button>}
          <Panel />
        </aside>
        <Timeline low={low} />
      </div>
    </div>
  )
}
const toggle = (): void => { const s = useLife.getState(); if (!s.playing && s.stage === s.stages.length - 1 && s.f >= 1) useLife.setState({ stage: 0, f: 0, playing: true }); else useLife.setState({ playing: !s.playing }) }

function Drag({ view, children }: { view: React.RefObject<LifeView | null>; children: React.ReactNode }) {
  const at = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef(0)
  const zoom = (k: number): void => { const v = view.current; if (v) v.dist = Math.max(5, Math.min(24, v.dist * k)) }
  const down = (e: ReactPointerEvent): void => { e.currentTarget.setPointerCapture(e.pointerId); at.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch.current = 0 }
  const move = (e: ReactPointerEvent): void => {
    const p = at.current.get(e.pointerId), v = view.current
    if (!p || !v) return
    if (at.current.size === 1) { v.yaw -= (e.clientX - p.x) * 0.006; v.pitch = Math.max(-1.45, Math.min(1.45, v.pitch + (e.clientY - p.y) * 0.006)) }
    p.x = e.clientX; p.y = e.clientY
    if (at.current.size === 2) { const [a, b] = [...at.current.values()] as [{ x: number; y: number }, { x: number; y: number }], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch.current) zoom(pinch.current / Math.max(1, d)); pinch.current = d }
  }
  const up = (e: ReactPointerEvent): void => { at.current.delete(e.pointerId); pinch.current = 0 }
  return <div className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={(e) => zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0015))}>{children}</div>
}

function Panel() {
  const { l, lang } = useT(), mass = useLife((s) => s.mass), sun = useLife((s) => s.sun), stages = useLife((s) => s.stages), stage = useLife((s) => s.stage), planets = useLife((s) => s.planets)
  // El panel se renueva a pasos, no en cada fotograma.
  useLife((s) => Math.round(s.f * 60))
  const st = stages[stage]!, info = STAGES[st.id], n = nowOf(), gas = st.id === 'cloud', dead = st.id === 'hole', lasts = st.end - st.start
  const age = sun && st.id !== 'cloud' && st.id !== 'proto' && st.id !== 'pre' ? n.age - SUN_AGE : null
  return (
    <div className="space-y-3.5">
      <div role="group" aria-label={l(['Estrella', 'Star'])} className="flex flex-wrap gap-1.5">{SAMPLES.map((x) => <button key={x.mass} type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={x.sun ? sun : !sun && mass === x.mass} onClick={() => choose(x.mass, x.sun)}>{l(x.name)}</button>)}</div>
      <label className="block"><span className="flex justify-between gap-2"><span>{l(['Masa inicial', 'Initial mass'])}</span><span className="tnum text-cyan">{suns(mass, lang, 2)}</span></span>
        <input type="range" min={Math.log(MASS_MIN)} max={Math.log(MASS_MAX)} step={0.01} value={Math.log(mass)} onChange={(e) => { const m = Math.exp(+e.target.value); choose(+m.toPrecision(2)) }} className="mt-1.5 w-full" /></label>
      <button type="button" className="chip h-9 border-cyan/40" onClick={sunToday}>{l(['El futuro de nuestro Sol', 'The future of our Sun'])}</button>
      <section aria-live="polite" className="border-t border-white/8 pt-3">
        <h2 className="font-display text-lg font-medium">{l(info.name)}</h2>
        <p className="mt-1.5 leading-relaxed">{l((sun && info.sun) || info.text)}</p>
      </section>
      <dl className="space-y-1.5">
        <Row label={l(st.last ? ['Edad', 'Age'] : ['Dura unos', 'Lasts about'])} value={st.last ? years(n.age, lang) : st.id === 'supernova' ? l(['meses de brillo', 'months of brightness']) : years(lasts, lang)} />
        {age !== null && <Row hot label={l(Math.abs(age) < 2e7 ? ['Momento', 'Moment'] : age < 0 ? ['Hace', 'Ago'] : ['Dentro de', 'From now'])} value={Math.abs(age) < 2e7 ? l(['Hoy', 'Today']) : years(age, lang)} />}
        {!gas && !dead && <Row label={l(['Temperatura de la superficie', 'Surface temperature'])} value={`${num(Math.round(n.T), lang)} K`} />}
        {!gas && !dead && <Row label={l(['Brillo', 'Brightness'])} value={suns(n.L, lang)} />}
        {!gas && <Row label={l(['Radio', 'Radius'])} value={n.R < 0.05 || dead ? km(n.R * 695700, lang) : suns(n.R, lang)} />}
        <Row label={l(['Masa', 'Mass'])} value={suns(n.M, lang)} />
      </dl>
      {sun && st.start >= 0 && <Worlds planets={planets} />}
      <Diagram />
      <Part title={l(['Qué es real y qué no', 'What is real and what is not'])}>
        <p className="mt-2 leading-relaxed text-mist">{l(sun ? ['Las cifras del Sol son las del modelo de Schröder y Smith (2008), hasta que se queda sin capas. Otros modelos dan tamaños y fechas algo distintos.', 'The Sun’s figures come from the Schröder and Smith (2008) model, until it loses its layers. Other models give somewhat different sizes and dates.'] : ['Modelo sencillo de una estrella sola, sin girar y con la composición del Sol. Las duraciones y el nacimiento salen de ajustes publicados; los valores intermedios son típicos.', 'A simple model of a single, non-rotating star with the Sun’s composition. Durations and birth come from published fits; the values in between are typical.'])}</p>
        {!sun && mass >= HEAVY && <p className="mt-2 leading-relaxed text-mist">{l([`Los límites no son exactos: por debajo de unas ${HOLE} masas solares suele quedar una estrella de neutrones, y por encima, un agujero negro. La masa final es muy incierta.`, `The limits are not exact: below about ${HOLE} solar masses a neutron star usually remains, and above that, a black hole. The final mass is very uncertain.`])}</p>}
        <p className="mt-2 leading-relaxed text-mist">{l(['El dibujo es una recreación. Los tamaños se comprimen para que quepan: fíjate en la regla y en la línea de puntos. El tiempo avanza a distinto ritmo en cada etapa.', 'The picture is an artist’s view. Sizes are compressed to fit: check the ruler and the dotted line. Time runs at a different pace in each stage.'])}</p>
      </Part>
    </div>
  )
}

/** Qué les pasa a los planetas cercanos mientras el Sol cambia. */
function Worlds({ planets }: { planets: boolean }) {
  const { l, lang } = useT(), s = useLife.getState(), n = nowOf(s)
  const rows: [L, number][] = [[['Mercurio', 'Mercury'], 0.387], [['Venus', 'Venus'], 0.723], [['La Tierra', 'Earth'], 1], [['Marte', 'Mars'], 1.524], [['Júpiter', 'Jupiter'], 5.203]]
  return (
    <div className="border-t border-white/8 pt-3">
      <div className="mb-1.5 flex items-center justify-between gap-2"><h3 className="text-mist">{l(['Los planetas entonces', 'The planets by then'])}</h3><button type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={planets} onClick={() => useLife.setState({ planets: !planets })}><Orbit size={14} />{l(['Ver sus órbitas', 'Show their orbits'])}</button></div>
      <ul className="space-y-1">{rows.map(([name, au]) => { const gone = engulfed(s.stages, s.stage, s.f, au), a = orbitThen(au, n.M), t = equilibrium(n.L, a) - 273.15; return <li key={name[0]} className="flex justify-between gap-3"><span className={gone ? 'text-mist line-through' : ''}>{l(name)}</span><span className={`tnum ${gone ? 'text-[#ffb28a]' : t > 100 ? 'text-[#ffd79a]' : ''}`}>{gone ? l(['Dentro del Sol', 'Inside the Sun']) : `${num(a, lang, 2)} ${lang === 'es' ? 'UA' : 'AU'} · ${num(Math.round(t), lang)} °C`}</span></li> })}</ul>
      <p className="mt-2 leading-relaxed text-mist">{l(['Temperaturas sin contar el efecto invernadero. Las órbitas se ensanchan al perder masa el Sol.', 'Temperatures without the greenhouse effect. Orbits widen as the Sun loses mass.'])}</p>
    </div>
  )
}

const HR = { w: 318, h: 208, l: 34, r: 8, t: 8, b: 30 }, X = (T: number): number => HR.l + ((Math.log10(200000) - Math.log10(Math.max(600, Math.min(200000, T)))) / (Math.log10(200000) - Math.log10(600))) * (HR.w - HR.l - HR.r), Y = (Lum: number): number => HR.t + ((6.5 - Math.log10(Math.max(1e-6, Math.min(3e6, Lum)))) / 12.5) * (HR.h - HR.t - HR.b)
const SKIP: StageId[] = ['cloud', 'supernova', 'neutron', 'hole']
const BELT = [0.08, 0.12, 0.2, 0.4, 0.7, 1, 1.5, 2.5, 5, 10, 20, 40, 60].map((m) => { const z = zams(m); return `${X((5772 * z.L ** 0.25) / Math.sqrt(z.R)).toFixed(1)},${Y(z.L).toFixed(1)}` }).join(' ')
/** Diagrama de Hertzsprung-Russell con el camino de esta estrella. */
function Diagram() {
  const { l } = useT(), stages = useLife((s) => s.stages), stage = useLife((s) => s.stage), n = nowOf(), on = !SKIP.includes(stages[stage]!.id)
  const path = (from: number, to: number): string => stages.slice(from, to).filter((s) => !SKIP.includes(s.id)).flatMap((s) => Array.from({ length: 13 }, (_, i) => { const p = stateAt(s, i / 12); return `${X(p.T).toFixed(1)},${Y(p.L).toFixed(1)}` })).join(' ')
  return (
    <figure className="border-t border-white/8 pt-3">
      <figcaption className="mb-1.5 text-mist">{l(['Su camino en el diagrama de temperatura y brillo', 'Its path on the temperature–brightness diagram'])}</figcaption>
      <svg viewBox={`0 0 ${HR.w} ${HR.h}`} className="w-full" role="img" aria-label={l(['Diagrama de Hertzsprung-Russell', 'Hertzsprung–Russell diagram'])}>
        <rect x={HR.l} y={HR.t} width={HR.w - HR.l - HR.r} height={HR.h - HR.t - HR.b} fill="rgb(255 255 255/.03)" />
        {[1e6, 1e3, 1, 1e-3, 1e-6].map((v) => <g key={v}><line x1={HR.l} x2={HR.w - HR.r} y1={Y(v)} y2={Y(v)} stroke="rgb(255 255 255/.08)" /><text x={HR.l - 5} y={Y(v) + 3.5} textAnchor="end" fontSize="10" fill="#94a3b8">10{v === 1 ? '⁰' : { 1e6: '⁶', 1e3: '³', 1e-3: '⁻³', 1e-6: '⁻⁶' }[v]}</text></g>)}
        {[100000, 30000, 10000, 3000, 1000].map((v) => <text key={v} x={X(v)} y={HR.h - 16} textAnchor="middle" fontSize="10" fill="#94a3b8">{v >= 1000 ? `${v / 1000}k` : v}</text>)}
        <text x={(HR.l + HR.w) / 2} y={HR.h - 3} textAnchor="middle" fontSize="10" fill="#94a3b8">{l(['Temperatura (K) · más caliente a la izquierda', 'Temperature (K) · hotter to the left'])}</text>
        <polyline points={BELT} fill="none" stroke="#ffd98a" strokeOpacity=".28" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={path(0, stages.length)} fill="none" stroke="#94a3b8" strokeOpacity=".45" strokeWidth="1.2" strokeLinejoin="round" />
        <polyline points={path(0, stage)} fill="none" stroke="#22d3ee" strokeWidth="1.8" strokeLinejoin="round" />
        {on && <circle cx={X(n.T)} cy={Y(n.L)} r="5" fill="#22d3ee" stroke="#030712" strokeWidth="2" />}
      </svg>
    </figure>
  )
}

function Timeline({ low }: { low: boolean }) {
  const { l, lang } = useT(), stages = useLife((s) => s.stages), stage = useLife((s) => s.stage), f = useLife((s) => s.f), playing = useLife((s) => s.playing), speed = useLife((s) => s.speed), wide = useMedia('(min-width: 860px)'), w = span(stages), n = nowOf()
  return (
    <footer className={`glass pointer-events-auto absolute inset-x-3 rounded-2xl px-3 ${low ? 'bottom-3 py-1.5' : 'bottom-[max(12px,env(safe-area-inset-bottom))] py-2.5 min-[860px]:inset-x-4 min-[860px]:bottom-4'}`}>
      <div className="flex gap-1">{stages.map((s, i) => (
        <button key={s.id} type="button" title={l(STAGES[s.id].name)} aria-label={l(STAGES[s.id].name)} aria-current={i === stage ? 'step' : undefined} style={{ width: `${w[i]! * 100}%` }} className="group min-w-0 cursor-pointer py-1 text-left" onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); goStage(i, e.detail ? Math.max(0, Math.min(0.98, (e.clientX - b.left) / b.width)) : 0) }}>
          <span className="relative block h-2 overflow-hidden rounded-full bg-white/12 group-hover:bg-white/22"><span className="absolute inset-y-0 left-0" style={{ width: `${i < stage ? 100 : i === stage ? f * 100 : 0}%`, background: STAGES[s.id].color }} /></span>
          {wide && !low && <span className={`mt-1 block truncate text-xs ${i === stage ? 'text-snow' : 'text-mist'}`}>{l(STAGES[s.id].short)}</span>}
        </button>
      ))}</div>
      <div className="mt-1 flex items-center gap-1">
        <IconButton side="top" icon={SkipBack} label={l(['Etapa anterior', 'Previous stage'])} disabled={stage === 0} onClick={() => goStage(stage - 1)} />
        <IconButton side="top" icon={playing ? Pause : Play} label={l(playing ? ['Pausar', 'Pause'] : ['Reproducir', 'Play'])} onClick={toggle} />
        <IconButton side="top" icon={SkipForward} label={l(['Etapa siguiente', 'Next stage'])} disabled={stage === stages.length - 1} onClick={() => goStage(stage + 1)} />
        <button type="button" className="chip mx-1 h-8 px-2 text-xs" aria-label={`${l(['Velocidad', 'Speed'])}: ${speed}×`} onClick={() => useLife.setState({ speed: SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]! })}>{num(speed, lang)}×</button>
        <p className="tnum ml-auto min-w-0 truncate text-right text-xs text-mist"><span className="text-snow">{l(STAGES[stages[stage]!.id].short)}</span> · {n.age < 0 ? `${years(n.age, lang)} ${l(['antes de la fusión', 'before fusion'])}` : years(n.age, lang)}</p>
      </div>
    </footer>
  )
}
