/** Exploración en primera persona de la superficie de otros mundos y de las nubes de los gigantes. */
import { ArrowDown, ArrowLeft, ArrowUp, ChevronsUp, Cloud, CloudOff, Flashlight, Moon, Pause, Plane, Play, Sun, Sunrise, Sunset, Tag } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { horizonKm, jump, type Moment } from '@/astronomy/ground'
import { dateFromJd } from '@/astronomy/time'
import { getBody } from '@/data'
import { GIANTS, GROUNDS, WALKABLE } from '@/data/grounds'
import type { L } from '@/data/types'
import { isLite } from '@/engine/quality'
import { airNow, EYES, goMoment, gr, GROUND_RATES, hop, land, lookAt, setFly, tickGround, turnHead, useGround } from '@/engine/walk'
import { useT } from '@/i18n'
import { WalkView } from '@/scene/walk'
import { useApp } from '@/store/useApp'
import { BodyIcon, IconButton, useMedia } from './common'
import { coords, km, num, simDate, simTime } from './format'
import { Part, Row } from './labParts'

type Lang = 'es' | 'en'
const RATE: Record<number, L> = { 1: ['Tiempo real', 'Real time'], 60: ['1 min/s', '1 min/s'], 600: ['10 min/s', '10 min/s'], 3600: ['1 h/s', '1 h/s'], 21600: ['6 h/s', '6 h/s'] }
const MOMENTS: { id: Moment; name: L; icon: typeof Sun }[] = [{ id: 'sunrise', name: ['Amanecer', 'Sunrise'], icon: Sunrise }, { id: 'noon', name: ['Mediodía', 'Noon'], icon: Sun }, { id: 'sunset', name: ['Atardecer', 'Sunset'], icon: Sunset }, { id: 'midnight', name: ['Medianoche', 'Midnight'], icon: Moon }]
const leave = (): void => useApp.setState({ walk: null })
const go = (id: string, site?: string): void => { useApp.setState({ walk: id }); land(id, site) }

/** Presión en la unidad que mejor se lee, y cuántas veces la de la Tierra. */
function pressureText(pa: number, lang: Lang, l: (t: L) => string): string {
  if (pa < 0.01) return l(['casi vacío', 'near vacuum'])
  if (pa >= 1e5) return `${num(pa / 1e5, lang)} ${l(['bares', 'bar'])}`
  return pa >= 100 ? `${num(pa / 100, lang)} hPa` : `${num(pa, lang, 2)} Pa`
}
const tempText = (k: number, lang: Lang): string => `${num(Math.round(k - 273.15), lang)} °C`

export default function Walk() {
  const id = useApp((s) => s.walk)!, { l } = useT(), low = useMedia('(max-height: 500px)'), roomy = useMedia('(min-width: 760px) and (min-height: 501px)'), touch = useMedia('(pointer: coarse)')
  const gl = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), view = useRef<WalkView | null>(null), ready = useGround((s) => s.ready), [open, setOpen] = useState(true), giant = id in GIANTS, here = useGround((s) => s.body) === id

  useEffect(() => { if (gr.body !== useApp.getState().walk) land(useApp.getState().walk!) }, [id])
  useEffect(() => {
    if (gr.body !== useApp.getState().walk || !gr.sky) land(useApp.getState().walk!)
    const v = (view.current = new WalkView(gl.current!, over.current!)), el = box.current!
    const fit = (): void => { const q = useApp.getState().resolved; v.resize(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, isLite(q) ? 1 : 1.5), q) }
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    fit()
    let frame = 0, last = performance.now(), body = gr.body
    const loop = (now: number): void => {
      frame = requestAnimationFrame(loop)
      const reduced = useApp.getState().reducedMotion
      if (body !== gr.body) { body = gr.body; fit() }
      tickGround((now - last) / 1000, reduced)
      last = now
      v.frame(now / 1000, reduced)
    }
    frame = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); v.dispose(); view.current = null; gr.sky = null }
  }, [])
  useEffect(() => {
    const k = gr.keys, clear = (): void => { Object.assign(k, { forward: 0, right: 0, up: 0, fast: false, slow: false }) }
    const typing = (e: KeyboardEvent): boolean => !!(e.target as HTMLElement).closest('input,select,textarea')
    const held = new Set<string>()
    const apply = (): void => {
      const on = (...c: string[]): number => (c.some((x) => held.has(x)) ? 1 : 0)
      k.forward = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'); k.right = on('KeyD') - on('KeyA'); k.up = on('Space') - on('KeyC'); k.fast = !!on('ShiftLeft', 'ShiftRight'); k.slow = !!on('ControlLeft', 'ControlRight')
    }
    const down = (e: KeyboardEvent): void => {
      if (typing(e) || e.metaKey || e.altKey) return
      if (e.key === 'Escape') { leave(); return }
      if (e.code === 'Space' && (e.target as HTMLElement).closest('button') && (e.target as HTMLElement).matches(':focus-visible')) return
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'Space', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight'].includes(e.code)) { e.preventDefault(); if (e.code === 'Space' && !e.repeat) hop(); held.add(e.code); apply(); return }
      if (e.ctrlKey) return
      if (e.code === 'ArrowLeft' || e.code === 'KeyQ') turnHead(-0.12, 0)
      else if (e.code === 'ArrowRight' || e.code === 'KeyE') turnHead(0.12, 0)
      else if (e.repeat || gr.body in GIANTS) return
      else if (e.code === 'KeyF') setFly(!useGround.getState().fly)
      else if (e.code === 'KeyL') useGround.setState((s) => ({ lamp: !s.lamp }))
    }
    const up = (e: KeyboardEvent): void => { held.delete(e.code); apply() }
    const blur = (): void => { held.clear(); clear() }
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); clear() }
  }, [])

  return (
    <div role="main" className="fixed inset-0 z-30 bg-void">
      <Look><div ref={box} className="absolute inset-x-0 top-0" style={{ bottom: !roomy && !low && open ? 'calc(40dvh + 50px)' : 0 }}><canvas ref={gl} role="img" aria-label={l(['Vista desde la superficie', 'View from the surface'])} className="absolute inset-0 size-full" /><canvas ref={over} aria-hidden className="absolute inset-0 size-full" /></div></Look>
      {ready < 1 && <div className="pointer-events-none absolute inset-0 grid place-items-center bg-void/85"><div className="w-56 text-center"><p className="text-sm">{l(['Preparando el terreno', 'Preparing the terrain'])}</p><div className="mt-3 h-1 overflow-hidden rounded bg-white/12"><div className="h-full bg-cyan transition-[width]" style={{ width: `${ready * 100}%` }} /></div></div></div>}
      <div className="pointer-events-none absolute inset-0">
        <header className="absolute inset-x-3 top-3 flex flex-wrap items-center gap-2 min-[760px]:inset-x-4 min-[760px]:top-4">
          <div className="glass pointer-events-auto flex min-w-0 items-center gap-1 rounded-xl p-0.5 pr-3"><IconButton icon={ArrowLeft} label={l(['Volver al universo', 'Back to the universe'])} onClick={leave} /><h1 className="truncate font-display text-base font-medium">{l(getBody(id).name)}</h1></div>
          <div className="flex-1" />
          <Switches giant={giant} body={id} />
          <div className="flex w-full"><div className="min-[760px]:max-w-[calc(100%-360px)]">{here && <Gauges giant={giant} />}</div></div>
        </header>
        <aside className={`glass pointer-events-auto absolute overflow-y-auto rounded-2xl p-4 text-[0.8125rem] ${low ? 'top-16 right-3 bottom-3 w-[36vw]' : roomy ? 'top-20 right-4 max-h-[calc(100dvh-100px)] w-[min(320px,34vw)]' : `inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+64px)] ${open ? 'max-h-[40dvh]' : 'max-h-14 overflow-hidden'}`} ${!open && (roomy || low) ? 'hidden' : ''}`}>
          {!roomy && !low && <button type="button" className="chip float-right ml-2 h-8" aria-expanded={open} onClick={() => setOpen(!open)}>{l(open ? ['Plegar', 'Collapse'] : ['Abrir', 'Open'])}</button>}
          {here && <Panel id={id} giant={giant} />}
        </aside>
        <Clock low={low} roomy={roomy} />
        {touch && <Stick raised={!roomy && !low} open={open} giant={giant} />}
      </div>
    </div>
  )
}

/** Arrastrar mueve la mirada; la rueda no hace nada, para no perder el horizonte. */
function Look({ children }: { children: React.ReactNode }) {
  const at = useRef<{ id: number; x: number; y: number } | null>(null)
  const down = (e: ReactPointerEvent): void => { if (at.current) return; e.currentTarget.setPointerCapture(e.pointerId); at.current = { id: e.pointerId, x: e.clientX, y: e.clientY } }
  const move = (e: ReactPointerEvent): void => {
    const p = at.current
    if (!p || p.id !== e.pointerId) return
    const k = 1.5 / innerHeight
    turnHead(-(e.clientX - p.x) * k, (e.clientY - p.y) * k)
    p.x = e.clientX; p.y = e.clientY
  }
  const up = (e: ReactPointerEvent): void => { if (at.current?.id === e.pointerId) at.current = null }
  return <div className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{children}</div>
}

function Switches({ giant, body }: { giant: boolean; body: string }) {
  const { l } = useT(), names = useGround((s) => s.names), lamp = useGround((s) => s.lamp), fly = useGround((s) => s.fly), clear = useGround((s) => s.clear), set = useGround.setState
  return (
    <div className="glass pointer-events-auto flex shrink-0 rounded-xl p-0.5">
      <IconButton icon={Tag} label={l(['Nombres', 'Names'])} on={names} onClick={() => set({ names: !names })} />
      {!giant && <IconButton icon={Flashlight} label={l(['Linterna (L)', 'Flashlight (L)'])} on={lamp} onClick={() => set({ lamp: !lamp })} />}
      {!giant && <IconButton icon={Plane} label={l(['Volar (F)', 'Fly (F)'])} on={fly} onClick={() => setFly(!fly)} />}
      {body === 'titan' && <IconButton icon={clear ? CloudOff : Cloud} label={l(clear ? ['Poner la neblina', 'Show the haze'] : ['Quitar la neblina', 'Remove the haze'])} on={clear} onClick={() => set({ clear: !clear })} />}
    </div>
  )
}

/** Medidas del lugar, en una línea bajo el título. */
function Gauges({ giant }: { giant: boolean }) {
  const { l, lang } = useT(), above = useGround((s) => s.above), lon = useGround((s) => s.lon), lat = useGround((s) => s.lat), fly = useGround((s) => s.fly)
  useGround((s) => s.jd)
  if (!gr.sky) return null
  const a = airNow(), g = giant ? GIANTS[gr.body]!.g : GROUNDS[gr.body]!.g
  const items: [L, string][] = [[['Coordenadas', 'Coordinates'], coords(lat, lon, lang, giant ? 1 : 3)], [['Gravedad', 'Gravity'], `${num(g, lang)} m/s²`], [['Temperatura', 'Temperature'], tempText(a.temp, lang)], [['Presión', 'Pressure'], pressureText(a.pressure, lang, l)]]
  if (giant) items.push([['Altura sobre 1 bar', 'Height above 1 bar'], `${num(Math.round(above), lang)} km`])
  else if (fly || above > 0.4) items.push([['Altura', 'Height'], `${num(above, lang, above < 10 ? 2 : 3)} m`])
  return <dl className="tnum flex max-w-full flex-wrap gap-x-4 gap-y-0.5 rounded-lg bg-black/45 px-3 py-1.5 text-xs">{items.map(([k, v]) => <div key={k[0]} className="flex gap-1.5"><dt className="text-snow/75">{l(k)}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
}

function Panel({ id, giant }: { id: string; giant: boolean }) {
  const { l, lang } = useT(), site = useGround((s) => s.site), sky = useGround((s) => s.sky), last = useGround((s) => s.jump), walked = useGround((s) => s.walked), clear = useGround((s) => s.clear)
  const w = GROUNDS[id], g = GIANTS[id], s = w?.sites.find((x) => x.id === site), others = giant ? Object.keys(GIANTS) : WALKABLE
  const near = w ? horizonKm(w.km, EYES) : 0, leap = w ? jump(w.g) : null, hidden = !!w && (w.air === 'venus' || (w.air === 'titan' && !clear))
  return (
    <div className="space-y-3.5">
      {w && <div role="group" aria-label={l(['Lugar', 'Place'])} className="flex flex-wrap gap-1.5">{w.sites.map((x) => <button key={x.id} type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={site === x.id} onClick={() => land(id, x.id)}>{l(x.name)}</button>)}</div>}
      {s && <p className="leading-relaxed">{l(s.real)}</p>}
      {g && <Depth id={id} />}
      {sky && !giant && (
        <div>
          <h2 className="mb-1 text-xs text-mist">{l(['En el cielo', 'In the sky'])}</h2>
          {hidden ? <p className="leading-relaxed">{l(id === 'venus' ? ['Las nubes lo tapan todo: solo se nota una claridad.', 'The clouds hide everything: only a glow is visible.'] : ['La neblina lo tapa todo. Quítala para ver Saturno y las lunas donde están.', 'The haze hides everything. Remove it to see where Saturn and the moons are.'])}</p>
            : <ul>{[sky.sun, ...sky.bodies].map((b) => { const up = b.alt > -(b.size * 57.3); return <li key={b.id}><button type="button" disabled={!up} onClick={() => lookAt(b.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left enabled:hover:bg-white/8"><BodyIcon id={b.id} size={18} /><span className={`flex-1 ${up ? '' : 'text-mist'}`}>{l(getBody(b.id).name)}</span><span className={`tnum text-xs ${up ? 'text-cyan' : 'text-mist'}`}>{up ? `${num(Math.max(0, Math.round(b.alt)), lang)}°` : l(['bajo el horizonte', 'below the horizon'])}</span></button></li> })}</ul>}
          {sky.hidden > 0.02 && sky.by && <p className="mt-1.5 text-[#ffd79a]">{l(getBody(sky.by).name)} {l(['tapa', 'covers'])} {Math.round(sky.hidden * 100)} % {l(['del Sol', 'of the Sun'])}</p>}
        </div>
      )}
      {w && leap && sky && (
        <dl className="space-y-1.5 border-t border-white/8 pt-3">
          <Row label={l(['Un salto aquí', 'A jump here'])} value={`${num(leap.height, lang, 2)} m · ${num(leap.time, lang, 2)} s`} />
          {last && <Row hot label={l(['Tu último salto', 'Your last jump'])} value={`${num(Math.max(0, last.height), lang, 2)} m · ${num(last.time, lang, 2)} s`} />}
          <Row label={l(['Horizonte', 'Horizon'])} value={`${num(near, lang, 2)} km`} />
          <Row label={l(['Luz del Sol', 'Sunlight'])} value={`${num(100 / sky.au ** 2, lang, 2)} % ${l(['de la terrestre', 'of Earth’s'])}`} />
          <Row label={l(['Tamaño del Sol', 'Size of the Sun'])} value={`${num(sky.sun.size * 114.59, lang, 2)}°`} />
          {walked > 20 && <Row label={l(['Has recorrido', 'You have covered'])} value={km(walked / 1000, lang)} />}
        </dl>
      )}
      <Part title={l(['Qué es real y qué no', 'What is real and what is not'])}>
        <p className="mt-2 leading-relaxed text-mist">{l(giant ? ['Reconstrucción artística. La forma de las nubes es inventada, y se avanza mucho más deprisa que en la realidad. La presión y la temperatura siguen un modelo de gas que sube y baja sin perder calor; las capas son las que se deducen de su química.', 'Artistic reconstruction. The shape of the clouds is made up, and you move much faster than in reality. Pressure and temperature follow a model of gas rising and sinking without losing heat; the layers are those expected from its chemistry.'] : ['El terreno, las piedras y los colores se generan con un programa: se parecen al lugar, pero no lo copian. Al llegar se elige una hora con buena luz. Son reales las coordenadas, la gravedad, la distancia al horizonte y el sitio y tamaño de los astros. El color del cielo es una aproximación.', 'Terrain, rocks and colours are generated by a program: they resemble the place but do not copy it. On arrival, a time with good light is chosen. The coordinates, the gravity, the distance to the horizon, and the position and size of the objects in the sky are real. The colour of the sky is approximate.'])}</p>
        {w && <p className="mt-2 leading-relaxed text-mist">{l(w.note)}</p>}
        {!giant && w?.air === 'none' && <p className="mt-2 leading-relaxed text-mist">{l(['De día apenas se ven estrellas porque el suelo deslumbra. No habría ningún sonido.', 'By day hardly any stars show because the ground is so bright. There would be no sound.'])}</p>}
      </Part>
      <Part title={l(['Ir a otro mundo', 'Go to another world'])}>
        <div className="mt-2 flex flex-wrap gap-1.5">{others.map((x) => <button key={x} type="button" className="chip h-8 gap-1.5 px-2.5 text-xs" aria-pressed={x === id} onClick={() => go(x)}><BodyIcon id={x} size={16} />{l(getBody(x).name)}</button>)}</div>
        <button type="button" className="chip mt-2 h-8 px-2.5 text-xs" onClick={() => go(giant ? 'mars' : 'jupiter')}>{l(giant ? ['Mundos con suelo', 'Worlds with ground'] : ['Entrar en un planeta gigante', 'Dive into a giant planet'])}</button>
      </Part>
      <Part title={l(['Controles', 'Controls'])}>
        <p className="mt-2 leading-relaxed text-mist">{l(giant ? ['W, A, S y D para moverte, arrastra para mirar, Espacio para subir, C para bajar, Mayús para ir más rápido y Ctrl para ir más lento. Esc para salir.', 'W, A, S and D to move, drag to look, Space to go up, C to go down, Shift to go faster and Ctrl to go slower. Esc to leave.'] : ['W, A, S y D para caminar, arrastra para mirar, Espacio para saltar, Mayús para correr y Ctrl para ir despacio. F para volar: entonces, Espacio sube y C baja. L enciende la linterna. Esc para salir.', 'W, A, S and D to walk, drag to look, Space to jump, Shift to run and Ctrl to go slowly. F to fly: then Space goes up and C goes down. L turns on the flashlight. Esc to leave.'])}</p>
      </Part>
    </div>
  )
}

/** Capas de nubes de un gigante y por dónde se va. */
function Depth({ id }: { id: string }) {
  const { l, lang } = useT(), g = GIANTS[id]!
  useGround((s) => s.above)
  const p = airNow().pressure / 1e5, y = (v: number): number => Math.max(0, Math.min(1, Math.log(v / 0.09) / Math.log(g.limit.p / 0.09))) * 100
  return (
    <div className="space-y-3">
      <p className="leading-relaxed">{l(g.real)}</p>
      <div className="relative h-44 rounded-lg border border-white/10" style={{ background: `linear-gradient(rgb(${g.sky.map((c) => Math.round(c * 170)).join(' ')}), rgb(${g.deep.map((c) => Math.round(c * 200)).join(' ')}))` }}>
        {g.decks.map((d) => <div key={d.name[0]} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2 px-2.5 text-xs" style={{ top: `${y(d.p)}%` }}><span className="h-2 w-5 shrink-0 rounded-full" style={{ background: `rgb(${d.color.map((c) => Math.round(c * 255)).join(' ')})` }} /><span className="[text-shadow:0_1px_3px_black]">{l(d.name)}</span><span className="tnum ml-auto pr-3 [text-shadow:0_1px_3px_black]">{num(d.p, lang)} bar</span></div>)}
        <div className="absolute inset-x-0 h-px bg-cyan" style={{ top: `${y(p)}%` }}><span className="absolute -top-1 right-0 size-2 rounded-full bg-cyan" /></div>
      </div>
      <p><span className="text-mist">{l(['Vientos', 'Winds'])}:</span> {l(g.wind)}</p>
      {p > g.limit.p * 0.9 && <p className="leading-relaxed text-[#ffd79a]">{l(g.limit.text)}</p>}
    </div>
  )
}

function Clock({ low, roomy }: { low: boolean; roomy: boolean }) {
  const { l, lang } = useT(), playing = useGround((s) => s.playing), rate = useGround((s) => s.rate), sec = useGround((s) => Math.floor(s.jd * 1440) / 1440), d = dateFromJd(sec + 1e-6)
  const to = (m: Moment): void => { if (!goMoment(m)) useApp.getState().notify(l(['En este lugar y esta época el Sol no cruza el horizonte.', 'At this place and time of year the Sun does not cross the horizon.'])) }
  return (
    <footer className={`pointer-events-auto absolute ${low ? 'bottom-3 left-3 max-w-[58vw]' : roomy ? 'bottom-4 left-4' : 'inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))]'}`}>
      <div className="glass flex items-center gap-0.5 rounded-xl px-1.5 py-1">
        <IconButton side="top" icon={playing ? Pause : Play} label={l(playing ? ['Pausar', 'Pause'] : ['Reproducir', 'Play'])} onClick={() => useGround.setState({ playing: !playing })} />
        {MOMENTS.map((m) => <IconButton key={m.id} side="top" icon={m.icon} label={l(m.name)} onClick={() => to(m.id)} />)}
        <button type="button" className="chip mx-1 h-8 shrink-0 px-2 text-xs" onClick={() => { const i = GROUND_RATES.indexOf(rate as (typeof GROUND_RATES)[number]); useGround.setState({ rate: GROUND_RATES[(i + 1) % GROUND_RATES.length]!, playing: true }) }} aria-label={`${l(['Velocidad', 'Speed'])}: ${l(RATE[rate]!)}`}>{l(RATE[rate]!)}</button>
        <span className="tnum px-1.5 text-xs whitespace-nowrap text-mist max-[430px]:hidden">{simDate(d, lang)} · {simTime(d)}</span>
      </div>
    </footer>
  )
}

/** Mando táctil: se arrastra dentro del círculo. */
function Stick({ raised, open, giant }: { raised: boolean; open: boolean; giant: boolean }) {
  const { l } = useT(), [at, setAt] = useState([0, 0]), fly = useGround((s) => s.fly), R = 44
  const move = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / R, y = (e.clientY - b.top - b.height / 2) / R, n = Math.max(1, Math.hypot(x, y))
    setAt([x / n, y / n]); gr.stick.right = x / n; gr.stick.forward = -y / n; gr.keys.fast = Math.hypot(x, y) > 1.5
  }
  const end = (): void => { setAt([0, 0]); gr.stick.right = gr.stick.forward = 0; gr.keys.fast = false }
  useEffect(() => () => { gr.stick.right = gr.stick.forward = gr.stick.up = 0 }, [])
  const hold = (v: number) => ({ onPointerDown: () => { gr.stick.up = v; if (v > 0) hop() }, onPointerUp: () => { gr.stick.up = 0 }, onPointerLeave: () => { gr.stick.up = 0 }, onPointerCancel: () => { gr.stick.up = 0 } })
  return (
    <div className="absolute left-4 flex items-end gap-3" style={{ bottom: raised ? (open ? 'calc(40dvh + 92px)' : '148px') : '76px' }}>
      <div role="application" aria-label={l(['Mando para moverse', 'Movement stick'])} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} className="pointer-events-auto relative size-28 touch-none rounded-full border border-white/25 bg-black/25"><span className="absolute top-1/2 left-1/2 size-11 rounded-full bg-white/35" style={{ transform: `translate(calc(-50% + ${(at[0]! * R).toFixed(1)}px), calc(-50% + ${(at[1]! * R).toFixed(1)}px))` }} /></div>
      <div className="flex flex-col gap-2">
        <button type="button" className="icon-btn glass pointer-events-auto size-12 touch-none rounded-full" aria-label={l(giant || fly ? ['Subir', 'Go up'] : ['Saltar', 'Jump'])} {...hold(1)}>{giant || fly ? <ArrowUp size={18} /> : <ChevronsUp size={18} />}</button>
        {(giant || fly) && <button type="button" className="icon-btn glass pointer-events-auto size-12 touch-none rounded-full" aria-label={l(['Bajar', 'Go down'])} {...hold(-1)}><ArrowDown size={18} /></button>}
      </div>
    </div>
  )
}
