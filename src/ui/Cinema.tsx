import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDown, ArrowUp, Aperture, Camera, Circle, Download, EyeOff, Image as ImageIcon, MonitorPlay, Pause, Play, Plus, RotateCcw, SkipBack, SkipForward, Square, Trash2, X, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { sfx } from '@/audio/audio'
import { byKind, findBody, getBody, WORLD_KINDS } from '@/data'
import { CINE_TOURS } from '@/data/cine'
import { REGIONS, REGION_IDS } from '@/data/regions'
import type { L } from '@/data/types'
import { capture, download, fileName, record, videoType } from '@/engine/capture'
import { flightOf, goStop, goView, leaveCine, saveView, startCine, startSaver, stopName, stopsOf } from '@/engine/cine'
import { currentRoute } from '@/engine/link'
import { optics, OPTICS, RANGES, resetOptics, type Optics } from '@/engine/optics'
import { routeName, slug } from '@/engine/routes'
import { deletePhoto, photos, savePhoto, type Photo } from '@/engine/shots'
import { useT } from '@/i18n'
import { useApp, type MyTour } from '@/store/useApp'
import { IconButton, Toggle } from './common'
import { num } from './format'

const T = {
  hint: ['Interfaz oculta. Pulsa H o Esc para volver.', 'Interface hidden. Press H or Esc to return.'],
  photo: ['Modo foto', 'Photo mode'], exposure: ['Exposición', 'Exposure'], fov: ['Campo de visión', 'Field of view'], dof: ['Desenfoque del fondo', 'Background blur'], bloom: ['Resplandor', 'Glow'], reset: ['Restablecer', 'Reset'], orbits: ['Órbitas', 'Orbits'],
  size: ['Tamaño', 'Size'], screen: ['Pantalla', 'Screen'], shoot: ['Hacer foto', 'Take photo'], shooting: ['Revelando…', 'Developing…'], saved: ['Foto de {w} × {h} guardada en tus capturas.', 'Photo saved to your captures at {w} × {h}.'], shotError: ['No se ha podido hacer la foto. Prueba con un tamaño menor.', 'The photo could not be taken. Try a smaller size.'],
  notStored: ['Foto descargada. No se ha podido guardar en el álbum de este dispositivo.', 'Photo downloaded. It could not be stored in the album on this device.'], down: ['Descargar', 'Download'], rec: ['Grabar vídeo', 'Record video'], stop: ['Detener y descargar', 'Stop and download'], noRec: ['Este navegador no permite grabar.', 'This browser cannot record video.'], exit: ['Salir', 'Exit'],
  lite: ['El desenfoque y el resplandor necesitan más calidad gráfica.', 'Blur and glow need a higher graphics quality.'],
  cine: ['Modo cinematográfico', 'Cinematic mode'], cineNote: ['Recorridos sin interfaz, con la cámara en movimiento.', 'Tours without the interface, with a moving camera.'], mine: ['Mis recorridos', 'My tours'], create: ['Crear un recorrido', 'Create a tour'], saver: ['Protector de pantalla', 'Screensaver'], saverNote: ['Se cierra al mover el ratón o tocar la pantalla.', 'It closes when you move the mouse or touch the screen.'], hide: ['Ocultar la interfaz (H)', 'Hide the interface (H)'],
  name: ['Nombre', 'Name'], add: ['Añadir parada', 'Add a stop'], seconds: ['segundos', 'seconds'], up: ['Subir', 'Move up'], downMove: ['Bajar', 'Move down'], remove: ['Quitar', 'Remove'], save: ['Guardar', 'Save'], cancel: ['Cancelar', 'Cancel'], play: ['Reproducir', 'Play'], edit: ['Editar', 'Edit'], del: ['Eliminar', 'Delete'], newTour: ['Mi recorrido', 'My tour'], regions: ['Regiones', 'Regions'], bodies: ['Mundos', 'Worlds'], views: ['Posiciones guardadas', 'Saved positions'],
  viewsNote: ['Guarda un encuadre y vuelve a él cuando quieras. También sirve como parada de un recorrido.', 'Save a framing and return to it whenever you like. It can also be a stop on a tour.'], saveView: ['Guardar esta posición', 'Save this position'], noViews: ['Aún no hay ninguna.', 'None yet.'],
  shots: ['Capturas', 'Captures'], noShots: ['Las fotos que hagas en el modo foto aparecerán aquí. Solo se guardan en este dispositivo.', 'Photos you take in photo mode will appear here. They are only stored on this device.'], noStore: ['Este navegador no permite guardar capturas.', 'This browser cannot store captures.'], prev: ['Anterior', 'Previous'], next: ['Siguiente', 'Next'], pause: ['Pausar', 'Pause'],
} as const satisfies Record<string, L>

/** Verdadero mientras se mueve el puntero o se usa el teclado, y un poco después. */
const WAKE = ['pointermove', 'pointerdown', 'keydown'] as const
function useAwake(ms = 2600): boolean {
  const [on, setOn] = useState(true)
  useEffect(() => {
    let id = setTimeout(() => setOn(false), ms)
    const wake = (): void => { setOn(true); clearTimeout(id); id = setTimeout(() => setOn(false), ms) }
    for (const e of WAKE) addEventListener(e, wake)
    return () => { clearTimeout(id); for (const e of WAKE) removeEventListener(e, wake) }
  }, [ms])
  useEffect(() => { document.documentElement.classList.toggle('idle', !on); return () => document.documentElement.classList.remove('idle') }, [on])
  return on
}

/** Sin interfaz: solo un botón que aparece al mover el puntero. */
export function CleanHud() {
  const { l } = useT(), awake = useAwake()
  return (
    <div className={`absolute inset-x-0 top-4 flex justify-center transition-opacity duration-500 ${awake ? 'opacity-100' : 'opacity-0'}`}>
      <button type="button" className={`chip glass ${awake ? 'pointer-events-auto' : ''}`} onClick={() => useApp.setState({ clean: false })}><EyeOff size={15} />{l(T.hint)}</button>
    </div>
  )
}

/* ---------- Modo foto ---------- */
const SIZES: [number, L][] = [[0, T.screen], [2560, ['2K', '2K']], [3840, ['4K', '4K']]]
const SLIDERS: [keyof Optics, L, string][] = [['exposure', T.exposure, '×'], ['fov', T.fov, '°'], ['dof', T.dof, '×'], ['bloom', T.bloom, '×']]
const subject = (): string => { const n = routeName(currentRoute()); return n ? slug(n[useApp.getState().lang === 'es' ? 0 : 1]) : '' }

export function PhotoHud() {
  const { l, lang } = useT()
  const quality = useApp((s) => s.resolved), orbits = useApp((s) => s.showOrbits), set = useApp((s) => s.set)
  const [v, setV] = useState<Optics>({ ...optics })
  const [size, setSize] = useState(0), [busy, setBusy] = useState(false), [since, setSince] = useState<number | null>(null), [now, setNow] = useState(0)
  const rec = useRef<ReturnType<typeof record> | null>(null)
  const change = (p: Partial<Optics>): void => { Object.assign(optics, p); setV({ ...optics }) }
  const shoot = async (): Promise<void> => {
    const { notify } = useApp.getState()
    setBusy(true)
    sfx('click')
    try {
      const s = await capture(size), file = fileName(subject(), 'png')
      try { await savePhoto({ name: file, ...s }); notify(l(T.saved).replace('{w}', String(s.width)).replace('{h}', String(s.height))) } catch { download(s.blob, file); notify(l(T.notStored)) }
    } catch { notify(l(T.shotError)) } finally { setBusy(false) }
  }
  const stop = useCallback(async (): Promise<void> => {
    const r = rec.current
    rec.current = null
    setSince(null)
    if (r) { const b = await r.stop(); download(b, fileName(subject(), b.type.includes('mp4') ? 'mp4' : 'webm')) }
  }, [])
  useEffect(() => {
    if (since === null) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [since])
  // Al salir se recupera el aspecto normal y no se pierde lo grabado.
  useEffect(() => () => { resetOptics(); void stop() }, [stop])
  const start = (): void => { try { rec.current = record(); setSince(Date.now()); setNow(Date.now()) } catch { useApp.getState().notify(l(T.noRec)) } }
  const seconds = since === null ? 0 : Math.max(0, Math.floor((now - since) / 1000))
  return (
    <section aria-label={l(T.photo)} className="glass pointer-events-auto absolute right-4 bottom-4 flex max-h-[calc(100dvh-32px)] w-80 flex-col overflow-y-auto rounded-2xl p-4 max-[899px]:inset-x-3 max-[899px]:bottom-3 max-[899px]:max-h-[46dvh] max-[899px]:w-auto">
      <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-base font-medium">{l(T.photo)}</h2><button type="button" className="icon-btn -mr-2" aria-label={l(T.exit)} onClick={() => set({ photo: false })}><X size={18} /></button></div>
      {SLIDERS.map(([k, n, unit]) => (
        <label key={k} className="block py-0.5">
          <span className="flex justify-between text-xs"><span>{l(n)}</span><span className="tnum text-mist">{num(v[k], lang)}{unit}</span></span>
          <input type="range" className="block w-full" min={RANGES[k][0]} max={RANGES[k][1]} step={RANGES[k][2]} value={v[k]} onChange={(e) => change({ [k]: +e.target.value })} onDoubleClick={() => change({ [k]: OPTICS[k] })} />
        </label>
      ))}
      {['minimal', 'low', 'medium'].includes(quality) && <p className="mt-1 text-xs text-mist">{l(T.lite)}</p>}
      <Toggle label={l(T.orbits)} on={orbits} onChange={(x) => set({ showOrbits: x })} />
      <div className="mt-1 mb-3 flex flex-wrap items-center gap-1.5" role="group" aria-label={l(T.size)}>{SIZES.map(([w, n]) => <button key={w} type="button" className="chip h-8 px-2.5" aria-pressed={size === w} onClick={() => setSize(w)}>{l(n)}</button>)}<button type="button" className="chip ml-auto h-8 px-2.5" onClick={() => { resetOptics(); setV({ ...optics }) }}><RotateCcw size={13} />{l(T.reset)}</button></div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className="chip chip-primary flex-1 justify-center" disabled={busy || since !== null} onClick={() => void shoot()}><Camera size={15} />{l(busy ? T.shooting : T.shoot)}</button>
        {videoType() && (since === null
          ? <button type="button" className="chip flex-1 justify-center" onClick={start}><Circle size={12} fill="#f87171" stroke="none" />{l(T.rec)}</button>
          : <button type="button" className="chip flex-1 justify-center" onClick={() => void stop()}><Square size={12} fill="#f87171" stroke="none" /><span className="tnum">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span><span className="sr-only">{l(T.stop)}</span></button>)}
        <button type="button" className="chip w-full justify-center" onClick={() => set({ photo: false, drawer: 'photos', menuOpen: true })}><ImageIcon size={15} />{l(T.shots)}</button>
      </div>
    </section>
  )
}

/* ---------- Recorrido en marcha ---------- */
const INPUT = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const
export function CineHud() {
  const { l } = useT()
  const c = useApp((s) => s.cine)!, awake = useAwake(), stop = c.stops[c.step]!
  const born = useRef(performance.now())
  useEffect(() => {
    if (!c.playing) return
    const id = setTimeout(() => goStop(c.step + 1), (stop.seconds + flightOf(stop)) * 1000)
    return () => clearTimeout(id)
  }, [c.step, c.playing, stop])
  // La pantalla no debe apagarse mientras se mira.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null, gone = false
    void navigator.wakeLock?.request('screen').then((x) => { if (gone) void x.release(); else lock = x }).catch(() => undefined)
    return () => { gone = true; void lock?.release().catch(() => undefined) }
  }, [])
  useEffect(() => {
    if (!c.saver) return
    let far = 0
    const out = (e: Event): void => {
      // El gesto que lo pone en marcha y los temblores del ratón no cuentan.
      if (performance.now() - born.current < 1500) return
      if (e instanceof PointerEvent && e.type === 'pointermove' && (far += Math.abs(e.movementX) + Math.abs(e.movementY)) < 40) return
      leaveCine()
    }
    for (const e of INPUT) addEventListener(e, out)
    return () => { for (const e of INPUT) removeEventListener(e, out) }
  }, [c.saver])
  const name = stopName(stop)
  return (
    <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,rgb(3_7_18/.62))] px-8 pt-24 pb-8 max-sm:px-5">
      <AnimatePresence mode="wait">
        {/* El rótulo espera a que la cámara deje atrás el mundo anterior. */}
        <motion.div key={c.step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { duration: 1.1, delay: 1.6 } }} exit={{ opacity: 0 }} aria-live="polite">
          {name && <h2 className={`font-display font-medium [text-shadow:0_2px_14px_#000] ${c.saver ? 'text-xl text-snow/75' : 'text-4xl max-sm:text-2xl'}`}>{l(name)}</h2>}
          {stop.text && !c.saver && <p className="mt-1.5 text-lg text-snow/85 [text-shadow:0_1px_8px_#000] max-sm:text-base">{l(stop.text)}</p>}
        </motion.div>
      </AnimatePresence>
      {!c.saver && (
        <div className={`mt-5 flex items-center gap-1 transition-opacity duration-500 focus-within:opacity-100 ${awake ? 'pointer-events-auto opacity-100' : 'opacity-0'}`}>
          <IconButton side="top" icon={SkipBack} label={l(T.prev)} disabled={c.step === 0} onClick={() => goStop(c.step - 1)} />
          <button type="button" aria-label={l(c.playing ? T.pause : T.play)} onClick={() => useApp.setState({ cine: { ...c, playing: !c.playing } })} className="mx-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-snow text-void transition hover:scale-105 active:scale-95">{c.playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}</button>
          <IconButton side="top" icon={SkipForward} label={l(T.next)} disabled={c.step === c.stops.length - 1} onClick={() => goStop(c.step + 1)} />
          <div className="mx-3 flex max-w-80 flex-1 gap-1" aria-hidden>{c.stops.map((_, i) => <span key={i} className={`h-0.5 flex-1 rounded ${i <= c.step ? 'bg-cyan' : 'bg-white/20'}`} />)}</div>
          <span className="tnum text-xs text-mist">{c.step + 1} / {c.stops.length}</span>
          <button type="button" className="chip ml-auto" onClick={leaveCine}><X size={15} />{l(T.exit)}</button>
        </div>
      )}
    </div>
  )
}

/* ---------- Cajones ---------- */
const Head = ({ children }: { children: ReactNode }) => <h2 className="px-4 pt-3 pb-1 font-display text-base font-medium">{children}</h2>
function Line({ icon: I, title, note, onClick, children }: { icon: LucideIcon; title: string; note?: string; onClick: () => void; children?: ReactNode }) {
  return (
    <div className="flex items-center rounded-lg transition-colors hover:bg-white/8">
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2 text-left" onClick={onClick}><I size={18} strokeWidth={1.6} className="shrink-0 text-cyan" /><span className="min-w-0"><span className="block truncate">{title}</span>{note && <span className="block text-xs text-mist">{note}</span>}</span></button>
      {children}
    </div>
  )
}

export function CinePanel() {
  const { l } = useT()
  const tours = useApp((s) => s.tours), set = useApp((s) => s.set)
  const [edit, setEdit] = useState<MyTour | null>(null)
  if (edit) return <TourEditor tour={edit} onDone={() => setEdit(null)} />
  return (
    <>
      <Head>{l(T.cine)}</Head>
      <div className="overflow-y-auto px-2 pb-3">
        <p className="px-2 pb-2 text-xs text-mist">{l(T.cineNote)}</p>
        {CINE_TOURS.map((c) => <Line key={c.id} icon={Play} title={l(c.name)} note={l(c.note)} onClick={() => startCine(c.name, c.stops)} />)}
        <h3 className="px-2 pt-3 pb-1 text-xs text-mist">{l(T.mine)}</h3>
        {tours.map((m) => (
          <Line key={m.id} icon={Play} title={m.name} note={`${m.stops.length} · ${m.stops.reduce((a, x) => a + x.seconds, 0)} s`} onClick={() => startCine([m.name, m.name], stopsOf(m))}>
            <button type="button" className="chip h-7 px-2 text-xs" onClick={() => setEdit(m)}>{l(T.edit)}</button>
            <button type="button" className="icon-btn" aria-label={`${l(T.del)}: ${m.name}`} onClick={() => set({ tours: tours.filter((x) => x.id !== m.id) })}><Trash2 size={15} /></button>
          </Line>
        ))}
        <Line icon={Plus} title={l(T.create)} onClick={() => setEdit({ id: Date.now(), name: l(T.newTour), stops: [] })} />
        <div className="mt-2 border-t border-white/10 pt-2">
          <Line icon={MonitorPlay} title={l(T.saver)} note={l(T.saverNote)} onClick={startSaver} />
          <Line icon={Aperture} title={l(T.photo)} onClick={() => set({ photo: true, drawer: null })} />
          <Line icon={EyeOff} title={l(T.hide)} onClick={() => set({ clean: true, drawer: null })} />
        </div>
      </div>
    </>
  )
}

function TourEditor({ tour, onDone }: { tour: MyTour; onDone: () => void }) {
  const { l } = useT()
  const views = useApp((s) => s.views)
  const [name, setName] = useState(tour.name), [stops, setStops] = useState(tour.stops)
  const worlds = useMemo(() => byKind(...WORLD_KINDS, 'asteroid', 'comet', 'station'), [])
  const title = (ref: string): string => {
    const [k, id] = ref.split(':') as [string, string], b = findBody(id)
    return k === 'body' && b ? l(b.name) : k === 'region' && id in REGIONS ? l(REGIONS[id as keyof typeof REGIONS].name) : (views.find((v) => String(v.id) === id)?.name ?? '—')
  }
  const move = (i: number, d: number): void => setStops((s) => { const n = [...s], [x] = n.splice(i, 1); n.splice(i + d, 0, x!); return n })
  const save = (): void => {
    const next = { ...tour, name: name.trim() || l(T.newTour), stops }
    useApp.setState((s) => ({ tours: s.tours.some((x) => x.id === tour.id) ? s.tours.map((x) => (x.id === tour.id ? next : x)) : [...s.tours, next].slice(-30) }))
    onDone()
  }
  return (
    <div className="flex min-h-0 flex-col p-4 pt-3">
      <label className="text-xs text-mist">{l(T.name)}<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-deep px-3 text-sm text-snow" /></label>
      <ol className="mt-3 min-h-0 overflow-y-auto">
        {stops.map((s, i) => (
          <li key={`${s.ref}${i}`} className="flex items-center gap-1 border-b border-white/7 py-1">
            <span className="min-w-0 flex-1 truncate">{title(s.ref)}</span>
            <input type="number" min={3} max={120} value={s.seconds} aria-label={`${title(s.ref)}: ${l(T.seconds)}`} onChange={(e) => setStops((x) => x.map((y, j) => (j === i ? { ...y, seconds: Math.max(1, Math.min(120, Math.round(+e.target.value) || 1)) } : y)))} className="tnum w-13 rounded-md border border-white/15 bg-void/50 px-1.5 py-1 text-right text-xs" /><span className="text-xs text-mist">s</span>
            <button type="button" className="icon-btn !w-7" aria-label={l(T.up)} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></button>
            <button type="button" className="icon-btn !w-7" aria-label={l(T.downMove)} disabled={i === stops.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></button>
            <button type="button" className="icon-btn !w-7" aria-label={`${l(T.remove)}: ${title(s.ref)}`} onClick={() => setStops((x) => x.filter((_, j) => j !== i))}><X size={14} /></button>
          </li>
        ))}
      </ol>
      <select value="" aria-label={l(T.add)} disabled={stops.length >= 40} onChange={(e) => { const ref = e.target.value; if (ref) setStops((s) => [...s, { ref, seconds: 10 }]) }} className="mt-3 h-10 w-full shrink-0 rounded-lg border border-white/15 bg-deep px-3 text-snow">
        <option value="">{l(T.add)}…</option>
        {views.length > 0 && <optgroup label={l(T.views)}>{views.map((v) => <option key={v.id} value={`view:${v.id}`}>{v.name}</option>)}</optgroup>}
        <optgroup label={l(T.bodies)}>{worlds.map((b) => <option key={b.id} value={`body:${b.id}`}>{l(b.name)}</option>)}</optgroup>
        <optgroup label={l(T.regions)}>{REGION_IDS.map((id) => <option key={id} value={`region:${id}`}>{l(REGIONS[id].name)}</option>)}</optgroup>
      </select>
      <div className="mt-3 flex gap-1.5"><button type="button" className="chip chip-primary" disabled={!stops.length} onClick={save}>{l(T.save)}</button><button type="button" className="chip" onClick={onDone}>{l(T.cancel)}</button></div>
    </div>
  )
}

export function CamerasPanel() {
  const { l } = useT()
  const views = useApp((s) => s.views), selected = useApp((s) => s.selected)
  const base = selected ? l(getBody(selected).name) : l(['Sistema solar', 'Solar system'])
  const [name, setName] = useState('')
  const unused = (n: string): string => { let k = 1, x = n; while (views.some((v) => v.name === x)) x = `${n} ${++k}`; return x }
  return (
    <>
      <Head>{l(T.views)}</Head>
      <div className="overflow-y-auto px-2 pb-3">
        <p className="px-2 pb-2 text-xs text-mist">{l(T.viewsNote)}</p>
        <form className="mb-2 flex gap-1.5 px-2" onSubmit={(e) => { e.preventDefault(); sfx('select'); saveView(unused(name.trim() || base)); setName('') }}>
          <input value={name} maxLength={60} placeholder={unused(base)} aria-label={l(T.name)} onChange={(e) => setName(e.target.value)} className="h-8.5 min-w-0 flex-1 rounded-lg border border-white/15 bg-deep px-3 text-snow placeholder:text-mist" />
          <button type="submit" className="chip chip-primary" aria-label={l(T.saveView)}><Plus size={15} />{l(T.save)}</button>
        </form>
        {views.map((v) => <Line key={v.id} icon={Aperture} title={v.name} onClick={() => { sfx('warp'); goView(v) }}><button type="button" className="icon-btn" aria-label={`${l(T.del)}: ${v.name}`} onClick={() => useApp.setState((s) => ({ views: s.views.filter((x) => x.id !== v.id) }))}><Trash2 size={15} /></button></Line>)}
        {!views.length && <p className="px-2 text-mist">{l(T.noViews)}</p>}
      </div>
    </>
  )
}

export function PhotosPanel() {
  const { l } = useT()
  const [list, setList] = useState<(Photo & { url: string })[] | null>(null), [bad, setBad] = useState(false)
  const load = useCallback((): void => { photos().then((p) => setList(p.map((x) => ({ ...x, url: URL.createObjectURL(x.thumb) })))).catch(() => setBad(true)) }, [])
  useEffect(load, [load])
  useEffect(() => () => list?.forEach((p) => URL.revokeObjectURL(p.url)), [list])
  return (
    <>
      <Head>{l(T.shots)}</Head>
      <div className="overflow-y-auto px-3 pb-3">
        {(bad || list?.length === 0) && <p className="px-1 pb-2 text-mist">{l(bad ? T.noStore : T.noShots)}</p>}
        <button type="button" className="chip mb-3" onClick={() => useApp.setState({ photo: true, drawer: null })}><Camera size={15} />{l(T.photo)}</button>
        <ul className="grid grid-cols-2 gap-2">
          {list?.map((p) => (
            <li key={p.id} className="overflow-hidden rounded-lg border border-white/10 bg-void/40">
              <img src={p.url} alt={p.name} className="aspect-video w-full object-cover" />
              <div className="flex items-center pl-2"><span className="tnum min-w-0 flex-1 truncate text-xs text-mist">{p.width} × {p.height}</span><button type="button" className="icon-btn !h-8 !w-8" aria-label={`${l(T.down)}: ${p.name}`} onClick={() => download(p.blob, p.name)}><Download size={14} /></button><button type="button" className="icon-btn !h-8 !w-8" aria-label={`${l(T.del)}: ${p.name}`} onClick={() => void deletePhoto(p.id).then(load)}><Trash2 size={14} /></button></div>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
