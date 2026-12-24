import { motion } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import { DART_IMPACT, DART_SPEED, dartDistance, PERIOD_H } from '@/astronomy/dart'
import { AU_KM } from '@/astronomy/constants'
import { magnitude, seenWith } from '@/astronomy/comets'
import { distance, relativePosition, semiMajorAxisAu } from '@/astronomy/ephemeris'
import { apophisFromEarth } from '@/astronomy/flyby'
import { visViva } from '@/astronomy/kepler'
import { ENCOUNTER_OF, ENCOUNTERS, type EncounterId } from '@/data/encounters'
import { leaveEncounter, playEncounter } from '@/engine/actions'
import { useT, type Key } from '@/i18n'
import { useApp, type Lang } from '@/store/useApp'
import { au, clockTime, km, num } from './format'

/** Botón de la ficha para los cuerpos que protagonizan un suceso. */
export function EncounterButton({ id }: { id: string }) {
  const { l } = useT()
  const ev = ENCOUNTER_OF[id]
  return ev ? <button type="button" className="chip" onClick={() => playEncounter(ev)}><Sparkles size={15} />{l(ENCOUNTERS[ev].short)}</button> : null
}

const hm = (h: number): string => `${Math.floor(h)} h ${Math.round((h % 1) * 60)} min`
/** Tiempo que falta o que ha pasado: de segundos a años. */
function elapsed(sec: number, lang: Lang): string {
  const s = Math.abs(sec)
  if (s < 172800) return clockTime(s)
  const d = s / 86400
  return d < 730 ? `${num(Math.round(d), lang)} ${lang === 'es' ? 'días' : 'days'}` : `${num(d / 365.25, lang)} ${lang === 'es' ? 'años' : 'years'}`
}

function rows(id: EncounterId, jd: number, lang: Lang): [Key, string][] {
  if (id !== 'dart' && id !== 'apophis') {
    const p = relativePosition(id, jd)!, r = Math.hypot(...p), mag = magnitude(id, jd)
    return [['evSun', au(r, lang)], ['evEarth', au(distance(p, relativePosition('earth', jd)!), lang)], ['evSpeed', `${num(visViva(r, semiMajorAxisAu(id, jd)!), lang)} km/s`], ['cmMag', seenWith(mag) !== 'none' ? `≈ ${num(Math.round(mag * 10) / 10, lang)}` : '—']]
  }
  if (id === 'dart') {
    const t = (jd - DART_IMPACT) * 86400
    if (t < 0) return [['evToImpact', elapsed(t, lang)], ['evDistance', km(Math.max(0, dartDistance(jd)), lang)], ['evSpeed', `${num(DART_SPEED, lang)} km/s`]]
    return [['evSince', elapsed(t, lang)], ['evOrbitWas', hm(PERIOD_H[0])], ['evOrbitNow', hm(PERIOD_H[1])]]
  }
  const p = apophisFromEarth(jd), a = apophisFromEarth(jd - 5e-4), b = apophisFromEarth(jd + 5e-4)
  if (!p || !a || !b) return []
  const d = Math.hypot(...p) * AU_KM, v = (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * AU_KM) / 86.4
  return [['evAbove', km(Math.round((d - 6371) / 10) * 10, lang)], ['evSpeed', `${num(v, lang)} km/s`], ['evVsMoon', `${num(Math.round((d / 384400) * 100), lang)}${lang === 'es' ? '\u00a0' : ''}%`]]
}

/** Ficha del suceso en marcha: datos en vivo y saltos a sus momentos clave. */
export function EncounterCard() {
  const { t, l, lang } = useT()
  const id = useApp((s) => s.event)
  const jd = useApp((s) => s.jd)
  if (!id) return null
  const e = ENCOUNTERS[id]
  return (
    <motion.aside initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass pointer-events-auto w-full rounded-2xl p-4 max-[899px]:max-w-md max-[899px]:p-3 short:py-1.5" aria-label={l(e.name)}>
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 font-display text-xl leading-tight font-medium max-[899px]:text-base">{l(e.name)}</h2>
        <button type="button" className="icon-btn -mt-1 -mr-1.5" aria-label={t('close')} onClick={leaveEncounter}><X size={16} /></button>
      </div>
      <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:hidden">{l(e.text)}</p>
      <dl className="mt-2 text-[0.8125rem] short:hidden">
        {rows(id, jd, lang).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-0.5"><dt className="text-mist">{t(k)}</dt><dd className="tnum text-right">{v}</dd></div>)}
      </dl>
      {id === 'apophis' && <p className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-mist short:hidden"><span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-[#ffb86b]" />{t('evPath')}</span><span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-cyan" />{t('evGeo')}</span></p>}
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {e.moments.map((m, i) => <button key={m.jd} type="button" className="chip justify-center px-2 text-[0.7813rem]" onClick={() => playEncounter(id, i)}>{l(m.name)}</button>)}
      </div>
      <p className="mt-3 border-t border-white/10 pt-2 text-xs leading-relaxed text-mist short:hidden">{l(e.note)}</p>
    </motion.aside>
  )
}
