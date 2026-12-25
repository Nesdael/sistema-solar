import { Eye, EyeOff } from 'lucide-react'
import { useMemo } from 'react'
import { moonPhase, nextPhases, type PhaseName } from '@/astronomy/phases'
import { dateFromJd } from '@/astronomy/time'
import { thumbOf } from '@/data'
import { jumpTo, viewMoon } from '@/engine/actions'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { num, simDate, simTime } from './format'

export const PHASE_NAME: Record<PhaseName, Key> = { new: 'phNew', waxingCrescent: 'phWaxCres', firstQuarter: 'phFirst', waxingGibbous: 'phWaxGib', full: 'phFull', waningGibbous: 'phWanGib', lastQuarter: 'phLast', waningCrescent: 'phWanCres' }

/** La Luna como se ve desde el hemisferio norte: la parte en sombra se dibuja sobre su imagen. */
export function MoonDisc({ angle, size }: { angle: number; size: number }) {
  const c = Math.cos((angle * Math.PI) / 180), r = 50
  const dark = `M0 ${-r}A${r} ${r} 0 0 0 0 ${r}A${Math.abs(c) * r} ${r} 0 0 ${c > 0 ? 0 : 1} 0 ${-r}Z`
  return (
    <svg width={size} height={size} viewBox="-52 -52 104 104" className="shrink-0" aria-hidden>
      <clipPath id="moon-disc"><circle r={r} /></clipPath>
      <image href={thumbOf('moon') ?? undefined} x={-54} y={-54} width={108} height={108} clipPath="url(#moon-disc)" style={{ filter: 'brightness(1.35)' }} />
      <path d={dark} fill="#050a16" fillOpacity=".9" transform={angle > 180 ? 'scale(-1 1)' : undefined} />
      <circle r={r} fill="none" stroke="#94a3b8" strokeOpacity=".35" />
    </svg>
  )
}

/** Fase de la Luna en la fecha simulada, próximas fases y vistas de sus dos caras. */
export function MoonPhase() {
  const { t, lang } = useT()
  const jd = useApp((s) => Math.floor(s.jd * 48) / 48)
  const p = moonPhase(jd)
  const hour = Math.floor(jd * 4)
  const next = useMemo(() => nextPhases(hour / 4), [hour])
  return (
    <section className="mb-5 border-b border-white/10 pb-5" aria-label={t('phase')}>
      <div className="flex items-center gap-4">
        <MoonDisc angle={p.angle} size={76} />
        <div className="min-w-0">
          <div className="font-display text-lg leading-tight font-medium">{t(PHASE_NAME[p.name])}</div>
          <div className="tnum mt-1 text-[0.8125rem] text-mist">{num(Math.round(p.lit * 100), lang)} % {t('phLit')}</div>
          <div className="tnum text-[0.8125rem] text-mist">{num(Math.round(p.age * 10) / 10, lang)} {t('phAge')}</div>
        </div>
      </div>
      <div className="mt-3.5 flex flex-wrap gap-1.5">
        <button type="button" className="chip" onClick={() => viewMoon('near')}><Eye size={15} />{t('fromEarth')}</button>
        <button type="button" className="chip" onClick={() => viewMoon('far')}><EyeOff size={15} />{t('farSide')}</button>
      </div>
      <h3 className="mt-4 mb-1 text-xs text-mist">{t('phNext')}</h3>
      <ul className="-mx-2">
        {next.map((n) => {
          const d = dateFromJd(n.jd)
          return (
            <li key={n.name}>
              <button type="button" title={t('phGo')} onClick={() => { jumpTo(n.jd); viewMoon('near') }} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8">
                <MoonDisc angle={{ new: 0, firstQuarter: 90, full: 180, lastQuarter: 270 }[n.name as 'new']} size={18} />
                <span className="flex-1">{t(PHASE_NAME[n.name])}</span>
                <span className="tnum text-xs whitespace-nowrap text-mist">{simDate(d, lang)}, {simTime(d).slice(0, 5)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs leading-relaxed text-mist">{t('phNote')}</p>
    </section>
  )
}
