/** Pantalla del laboratorio «¿Qué pasaría si…?»: lista de escenarios, controles, datos y edición de cuerpos. */
import { Activity, ArrowLeft, ArrowUpRight, Bookmark, Crosshair, Magnet, Pause, Play, RotateCcw, Spline, Trash2, Undo2, Waypoints } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { AU_KM, type Vec3 } from '@/astronomy/constants'
import { density, EARTH_SUN, escapeKms, G, hostOf, KMS, orbitOf, surfaceG } from '@/astronomy/gravity'
import type { L } from '@/data/types'
import { n2, SCENARIOS, scenarioOf, time, unit, type LabBody, type Param } from '@/data/whatIf'
import { bodyOf, dropSaved, editBody, lab, LAB_RATES, loadSaved, openScenario, removeBody, restart, saveLab, useLab } from '@/engine/lab'
import { useT } from '@/i18n'
import { labScreen, labTags, LabScene } from '@/scene/LabScene'
import { useApp } from '@/store/useApp'
import { IconButton, useMedia } from './common'

const TEXT = {
  title: ['¿Qué pasaría si…?', 'What if…?'], exit: ['Volver al universo', 'Back to the universe'], list: ['Escenarios', 'Scenarios'], canvas: ['Simulación del laboratorio', 'Laboratory simulation'],
  play: ['Reproducir', 'Play'], pause: ['Pausar', 'Pause'], restart: ['Empezar de nuevo', 'Start over'], back: ['Hacia atrás en el tiempo', 'Backwards in time'], speed: ['Velocidad', 'Speed'], perSecond: ['por segundo', 'per second'],
  trails: ['Estelas', 'Trails'], vectors: ['Velocidades', 'Velocities'], forces: ['Fuerzas', 'Forces'], predict: ['Trayectoria prevista', 'Predicted path'],
  data: ['Datos', 'Data'], bodies: ['Cuerpos', 'Bodies'], energy: ['Energía y momento', 'Energy and momentum'], limits: ['Qué se simplifica', 'What is simplified'], saved: ['Guardados', 'Saved'], save: ['Guardar este momento', 'Save this moment'], load: ['Abrir', 'Open'], drop: ['Borrar', 'Delete'],
  slow: ['Este equipo no puede ir más deprisa con tantos detalles: el tiempo pasa más lento de lo pedido.', 'This device cannot go any faster at this level of detail: time runs slower than requested.'],
  follow: ['Seguir', 'Follow'], center: ['Mirar al centro', 'Look at the centre'], remove: ['Quitar', 'Remove'], done: ['Listo', 'Done'], edit: ['Cambiar sus propiedades', 'Change its properties'], waiting: ['Ocurrirá en', 'It will happen in'], happened: ['Ya ha ocurrido', 'It has happened'],
  mass: ['Masa', 'Mass'], radius: ['Radio', 'Radius'], density: ['Densidad', 'Density'], position: ['Posición', 'Position'], velocity: ['Velocidad', 'Speed'], heading: ['Dirección', 'Direction'], ecc: ['Excentricidad', 'Eccentricity'], spin: ['Rotación', 'Rotation'], tilt: ['Inclinación del eje', 'Axial tilt'], temp: ['Temperatura', 'Temperature'], lum: ['Luminosidad', 'Luminosity'],
  around: ['Gira alrededor de', 'Orbits'], year: ['Da la vuelta en', 'Period'], gravity: ['Gravedad en la superficie', 'Surface gravity'], escape: ['Velocidad de escape', 'Escape velocity'],
  kinetic: ['Cinética', 'Kinetic'], potential: ['Potencial', 'Potential'], drift: ['Error del cálculo', 'Calculation error'], angular: ['Momento angular', 'Angular momentum'], energyNote: ['La energía cambia de una forma a otra, pero la suma se mantiene. En un choque, una parte pasa a calor.', 'Energy changes from one form to the other, but the total stays the same. In a collision, part of it turns into heat.'],
  hit: ['Choque', 'Collision'],
} satisfies Record<string, L>

/** Posición de una barra, de 0 a 1000, para barras normales y logarítmicas. */
const toBar = (p: Param, v: number): number => (p.log ? (Math.log(v / p.min) / Math.log(p.max / p.min)) * 1000 : v)
const fromBar = (p: Param, x: number): number => (p.log ? Math.round((p.min * (p.max / p.min) ** (x / 1000)) / p.step) * p.step : x)

export default function LabView() {
  const { l } = useT()
  const id = useLab((s) => s.id), done = useLab((s) => s.done), selected = useLab((s) => s.selected), read = useLab((s) => s.read), values = useLab((s) => s.values)
  const wide = useMedia('(min-width: 1100px)'), roomy = useMedia('(min-width: 760px) and (min-height: 501px)'), low = useMedia('(max-height: 500px)')
  const s = scenarioOf(id)!, panel = useRef<HTMLDivElement>(null)

  const asked = useApp((x) => x.whatIf)
  useEffect(() => { if (asked && (asked !== useLab.getState().id || lab.version === 0)) openScenario(asked) }, [asked])
  useEffect(() => { panel.current?.scrollTo({ top: 0 }) }, [id, selected])
  useEffect(() => {
    const down = (e: KeyboardEvent): void => {
      const el = e.target as HTMLElement, st = useLab.getState()
      if (e.key === 'Escape') { if (st.selected) useLab.setState({ selected: null }); else leaveLab(); return }
      if (el.closest('input,select,textarea') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Space') { if (el.closest('button') && el.matches(':focus-visible')) return; e.preventDefault(); useLab.setState({ playing: !st.playing }) }
      else if (e.key === 'r') restart()
    }
    addEventListener('keydown', down)
    return () => removeEventListener('keydown', down)
  }, [])

  const side = roomy || low ? (low ? 0.4 : Math.min(360, innerWidth * 0.36) / innerWidth) - (wide ? 250 / innerWidth : 0) : 0
  return (
    <div role="main" className="fixed inset-0 z-30 bg-void">
      <Pad><LabScene side={side} foot={roomy || low ? 0.06 : 0.44} label={l(TEXT.canvas)} /></Pad>
      <Tags />
      <div className="pointer-events-none absolute inset-0">
        <header className="absolute inset-x-3 top-3 flex flex-wrap items-center gap-2 min-[760px]:inset-x-4 min-[760px]:top-4">
          <div className="glass pointer-events-auto flex min-w-0 items-center gap-1 rounded-xl p-0.5 pr-3 max-[600px]:w-full">
            <IconButton icon={ArrowLeft} label={l(TEXT.exit)} onClick={leaveLab} />
            {wide ? <h1 className="font-display text-base font-medium">{l(TEXT.title)}</h1> : (
              <select aria-label={l(TEXT.list)} value={id} onChange={(e) => go(e.target.value)} className="h-9 min-w-0 flex-1 truncate bg-transparent font-display text-sm font-medium [&>option]:bg-deep">{SCENARIOS.map((x) => <option key={x.id} value={x.id}>{l(x.name)}</option>)}</select>
            )}
          </div>
          <div className="flex-1" />
          <Shows />
        </header>
        {wide && (
          <nav aria-label={l(TEXT.list)} className="glass pointer-events-auto absolute top-20 left-4 max-h-[calc(100dvh-190px)] w-[250px] overflow-y-auto rounded-2xl p-1.5">
            {SCENARIOS.map((x) => <button key={x.id} type="button" aria-current={x.id === id} onClick={() => go(x.id)} className="block w-full rounded-lg px-3 py-2.5 text-left leading-snug transition-colors hover:bg-white/8 aria-[current=true]:bg-electric/20 aria-[current=true]:text-cyan">{l(x.name)}</button>)}
          </nav>
        )}
        <aside ref={panel} className={`glass pointer-events-auto absolute overflow-y-auto rounded-2xl p-4 ${low ? 'top-16 right-3 bottom-3 w-[40vw]' : roomy ? 'top-20 right-4 max-h-[calc(100dvh-190px)] w-[min(360px,36vw)]' : 'inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+64px)] max-h-[42dvh]'}`}>
          {selected && bodyOf(selected) ? <BodyCard id={selected} /> : (
            <>
              <h2 className="font-display text-lg leading-tight font-medium">{l(s.name)}</h2>
              <p className="mt-2 leading-relaxed text-snow/85">{l(s.text)}</p>
              {s.event && <p role="status" className={`mt-3 rounded-lg px-3 py-2 ${done ? 'bg-electric/15 text-cyan' : 'bg-white/6 text-mist'}`}>{done ? `${l(TEXT.happened)}: ${l(s.event.name)}` : `${l(s.event.name)}. ${l(TEXT.waiting)} ${l(unit(n2(Math.max(0, s.event.at - read.day), 1), ['días', 'days']))}`}</p>}
              {s.params?.map((p, i) => (
                <label key={p.name[1]} className="mt-3 block">
                  <span className="flex justify-between gap-3"><span>{l(p.name)}</span><span className="tnum text-cyan">{l(unit(n2(values[i] ?? p.value), p.unit))}</span></span>
                  <input type="range" className="mt-1 w-full" min={p.log ? 0 : p.min} max={p.log ? 1000 : p.max} step={p.log ? 1 : p.step} value={toBar(p, values[i] ?? p.value)} onChange={(e) => openScenario(id, values.map((v, k) => (k === i ? fromBar(p, +e.target.value) : v)))} />
                </label>
              ))}
              <dl className="mt-4 space-y-1.5">{s.facts(read.bodies, values).map((f) => <Row key={f.label[1]} label={l(f.label)} value={l(f.value)} hot={f.hot} />)}</dl>
              <Impacts />
              <Part title={l(TEXT.bodies)}><BodyList /></Part>
              <Part title={l(TEXT.energy)}><Energy /></Part>
              <Part title={l(TEXT.saved)}><SavedList /></Part>
              <h3 className="mt-4 mb-1 text-xs text-mist">{l(TEXT.limits)}</h3>
              <p className="text-xs leading-relaxed text-mist">{l(s.limits)}</p>
            </>
          )}
        </aside>
        <TimeBox low={low} roomy={roomy} />
      </div>
    </div>
  )
}

const go = (id: string): void => useApp.setState({ whatIf: id })
function leaveLab(): void { useApp.setState({ whatIf: null }) }

/** Gestos sobre la escena: girar, acercar y elegir. */
function Pad({ children }: { children: React.ReactNode }) {
  const at = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0), last = useRef({ t: 0, id: '' })
  const down = (e: ReactPointerEvent): void => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); at.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (at.current.size === 1) moved.current = 0 }
  const span = (): number => { const [a, b] = [...at.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  const zoom = (k: number): void => { const g = lab.cam.goal; g.dist = Math.max(0.00008, Math.min(400, g.dist * k)) }
  const move = (e: ReactPointerEvent): void => {
    const p = at.current.get(e.pointerId)
    if (!p) return
    const before = span(), dx = e.clientX - p.x, dy = e.clientY - p.y
    p.x = e.clientX; p.y = e.clientY
    moved.current += Math.abs(dx) + Math.abs(dy)
    if (at.current.size === 2) { const now = span(); if (now && before) zoom(before / now) } else { const g = lab.cam.goal; g.yaw += dx * 0.006; g.pitch = Math.max(-1.5, Math.min(1.5, g.pitch + dy * 0.006)) }
  }
  const up = (e: ReactPointerEvent): void => {
    const tap = at.current.size === 1 && moved.current < 8 && e.type === 'pointerup'
    at.current.delete(e.pointerId)
    if (!tap) return
    let best = '', far = 24
    for (const [id, p] of labScreen) { const d = Math.hypot(p.x - e.clientX, p.y - e.clientY) - p.r; if (d < far && bodyOf(id)) { far = d; best = id } }
    const now = performance.now(), twice = best !== '' && last.current.id === best && now - last.current.t < 350
    last.current = { t: now, id: best }
    useLab.setState({ selected: best || null, ...(twice ? { focus: best } : {}) })
  }
  return <div className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={(e) => zoom(Math.exp(Math.max(-90, Math.min(90, e.deltaY)) * 0.0022))}>{children}</div>
}

function Tags() {
  const { l } = useT()
  // Solo cambia cuando aparece o desaparece un cuerpo: la posición la pone la escena.
  const ids = useLab((s) => s.read.bodies.filter((b) => b.m > 0).map((b) => `${b.id}\t${l(b.name)}`).join('\n')), selected = useLab((s) => s.selected)
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {ids.split('\n').filter(Boolean).map((x) => { const [id = '', name] = x.split('\t'); return <button key={id} type="button" ref={(el) => { if (el) labTags.set(id, el); else labTags.delete(id) }} onClick={() => useLab.setState({ selected: id })} onDoubleClick={() => useLab.setState({ focus: id })} style={{ opacity: 0 }} className={`absolute top-0 left-0 rounded px-1 font-display text-[.8125rem] whitespace-nowrap [text-shadow:0_0_6px_#000,0_1px_2px_#000] ${selected === id ? 'text-cyan' : 'text-snow/90'}`}>{name}</button> })}
    </div>
  )
}

function Shows() {
  const { l } = useT()
  const trails = useLab((s) => s.trails), vectors = useLab((s) => s.vectors), forces = useLab((s) => s.forces), predict = useLab((s) => s.predict), centered = useLab((s) => s.focus === 'center')
  const set = useLab.setState
  return (
    <div className="glass pointer-events-auto flex shrink-0 rounded-xl p-0.5">
      <IconButton icon={Spline} label={l(TEXT.trails)} on={trails} onClick={() => set({ trails: !trails })} />
      <IconButton icon={ArrowUpRight} label={l(TEXT.vectors)} on={vectors} onClick={() => set({ vectors: !vectors })} />
      <IconButton icon={Magnet} label={l(TEXT.forces)} on={forces} onClick={() => set({ forces: !forces })} />
      <IconButton icon={Waypoints} label={l(TEXT.predict)} on={predict} onClick={() => set({ predict: !predict })} />
      <IconButton icon={Crosshair} label={l(TEXT.center)} on={centered} onClick={() => { set({ focus: 'center' }); lab.cam.goal.dist = Math.max(lab.cam.goal.dist, lab.scenario.focus === 'center' ? lab.scenario.dist : 3) }} />
    </div>
  )
}

function TimeBox({ low, roomy }: { low: boolean; roomy: boolean }) {
  const { l } = useT()
  const playing = useLab((s) => s.playing), back = useLab((s) => s.back), rate = useLab((s) => s.rate), day = useLab((s) => s.read.day), slow = useLab((s) => s.slow)
  const i = Math.max(0, LAB_RATES.findIndex((r) => r >= rate))
  return (
    <footer className={`pointer-events-auto absolute ${low ? 'bottom-3 left-3 w-[52vw]' : roomy ? 'bottom-4 left-1/2 w-[min(560px,92vw)] -translate-x-1/2' : 'inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))]'}`}>
      {slow && playing && <p role="status" className="glass mb-2 rounded-lg px-3 py-1.5 text-xs text-[#ffd79a]">{l(TEXT.slow)}</p>}
      <div className="glass flex items-center gap-1 rounded-xl px-1.5 py-1">
        <IconButton side="top" icon={playing ? Pause : Play} label={l(playing ? TEXT.pause : TEXT.play)} onClick={() => useLab.setState({ playing: !playing })} />
        <IconButton side="top" icon={RotateCcw} label={l(TEXT.restart)} onClick={restart} />
        <IconButton side="top" icon={Undo2} label={l(TEXT.back)} on={back} onClick={() => useLab.setState({ back: !back })} />
        <input type="range" min={0} max={LAB_RATES.length - 1} value={i} aria-label={l(TEXT.speed)} aria-valuetext={`${l(time(LAB_RATES[i]!))} ${l(TEXT.perSecond)}`} onChange={(e) => useLab.setState({ rate: LAB_RATES[+e.target.value]! })} className="mx-1 min-w-0 flex-1" />
        <span className="tnum shrink-0 pr-2 text-right text-xs leading-tight"><span className="block text-snow">{l(time(LAB_RATES[i]!))}/s</span><span className="block text-mist">{l(time(day))}</span></span>
      </div>
    </footer>
  )
}

const Row = ({ label, value, hot }: { label: string; value: string; hot?: boolean | undefined }) => <div className="flex items-baseline justify-between gap-3"><dt className="text-mist">{label}</dt><dd className={`tnum shrink-0 text-right ${hot ? 'text-[#ffb84d]' : ''}`}>{value}</dd></div>
const Part = ({ title, children }: { title: string; children: React.ReactNode }) => <details className="mt-3 border-t border-white/8 pt-3"><summary className="cursor-pointer text-snow/90">{title}</summary><div className="mt-2">{children}</div></details>

function BodyList() {
  const { l } = useT()
  const list = useLab((s) => s.read.bodies)
  return <ul className="flex flex-wrap gap-1.5">{list.filter((b) => b.m > 0).map((b) => <li key={b.id}><button type="button" className="chip" onClick={() => useLab.setState({ selected: b.id })}><span className="size-2 rounded-full" style={{ background: b.look === 'hole' ? '#000' : b.color, outline: '1px solid rgb(255 255 255 / .3)' }} />{l(b.name)}</button></li>)}</ul>
}

function Impacts() {
  const { l } = useT()
  const hits = useLab((s) => s.impacts), names = useRef(new Map<string, L>()), bodies = useLab((s) => s.read.bodies)
  for (const b of bodies) names.current.set(b.id, b.name)
  if (!hits.length) return null
  const name = (id: string): string => l(names.current.get(id) ?? [id, id])
  return <ul role="status" className="mt-3 space-y-1 rounded-lg bg-[#ffb84d]/10 px-3 py-2 text-[#ffd79a]">{hits.slice(-3).map((h) => <li key={h.gone + h.day}>{l(TEXT.hit)}: {name(h.into)} – {name(h.gone)}, {l(unit(n2(h.speed), 'km/s'))}</li>)}</ul>
}

function Energy() {
  const { l } = useT()
  const past = useLab((s) => s.energies), r = useLab((s) => s.read)
  const top = Math.max(1e-30, ...past.flatMap((e) => [e.kinetic, -e.potential])), line = (f: (e: { kinetic: number; potential: number }) => number): string => past.map((e, i) => `${((i / Math.max(1, past.length - 1)) * 300).toFixed(1)},${(35 - (f(e) / top) * 32).toFixed(1)}`).join(' ')
  // De masas solares·UA²/día² a julios, y del momento a kg·m²/s.
  const J = 1.98847e30 * (AU_KM * 1000 / 86400) ** 2, big = (v: number, u: string): string => { const e = v ? Math.floor(Math.log10(Math.abs(v))) : 0; return `${l(n2(v / 10 ** e))} × 10${String(e).replace(/./g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c] ?? '⁻')} ${u}` }
  return (
    <>
      <svg viewBox="0 0 300 70" className="w-full" aria-hidden><line x1="0" x2="300" y1="35" y2="35" stroke="rgb(148 163 184 / .3)" /><polyline points={line((e) => e.kinetic)} fill="none" stroke="#22d3ee" strokeWidth="1.5" /><polyline points={line((e) => e.potential)} fill="none" stroke="#8b5cf6" strokeWidth="1.5" /><polyline points={line((e) => e.kinetic + e.potential)} fill="none" stroke="#f8fafc" strokeWidth="1" strokeDasharray="4 3" /></svg>
      <dl className="mt-2 space-y-1">
        <Row label={`● ${l(TEXT.kinetic)}`} value={big(r.energy.kinetic * J, 'J')} /><Row label={`● ${l(TEXT.potential)}`} value={big(r.energy.potential * J, 'J')} />
        <Row label={l(TEXT.angular)} value={big(r.angular * J * 86400, 'kg·m²/s')} /><Row label={l(TEXT.drift)} value={`${Math.abs(r.drift) < 1e-8 ? '<0,000001'.replace(',', l([',', '.'])) : l(n2(Math.abs(r.drift) * 100))} %`} />
      </dl>
      <p className="mt-2 text-xs leading-relaxed text-mist"><Activity size={12} className="mr-1 inline" />{l(TEXT.energyNote)}</p>
    </>
  )
}

function SavedList() {
  const { l } = useT()
  const saved = useLab((s) => s.saved), day = useLab((s) => s.read.day), id = useLab((s) => s.id)
  return (
    <>
      <button type="button" className="chip" onClick={() => saveLab(`${l(scenarioOf(id)!.name).replace(/^¿(Y si|Qué pasaría si) |^What if /, '').replace(/\?$/, '')} · ${l(time(day))}`)}><Bookmark size={14} />{l(TEXT.save)}</button>
      <ul className="mt-2 space-y-1">{saved.map((s) => <li key={s.id} className="flex items-center gap-1"><button type="button" className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left hover:bg-white/8" onClick={() => { loadSaved(s); useApp.setState({ whatIf: s.from }) }}>{s.name}</button><IconButton icon={Trash2} label={l(TEXT.drop)} onClick={() => dropSaved(s.id)} /></li>)}</ul>
    </>
  )
}

/** Campo numérico: se aplica al salir o con Intro, para poder escribir con calma. */
function Num({ label, value, suffix, onSet, min, max }: { label: string; value: number; suffix: string; onSet: (v: number) => void; min?: number; max?: number }) {
  const { lang } = useT()
  const show = String(+value.toPrecision(5)), [text, setText] = useState<string | null>(null)
  const apply = (): void => { if (text === null) return; const v = Number(text.replace(',', '.')); setText(null); if (text.trim() && Number.isFinite(v)) onSet(Math.max(min ?? -Infinity, Math.min(max ?? Infinity, v))) }
  return (
    <label className="flex items-center justify-between gap-2"><span className="min-w-0 text-mist">{label}</span>
      <span className="flex shrink-0 items-center gap-1.5"><input inputMode="decimal" value={text ?? (lang === 'es' ? show.replace('.', ',') : show)} onFocus={(e) => { setText(e.target.value); e.target.select() }} onChange={(e) => setText(e.target.value)} onBlur={apply} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { e.stopPropagation(); setText(null) } }} className="tnum w-24 rounded-lg border border-white/15 bg-black/25 px-2 py-1 text-right" /><span className="w-14 text-xs text-mist">{suffix}</span></span>
    </label>
  )
}

function BodyCard({ id }: { id: string }) {
  const { l } = useT()
  const b = useLab((s) => s.read.bodies.find((x) => x.id === id)), all = useLab((s) => s.read.bodies), focus = useLab((s) => s.focus)
  if (!b) return null
  const host = hostOf(b, all) as LabBody | null, o = host ? orbitOf(b, host) : null, big = b.look === 'star' || b.look === 'hole', from = host ?? { p: [0, 0, 0] as Vec3, v: [0, 0, 0] as Vec3 }
  const r = b.p.map((x, i) => x - from.p[i]!) as Vec3, w = b.v.map((x, i) => x - from.v[i]!) as Vec3, v = Math.hypot(...w), flat = Math.hypot(w[0], w[1])
  const set = (c: Partial<LabBody>): void => editBody(id, c), speedTo = (n: Vec3): void => set({ v: n.map((x, i) => x + from.v[i]!) as Vec3 })
  // Cerca de su centro, la posición se da en miles de kilómetros.
  const near = Math.hypot(...r) < 0.05, scale = near ? AU_KM / 1000 : 1
  const reshape = (e: number): void => {
    if (!host || !o || o.a <= 0) return
    // La posición actual pasa a ser la más cercana de la nueva órbita, con el mismo semieje mayor.
    const d = Math.hypot(...r), u = r.map((x) => x / d) as Vec3, along = u[0] * w[0] + u[1] * w[1] + u[2] * w[2], t = w.map((x, i) => x - along * u[i]!) as Vec3, tl = Math.hypot(...t) || 1, q = o.a * (1 - e), sp = Math.sqrt((G * (b.m + host.m) * (1 + e)) / q)
    set({ p: u.map((x, i) => host.p[i]! + x * q) as Vec3, v: t.map((x, i) => host.v[i]! + (x / tl) * sp) as Vec3 })
  }
  return (
    <>
      <div className="flex items-start justify-between gap-2"><h2 className="font-display text-lg font-medium">{l(b.name)}</h2><button type="button" className="chip" onClick={() => useLab.setState({ selected: null })}>{l(TEXT.done)}</button></div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button type="button" className="chip" aria-pressed={focus === id} onClick={() => useLab.setState({ focus: focus === id ? 'center' : id })}><Crosshair size={14} />{l(TEXT.follow)}</button>
        <button type="button" className="chip" onClick={() => removeBody(id)}><Trash2 size={14} />{l(TEXT.remove)}</button>
      </div>
      <dl className="mt-3 space-y-1.5">
        {host && o && <><Row label={l(TEXT.around)} value={l(host.name)} /><Row label={l(TEXT.year)} value={l(time(o.period))} hot={o.a < 0} /></>}
        {b.look !== 'hole' && <Row label={l(TEXT.gravity)} value={l(unit(n2(surfaceG(b)), 'm/s²'))} />}
        {b.look !== 'hole' && <Row label={l(TEXT.escape)} value={l(unit(n2(escapeKms(b)), 'km/s'))} />}
      </dl>
      <h3 className="mt-4 mb-2 text-snow/90">{l(TEXT.edit)}</h3>
      <div className="space-y-2">
        <Num label={l(TEXT.mass)} value={big ? b.m : b.m / EARTH_SUN} suffix={l(big ? ['soles', 'suns'] : ['Tierras', 'Earths'])} min={0} max={big ? 1000 : 1e6} onSet={(x) => set({ m: big ? x : x * EARTH_SUN })} />
        <Num label={l(TEXT.radius)} value={b.r} suffix="km" min={0.1} max={1e9} onSet={(x) => set({ r: x })} />
        <Num label={l(TEXT.density)} value={density(b)} suffix="g/cm³" min={1e-6} max={1e18} onSet={(x) => { if (b.m > 0) set({ r: b.r * Math.cbrt(density(b) / x) }) }} />
        {(['x', 'y', 'z'] as const).map((k, i) => <Num key={k} label={`${l(TEXT.position)} ${k}`} value={Math.abs(r[i]! * scale) < 5e-5 ? 0 : r[i]! * scale} suffix={near ? l(['mil km', '10³ km']) : l(['UA', 'AU'])} onSet={(x) => { const p = [...b.p] as Vec3; p[i] = from.p[i]! + x / scale; set({ p }) }} />)}
        <Num label={l(TEXT.velocity)} value={v * KMS} suffix="km/s" min={0} max={3000} onSet={(x) => speedTo(v ? (w.map((y) => (y * x) / KMS / v) as Vec3) : [x / KMS, 0, 0])} />
        <Num label={l(TEXT.heading)} value={((Math.atan2(w[1], w[0]) * 180) / Math.PI + 360) % 360} suffix="°" onSet={(x) => speedTo([Math.cos((x * Math.PI) / 180) * flat, Math.sin((x * Math.PI) / 180) * flat, w[2]])} />
        {o && o.a > 0 && <Num label={l(TEXT.ecc)} value={o.e} suffix="" min={0} max={0.97} onSet={reshape} />}
        <Num label={l(TEXT.spin)} value={b.spin} suffix="h" onSet={(x) => set({ spin: x || 24 })} />
        <Num label={l(TEXT.tilt)} value={b.tilt} suffix="°" min={0} max={180} onSet={(x) => set({ tilt: x })} />
        {b.look === 'star' && <><Num label={l(TEXT.temp)} value={b.temp} suffix="K" min={1000} max={60000} onSet={(x) => set({ temp: x, lum: (b.r / 695700) ** 2 * (x / 5772) ** 4 })} /><Num label={l(TEXT.lum)} value={b.lum} suffix={l(['soles', 'suns'])} min={0} max={1e6} onSet={(x) => set({ lum: x, temp: 5772 * (x / (b.r / 695700) ** 2) ** 0.25 })} /></>}
      </div>
    </>
  )
}
