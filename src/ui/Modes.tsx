import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Captions, ChevronsDown, ChevronsUp, Mic, MicOff, Pause, Play, SkipBack, SkipForward, Table2, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { speak } from '@/audio/audio'
import { getBody, MAJOR_IDS, meanSpeed, physical, type BodyData } from '@/data'
import { TOUR } from '@/data/tour'
import { cancelTravel, exitFree, goOverview, goTourStep, leaveCompare } from '@/engine/actions'
import { MOVE_KEYS } from '@/engine/camera'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { BodyIcon, IconButton, useMedia } from './common'
import { duration, km, num, sci } from './format'

/* ---------- Viaje ---------- */
export function TravelHud() {
  const { t, l, lang } = useT()
  const tr = useApp((s) => s.travel)
  if (!tr) return null
  const pct = Math.round(tr.progress * 100)
  return (
    <motion.section aria-label={t('travelFrom')} className="pointer-events-auto absolute inset-x-0 bottom-[5dvh] mx-auto w-[min(520px,calc(100vw-24px))] bg-[radial-gradient(closest-side,rgb(3_7_18/.82),rgb(3_7_18/.6)_60%,transparent)] px-8 py-6 text-center" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <p className="text-mist">{t('destination')}</p>
      <h2 className="font-display text-4xl font-medium">{l(getBody(tr.to).name)}</h2>
      <div className="mt-5 flex items-center gap-3">
        <BodyIcon id={tr.from} size={26} />
        <div className="relative h-0.5 flex-1 rounded bg-white/20" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t('travelled')}>
          <div className="h-full rounded bg-cyan" style={{ width: `${tr.progress * 100}%` }} />
          <span className="absolute top-1/2 h-2.5 w-2.5 -translate-1/2 rounded-full bg-snow shadow-[0_0_14px_3px_#22d3ee]" style={{ left: `${tr.progress * 100}%` }} />
        </div>
        <BodyIcon id={tr.to} size={26} />
      </div>
      <p className="tnum mt-3"><span className="text-mist">{t('travelled')}: </span>{km(tr.km * tr.progress, lang)}<span className="text-mist"> / {km(tr.km, lang)}</span></p>
      <button type="button" className="chip glass mt-4" onClick={cancelTravel}><X size={15} />{t('cancel')}</button>
    </motion.section>
  )
}

/* ---------- Recorrido guiado ---------- */
export function TourHud() {
  const { t, l, lang } = useT()
  const step = useApp((s) => s.tour?.step ?? 0)
  const playing = useApp((s) => s.tour?.playing ?? false)
  const narration = useApp((s) => s.narration)
  const set = useApp((s) => s.set)
  const [captions, setCaptions] = useState(true)
  const s = TOUR[step]!
  const body = l(s.text), fact = l(s.fact)

  useEffect(() => {
    if (!playing) return
    const next = (): void => goTourStep(step + 1)
    const reading = 6500 + (body.length + fact.length) * 62
    if (!narration) {
      const id = setTimeout(next, reading)
      return () => clearTimeout(id)
    }
    // Si la voz del sistema falla sin avisar, el recorrido continúa igualmente.
    let id = setTimeout(next, reading * 2)
    const stop = speak(`${body} ${fact}`, lang, () => { clearTimeout(id); id = setTimeout(next, 1800) })
    return () => { clearTimeout(id); stop() }
  }, [step, playing, narration, body, fact, lang])

  return (
    <section aria-label={t('tour')} className="pointer-events-auto absolute inset-x-0 bottom-4 mx-auto w-[min(660px,calc(100vw-24px))]">
      <div className="glass rounded-2xl px-5 pt-4 pb-3">
        <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.4 }} aria-live="polite">
          <h2 className="font-display text-xl font-medium">{l(s.title)}</h2>
          {captions && <><p className="mt-1.5 text-[0.9375rem] leading-relaxed text-pretty">{body}</p><p className="mt-2 leading-relaxed text-[#a5f0fc] text-pretty">{fact}</p></>}
        </motion.div>
        <div className="mt-3 flex gap-1" aria-hidden>{TOUR.map((_, i) => <span key={i} className={`h-0.5 flex-1 rounded ${i <= step ? 'bg-cyan' : 'bg-white/15'}`} />)}</div>
        <div className="mt-2 flex items-center gap-1">
          <IconButton side="top" icon={SkipBack} label={t('prev')} disabled={step === 0} onClick={() => goTourStep(step - 1)} />
          <button type="button" aria-label={t(playing ? 'pauseTour' : 'playTour')} onClick={() => set({ tour: { step, playing: !playing } })} className="mx-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-snow text-void transition hover:scale-105 active:scale-95">{playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}</button>
          <IconButton side="top" icon={SkipForward} label={t('next')} disabled={step === TOUR.length - 1} onClick={() => goTourStep(step + 1)} />
          <span className="tnum ml-2 text-xs whitespace-nowrap text-mist">{step + 1} / {TOUR.length}</span>
          <span className="flex-1" />
          {typeof speechSynthesis !== 'undefined' && <IconButton side="top" icon={narration ? Mic : MicOff} label={t('narration')} on={narration} onClick={() => set({ narration: !narration })} />}
          <IconButton side="top" icon={Captions} label={t('subtitles')} on={captions} onClick={() => setCaptions(!captions)} />
          <button type="button" className="chip ml-1.5 max-sm:px-2.5" aria-label={t('endTour')} onClick={goOverview}><X size={15} className="sm:hidden" /><span className="max-sm:hidden">{t('endTour')}</span></button>
        </div>
      </div>
    </section>
  )
}

/* ---------- Cámara libre ---------- */
type Move = keyof typeof MOVE_KEYS
function Hold({ k, icon: I, label }: { k: Move; icon: LucideIcon; label: string }) {
  const put = (v: boolean) => (): void => { MOVE_KEYS[k] = v }
  return <button type="button" aria-label={label} className="glass grid h-13 w-13 touch-none place-items-center rounded-2xl active:bg-cyan/25" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); MOVE_KEYS[k] = true }} onPointerUp={put(false)} onPointerCancel={put(false)} onLostPointerCapture={put(false)} onContextMenu={(e) => e.preventDefault()}><I size={20} /></button>
}
export function FreeHud() {
  const { t, lang } = useT()
  const touch = useMedia('(any-pointer: coarse)')
  const fine = useMedia('(pointer: fine)')
  return (
    <>
      <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden><span className="h-1 w-1 rounded-full bg-snow/70 shadow-[0_0_6px_#000]" /></div>
      <div className="absolute inset-x-0 top-18 flex flex-col items-center gap-2.5 px-4 text-center">
        <p data-cover className="max-w-2xl text-balance [text-shadow:0_1px_6px_#000]">{t(fine ? 'freeHint' : 'freeTouch')}</p>
        <button type="button" className="chip glass pointer-events-auto" onClick={() => exitFree()}><X size={15} />{t('exit')}</button>
      </div>
      {touch && (
        <div className="absolute inset-x-4 bottom-[max(20px,env(safe-area-inset-bottom))] flex items-end justify-between">
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5">
            <span /><Hold k="forward" icon={ArrowUp} label={t('moveF')} /><span />
            <Hold k="left" icon={ArrowLeft} label={lang === 'es' ? 'Izquierda' : 'Left'} /><Hold k="back" icon={ArrowDown} label={t('moveB')} /><Hold k="right" icon={ArrowRight} label={lang === 'es' ? 'Derecha' : 'Right'} />
          </div>
          <div className="pointer-events-auto grid gap-1.5"><Hold k="up" icon={ChevronsUp} label={t('moveU')} /><Hold k="down" icon={ChevronsDown} label={t('moveD')} /></div>
        </div>
      )}
    </>
  )
}

/* ---------- Comparador ---------- */
const CHOICES = ['sun', ...MAJOR_IDS, 'moon', 'pluto', 'ganymede', 'titan', 'ceres', 'eris', 'haumea', 'makemake']

export function CompareBar() {
  const { t, l } = useT()
  const ids = useApp((s) => s.compareIds)
  const toggle = useApp((s) => s.toggleCompare)
  const data = useApp((s) => s.compareData)
  const set = useApp((s) => s.set)
  return (
    <section aria-label={t('compareTitle')} className="pointer-events-auto mx-auto flex w-fit max-w-full flex-col items-center gap-2.5">
      <AnimatePresence>{data && <motion.div role="region" aria-label={t('compareData')} tabIndex={0} data-scroll className="glass max-h-[38dvh] max-w-full overflow-auto rounded-2xl" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 14 }} transition={{ duration: 0.25 }}><CompareTable ids={ids} /></motion.div>}</AnimatePresence>
      <div className="glass max-w-full rounded-2xl p-2">
        <div className="flex items-center gap-2 px-2 pb-1.5">
          <h2 className="font-display font-medium">{t('compareTitle')}</h2><span className="text-xs text-mist max-sm:hidden">{t('compareHint')}</span><span className="flex-1" />
          <button type="button" className="chip h-8 px-2.5" aria-pressed={data} onClick={() => set({ compareData: !data })}><Table2 size={15} />{t(data ? 'hideData' : 'compareData')}</button>
          <IconButton side="top" icon={X} label={t('exitCompare')} onClick={leaveCompare} />
        </div>
        <div className="flex overflow-x-auto [scrollbar-width:none]">
          {CHOICES.map((id) => {
            const on = ids.includes(id)
            return <button key={id} type="button" aria-pressed={on} disabled={on && ids.length <= 2} onClick={() => toggle(id)} className={`flex w-[62px] shrink-0 flex-col items-center gap-1.5 rounded-xl border py-2 text-[0.6875rem] leading-none transition disabled:opacity-100 ${on ? 'border-cyan/50 bg-cyan/10 text-snow' : 'border-transparent text-mist hover:text-snow'}`}><span className={`grid h-7 place-items-center transition-opacity ${on ? '' : 'opacity-50'}`}><BodyIcon id={id} size={28} /></span>{l(getBody(id).name)}</button>
          })}
        </div>
      </div>
    </section>
  )
}

function CompareTable({ ids }: { ids: string[] }) {
  const { t, l, lang } = useT()
  const bodies = ids.map(getBody)
  const rows: { k: Key; v: (b: BodyData) => number | undefined; f: (v: number, b: BodyData) => ReactNode; bar?: boolean }[] = [
    { k: 'diameter', v: (b) => b.radiusKm * 2, f: (v) => km(v, lang), bar: true },
    { k: 'mass', v: (b) => b.massKg, f: (v) => `${sci(v, lang)} kg`, bar: true },
    { k: 'gravity', v: (b) => physical(b).gravity, f: (v) => `${num(v, lang)} m/s²`, bar: true },
    { k: 'temperature', v: (b) => b.tempC?.[1], f: (_, b) => (b.tempC![0] === b.tempC![1] ? `${num(b.tempC![0], lang)} °C` : `${num(b.tempC![0], lang)} / ${num(b.tempC![1], lang)} °C`) },
    { k: 'speed', v: meanSpeed, f: (v) => `${num(v, lang)} km/s`, bar: true },
    { k: 'dayLen', v: (b) => (b.rotationH === undefined ? undefined : Math.abs(b.rotationH) / 24), f: (v) => duration(v, lang), bar: true },
    { k: 'yearLen', v: (b) => b.yearDays, f: (v) => duration(v, lang), bar: true },
  ]
  return (
    <table className="border-collapse text-[0.8125rem]">
      <thead><tr><td className="sticky top-0 left-0 z-20 bg-deep" />{bodies.map((b) => <th key={b.id} scope="col" className="sticky top-0 z-10 min-w-29 bg-deep px-3 py-2.5 text-left font-display font-medium">{l(b.name)}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => {
          const vals = bodies.map(r.v)
          const max = Math.max(...vals.map((v) => v ?? 0))
          return (
            <tr key={r.k} className="border-t border-white/8">
              <th scope="row" className="sticky left-0 z-10 max-w-36 bg-deep px-3 py-2 text-left font-normal text-mist">{t(r.k)}</th>
              {bodies.map((b, i) => <td key={b.id} className="tnum px-3 py-2 whitespace-nowrap">{vals[i] === undefined ? '–' : r.f(vals[i], b)}{r.bar && vals[i] !== undefined && <motion.span className="mt-1 block h-0.5 rounded bg-electric" initial={{ width: 0 }} animate={{ width: `${Math.max(1.5, (vals[i] / max) * 100)}%` }} transition={{ duration: 0.6 }} />}</td>)}
            </tr>
          )
        })}
        <tr className="border-t border-white/8 align-top">
          <th scope="row" className="sticky left-0 z-10 bg-deep px-3 py-2 text-left font-normal text-mist">{t('composition')}</th>
          {bodies.map((b) => <td key={b.id} className="px-3 py-2 text-xs leading-relaxed">{b.composition ? b.composition.slice(0, 3).map((c, i) => <span key={i} className="block">{l(c.name)} <span className="tnum text-mist">{num(c.pct, lang)} %</span></span>) : b.compositionNote ? <span className="line-clamp-4">{l(b.compositionNote)}</span> : '–'}</td>)}
        </tr>
      </tbody>
    </table>
  )
}

/* ---------- Avisos ---------- */
export function Toast() {
  const toast = useApp((s) => s.toast)
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => useApp.setState({ toast: null }), 5500)
    return () => clearTimeout(id)
  }, [toast])
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-32 z-60 flex justify-center px-4">
      <AnimatePresence>{toast && <motion.p key={toast.id} className="glass rounded-xl px-4 py-2.5 text-center" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>{toast.text}</motion.p>}</AnimatePresence>
    </div>
  )
}
