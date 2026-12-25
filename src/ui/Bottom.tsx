import { motion } from 'framer-motion'
import { CalendarDays, ChevronsLeft, ChevronsRight, Home, Pause, Play, RotateCcw, Rewind, StepBack, StepForward } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { AU_KM } from '@/astronomy/constants'
import { planetPosition, PLANET_IDS } from '@/astronomy/planets'
import { dateFromJd } from '@/astronomy/time'
import { DOCK_IDS, getBody } from '@/data'
import { goOverview, selectBody } from '@/engine/actions'
import { CENTER, rig } from '@/engine/camera'
import { clock, RATES } from '@/engine/clock'
import { world } from '@/engine/world'
import { useT } from '@/i18n'
import { pointer } from '@/scene/Pointer'
import { useApp } from '@/store/useApp'
import { sfx } from '@/audio/audio'
import { BodyIcon, IconButton, useCompact } from './common'
import { au, km, simDate, simTime } from './format'

const RATE_LABEL: [string, string][] = [['Tiempo real', 'Real time'], ['1 min/s', '1 min/s'], ['10 min/s', '10 min/s'], ['1 hora/s', '1 hour/s'], ['1 día/s', '1 day/s'], ['1 semana/s', '1 week/s'], ['1 mes/s', '1 month/s'], ['1 año/s', '1 year/s'], ['10 años/s', '10 years/s']]

export function Dock() {
  const { l } = useT()
  const selected = useApp((s) => s.selected), large = useApp((s) => s.textSize > 1)
  return (
    <nav data-tour="dock" className={`glass pointer-events-auto flex max-w-full items-end min-w-0 overflow-x-auto rounded-2xl px-1.5 ${large ? '' : 'min-[900px]:overflow-visible'} py-1.5 [scrollbar-width:none]`} aria-label={l(['Planetas', 'Planets'])}>
      {DOCK_IDS.map((id) => {
        const on = selected === id
        const big = id === 'saturn' ? 1.45 : 1
        return (
          <button key={id} type="button" aria-pressed={on} onClick={() => selectBody(id)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') point(id) }} onPointerLeave={() => point(null)} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) point(id) }} onBlur={() => point(null)} className="group relative flex w-[58px] shrink-0 flex-col items-center gap-1.5 rounded-xl pt-1.5 pb-2 max-[1179px]:w-[52px] max-[1179px]:shrink max-[1179px]:min-w-11">
            <motion.span className="grid h-9 place-items-center" animate={{ scale: on ? 1.16 : 1, y: on ? -2 : 0 }} whileHover={{ scale: 1.2, y: -4 }} transition={{ type: 'spring', stiffness: 420, damping: 22 }}><BodyIcon id={id} size={32 * big} /></motion.span>
            <span className={`text-[0.6875rem] leading-none transition-colors ${on ? 'text-snow' : 'text-mist group-hover:text-snow'}`}>{l(getBody(id).name)}</span>
            {on && <motion.span layoutId="dock" className="absolute bottom-0 h-0.5 w-6 rounded-full bg-cyan" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
          </button>
        )
      })}
    </nav>
  )
}

/** Señalar un planeta en la barra lo resalta en la escena, para localizarlo aunque sea diminuto. */
const point = (id: string | null): void => {
  if (rig.flying && id) return
  pointer.dock = id !== null
  useApp.setState({ hovered: id })
}

/** Paso manual proporcional a la velocidad elegida. */
const step = (dir: 1 | -1): void => {
  const k = Math.max(4, useApp.getState().rateIndex)
  clock.set(clock.jd + (dir * RATES[k]!) / 86400)
  useApp.setState({ jd: clock.jd, live: false })
  sfx('click')
}

export function TimeBar() {
  const { t, lang } = useT()
  const { jd, live, paused, rateIndex, reverse, setRate, togglePause, set } = useApp(useShallow((s) => ({ jd: s.jd, live: s.live, paused: s.paused, rateIndex: s.rateIndex, reverse: s.reverse, setRate: s.setRate, togglePause: s.togglePause, set: s.set })))
  const compact = useCompact()
  const d = dateFromJd(jd)
  // En el móvil con texto grande no caben la hora y la velocidad: manda la velocidad.
  const tight = useApp((s) => s.textSize > 1) && compact
  const label = RATE_LABEL[rateIndex]![lang === 'es' ? 0 : 1]
  return (
    <section data-tour="time" className="glass pointer-events-auto rounded-2xl p-2.5 max-[899px]:flex max-[899px]:items-center max-[899px]:gap-1 max-[899px]:p-1 max-[379px]:gap-0 max-[379px]:[&_.icon-btn]:w-7" aria-label={t('dateTitle')}>
      <div className="flex items-center justify-between gap-2 px-1.5">
        <button type="button" className="text-left whitespace-nowrap" onClick={() => set({ modal: 'date' })}>
          <span className="tnum block font-display text-[1.0625rem] leading-tight max-[899px]:text-sm">{simDate(d, lang)}</span>
          {' '}<span className="tnum text-xs text-mist">{tight ? (paused ? t('paused') : `${reverse ? '−' : ''}${label}`) : simTime(d)}</span><span className="sr-only">. {t('pickDate')}</span>
        </button>
        {!compact && (live && !paused && rateIndex === 0 && !reverse
          ? <span className="flex items-center gap-1.5 text-xs text-cyan"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan" />{t('live')}</span>
          : <button type="button" className="chip h-7 px-2.5 text-xs" onClick={() => { clock.goLive(); setRate(0, false); clock.live = true; set({ live: true }) }}><RotateCcw size={12} />{t('now')}</button>)}
      </div>
      <div className="mt-1.5 flex items-center max-[899px]:mt-0">
        {!compact && <IconButton side="top" icon={Rewind} label={t('reverse')} on={reverse} onClick={() => setRate(rateIndex, !reverse)} />}
        {!compact && <IconButton side="top" icon={StepBack} label={t('back')} onClick={() => step(-1)} />}
        <IconButton side="top" icon={ChevronsLeft} label={t('slower')} onClick={() => setRate(rateIndex - 1)} />
        <button type="button" aria-label={paused ? t('play') : t('pause')} onClick={() => { sfx('click'); togglePause() }} className="mx-1 grid h-9 w-9 place-items-center rounded-full bg-snow text-void transition hover:scale-105 active:scale-95">{paused ? <Play size={16} fill="currentColor" className="ml-0.5" /> : <Pause size={16} fill="currentColor" />}</button>
        <IconButton side="top" icon={ChevronsRight} label={t('faster')} onClick={() => setRate(rateIndex + 1)} />
        {!compact && <IconButton side="top" icon={StepForward} label={t('forward')} onClick={() => step(1)} />}
        {!compact && <IconButton side="top" icon={CalendarDays} label={t('pickDate')} onClick={() => set({ modal: 'date' })} />}
      </div>
      <div className="px-1.5 pt-1 max-[899px]:p-0 max-[899px]:pr-2">
        {!compact && <input type="range" min={0} max={RATES.length - 1} value={rateIndex} onChange={(e) => setRate(+e.target.value)} aria-label={t('speedup')} aria-valuetext={label} className="block w-full" />}
        {!tight && <span className="tnum text-xs whitespace-nowrap text-mist">{paused ? t('paused') : `${reverse ? '−' : ''}${label}`}</span>}
      </div>
    </section>
  )
}

const S = 128
/** Distancia comprimida para que quepan todas las órbitas en el minimapa. */
const mapR = (au: number): number => Math.min(S / 2 - 4, 5 + Math.sqrt(au / 31) * (S / 2 - 10))

export function Minimap() {
  const { t, l, lang } = useT()
  const ref = useRef<HTMLCanvasElement>(null)
  const camKm = useApp((s) => s.camDistKm)
  const selected = useApp((s) => s.selected)
  const scale = useApp((s) => s.scale)
  // Tras soltar un cuerpo, la distancia sigue midiéndose hasta él.
  const near = selected ?? (rig.target === CENTER ? null : rig.target)
  useEffect(() => {
    let raf = 0
    let last = 0
    const c = ref.current!
    const g = c.getContext('2d')!
    const dpr = Math.min(2, devicePixelRatio)
    c.width = c.height = S * dpr
    const draw = (now: number): void => {
      raf = requestAnimationFrame(draw)
      if (now - last < 66) return
      last = now
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, S, S)
      g.translate(S / 2, S / 2)
      g.strokeStyle = 'rgba(148,163,184,.22)'
      g.lineWidth = 0.7
      for (const id of PLANET_IDS) { g.beginPath(); g.arc(0, 0, mapR(getBody(id).distAu!), 0, 7); g.stroke() }
      g.fillStyle = '#ffcf7a'
      g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill()
      const sel = useApp.getState().selected
      const focus = sel && getBody(sel).parent !== 'sun' && sel !== 'sun' ? getBody(sel).parent : sel
      for (const id of PLANET_IDS) {
        const p = planetPosition(id, clock.jd)
        const r = mapR(Math.hypot(p[0], p[1])), a = Math.atan2(p[1], p[0])
        const x = Math.cos(a) * r, y = -Math.sin(a) * r
        g.fillStyle = getBody(id).color
        g.beginPath(); g.arc(x, y, id === focus ? 3.4 : 2.1, 0, 7); g.fill()
        if (id === focus) { g.strokeStyle = '#22d3ee'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 6, 0, 7); g.stroke() }
      }
      // Cono de visión: posición y orientación de la cámara.
      const cam = rig.camera
      const wx = world.origin[0] + cam.position.x, wz = world.origin[2] + cam.position.z
      const d = Math.hypot(wx, wz)
      const aud = world.mode === 'real' ? d / 10000 : (d / 60) ** (1 / 0.55)
      const rr = mapR(aud), ca = Math.atan2(wz, wx)
      const e = cam.matrixWorld.elements
      g.save()
      g.translate(Math.cos(ca) * rr, Math.sin(ca) * rr)
      g.rotate(Math.atan2(-e[10]!, -e[8]!))
      const grd = g.createRadialGradient(0, 0, 0, 0, 0, 26)
      grd.addColorStop(0, 'rgba(34,211,238,.6)')
      grd.addColorStop(1, 'rgba(34,211,238,0)')
      g.fillStyle = grd
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 26, -0.42, 0.42); g.fill()
      g.fillStyle = '#f8fafc'
      g.beginPath(); g.arc(0, 0, 1.8, 0, 7); g.fill()
      g.restore()
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  const click = (e: React.MouseEvent<HTMLCanvasElement>): void => {
    const b = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - b.left) / b.width) * S - S / 2, y = ((e.clientY - b.top) / b.height) * S - S / 2
    let best = '', bd = 12
    for (const id of PLANET_IDS) {
      const p = planetPosition(id, clock.jd), r = mapR(Math.hypot(p[0], p[1])), a = Math.atan2(p[1], p[0])
      const d = Math.hypot(Math.cos(a) * r - x, -Math.sin(a) * r - y)
      if (d < bd) { bd = d; best = id }
    }
    if (Math.hypot(x, y) < 5) best = 'sun'
    if (best) selectBody(best)
  }
  return (
    <section className="glass pointer-events-auto flex items-center gap-3 rounded-2xl p-2.5" aria-label={t('minimap')}>
      <canvas ref={ref} style={{ width: S, height: S }} className="cursor-pointer" onClick={click} role="img" aria-label={t('minimap')} />
      <div className="flex w-31 flex-col self-stretch py-1">
        <Compass />
        {scale !== 'compare' && camKm !== null && <div className="mt-2 leading-tight"><span className="text-xs text-mist">{t('camDist')} {near ? '' : t('camSun')}</span><span className="tnum block text-[0.8125rem]">{scale === 'visual' && '≈ '}{camKm > 0.1 * AU_KM ? au(camKm / AU_KM, lang) : km(camKm, lang)}</span>{near && <span className="block truncate text-xs text-mist">{l(getBody(near).name)}</span>}</div>}
        <div className="mt-auto flex"><IconButton side="top" icon={Home} label={t('overview')} onClick={goOverview} /><IconButton side="top" icon={RotateCcw} label={t('resetCam')} onClick={() => rig.resetView()} /></div>
      </div>
    </section>
  )
}

/** Orientación: rumbo respecto al equinoccio (♈) y elevación sobre la eclíptica. */
function Compass() {
  const needle = useRef<SVGGElement>(null)
  const text = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let raf = 0
    const f = (): void => {
      raf = requestAnimationFrame(f)
      const e = rig.camera.matrixWorld.elements
      const lon = (Math.atan2(e[10]!, -e[8]!) * 180) / Math.PI
      const el = (Math.asin(Math.max(-1, Math.min(1, -e[9]!))) * 180) / Math.PI
      needle.current?.setAttribute('transform', `rotate(${-lon})`)
      if (text.current) text.current.textContent = `${Math.round((lon + 360) % 360)}° / ${el > 0 ? '+' : ''}${Math.round(el)}°`
    }
    f()
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="flex items-center gap-2">
      <svg width="26" height="26" viewBox="-13 -13 26 26" aria-hidden><circle r="12" fill="none" stroke="#94a3b8" strokeOpacity=".4" /><text x="8" y="3" fontSize="7" fill="#94a3b8" textAnchor="middle">{'♈\uFE0E'}</text><g ref={needle}><path d="M10 0L-5-4L-2 0L-5 4Z" fill="#22d3ee" /></g></svg>
      <span ref={text} className="tnum text-xs text-mist" />
    </div>
  )
}
