import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { findAlignments, type Alignment } from '@/astronomy/alignment'
import { AU_KM, LIGHT_KM_S } from '@/astronomy/constants'
import type { PlanetId } from '@/astronomy/planets'
import { dateFromJd } from '@/astronomy/time'
import { getBody, MAJOR_IDS, physical } from '@/data'
import { fireLight, fireNear, goOverview } from '@/engine/actions'
import { clock } from '@/engine/clock'
import { world } from '@/engine/world'
import type { L } from '@/data/types'
import { useT, type Key } from '@/i18n'
import { useApp, type Lab } from '@/store/useApp'
import { Bar, BodyIcon, Counter } from './common'
import { clockTime, km, num, simDate } from './format'
import { Age, Birth, Leap } from './labMe'

/** Lleva a la vista un resultado recién aparecido dentro del panel. */
function Reveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { void ref.current?.scrollIntoView({ block: 'nearest', behavior: useApp.getState().reducedMotion ? 'auto' : 'smooth' }) }, [])
  return <div ref={ref}>{children}</div>
}

const TABS: [Lab, L][] = [['weight', ['Peso', 'Weight']], ['age', ['Edad', 'Age']], ['birth', ['Nacimiento', 'Birth']], ['jump', ['Salto', 'Jump']], ['light', ['Luz', 'Light']], ['align', ['Alineaciones', 'Alignments']]]
const TITLE: Record<Lab, Key> = { weight: 'weight', age: 'age', birth: 'birth', jump: 'jump', light: 'light', align: 'align' }

export function LabPanel() {
  const { t, l } = useT()
  const lab = useApp((s) => s.lab)
  const set = useApp((s) => s.set)
  return (
    <div className="overflow-y-auto p-4">
      <h2 className="mb-3 font-display text-base font-medium">{t('lab')}</h2>
      <div className="mb-4 flex flex-wrap gap-1.5">{TABS.map(([k, n]) => <button key={k} type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={lab === k} onClick={() => set({ lab: k })}>{l(n)}</button>)}</div>
      <h3 className="mb-2 font-display text-[0.9375rem] font-medium">{t(TITLE[lab])}</h3>
      {lab === 'weight' ? <Weight /> : lab === 'age' ? <Age /> : lab === 'birth' ? <Birth /> : lab === 'jump' ? <Leap /> : lab === 'light' ? <Light /> : <Align />}
    </div>
  )
}

function Weight() {
  const { t, l, lang } = useT()
  const w = useApp((s) => s.weight)
  const set = useApp((s) => s.set)
  const ids = ['sun', ...MAJOR_IDS, 'moon', 'pluto']
  const rows = ids.map((id) => ({ id, g: physical(getBody(id)).gravity ?? 0 })).sort((a, b) => b.g - a.g)
  return (
    <div>
      <label className="flex items-center justify-between gap-3">{t('yourMass')}
        <span className="flex items-center gap-2"><input type="number" min={1} max={500} value={w || ''} onChange={(e) => set({ weight: Math.max(0, Math.min(500, +e.target.value)) })} className="tnum w-20 rounded-lg border border-white/15 bg-void/50 px-2.5 py-1.5 text-right" />kg</span>
      </label>
      <input type="range" min={1} max={200} value={Math.min(200, w)} aria-label={t('yourMass')} onChange={(e) => set({ weight: +e.target.value })} className="mt-2 w-full" />
      <ul className="mt-3 space-y-2.5">
        {rows.map(({ id, g }, i) => (
          <li key={id} className="grid grid-cols-[24px_minmax(0,1fr)] items-center gap-x-2.5">
            <BodyIcon id={id} size={24} />
            <div>
              <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2 whitespace-nowrap"><span>{l(getBody(id).name)}{id === 'sun' && <span className="ml-1.5 text-[0.6875rem] text-mist">{t('offScale')}</span>}</span><span className="ml-auto text-xs text-mist"><b className="text-sm font-medium text-snow"><Counter value={w * g} format={(v) => num(v, lang)} /> N</b> · {num((w * g) / 9.81, lang)} kg*</span></div>
              <Bar value={id === 'sun' ? 1 : g / 27} color={id === 'sun' ? 'linear-gradient(90deg,#ffcf7a 55%,transparent)' : id === 'earth' ? 'var(--color-cyan)' : getBody(id).color} delay={i * 0.03} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-mist">* {t('scaleKg')}. {t('weightNote')} {t('gasNote')}</p>
    </div>
  )
}

function Light() {
  const { t, l, lang } = useT()
  const run = useApp((s) => s.light)
  useApp((s) => Math.floor(s.jd * 24))
  const set = useApp((s) => s.set)
  const [from, setFrom] = useState('sun'), [target, setTarget] = useState('earth')
  const [speed, setSpeed] = useState(60)
  const total = (id: string): number => { const a = world.get(from).au, b = world.get(id).au; return (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * AU_KM) / LIGHT_KM_S }
  const start = (id: string): void => { if (id === target) setTarget(from); setFrom(id) }
  // La Luna se ve de cerca; todo lo demás, desde lejos.
  const fire = (): void => { if ([from, target].sort().join() === 'earth,moon') fireNear(from, target, speed); else { goOverview(); fireLight(from, target, speed) } }
  const brief = (s: number): string => (s < 60 ? `${num(+s.toFixed(1), lang)} s` : clockTime(s))
  const p = run ? run.seconds / run.total : 0
  return (
    <div>
      <p className="mb-3 text-mist">{t('lightIntro')}</p>
      <label className="mb-3 flex items-center justify-between gap-3">{l(['Sale de', 'Leaves from'])}<select value={from} onChange={(e) => start(e.target.value)} className="rounded-lg border border-white/15 bg-void/50 px-2.5 py-1.5">{['sun', ...MAJOR_IDS, 'moon', 'pluto'].map((id) => <option key={id} value={id}>{l(getBody(id).name)}</option>)}</select></label>
      <div className="mb-1.5">{l(['Llega a', 'Arrives at'])}</div>
      <div className="grid grid-cols-3 gap-1.5">
        {['sun', ...MAJOR_IDS, 'moon', 'pluto'].filter((id) => id !== from).map((id) => (
          <button key={id} type="button" aria-pressed={target === id} onClick={() => setTarget(id)} className="chip h-auto flex-col gap-1 px-1 py-2 text-xs"><BodyIcon id={id} size={26} />{l(getBody(id).name)}<span className="tnum text-mist">{brief(total(id))}</span></button>
        ))}
      </div>
      <div className="mt-3 text-xs text-mist">{t('speedup')}</div>
      <div className="mt-1.5 flex gap-1.5">{[1, 10, 60, 600].map((x) => <button key={x} type="button" className="chip h-8 flex-1 justify-center px-0" aria-pressed={speed === x} onClick={() => setSpeed(x)}>×{x}</button>)}</div>
      <button type="button" className="chip chip-primary mt-3 w-full justify-center" onClick={() => { if (run) set({ light: null }); else fire() }}>{run ? t('stop') : t('fire')}</button>
      {run && (
        <Reveal><div className="mt-4">
          <div className="relative mx-3 h-8">
            <div className="absolute top-1/2 h-px w-full bg-white/20" /><div className="absolute top-1/2 h-px bg-[#ffd98a]" style={{ width: `${p * 100}%` }} />
            <span className="absolute top-1/2 h-2.5 w-2.5 -translate-1/2 rounded-full bg-[#fff1c4] shadow-[0_0_14px_4px_#ffd98a]" style={{ left: `${p * 100}%` }} />
            <span className="absolute top-1/2 left-0 -translate-1/2"><BodyIcon id={run.from} size={22} /></span><span className="absolute top-1/2 left-full -translate-1/2"><BodyIcon id={run.target} size={22} /></span>
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-2"><div><dt className="text-xs text-mist">{t('elapsed')}</dt><dd className="tnum font-display text-lg">{run.total < 60 ? brief(run.seconds) : clockTime(run.seconds)}</dd></div><div><dt className="text-xs text-mist">{t('covered')}</dt><dd className="tnum">{km(run.seconds * LIGHT_KM_S, lang)}</dd></div></dl>
          {p >= 1 && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 text-cyan">{t('arrived')}: {l(getBody(run.target).name)}</motion.p>}
        </div></Reveal>
      )}
    </div>
  )
}

function Align() {
  const { t, l, lang } = useT()
  const ids = useApp((s) => s.alignIds)
  const set = useApp((s) => s.set)
  const [res, setRes] = useState<Alignment[] | null>(null)
  const toggle = (id: PlanetId): void => {
    const n = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    if (n.length >= 2) { set({ alignIds: n }); setRes(null) }
  }
  return (
    <div>
      <p className="mb-3 text-mist">{t('alignIntro')}</p>
      <div className="flex flex-wrap gap-1.5">{(MAJOR_IDS as PlanetId[]).map((id) => <button key={id} type="button" className="chip px-2" aria-pressed={ids.includes(id)} onClick={() => toggle(id)}><BodyIcon id={id} size={18} />{l(getBody(id).name)}</button>)}</div>
      <button type="button" className="chip chip-primary mt-3 w-full justify-center" onClick={() => setRes(findAlignments(ids, clock.jd, 60, 6))}>{t('alignFind')}</button>
      {res && <Reveal key={res[0]?.jd}><ul className="mt-3 space-y-1">
        {res.map((a) => (
          <li key={a.jd}><button type="button" className="flex w-full justify-between rounded-lg px-2.5 py-2 hover:bg-white/8" onClick={() => { clock.set(a.jd); clock.paused = true; set({ paused: true, live: false }); goOverview() }}><span className="tnum">{simDate(dateFromJd(a.jd), lang)}</span><span className="tnum text-mist">{t('arc')} {num(a.spread, lang)}°</span></button></li>
        ))}
      </ul></Reveal>}
    </div>
  )
}
