/** Mandos de la nave y del paseo espacial. */
import { ArrowDown, ArrowLeft, ArrowUp, Crosshair, Gauge, HardHat, LogIn, OctagonMinus, Orbit, PersonStanding, Rocket, RotateCcw, RotateCw, Undo2, Video, Waypoints } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { circularOrbit } from '@/astronomy/flight'
import { hum } from '@/audio/audio'
import { BODIES, getBody, MAJOR_IDS } from '@/data'
import type { L } from '@/data/types'
import { exitFree } from '@/engine/actions'
import { MOVE_KEYS } from '@/engine/camera'
import { brake, enterShip, focus, leaveShip, pilot, setAuto, usePilot } from '@/engine/pilot'
import { isLite } from '@/engine/quality'
import { world } from '@/engine/world'
import { useT } from '@/i18n'
import { drawInstruments, ShipView, speedText } from '@/scene/ship'
import { useApp } from '@/store/useApp'
import { BodyIcon, IconButton, useMedia } from './common'
import { duration, km, num } from './format'
import { Part, Row } from './labParts'

const TARGETS = BODIES.filter((b) => !['probe', 'station', 'comet', 'interstellar'].includes(b.kind))
const QUICK = ['sun', ...MAJOR_IDS, 'moon', 'pluto']
const go = (id: string): void => { usePilot.setState({ dest: id }) }

export default function Pilot() {
  const { l } = useT(), low = useMedia('(max-height: 500px)'), roomy = useMedia('(min-width: 760px) and (min-height: 501px)'), touch = useMedia('(pointer: coarse)'), clean = useApp((s) => s.clean)
  const suit = usePilot((s) => s.craft === 'suit'), first = usePilot((s) => s.view === 'first'), helmet = usePilot((s) => s.helmet), gl = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), [open, setOpen] = useState(() => innerWidth >= 760 && innerHeight > 500)

  useEffect(() => {
    const v = new ShipView(gl.current!, over.current!), el = box.current!
    const fit = (): void => { const q = useApp.getState().resolved; v.resize(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, isLite(q) ? 1 : 2), q) }
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    fit()
    let frame = 0
    const loop = (now: number): void => {
      frame = requestAnimationFrame(loop)
      v.frame(now / 1000, useApp.getState().reducedMotion)
      hum(usePilot.getState().craft, Math.min(1, pilot.push.length()))
    }
    frame = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); v.dispose(); hum(null, 0) }
  }, [])
  useEffect(() => {
    const down = (e: KeyboardEvent): void => {
      const s = usePilot.getState(), app = useApp.getState()
      if (app.modal || app.searchOpen || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input,select,textarea')) return
      if (e.code === 'KeyQ') pilot.roll = -1
      else if (e.code === 'KeyE') pilot.roll = 1
      else if (e.repeat) return
      else if (e.code === 'KeyF') focus()
      else if (e.code === 'KeyV') usePilot.setState({ view: s.view === 'first' ? 'third' : 'first' })
      else if (e.code === 'KeyI') usePilot.setState({ assist: !s.assist })
      else if (e.code === 'KeyX') brake()
      else if (e.code === 'KeyG') setAuto(s.auto === 'go' ? null : 'go')
      else if (e.code === 'KeyO') setAuto(s.auto === 'orbit' ? null : 'orbit')
      else if (e.code === 'KeyT') { if (s.craft === 'ship') leaveShip(); else setAuto(s.auto === 'home' ? null : 'home') }
    }
    const up = (e: KeyboardEvent): void => { if (e.code === 'KeyQ' || e.code === 'KeyE') pilot.roll = 0 }
    addEventListener('keydown', down); addEventListener('keyup', up)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up) }
  }, [])

  const sheet = open && !roomy && !low
  return (
    <div ref={box} className="pointer-events-none fixed inset-0 z-10">
      <canvas ref={gl} aria-hidden className="absolute inset-0 size-full" />
      {suit && first && helmet && <Helmet />}
      <canvas ref={over} aria-hidden className={`absolute inset-0 size-full ${clean ? 'invisible' : ''}`} />
      {!clean && <>
        <header className="absolute inset-x-3 top-3 flex flex-wrap items-center gap-2 min-[760px]:inset-x-4 min-[760px]:top-4 min-[900px]:right-[270px]">
          <div className="glass pointer-events-auto flex min-w-0 items-center gap-1 rounded-xl p-0.5 pr-3"><IconButton icon={ArrowLeft} label={l(['Volver al universo', 'Back to the universe'])} onClick={() => exitFree()} /><h1 className="truncate font-display text-base font-medium">{l(suit ? ['Paseo espacial', 'Spacewalk'] : ['Tu nave', 'Your ship'])}</h1></div>
          <div className="flex-1 min-[900px]:hidden" />
          <Switches suit={suit} first={first} open={open} setOpen={setOpen} />
          <Gauges suit={suit} />
        </header>
        {open && <aside className={`glass pointer-events-auto absolute overflow-y-auto rounded-2xl p-4 text-[0.8125rem] ${low ? 'top-16 right-3 bottom-3 w-[40vw]' : roomy ? 'top-20 right-4 max-h-[calc(74dvh-80px)] w-[min(310px,34vw)]' : 'inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] max-h-[46dvh]'}`}>
          {!roomy && !low && <button type="button" className="chip float-right ml-2 h-8" onClick={() => setOpen(false)}>{l(['Plegar', 'Collapse'])}</button>}
          <Panel suit={suit} touch={touch} />
        </aside>}
        <Instruments always={suit || !first} hidden={sheet} low={low} touch={touch} />
        {touch && !sheet && <Stick low={low} />}
      </>}
    </div>
  )
}

function Switches({ suit, first, open, setOpen }: { suit: boolean; first: boolean; open: boolean; setOpen: (v: boolean) => void }) {
  const { l } = useT(), helmet = usePilot((s) => s.helmet), orbits = useApp((s) => s.showOrbits), set = usePilot.setState
  return (
    <div className="glass pointer-events-auto flex shrink-0 rounded-xl p-0.5">
      <IconButton icon={Crosshair} label={l(suit ? ['Mirar a la nave (F)', 'Face the ship (F)'] : ['Apuntar al destino (F)', 'Face the destination (F)'])} onClick={focus} />
      <IconButton icon={Video} label={l(first ? ['Ver desde fuera (V)', 'View from outside (V)'] : suit ? ['Ver desde el casco (V)', 'View from the helmet (V)'] : ['Ver desde la cabina (V)', 'View from the cockpit (V)'])} on={!first} onClick={() => set({ view: first ? 'third' : 'first' })} />
      {suit && <IconButton icon={HardHat} label={l(['Casco', 'Helmet'])} on={helmet} onClick={() => set({ helmet: !helmet })} />}
      <IconButton icon={Waypoints} label={l(['Líneas de las órbitas', 'Orbit lines'])} on={orbits} onClick={() => useApp.setState({ showOrbits: !orbits })} />
      <IconButton icon={Gauge} label={l(['Mandos', 'Controls'])} on={open} onClick={() => setOpen(!open)} />
    </div>
  )
}

function Gauges({ suit }: { suit: boolean }) {
  const { l, lang } = useT(), s = usePilot()
  const items: [L, string][] = suit
    ? [[['Velocidad', 'Speed'], `${num(s.speed, lang, 2)} m/s`], [['Hasta la nave', 'To the ship'], `${num(s.away, lang)} m`], [['Propelente', 'Propellant'], `${Math.round(s.fuel * 100)} %`]]
    : [[['Velocidad', 'Speed'], speedText(s.speed)], [['Altura', 'Height'], `${km(s.alt, lang)} (${l(getBody(s.near).name)})`], [['Hasta el destino', 'To the destination'], km(s.toDest, lang)]]
  const warn: L | null = s.auto === 'home' ? (s.fuel <= 0 ? ['Sin propelente: vuelves con la reserva', 'Out of propellant: returning on the reserve'] : ['Volviendo a la nave', 'Returning to the ship'])
    : s.warn === 'far' ? ['Te alejas demasiado', 'You are drifting too far'] : s.warn === 'close' ? ['Muy cerca de la superficie', 'Very close to the surface']
    : s.auto === 'go' ? ['Piloto automático en marcha', 'Autopilot engaged'] : s.auto === 'orbit' ? ['En órbita', 'In orbit'] : null
  return (
    <div className="flex w-full flex-wrap items-center gap-2 min-[760px]:max-w-[calc(100%-330px)] min-[900px]:max-w-none">
      <dl className="tnum flex flex-wrap gap-x-4 gap-y-0.5 rounded-lg bg-black/45 px-3 py-1.5 text-xs">{items.map(([k, v]) => <div key={k[0]} className="flex gap-1.5"><dt className="text-snow/75">{l(k)}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
      <p role="status" className={`rounded-lg px-3 py-1.5 text-xs ${warn ? 'bg-black/45' : ''} ${s.warn ? 'text-[#ffd79a]' : 'text-[#a5f0fc]'}`}>{warn && l(warn)}</p>
    </div>
  )
}

function Panel({ suit, touch }: { suit: boolean; touch: boolean }) {
  const { l, lang } = useT(), dest = usePilot((s) => s.dest), auto = usePilot((s) => s.auto), near = usePilot((s) => s.near), assist = usePilot((s) => s.assist), power = usePilot((s) => s.power), alt = usePilot((s) => s.alt), fast = usePilot((s) => s.speed > 299792), scale = useApp((s) => s.scale), set = usePilot.setState
  const body = getBody(near), orbit = body.massKg && body.kind !== 'star' ? circularOrbit(body.massKg, body.radiusKm, alt) : null
  return (
    <div className="space-y-3.5">
      {suit ? (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="chip h-9" aria-pressed={auto === 'home'} onClick={() => setAuto(auto === 'home' ? null : 'home')}><Undo2 size={15} />{l(auto === 'home' ? ['Cancelar el regreso', 'Cancel return'] : ['Volver a la nave', 'Return to the ship'])}</button>
          <button type="button" className="chip h-9" onClick={brake}><OctagonMinus size={15} />{l(['Detenerse', 'Stop'])}</button>
          <button type="button" className="chip h-9" onClick={enterShip}><LogIn size={15} />{l(['Entrar ya', 'Board now'])}</button>
        </div>
      ) : <>
        <div>
          <label className="mb-1.5 block text-xs text-mist" htmlFor="pilot-dest">{l(['Destino', 'Destination'])}</label>
          <div className="mb-2 flex flex-wrap gap-0.5">{QUICK.map((id) => <button key={id} type="button" aria-label={l(getBody(id).name)} title={l(getBody(id).name)} aria-pressed={dest === id} onClick={() => go(id)} className="grid size-9 place-items-center rounded-lg hover:bg-white/10 aria-pressed:bg-cyan/20 aria-pressed:ring-1 aria-pressed:ring-cyan"><BodyIcon id={id} size={20} /></button>)}</div>
          <select id="pilot-dest" value={dest} onChange={(e) => { go(e.target.value); e.target.blur() }} className="h-9 w-full rounded-lg border border-white/12 bg-deep px-2.5">{TARGETS.map((b) => <option key={b.id} value={b.id}>{l(b.name)}</option>)}</select>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="chip h-9" aria-pressed={auto === 'go'} disabled={!world.get(dest).visible} onClick={() => setAuto(auto === 'go' ? null : 'go')}><Rocket size={15} />{l(auto === 'go' ? ['Parar el piloto', 'Stop autopilot'] : ['Piloto automático', 'Autopilot'])}</button>
          <button type="button" className="chip h-9" aria-pressed={auto === 'orbit'} onClick={() => setAuto(auto === 'orbit' ? null : 'orbit')}><Orbit size={15} />{l(auto === 'orbit' ? ['Salir de la órbita', 'Leave orbit'] : ['Orbitar aquí', 'Orbit here'])}</button>
          <button type="button" className="chip h-9" onClick={brake}><OctagonMinus size={15} />{l(['Frenar', 'Brake'])}</button>
          <button type="button" className="chip h-9" onClick={leaveShip}><PersonStanding size={15} />{l(['Salir al espacio', 'Spacewalk'])}</button>
        </div>
        <label className="block"><span className="flex justify-between"><span>{l(['Potencia', 'Power'])}</span><span className="tnum text-cyan">{Math.round(power * 100)} %</span></span><input type="range" min={0.05} max={1} step={0.05} value={power} onChange={(e) => set({ power: +e.target.value })} className="mt-1.5 w-full" /></label>
      </>}
      <div>
        <div role="group" aria-label={l(['Tipo de vuelo', 'Flight type'])} className="flex gap-1.5">
          <button type="button" className="chip h-8 flex-1 justify-center px-2.5 text-xs" aria-pressed={assist} onClick={() => set({ assist: true })}>{l(['Asistido', 'Assisted'])}</button>
          <button type="button" className="chip h-8 flex-1 justify-center px-2.5 text-xs" aria-pressed={!assist} onClick={() => set({ assist: false })}>{l(['Con inercia', 'With inertia'])}</button>
        </div>
        <p className="mt-2 leading-relaxed text-mist">{l(suit
          ? assist ? ['Los propulsores frenan solos tu giro y tu avance.', 'The thrusters cancel your spin and drift for you.'] : ['Como en el vacío: si te impulsas o giras, sigues así hasta que lo contrarrestes.', 'Like in a vacuum: once you push off or spin, you keep going until you counter it.']
          : assist ? ['Al soltar los mandos, la nave se detiene.', 'Let go of the controls and the ship stops.'] : ['Al soltar los mandos, la nave sigue a la misma velocidad. Frena con Ctrl.', 'Let go of the controls and the ship keeps its speed. Brake with Ctrl.'])}</p>
      </div>
      {!suit && orbit && (
        <dl className="space-y-1.5 border-t border-white/8 pt-3">
          <Row label={l(['Velocidad de una órbita real aquí', 'Speed of a real orbit here'])} value={`${num(orbit.speed, lang)} km/s`} />
          <Row label={l(['Una vuelta duraría', 'One lap would take'])} value={duration(orbit.hours / 24, lang)} />
        </dl>
      )}
      {!suit && fast && <p className="leading-relaxed text-[#c4b5fd]">{l(['Vas más rápido que la luz. En la realidad es imposible.', 'You are going faster than light. In reality that is impossible.'])}</p>}
      <Part title={l(['Qué es real y qué no', 'What is real and what is not'])}>
        <p className="mt-2 leading-relaxed text-mist">{l(['La nave, el traje y sus motores son inventados, y ninguna gravedad los atrae. Las órbitas se ven muy aceleradas: arriba tienes sus datos reales. El sonido es artístico, porque en el vacío no lo hay.', 'The ship, the suit and their engines are made up, and no gravity pulls on them. Orbits are shown greatly sped up: their real figures are above. The sound is artistic, since there is none in a vacuum.'])}</p>
        <p className="mt-2 leading-relaxed text-mist">{l(scale === 'real' ? ['Usas la escala real: tamaños, distancias y velocidad son los verdaderos.', 'You are using the real scale: sizes, distances and speed are true.'] : ['Con la escala visual, las distancias y la velocidad son aproximadas. En la escala real son las verdaderas.', 'With the visual scale, distances and speed are approximate. With the real scale they are true.'])}</p>
      </Part>
      <Part title={l(['Teclas', 'Keys'])}>
        <p className="mt-2 leading-relaxed text-mist">{l(touch ? ['Arrastra para girar y usa el mando para moverte. Con un teclado también funcionan W, A, S y D.', 'Drag to turn and use the stick to move. W, A, S and D also work with a keyboard.'] : ['Arrastra para girar, o haz clic en la escena para girar solo con el ratón (Esc lo suelta). W, A, S y D mueven, Espacio sube, C baja, Q y E ladean. Mayús acelera y Ctrl frena.', 'Drag to turn, or click the scene to turn with the mouse alone (Esc releases it). W, A, S and D move, Space goes up, C goes down, Q and E roll. Shift speeds up and Ctrl brakes.'])}</p>
        <p className="mt-2 leading-relaxed text-mist">{l(suit ? ['F mira a la nave, V cambia la vista, I la inercia, X te detiene y T te devuelve a la nave.', 'F faces the ship, V changes the view, I toggles inertia, X stops you and T returns you to the ship.'] : ['F apunta al destino, V cambia la vista, I la inercia, G el piloto automático, O orbita, X frena en seco y T sale al espacio.', 'F faces the destination, V changes the view, I toggles inertia, G is the autopilot, O orbits, X stops dead and T starts a spacewalk.'])}</p>
      </Part>
    </div>
  )
}

/** Las mismas esferas de la cabina, cuando no se ve el tablero. */
function Instruments({ always, hidden, low, touch }: { always: boolean; hidden: boolean; low: boolean; touch: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), wide = useMedia('(min-width: 760px) and (min-aspect-ratio: 23/20)'), show = !hidden && (always || !wide)
  useEffect(() => {
    if (!show) return
    const draw = (): void => { const el = ref.current; if (el) drawInstruments(el.getContext('2d')!, el.width, el.height) }
    draw()
    const id = setInterval(draw, 50)
    return () => clearInterval(id)
  }, [show])
  if (!show) return null
  return <canvas ref={ref} width={1080} height={232} aria-hidden className={`absolute rounded-2xl border border-white/10 opacity-90 ${low ? 'bottom-3 left-1/2 w-[min(300px,34vw)] -translate-x-1/2' : touch ? 'top-34 left-1/2 w-[min(420px,calc(100vw-24px))] -translate-x-1/2 min-[760px]:top-auto min-[760px]:right-4 min-[760px]:bottom-4 min-[760px]:left-auto min-[760px]:translate-x-0' : 'bottom-4 left-1/2 w-[min(400px,calc(100vw-24px))] -translate-x-1/2 min-[760px]:left-4 min-[760px]:translate-x-0'}`} />
}

/** Borde del casco visto desde dentro. */
function Helmet() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <div className="absolute -inset-x-[7%] -inset-y-[9%] rounded-[46%] shadow-[0_0_0_100vmax_#06080d,inset_0_0_90px_30px_rgb(6_8_13/.85),inset_0_0_6px_3px_rgb(165_240_252/.16)]" />
      <div className="absolute top-[3%] left-[10%] h-[34%] w-[36%] -rotate-12 rounded-[50%] bg-[radial-gradient(ellipse_at_30%_20%,rgb(186_230_253/.1),transparent_62%)]" />
    </div>
  )
}

/** Mando táctil: el círculo mueve; los botones suben, bajan y ladean. */
function Stick({ low }: { low: boolean }) {
  const { l } = useT(), [at, setAt] = useState([0, 0]), R = 44
  const move = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / R, y = (e.clientY - b.top - b.height / 2) / R, n = Math.max(1, Math.hypot(x, y))
    setAt([x / n, y / n]); pilot.stick.x = x / n; pilot.stick.z = y / n; MOVE_KEYS.fast = Math.hypot(x, y) > 1.5
  }
  const end = (): void => { setAt([0, 0]); pilot.stick.x = pilot.stick.z = 0; MOVE_KEYS.fast = false }
  const hold = (on: () => void, off: () => void) => ({ onPointerDown: on, onPointerUp: off, onPointerLeave: off, onPointerCancel: off })
  const rise = (v: number) => hold(() => { pilot.stick.y = v }, () => { pilot.stick.y = 0 }), roll = (v: number) => hold(() => { pilot.roll = v }, () => { pilot.roll = 0 })
  useEffect(() => () => { pilot.stick.x = pilot.stick.y = pilot.stick.z = pilot.roll = 0 }, [])
  const btn = 'icon-btn glass pointer-events-auto size-12 touch-none rounded-full'
  return (
    <div className={`absolute left-4 flex items-end gap-3 ${low ? 'bottom-3' : 'bottom-[max(20px,env(safe-area-inset-bottom))]'}`}>
      <div role="application" aria-label={l(['Mando para moverse', 'Movement stick'])} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} className="pointer-events-auto relative size-28 touch-none rounded-full border border-white/25 bg-black/25"><span className="absolute top-1/2 left-1/2 size-11 rounded-full bg-white/35" style={{ transform: `translate(calc(-50% + ${at[0]! * R}px), calc(-50% + ${at[1]! * R}px))` }} /></div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={btn} aria-label={l(['Subir', 'Go up'])} {...rise(1)}><ArrowUp size={18} /></button>
        <button type="button" className={btn} aria-label={l(['Ladear a la izquierda', 'Roll left'])} {...roll(-1)}><RotateCcw size={18} /></button>
        <button type="button" className={btn} aria-label={l(['Bajar', 'Go down'])} {...rise(-1)}><ArrowDown size={18} /></button>
        <button type="button" className={btn} aria-label={l(['Ladear a la derecha', 'Roll right'])} {...roll(1)}><RotateCw size={18} /></button>
      </div>
    </div>
  )
}
