import { motion } from 'framer-motion'
import { FileText, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import { AU_KM, LIGHT_KM_S } from '@/astronomy/constants'
import { distance, relativePosition } from '@/astronomy/ephemeris'
import { probeEnd, probeSpeed, probeState } from '@/astronomy/probes'
import { dateFromJd } from '@/astronomy/time'
import { getBody } from '@/data'
import { missionOf, MISSIONS, momentJd, yearOf, type DeepMission, type MissionStatus } from '@/data/missions'
import { leaveMission, playMission, toggleMission } from '@/engine/actions'
import { useT, type Key } from '@/i18n'
import { useApp, type Lang } from '@/store/useApp'
import { au, duration, km, num, simDate } from './format'

export const STATUS: Record<MissionStatus, [Key, string]> = { active: ['msActive', 'var(--color-cyan)'], silent: ['msSilent', 'var(--color-mist)'], ended: ['msEnded', '#fbbf24'] }
/** Años de actividad: «1997–2017», o «Desde 2011» si sigue. */
export const yearsOf = (x: DeepMission, since: string): string => {
  const last = x.last ?? (x.status === 'ended' ? yearOf(probeEnd(x.id)) : ''), from = yearOf(x.launch)
  return last ? (last === from ? from : `${from}–${last}`) : since.replace('{y}', yearOf(x.launch))
}

/** Botón de la ficha para las sondas con misión reproducible. */
export function MissionButton({ id }: { id: string }) {
  const { t } = useT()
  const x = missionOf(id)
  return x ? <button type="button" className="chip" onClick={() => playMission(x.id, 0, true)}><Play size={15} />{t('msPlay')}</button> : null
}

/** Agencia, lanzamiento, estado y objetivo, para la ficha de la sonda. */
export function MissionFacts({ id }: { id: string }) {
  const { t, l, lang } = useT()
  const x = missionOf(id)
  if (!x) return null
  const [key, color] = STATUS[x.status]
  const row = (k: Key, v: string) => <div className="flex justify-between gap-4 border-b border-white/7 py-2.5"><dt className="text-mist">{t(k)}</dt><dd className="text-right font-medium">{v}</dd></div>
  return (
    <div className="mt-4">
      <dl>
        {row('agency', l(x.agency))}
        {row('msLaunch', simDate(dateFromJd(x.launch), lang))}
        <div className="flex justify-between gap-4 border-b border-white/7 py-2.5"><dt className="text-mist">{t('msStatus')}</dt><dd className="flex items-center gap-2 font-medium"><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: color }} />{t(key)}</dd></div>
      </dl>
      <p className="mt-2.5 leading-relaxed text-mist">{l(x.state)}</p>
      <h3 className="mt-5 mb-2 font-display font-medium">{t('msGoal')}</h3>
      <p className="leading-relaxed text-snow/85">{l(x.goal)}</p>
    </div>
  )
}

function rows(id: DeepMission['id'], jd: number, launch: number, t: (k: Key) => string, lang: Lang): [string, string][] {
  const p = probeState(id, jd)
  if (!p) return []
  const near = p.near && p.near.w > 0.5 ? p.near : null, speed = probeSpeed(id, jd, near !== null) ?? 0
  const earth = distance(p.au, relativePosition('earth', jd)!), out: [string, string][] = [[t('msElapsed'), duration(Math.max(0, jd - launch), lang)]]
  const far = (): [string, string][] => (earth > 0.01 ? [[t('evEarth'), au(earth, lang)], [t('msSignal'), duration((earth * AU_KM) / LIGHT_KM_S / 86400, lang)]] : [[t('evEarth'), km(Math.round((earth * AU_KM) / 1000) * 1000, lang)]])
  if (p.ground && p.ground.w === 1) {
    const { lat, lon } = p.ground, at = (v: number, a: string, b: string): string => `${num(Math.abs(v), lang, 2)}° ${v < 0 ? b : a}`
    return [...out, [t('msGround'), `${at(lat, 'N', 'S')}, ${at(lon, 'E', lang === 'es' ? 'O' : 'W')}`], ...far()]
  }
  if (near?.moon && near.moon.w > 0.5) {
    const h = Math.max(0, Math.hypot(...near.moon.rel) * AU_KM - getBody('moon').radiusKm)
    return [...out, [t('msAboveMoon'), km(Math.round(h), lang)], [t('evEarth'), km(Math.round(earth * AU_KM / 1000) * 1000, lang)], [t('evSpeed'), `${num((speed * AU_KM) / 86400, lang)} km/s`]]
  }
  if (near) {
    const b = getBody(near.planet), h = Math.max(0, Math.hypot(...near.rel) * AU_KM - b.radiusKm)
    out.push([t('msAbove'), km(h > 1e5 ? Math.round(h / 1000) * 1000 : Math.round(h / 10) * 10, lang)])
  } else out.push([t('evSun'), au(Math.hypot(...p.au), lang)])
  if (near?.planet !== 'earth') out.push(...far())
  out.push([t('evSpeed'), `${num((speed * AU_KM) / 86400, lang)} km/s`])
  return out
}

/** Reproductor de una misión: momento, datos en vivo y línea de tiempo. */
export function MissionCard() {
  const { t, l, lang } = useT()
  const id = useApp((s) => s.mission)
  const step = useApp((s) => s.missionStep)
  const play = useApp((s) => s.missionPlay)
  const jd = useApp((s) => s.jd)
  if (!id) return null
  const x = MISSIONS[id], m = x.moments[step]!, b = getBody(id), last = x.moments.length - 1
  const when = simDate(dateFromJd(momentJd(m)), lang)
  return (
    <motion.aside initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass pointer-events-auto w-full overflow-y-auto rounded-2xl p-4 max-[899px]:max-w-md max-[899px]:p-3 min-[900px]:max-h-[calc(100dvh-335px)] short:py-1.5" aria-label={l(b.name)}>
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-xs text-mist"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: b.color }} />{l(b.name)}</p>
          <h2 className="mt-0.5 font-display text-xl leading-tight font-medium max-[899px]:text-base" aria-live="polite">{l(m.name)}</h2>
        </div>
        <button type="button" className="icon-btn -mt-1" aria-label={t('msSheet')} title={t('msSheet')} onClick={() => useApp.setState({ panelOpen: true })}><FileText size={16} /></button>
        <button type="button" className="icon-btn -mt-1 -mr-1.5" aria-label={t('close')} onClick={leaveMission}><X size={16} /></button>
      </div>
      <p className="tnum mt-0.5 text-[0.8125rem] text-cyan">{when}</p>
      <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:mt-1 max-[899px]:text-[0.8125rem] max-[899px]:leading-snug short:hidden">{l(m.text)}</p>
      <dl className="mt-2 text-[0.8125rem] max-[899px]:hidden">
        {rows(id, jd, x.launch, t, lang).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-0.5"><dt className="text-mist">{k}</dt><dd className="tnum text-right">{v}</dd></div>)}
      </dl>
      <div className="mt-2 flex items-center gap-1">
        <button type="button" className="icon-btn" disabled={step === 0} aria-label={t('msPrev')} onClick={() => playMission(id, step - 1)}><SkipBack size={16} /></button>
        <button type="button" className="icon-btn" aria-label={play ? t('msPause') : t('msPlay')} onClick={toggleMission}>{play ? <Pause size={17} /> : <Play size={17} />}</button>
        <button type="button" className="icon-btn" disabled={step === last} aria-label={t('msNext')} onClick={() => playMission(id, step + 1)}><SkipForward size={16} /></button>
        {/* Un punto por momento: la línea llega hasta el que se está viendo. */}
        <ol className="relative ml-1.5 flex min-w-0 flex-1 items-center" aria-label={t('timeline')}>
          <span aria-hidden className="absolute h-px bg-white/20" style={{ left: `${50 / (last + 1)}%`, right: `${50 / (last + 1)}%` }} />
          <span aria-hidden className="absolute h-px bg-cyan transition-[width] duration-500" style={{ left: `${50 / (last + 1)}%`, width: `${(100 * step) / (last + 1)}%` }} />
          {x.moments.map((q, i) => (
            <li key={q.name[1] + i} className="relative min-w-0 flex-1">
              <button type="button" className="group grid h-9 w-full place-items-center" aria-current={i === step ? 'step' : undefined} aria-label={`${l(q.name)}, ${simDate(dateFromJd(momentJd(q)), lang)}`} title={`${l(q.name)} · ${yearOf(momentJd(q))}`} onClick={() => playMission(id, i)}>
                <span className={`rounded-full transition-all group-hover:scale-150 ${i === step ? 'h-3 w-3 bg-cyan shadow-[0_0_10px_var(--color-cyan)]' : i < step ? 'h-2 w-2 bg-cyan' : 'h-2 w-2 bg-[#5b6577]'}`} />
              </button>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-1 border-t border-white/10 pt-2 text-xs leading-relaxed text-mist max-[899px]:hidden">{l(b.caveat!)}</p>
    </motion.aside>
  )
}
