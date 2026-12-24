import { useMemo } from 'react'
import { activity, COMET_MODELS, magnitude, perihelionJd, seenWith, sublimation, type Seen } from '@/astronomy/comets'
import { relativePosition } from '@/astronomy/ephemeris'
import { dateFromJd } from '@/astronomy/time'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { au, num, simDate } from './format'

const SEEN: Record<Seen, Key> = { eye: 'cmEye', binoculars: 'cmBinoculars', telescope: 'cmTelescope', large: 'cmLarge', none: 'cmNone' }
/** Días a cada lado del perihelio que abarca la gráfica. */
const SPAN = 300
const W = 300, H = 84

/** Brillo y actividad de un cometa en la fecha simulada, con la curva de luz de su paso junto al Sol. */
export function CometNow({ id, color }: { id: string; color: string }) {
  const { t, lang } = useT()
  const jd = useApp((s) => Math.floor(s.jd * 24) / 24)
  const peri = Math.round(perihelionJd(id, jd))
  const model = COMET_MODELS[id]!
  const curve = useMemo(() => {
    const v = Array.from({ length: 121 }, (_, i) => magnitude(id, peri - SPAN + (i / 120) * SPAN * 2))
    // Solo los extremos visibles: más allá de la magnitud 24 no hay nada que ver.
    const top = Math.floor(Math.min(...v)), low = Math.min(26, Math.ceil(Math.max(...v)))
    const y = (m: number): number => ((Math.min(m, low) - top) / (low - top)) * H
    return { path: `M${v.map((m, i) => `${((i / 120) * W).toFixed(1)} ${y(m).toFixed(1)}`).join('L')}`, y, top, low, eye: y(6) }
  }, [id, peri])
  const mag = magnitude(id, jd), seen = seenWith(mag), r = Math.hypot(...relativePosition(id, jd)!)
  const heat = sublimation(r), day = jd - peri, inside = Math.abs(day) <= SPAN
  const x = ((day + SPAN) / SPAN / 2) * W
  const act = activity(id, r)
  const date = (d: number): string => simDate(dateFromJd(d), lang)
  return (
    <section className="mb-5 border-b border-white/10 pb-5" aria-label={t('cmNow')}>
      <div className="flex items-baseline justify-between gap-3">
        <div className="font-display shrink-0 text-lg leading-tight font-medium">{seen === 'none' ? t('cmFaint') : `${t('cmMag')} ≈ ${num(Math.round(mag * 10) / 10, lang)}`}</div>
        <div className="text-right text-[0.8125rem] text-mist">{t(SEEN[seen])}</div>
      </div>
      <svg viewBox={`0 -8 ${W} ${H + 24}`} className="tnum mt-3 w-full overflow-visible" role="img" aria-label={`${t('cmCurve')}: ${date(peri - SPAN)} – ${date(peri + SPAN)}`}>
        <path d={`M${W / 2} -4V${H}`} stroke="#fbbf24" strokeOpacity=".45" strokeDasharray="2 3" />
        {curve.eye > 0 && curve.eye < H && <><path d={`M0 ${curve.eye}H${W}`} stroke="#94a3b8" strokeOpacity=".4" strokeDasharray="4 4" /><text x="0" y={curve.eye - 4} fill="#94a3b8" fontSize="9.5">{t('cmEyeLimit')}</text></>}
        <path d={curve.path} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
        {inside && <><path d={`M${x} -4V${H}`} stroke="#f8fafc" strokeOpacity=".5" /><circle cx={x} cy={curve.y(mag)} r="3.6" fill="#f8fafc" /></>}
        <text x="0" y={H + 13} fill="#94a3b8" fontSize="9.5">{date(peri - SPAN)}</text>
        <text x={W / 2} y={H + 13} fill="#fbbf24" fontSize="9.5" textAnchor="middle">{t('perihelion')} {date(peri)}</text>
        <text x={W} y={H + 13} fill="#94a3b8" fontSize="9.5" textAnchor="end">{date(peri + SPAN)}</text>
      </svg>
      <p className="mt-2 text-[0.8125rem] leading-relaxed text-snow/85">
        {model.strength === 0 ? t('cmInert')
          : act < 0.01 ? t('cmAsleep').replace('{r}', au(r, lang))
          : t(heat >= 1 ? 'cmHot' : 'cmCool').replace('{r}', au(r, lang)).replace('{n}', num(Number(Math.max(heat, 1 / heat).toPrecision(2)), lang))}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-mist">{t('cmNote')}</p>
    </section>
  )
}
