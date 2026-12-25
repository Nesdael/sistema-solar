/** Observatorio virtual: el cielo de un lugar de la Tierra, con sus instrumentos y otros espectros. */
import { ArrowLeft, Binoculars, Clock, Eye, Grid3x3, Image, Mountain, Pause, Play, Rocket, Search, StepBack, StepForward, Tag, Telescope, Waypoints, X, ZoomIn } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { DEG } from '@/astronomy/constants'
import { constellationAt, lift, mul, passes, toAltaz, toRadec } from '@/astronomy/skyview'
import { dateFromJd, jdFromMs } from '@/astronomy/time'
import type { L } from '@/data/types'
import { selectBody } from '@/engine/actions'
import { bodyThing, closeUp, dirOf, guessSpot, obs, OBS_RATES, pick, searchSky, setTime, setTool, skyData, thingAt, tickSky, toNow, turn, useObs, zoomSky, type Band, type SkyThing, type Tool } from '@/engine/observatory'
import { useSpot } from '@/engine/spot'
import { useT } from '@/i18n'
import { ObservatoryView } from '@/scene/observatory'
import { useApp } from '@/store/useApp'
import { IconButton, useMedia } from './common'
import { au, km, num } from './format'
import { Row } from './labParts'
import { SpotPicker } from './SpotPicker'

const TOOL: Record<Tool, { name: L; icon: typeof Eye }> = { eye: { name: ['A simple vista', 'Naked eye'], icon: Eye }, binoculars: { name: ['Binoculares', 'Binoculars'], icon: Binoculars }, telescope: { name: ['Telescopio', 'Telescope'], icon: Telescope } }
const BANDS: Record<Band, { name: L; note: L }> = {
  visible: { name: ['Visible', 'Visible'], note: ['Lo que vería una persona. El brillo del cielo y el centelleo están simulados.', 'What a person would see. Sky brightness and twinkling are simulated.'] },
  infrared: { name: ['Infrarrojo', 'Infrared'], note: ['Datos reales del satélite IRAS: polvo frío. Colores asignados. La atmósfera absorbe casi toda esta luz: se observa desde el espacio.', 'Real data from the IRAS satellite: cold dust. Assigned colours. The atmosphere absorbs most of this light: it is observed from space.'] },
  ultraviolet: { name: ['Ultravioleta', 'Ultraviolet'], note: ['Datos reales del telescopio espacial GALEX: estrellas jóvenes y calientes. Colores asignados. En gris, lo que no observó.', 'Real data from the GALEX space telescope: hot young stars. Assigned colours. Grey areas were not observed.'] },
  xray: { name: ['Rayos X', 'X-rays'], note: ['Datos reales del satélite ROSAT: gas a millones de grados, púlsares y agujeros negros. Las franjas son huellas del barrido del satélite. Colores asignados.', 'Real data from the ROSAT satellite: gas at millions of degrees, pulsars and black holes. The stripes are left by the satellite’s scans. Assigned colours.'] },
  radio: { name: ['Radio', 'Radio'], note: ['Datos reales a 408 MHz (Haslam): electrones muy rápidos en el campo magnético de la galaxia. Colores asignados.', 'Real data at 408 MHz (Haslam): very fast electrons in the galaxy’s magnetic field. Assigned colours.'] },
}
const BORTLE: L[] = [['Cielo perfecto', 'Pristine sky'], ['Cielo muy oscuro', 'Truly dark sky'], ['Campo', 'Rural sky'], ['Campo cerca de pueblos', 'Rural, near towns'], ['Afueras', 'Outer suburbs'], ['Barrio residencial', 'Suburbs'], ['Barrio con mucha luz', 'Bright suburbs'], ['Ciudad', 'City'], ['Centro de una gran ciudad', 'Inner city']]
const DEEP: Record<string, L> = { snr: ['Resto de supernova', 'Supernova remnant'], gc: ['Cúmulo globular', 'Globular cluster'], oc: ['Cúmulo abierto', 'Open cluster'], sfr: ['Nebulosa con estrellas en formación', 'Star-forming nebula'], pos: ['Grupo de estrellas', 'Group of stars'], pn: ['Nebulosa planetaria', 'Planetary nebula'], s: ['Galaxia espiral', 'Spiral galaxy'], e: ['Galaxia elíptica', 'Elliptical galaxy'], rn: ['Nebulosa de reflexión', 'Reflection nebula'], i: ['Galaxia irregular', 'Irregular galaxy'] }
const RATE: Record<number, L> = { 1: ['Tiempo real', 'Real time'], 60: ['1 min/s', '1 min/s'], 600: ['10 min/s', '10 min/s'], 3600: ['1 h/s', '1 h/s'] }

const leave = (): void => useApp.setState({ observatory: false })

export default function Observatory() {
  const { l } = useT(), low = useMedia('(max-height: 500px)'), roomy = useMedia('(min-width: 760px) and (min-height: 501px)')
  const gl = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null)
  const picked = useObs((s) => s.picked), tool = useObs((s) => s.tool), fov = useObs((s) => s.fov), credit = useObs((s) => s.credit), [open, setOpen] = useState(true)

  useEffect(() => {
    void guessSpot()
    void skyData().then((d) => { obs.data = d }).catch(() => useApp.getState().notify(l(['No se han podido cargar las constelaciones.', 'The constellations could not be loaded.'])))
    const view = new ObservatoryView(gl.current!, over.current!), el = box.current!
    const fit = (): void => { const q = useApp.getState().resolved; view.resize(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, q === 'minimal' || q === 'low' ? 1 : 2)) }
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    fit()
    let id = 0, last = performance.now()
    const loop = (now: number): void => {
      id = requestAnimationFrame(loop)
      const reduced = useApp.getState().reducedMotion
      tickSky((now - last) / 1000, el.clientWidth, el.clientHeight, reduced)
      last = now
      view.frame(now / 1000, reduced)
    }
    id = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(id); watch.disconnect(); view.dispose() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const down = (e: KeyboardEvent): void => {
      const el = e.target as HTMLElement
      if (el.closest('input,select,textarea') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') { if (useObs.getState().picked) pick(null); else leave() }
      else if (e.code === 'Space') { if (el.closest('button') && el.matches(':focus-visible')) return; e.preventDefault(); useObs.setState((s) => ({ playing: !s.playing })) }
      else if (e.key === '+' || e.key === '-') zoomSky(e.key === '+' ? 0.8 : 1.25)
      else if (e.key.startsWith('Arrow') && !el.closest('[role=group],input')) { e.preventDefault(); const k = 60; turn(e.key === 'ArrowLeft' ? k : e.key === 'ArrowRight' ? -k : 0, e.key === 'ArrowUp' ? k : e.key === 'ArrowDown' ? -k : 0) }
    }
    addEventListener('keydown', down)
    return () => removeEventListener('keydown', down)
  }, [])
  useEffect(() => { panel.current?.scrollTo({ top: 0 }); if (picked) setOpen(true) }, [picked])

  return (
    <div role="main" className="fixed inset-0 z-30 bg-void">
      <Pad><div ref={box} className="absolute inset-x-0 top-0" style={{ bottom: !roomy && !low && open ? 'calc(42dvh + 40px)' : 0 }}><canvas ref={gl} role="img" aria-label={l(['Cielo del observatorio', 'Observatory sky'])} className="absolute inset-0 size-full" /><canvas ref={over} aria-hidden className="absolute inset-0 size-full" />
        {tool !== 'eye' && <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(circle closest-side, transparent calc(100% - 14px), rgb(2 4 12 / .93) calc(100% - 4px))' }} />}</div>
      </Pad>
      <div className="pointer-events-none absolute inset-0">
        <header className="absolute inset-x-3 top-3 flex flex-wrap items-center gap-2 min-[760px]:inset-x-4 min-[760px]:top-4">
          <div className="glass pointer-events-auto flex min-w-0 items-center gap-1 rounded-xl p-0.5 pr-3"><IconButton icon={ArrowLeft} label={l(['Volver al universo', 'Back to the universe'])} onClick={leave} /><h1 className="font-display text-base font-medium">{l(['Observatorio', 'Observatory'])}</h1></div>
          <div className="flex-1" />
          <Shows />
          <p className="tnum w-full pl-1 text-xs text-mist [text-shadow:0_1px_3px_black]">{l(['Campo de visión', 'Field of view'])}: {(fov < 1 ? `${(fov * 60).toFixed(fov < 0.1 ? 1 : 0)}′` : `${fov.toFixed(fov < 10 ? 1 : 0)}°`).replace('.', l([',', '.']))}{credit && <span className="block max-w-[46vw]">{l(['Foto real: ', 'Real photo: '])}{credit}</span>}</p>
        </header>
        <aside ref={panel} className={`glass pointer-events-auto absolute overflow-y-auto rounded-2xl p-4 text-[0.8125rem] ${low ? 'top-16 right-3 bottom-3 w-[40vw]' : roomy ? 'top-20 right-4 max-h-[calc(100dvh-100px)] w-[min(330px,36vw)]' : `inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+64px)] ${open ? 'max-h-[42dvh]' : 'max-h-13 overflow-hidden py-2'}`}`}>
          {!roomy && !low && <button type="button" className="chip float-right ml-2 h-8" aria-expanded={open} onClick={() => setOpen(!open)}>{l(open ? ['Plegar', 'Collapse'] : ['Abrir', 'Open'])}</button>}
          {picked ? <Card key={picked.id} t={picked} /> : <Home />}
        </aside>
        <TimeBox low={low} roomy={roomy} />
      </div>
    </div>
  )
}

/** Gestos: arrastrar mueve la mirada; la rueda y el pellizco cambian el campo. */
function Pad({ children }: { children: React.ReactNode }) {
  const at = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0), last = useRef({ t: 0, id: '' }), node = useRef<HTMLDivElement>(null)
  const span = (): number => { const [a, b] = [...at.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  const down = (e: ReactPointerEvent): void => { e.currentTarget.setPointerCapture(e.pointerId); at.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (at.current.size === 1) moved.current = 0 }
  const move = (e: ReactPointerEvent): void => {
    const p = at.current.get(e.pointerId)
    if (!p) return
    const before = span(), dx = e.clientX - p.x, dy = e.clientY - p.y
    p.x = e.clientX; p.y = e.clientY
    moved.current += Math.abs(dx) + Math.abs(dy)
    if (at.current.size === 2) { const now = span(); if (now && before) zoomSky(before / now) } else if (moved.current > 5) turn(dx, dy)
  }
  const up = (e: ReactPointerEvent): void => {
    const tap = at.current.size === 1 && moved.current < 6 && e.type === 'pointerup'
    at.current.delete(e.pointerId)
    if (!tap) return
    const t = thingAt(e.clientX, e.clientY), now = performance.now(), twice = t !== null && last.current.id === t.id && now - last.current.t < 350
    last.current = { t: now, id: t?.id ?? '' }
    pick(t, twice)
  }
  return <div ref={node} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={(e) => zoomSky(Math.exp(Math.max(-90, Math.min(90, e.deltaY)) * 0.002))}>{children}</div>
}

function Shows() {
  const { l } = useT(), lines = useObs((s) => s.lines), names = useObs((s) => s.names), grid = useObs((s) => s.grid), ground = useObs((s) => s.ground), photos = useObs((s) => s.photos), set = useObs.setState
  return (
    <div className="glass pointer-events-auto flex shrink-0 rounded-xl p-0.5">
      <IconButton icon={Waypoints} label={l(['Constelaciones', 'Constellations'])} on={lines} onClick={() => set({ lines: !lines })} />
      <IconButton icon={Tag} label={l(['Nombres', 'Names'])} on={names} onClick={() => set({ names: !names })} />
      <IconButton icon={Grid3x3} label={l(grid === 'none' ? ['Retícula: altura y acimut', 'Grid: altitude and azimuth'] : grid === 'horizon' ? ['Retícula: coordenadas ecuatoriales', 'Grid: equatorial coordinates'] : ['Quitar la retícula', 'Hide the grid'])} on={grid !== 'none'} onClick={() => set({ grid: grid === 'none' ? 'horizon' : grid === 'horizon' ? 'equator' : 'none' })} />
      <IconButton icon={Mountain} label={l(['Suelo y horizonte', 'Ground and horizon'])} on={ground} onClick={() => set({ ground: !ground })} />
      <IconButton icon={Image} label={l(['Fotos reales al acercarse', 'Real photos when zooming in'])} on={photos} onClick={() => set({ photos: !photos })} />
    </div>
  )
}

function Tools() {
  const { l } = useT(), tool = useObs((s) => s.tool)
  return <div role="group" aria-label={l(['Instrumento', 'Instrument'])} className="flex flex-wrap gap-1.5">{(Object.keys(TOOL) as Tool[]).map((k) => { const I = TOOL[k].icon; return <button key={k} type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={tool === k} onClick={() => setTool(k)}><I size={14} />{l(TOOL[k].name)}</button> })}</div>
}

function Home() {
  const { l } = useT(), band = useObs((s) => s.band), bortle = useObs((s) => s.bortle), [text, setText] = useState(''), found = text ? searchSky(text) : []
  const go = (t: SkyThing): void => { setText(''); pick(t, true) }
  return (
    <div className="space-y-3.5">
      <div>
        <label className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/25 px-2.5"><Search size={14} className="shrink-0 text-mist" /><input type="search" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) go(found[0]) }} placeholder={l(['Saturno, Orión, Sirio, M31…', 'Saturn, Orion, Sirius, M31…'])} aria-label={l(['Buscar en el cielo', 'Search the sky'])} className="h-9 min-w-0 flex-1 bg-transparent" /></label>
        {text && <ul className="mt-1">{found.map((t) => <li key={t.kind + t.id}><button type="button" className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-white/8" onClick={() => go(t)}>{l(t.name)} <span className="text-mist">· {l(typeOf(t))}</span></button></li>)}{!found.length && text.trim().length > 1 && <li className="px-2 py-1.5 text-mist">{l(['Sin resultados', 'No results'])}</li>}</ul>}
      </div>
      <SpotPicker />
      <Tools />
      <div>
        <div role="group" aria-label={l(['Tipo de luz', 'Type of light'])} className="flex flex-wrap gap-1.5">{(Object.keys(BANDS) as Band[]).map((k) => <button key={k} type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={band === k} onClick={() => useObs.setState({ band: k })}>{l(BANDS[k].name)}</button>)}</div>
        <p className="mt-2 text-xs leading-relaxed text-mist">{l(BANDS[band].note)}</p>
      </div>
      {band === 'visible' && <label className="block"><span className="flex justify-between gap-3"><span>{l(['Contaminación lumínica', 'Light pollution'])}</span><span className="text-right text-cyan">{l(BORTLE[bortle - 1]!)}</span></span><input type="range" min={1} max={9} step={1} value={bortle} onChange={(e) => useObs.setState({ bortle: +e.target.value })} className="mt-1 w-full" /></label>}
      <Tonight />
      <p className="text-xs leading-relaxed text-mist">{l(['La contaminación lumínica se estima por los habitantes del lugar (escala de Bortle). Las figuras de las constelaciones son una versión habitual: solo sus límites son oficiales. El suelo es inventado.', 'Light pollution is estimated from the population of the place (Bortle scale). Constellation figures are a common version: only their boundaries are official. The ground is invented.'])}</p>
    </div>
  )
}
/** Sol, Luna y planetas: dónde están ahora. */
function Tonight() {
  const { l, lang } = useT(), sky = useObs((s) => s.sky)
  if (!sky) return null
  return (
    <div>
      <h2 className="mb-1 text-xs text-mist">{l(['Dónde están ahora', 'Where they are now'])}</h2>
      <ul>{sky.bodies.map((b) => <li key={b.id}><button type="button" onClick={() => pick(bodyThing(b.id), true)} className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-white/8"><span className={b.alt > 0 ? '' : 'text-mist'}>{l(bodyThing(b.id).name)}</span><span className={`tnum text-xs ${b.alt > 0 ? 'text-cyan' : 'text-mist'}`}>{b.alt > 0 ? `${num(Math.round(b.alt), lang)}° ${compass(b.az, lang)}` : l(['bajo el horizonte', 'below the horizon'])}</span></button></li>)}</ul>
    </div>
  )
}
const compass = (az: number, lang: 'es' | 'en'): string => (lang === 'es' ? ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'])[Math.round(az / 45) % 8]!
const typeOf = (t: SkyThing): L => (t.kind === 'star' ? ['Estrella', 'Star'] : t.kind === 'con' ? ['Constelación', 'Constellation'] : t.kind === 'deep' ? (DEEP[t.type] ?? ['Objeto', 'Object']) : t.kind === 'point' ? ['Dirección', 'Direction'] : t.id === 'sun' ? ['Estrella', 'Star'] : t.id === 'moon' ? ['Satélite natural', 'Moon'] : ['Planeta', 'Planet'])

function Card({ t }: { t: SkyThing }) {
  const { l, lang } = useT(), sky = useObs((s) => s.sky), follow = useObs((s) => s.follow), spot = useSpot((s) => s.spot), hour = useObs((s) => Math.floor(s.jd * 24))
  const dir = dirOf(t), body = t.kind === 'body' ? sky?.bodies.find((b) => b.id === t.id) : undefined
  // Los pasos se recalculan una vez por hora simulada.
  const pass = useMemo(() => { const d = dirOf(t); return spot && d ? passes(t.kind === 'body' ? t.id : d, spot, obs.jd) : null }, [t, spot, hour])
  if (!sky || !dir) return null
  const h = toAltaz(lift(mul(sky.m, dir))), { ra, dec } = toRadec(dir), n = (v: number, d = 1): string => v.toFixed(d).replace('.', lang === 'es' ? ',' : '.'), con = constellationAt(dir), figure = obs.data?.figures.find((f) => f.id === con)
  const when = (jd: number | null): string => (jd === null ? '—' : new Intl.DateTimeFormat(lang === 'es' ? 'es' : 'en-GB', { hour: '2-digit', minute: '2-digit' }).format(dateFromJd(jd))), size = body ? (body.size * 2) / DEG : t.kind === 'deep' ? t.size / 60 : 0
  return (
    <div>
      <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-xs text-mist">{l(typeOf(t))}</p><h2 className="font-display text-lg leading-tight font-medium">{l(t.name)}</h2></div><IconButton icon={X} label={l(['Cerrar', 'Close'])} onClick={() => pick(null)} /></div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <button type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={follow} onClick={() => pick(t, !follow)}>{l(['Centrar y seguir', 'Centre and follow'])}</button>
        {t.kind !== 'con' && <button type="button" className="chip h-8 px-2.5 text-xs" onClick={() => closeUp(t)}><ZoomIn size={14} />{l(['Mirar de cerca', 'Look closer'])}</button>}
        {t.kind === 'body' && <button type="button" className="chip h-8 px-2.5 text-xs" onClick={() => { leave(); setTimeout(() => selectBody(t.id), 60) }}><Rocket size={14} />{l(['Viajar allí', 'Go there'])}</button>}
      </div>
      <dl className="mt-3 space-y-1.5">
        <Row label={l(['Altura', 'Altitude'])} value={h.alt < 0 ? l(['bajo el horizonte', 'below the horizon']) : `${n(h.alt)}°`} />
        <Row label={l(['Acimut', 'Azimuth'])} value={`${n(h.az)}° ${compass(h.az, lang)}`} />
        {pass && (pass.rise === null || pass.set === null ? <Row label={l(['Salida y puesta', 'Rise and set'])} value={l(h.alt > 0 || pass.topAlt > 0 ? ['no se pone', 'never sets'] : ['no sale', 'never rises'])} /> : <><Row label={l(['Próxima salida', 'Next rise'])} value={when(pass.rise)} /><Row label={l(['Próxima puesta', 'Next set'])} value={when(pass.set)} /></>)}
        {pass && pass.topAlt > 0 && <Row label={l(['Más alto', 'Highest'])} value={`${when(pass.top)} · ${n(pass.topAlt, 0)}°`} />}
        {'mag' in t || body ? <Row label={l(['Magnitud aparente', 'Apparent magnitude'])} value={n(body ? body.mag : (t as { mag: number }).mag)} /> : null}
        {body && <><Row label={l(['Distancia', 'Distance'])} value={t.id === 'moon' ? km(body.km, lang) : au(body.km / 149597870.7, lang)} />{t.id !== 'sun' && <Row label={l(['Parte iluminada', 'Lit part'])} value={`${n(body.lit * 100, 0)} %`} />}</>}
        {size > 0 && <Row label={l(['Tamaño aparente', 'Apparent size'])} value={size > 1 ? `${n(size)}°` : size > 1 / 60 ? `${n(size * 60, size > 0.1 ? 0 : 1)}′` : `${n(size * 3600)}″`} />}
        {t.kind === 'star' && t.code && t.code !== t.name[0] && <Row label={l(['Designación', 'Designation'])} value={t.code} />}
        {t.kind === 'con' ? <Row label={l(['Nombre oficial', 'Official name'])} value={`${t.latin} (${t.id})`} /> : figure && <Row label={l(['Constelación', 'Constellation'])} value={l(figure.name)} />}
        <Row label={l(['Ascensión recta', 'Right ascension'])} value={`${Math.floor(ra / 15)} h ${n((ra / 15 - Math.floor(ra / 15)) * 60)} min`} />
        <Row label={l(['Declinación', 'Declination'])} value={`${dec < 0 ? '−' : ''}${n(Math.abs(dec), 2)}°`} />
      </dl>
      <div className="mt-3 border-t border-white/8 pt-3"><Tools /></div>
      {t.id === 'sun' && <p className="mt-3 text-xs text-[#ffd79a]">{l(['No mires nunca al Sol sin un filtro homologado.', 'Never look at the Sun without a certified filter.'])}</p>}
      <p className="mt-3 text-xs leading-relaxed text-mist">{l(['Coordenadas J2000. Horas de tu dispositivo.', 'J2000 coordinates. Times from your device.'])}</p>
    </div>
  )
}

function TimeBox({ low, roomy }: { low: boolean; roomy: boolean }) {
  const { l } = useT(), playing = useObs((s) => s.playing), rate = useObs((s) => s.rate), minute = useObs((s) => Math.floor(s.jd * 1440) / 1440), [edit, setEdit] = useState<string | null>(null)
  const d = dateFromJd(minute + 1e-6), two = (v: number): string => String(v).padStart(2, '0'), local = `${String(d.getFullYear()).padStart(4, '0')}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`
  const apply = (v: string): void => { const t = new Date(v).getTime(), y = new Date(v).getFullYear(); if (Number.isFinite(t) && y >= 1600 && y <= 2400) setTime(jdFromMs(t)) }
  return (
    <footer className={`pointer-events-auto absolute ${low ? 'bottom-3 left-3 max-w-[54vw]' : roomy ? 'bottom-4 left-4' : 'inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))]'}`}>
      <div className="glass flex items-center gap-1 rounded-xl px-1.5 py-1">
        <IconButton side="top" icon={playing ? Pause : Play} label={l(playing ? ['Pausar', 'Pause'] : ['Reproducir', 'Play'])} onClick={() => useObs.setState({ playing: !playing })} />
        <IconButton side="top" icon={StepBack} className="max-[430px]:hidden" label={l(['Una hora antes', 'One hour earlier'])} onClick={() => setTime(obs.jd - 1 / 24)} />
        <IconButton side="top" icon={StepForward} className="max-[430px]:hidden" label={l(['Una hora después', 'One hour later'])} onClick={() => setTime(obs.jd + 1 / 24)} />
        <input type="datetime-local" aria-label={l(['Fecha y hora', 'Date and time'])} value={edit ?? local} min="1600-01-01T00:00" max="2400-12-31T23:59" onFocus={() => setEdit(local)} onChange={(e) => { setEdit(e.target.value); if (e.target.value.length === 16) apply(e.target.value) }} onBlur={() => setEdit(null)} className="tnum h-9 min-w-0 flex-1 rounded-lg bg-transparent px-1 text-[0.8125rem] [color-scheme:dark]" />
        <button type="button" className="chip h-8 shrink-0 px-2 text-xs" onClick={() => { const i = OBS_RATES.indexOf(rate as (typeof OBS_RATES)[number]); useObs.setState({ rate: OBS_RATES[(i + 1) % OBS_RATES.length]!, playing: true }) }} aria-label={`${l(['Velocidad', 'Speed'])}: ${l(RATE[rate]!)}`}>{l(RATE[rate]!)}</button>
        <IconButton side="top" icon={Clock} label={l(['Ahora', 'Now'])} onClick={toNow} />
      </div>
    </footer>
  )
}
