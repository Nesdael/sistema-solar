import { ENCOUNTERS, type EncounterId } from '@/data/encounters'
import { lazy, Suspense, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { dateFromJd, jdFromMs } from '@/astronomy/time'
import { JD_MAX, JD_MIN } from '@/astronomy/constants'
import { sfx } from '@/audio/audio'
import type { L } from '@/data/types'
import { jumpTo, playEncounter, selectBody } from '@/engine/actions'
import { clock } from '@/engine/clock'
import { LEVELS, type QualitySetting } from '@/engine/quality'
import { useT, type Key } from '@/i18n'
import { useApp, type AudioPrefs } from '@/store/useApp'
import { Share, SHARE } from './Share'
import { BodyIcon, Dialog, Toggle } from './common'
import { simDate } from './format'

const Credits = lazy(() => import('./Credits'))
const AppSettings = lazy(() => import('./DeviceSettings').then((m) => ({ default: m.AppSettings }))), PadSettings = lazy(() => import('./DeviceSettings').then((m) => ({ default: m.PadSettings })))
const APP: L = ['Aplicación y sin conexión', 'App and offline use'], PADS: L = ['Mando', 'Gamepad']
const close = (): void => { sfx('back'); useApp.setState({ modal: null }) }
const Section = ({ title, children }: { title: string; children: ReactNode }) => <section className="mt-6 first:mt-0"><h3 className="mb-2 font-display font-medium">{title}</h3>{children}</section>

export function Dialogs() {
  const { t, l } = useT()
  const modal = useApp((s) => s.modal)
  return (
    <>
      <Dialog open={modal === 'settings'} title={t('settings')} onClose={close}><Settings /></Dialog>
      <Dialog open={modal === 'help'} title={t('help')} onClose={close} wide><Help /></Dialog>
      <Dialog open={modal === 'date'} title={t('dateTitle')} onClose={close}><DateForm /></Dialog>
      <Dialog open={modal === 'share'} title={l(SHARE.title)} onClose={close}><Share /></Dialog>
      <Dialog open={modal === 'app'} title={l(APP)} onClose={close}><Suspense fallback={null}><AppSettings /></Suspense></Dialog>
      <Dialog open={modal === 'pad'} title={l(PADS)} onClose={close} wide><Suspense fallback={null}><PadSettings /></Suspense></Dialog>
      <Dialog open={modal === 'credits'} title={t('credits')} onClose={close} wide><Suspense fallback={null}><Credits /></Suspense></Dialog>
    </>
  )
}

const QUALITIES: QualitySetting[] = ['auto', ...LEVELS]
const SOUNDS: [keyof Omit<AudioPrefs, 'enabled'>, Key][] = [['music', 'music'], ['fx', 'fx'], ['voice', 'voice']]

const TEXT: [number, L][] = [[1, ['Normal', 'Normal']], [1.125, ['Grande', 'Large']], [1.25, ['Muy grande', 'Larger']]]

function Settings() {
  const { t, l } = useT()
  const textSize = useApp((s) => s.textSize)
  const quality = useApp((s) => s.quality)
  const resolved = useApp((s) => s.resolved)
  const orbits = useApp((s) => s.showOrbits)
  const labels = useApp((s) => s.showLabels)
  const motion = useApp((s) => s.reducedMotion)
  const diagnostics = useApp((s) => s.diagnostics)
  const levels = useApp((s) => s.audioLevels)
  const set = useApp((s) => s.set)
  return (
    <>
      <Section title={t('quality')}>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('quality')}>
          {QUALITIES.map((q) => <button key={q} type="button" className="chip" aria-pressed={quality === q} onClick={() => { sfx('click'); set({ quality: q }) }}>{t(q)}</button>)}
        </div>
        {quality === 'auto' && <p className="mt-2 text-xs text-mist">{t('detected')}: {t(resolved)}</p>}
        {quality === 'cinematic' && <p className="mt-2 text-xs text-mist">{t('cinematicNote')}</p>}
      </Section>
      <Section title={t('display')}>
        <div className="mb-1 flex flex-wrap items-center gap-1.5" role="group" aria-label={l(['Tamaño del texto', 'Text size'])}><span className="mr-auto">{l(['Tamaño del texto', 'Text size'])}</span>{TEXT.map(([k, n]) => <button key={k} type="button" className="chip" aria-pressed={textSize === k} onClick={() => { sfx('click'); set({ textSize: k }) }}>{l(n)}</button>)}</div>
        <Toggle label={t('orbits')} on={orbits} onChange={(v) => set({ showOrbits: v })} />
        <Toggle label={t('labels')} on={labels} onChange={(v) => set({ showLabels: v })} />
        <Toggle label={t('motion')} note={t('motionNote')} on={motion} onChange={(v) => set({ reducedMotion: v })} />
        <Toggle label={t('diagnostics')} note={t('diagnosticsNote')} on={diagnostics} onChange={(v) => set({ diagnostics: v })} />
      </Section>
      <Section title={t('sound')}>
        {SOUNDS.map(([k, n]) => (
          <label key={k} className="grid grid-cols-[9.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 py-1 max-sm:grid-cols-[7.5rem_minmax(0,1fr)_2.5rem]">
            {t(n)}
            <input type="range" className="w-full min-w-0" min={0} max={1} step={0.05} value={levels[k]} onChange={(e) => set({ audioLevels: { ...levels, [k]: +e.target.value } })} />
            <span className="tnum text-right text-xs text-mist">{Math.round(levels[k] * 100)} %</span>
          </label>
        ))}
        <p className="mt-2 text-xs leading-relaxed text-mist">{t('soundNote')}</p>
      </Section>
      <Section title={l(['Dispositivo', 'Device'])}>
        <div className="flex flex-wrap gap-1.5">{([['app', APP], ['pad', PADS]] as const).map(([m, n]) => <button key={m} type="button" className="chip" onClick={() => { sfx('open'); set({ modal: m }) }}>{l(n)}</button>)}</div>
      </Section>
      <Section title={t('credits')}>
        <p className="text-xs leading-relaxed text-mist">{t('creditsText')}</p>
        <p className="mt-2 text-xs leading-relaxed text-mist">{t('artistic')}</p>
        <button type="button" className="chip mt-3" onClick={() => { sfx('open'); set({ modal: 'credits' }) }}>{t('creditsFull')}</button>
      </Section>
      <Section title={t('infoOpen')}>
        <p className="text-xs leading-relaxed text-mist">{t('infoNote')}</p>
        <a className="chip mt-3" href="?info">{t('infoOpen')}</a>
      </Section>
      <button type="button" className="chip mt-5 sm:hidden" onClick={() => set({ modal: 'help' })}>{t('help')}</button>
    </>
  )
}

const MOUSE: [Key, Key][] = [['hDrag', 'hDragT'], ['hWheel', 'hWheelT'], ['hPan', 'hPanT'], ['hClick', 'hClickT'], ['hDbl', 'hDblT'], ['mVoid', 'mVoidDo']]
const KEYS: [string, Key][] = [['Ctrl K', 'kSearch'], ['space', 'kSpace'], ['1 – 8', 'kNums'], ['0', 'kOver'], ['← ↑ ↓ →', 'kArrows'], ['+ −', 'kZoom'], ['R', 'kReset'], [', .', 'kTime'], ['O', 'orbits'], ['N', 'labels'], ['F', 'free'], ['H', 'kHide'], ['P', 'kPhoto'], ['F3', 'diagnostics'], ['?', 'kHelp'], ['Esc', 'kEsc']]

function Help() {
  const { t } = useT()
  return (
    <>
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
        <section>
          <h3 className="mb-2 font-display font-medium">{t('mouse')}</h3>
          <dl>{MOUSE.map(([a, b]) => <div key={a} className="flex justify-between gap-4 border-b border-white/7 py-2"><dt>{t(a)}</dt><dd className="text-right text-mist">{t(b)}</dd></div>)}</dl>
          <h3 className="mt-6 mb-2 font-display font-medium">{t('free')}</h3>
          <p className="leading-relaxed text-mist">{t('freeHint')}</p>
        </section>
        <section>
          <h3 className="mb-2 font-display font-medium">{t('keyboard')}</h3>
          <dl>{KEYS.map(([a, b]) => <div key={a} className="flex items-center justify-between gap-4 py-1.5"><dt><kbd className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-sans text-xs whitespace-nowrap">{a === 'space' ? t('space') : a}</kbd></dt><dd className="text-right text-mist">{t(b)}</dd></div>)}</dl>
        </section>
      </div>
      <p className="mt-6 text-xs leading-relaxed text-mist">{t('precision')}</p>
    </>
  )
}

/** Momentos con fecha UTC documentada y el cuerpo que conviene mirar. */
const EVENTS: { ms: number; target: string; name: L; event?: EncounterId; /** Momento del suceso que corresponde a esa fecha. */ moment?: number }[] = [
  { ms: Date.UTC(1969, 6, 20, 20, 17), target: 'moon', name: ['Apolo 11 aluniza', 'Apollo 11 lands on the Moon'] },
  { ms: Date.UTC(1986, 1, 9), target: 'halley', event: 'halley', name: ENCOUNTERS.halley.name },
  { ms: Date.UTC(1989, 7, 25), target: 'neptune', name: ['Voyager 2 pasa junto a Neptuno', 'Voyager 2 flies by Neptune'] },
  { ms: Date.UTC(1997, 3, 1, 3), target: 'halebopp', event: 'halebopp', moment: 2, name: ENCOUNTERS.halebopp.name },
  { ms: Date.UTC(2014, 7, 6, 9), target: 'churyumov', event: 'churyumov', name: ENCOUNTERS.churyumov.name },
  { ms: Date.UTC(2015, 6, 14, 11, 50), target: 'pluto', name: ['New Horizons llega a Plutón', 'New Horizons reaches Pluto'] },
  { ms: Date.UTC(2017, 8, 9, 12), target: 'oumuamua', event: 'oumuamua', name: ENCOUNTERS.oumuamua.name },
  { ms: Date.UTC(2020, 6, 3, 16), target: 'neowise', event: 'neowise', moment: 1, name: ENCOUNTERS.neowise.name },
  { ms: Date.UTC(2022, 8, 26, 23, 14), target: 'dimorphos', event: 'dart', name: ENCOUNTERS.dart.name },
  { ms: Date.UTC(2025, 9, 29, 11, 30), target: 'atlas', event: 'atlas', moment: 2, name: ENCOUNTERS.atlas.name },
  { ms: Date.UTC(2027, 7, 2, 10, 7), target: 'earth', name: ['Eclipse total de Sol', 'Total solar eclipse'] },
  { ms: Date.UTC(2029, 3, 13, 21, 46), target: 'apophis', event: 'apophis', name: ENCOUNTERS.apophis.name },
]

function jump(jd: number, target?: string): void {
  jumpTo(jd)
  useApp.setState({ modal: null })
  if (target) selectBody(target)
}

function DateForm() {
  const { t, l, lang } = useT()
  const [d] = useState(() => dateFromJd(clock.jd))
  const [day, setDay] = useState(String(d.getUTCDate()))
  const [month, setMonth] = useState(d.getUTCMonth())
  const [year, setYear] = useState(String(d.getUTCFullYear()))
  const [time, setTime] = useState(d.toISOString().slice(-13, -8))
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [day, month, year, time])
  const months = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2000, i, 15)))
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    const y = Number(year), n = Number(day)
    const [h, m] = time.split(':').map(Number)
    const x = new Date(0)
    // setUTCFullYear admite años negativos y menores de 100 sin reinterpretarlos.
    x.setUTCFullYear(y, month, n)
    x.setUTCHours(h ?? 0, m ?? 0)
    const jd = jdFromMs(x.getTime())
    const valid = year.trim() !== '' && Number.isInteger(y) && Number.isInteger(n) && Math.abs(y) <= 2999 && x.getUTCDate() === n && x.getUTCMonth() === month && jd >= JD_MIN && jd <= JD_MAX
    if (valid) jump(jd)
    else setBad(true)
  }
  const field = 'mt-1 h-10 w-full rounded-lg border border-white/15 bg-deep px-3 text-snow'
  return (
    <>
      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-[4.5rem_1fr_6rem] gap-2.5">
          <label className="text-xs text-mist">{t('day')}<input data-autofocus type="number" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} className={field} /></label>
          <label className="text-xs text-mist">{t('month')}<select value={month} onChange={(e) => setMonth(+e.target.value)} className={field}>{months.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></label>
          <label className="text-xs text-mist">{t('year')}<input type="number" min={-2999} max={2999} value={year} onChange={(e) => setYear(e.target.value)} className={field} /></label>
        </div>
        <div className="mt-3 flex items-end gap-2.5">
          <label className="flex-1 text-xs text-mist">{t('hour')}<input type="time" value={time} onChange={(e) => setTime(e.target.value || '00:00')} className={`${field} [color-scheme:dark]`} /></label>
          <button type="submit" className="chip chip-primary h-10">{t('go')}</button>
        </div>
        {bad && <p role="alert" className="mt-2 text-sm text-[#fca5a5]">{t('dateInvalid')}</p>}
        <p className="mt-2 text-xs text-mist">{t('yearNote')}</p>
      </form>
      <h3 className="mt-5 mb-1.5 font-display font-medium">{t('events')}</h3>
      <ul className="-mx-2">
        {EVENTS.map((e) => (
          <li key={e.ms}><button type="button" onClick={() => (e.event ? playEncounter(e.event, e.moment) : jump(jdFromMs(e.ms), e.target))} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-white/8"><BodyIcon id={e.target} size={24} /><span className="flex-1">{l(e.name)}</span><span className="tnum text-xs text-mist">{simDate(new Date(e.ms), lang)}</span></button></li>
        ))}
      </ul>
      <p className="mt-4 text-xs leading-relaxed text-mist">{t('precision')}</p>
    </>
  )
}
