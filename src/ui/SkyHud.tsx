import { motion } from 'framer-motion'
import { Moon, Rocket, Sun, Sunrise, Sunset } from 'lucide-react'
import { sunElevation, subsolar } from '@/astronomy/sunlight'
import { leaveSky, lookAtSun, skyMoment, type SkyMoment } from '@/engine/actions'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { num } from './format'

const MOMENTS: [SkyMoment, Key, typeof Sun][] = [['dawn', 'mDawn', Sunrise], ['noon', 'mNoon', Sun], ['sunset', 'mSunset', Sunset], ['night', 'mNight', Moon]]

/** Controles de la vista de pie en Marte. */
export function SkyHud() {
  const { t, l, lang } = useT()
  const place = useApp((s) => s.sky)
  const jd = useApp((s) => Math.floor(s.jd * 2880) / 2880)
  if (!place) return null
  const h = sunElevation('mars', place.lon, place.lat, jd)
  const minutes = Math.floor((((place.lon - subsolar('mars', jd).lon) / 15 + 36) % 24) * 60)
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass pointer-events-auto w-full max-w-xl rounded-2xl p-3.5 short:p-2" aria-label={t('marsSky')}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg leading-tight font-medium">{l(place.name)}</h2>
          <p className="tnum mt-0.5 text-[0.8125rem] text-mist">{t('solarTime')} {String(Math.floor(minutes / 60)).padStart(2, '0')}:{String(minutes % 60).padStart(2, '0')} · {t(h >= 0 ? 'sunUp' : 'sunDown').replace('{n}', num(Math.abs(Math.round(h * 10) / 10), lang))}</p>
        </div>
        <button type="button" className="chip" onClick={leaveSky}><Rocket size={15} />{t('leaveSky')}</button>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5 short:mt-2">
        {MOMENTS.map(([m, k, I]) => <button key={m} type="button" className="chip justify-center px-1.5" onClick={() => skyMoment(m)}><I size={15} className="max-sm:hidden" />{t(k)}</button>)}
      </div>
      <p className="mt-2.5 text-xs leading-relaxed text-mist short:hidden"><button type="button" className="text-cyan hover:underline" onClick={lookAtSun}>{t('lookSun')}</button> · {t('skyNote')}</p>
    </motion.section>
  )
}
