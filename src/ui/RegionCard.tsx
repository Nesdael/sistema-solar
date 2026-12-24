import { motion } from 'framer-motion'
import { Waves, X } from 'lucide-react'
import { relativePosition } from '@/astronomy/ephemeris'
import { MAGNETS } from '@/astronomy/regions'
import { SOURCES } from '@/data/evidence'
import { MAGNETO_ROWS, REGIONS } from '@/data/regions'
import type { L } from '@/data/types'
import { leaveRegion, visitRegion } from '@/engine/actions'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { Toggle } from './common'
import { CERTAINTY } from './Evidence'
import { au } from './format'
import { toggleRegion } from './RegionPanel'

/** Botón de la ficha para los planetas con campo magnético y las sondas que salieron de la heliosfera. */
export function RegionButton({ id }: { id: string }) {
  const { t } = useT()
  const step = REGIONS.magneto.views.findIndex((v) => v.body === id)
  if (MAGNETS[id] && step >= 0) return <button type="button" className="chip" onClick={() => visitRegion('magneto', step)}><Waves size={15} />{t('rgMagneto')}</button>
  return id === 'voyager1' || id === 'voyager2' ? <button type="button" className="chip" onClick={() => visitRegion('heliopause')}><Waves size={15} />{t('rgOut')}</button> : null
}

/** Ficha de la región que se está visitando. */
export function RegionCard() {
  const { t, l, lang } = useT()
  const id = useApp((s) => s.region)
  const step = useApp((s) => s.regionStep)
  const day = useApp((s) => Math.floor(s.jd))
  const always = useApp((s) => id !== null && s.regionView.includes(id))
  if (!id) return null
  const r = REGIONS[id], [key, color] = CERTAINTY[r.certainty]
  const rows: (readonly [string, string])[] = (id === 'magneto' ? MAGNETO_ROWS[r.views[step]?.body ?? 'earth']! : id === 'lagrange' && step > 1 ? r.rows.slice(-1) : r.rows).map(([a, b]: readonly [L, L]) => [l(a), l(b)] as const)
  if (id === 'heliopause') for (const [k, probe] of [['rgNow1', 'voyager1'], ['rgNow2', 'voyager2']] as const) {
    const p = relativePosition(probe, day)
    rows.push([t(k), p ? au(Math.hypot(...p), lang) : t('rgNotYet')])
  }
  return (
    <motion.aside key={id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass pointer-events-auto w-full overflow-y-auto rounded-2xl p-4 max-[899px]:max-w-md max-[899px]:p-3 max-[899px]:max-h-[calc(100dvh-23.8rem)] short:max-h-[calc(100dvh-17rem)]! min-[900px]:max-h-[calc(100dvh-21.8rem)] short:py-1.5" aria-label={l(r.name)}>
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 font-display text-xl leading-tight font-medium max-[899px]:text-base">{l(r.name)}</h2>
        <button type="button" className="icon-btn -mt-1 -mr-1.5" aria-label={t('close')} onClick={leaveRegion}><X size={16} /></button>
      </div>
      <p className="mt-1 flex items-center gap-2 text-xs text-mist"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />{t(key)}</p>
      <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:hidden">{l(r.text)}</p>
      <dl className="mt-2 text-[0.8125rem] short:hidden">
        {rows.map(([a, b]) => <div key={a} className="flex justify-between gap-4 py-0.5"><dt className="shrink-0 text-mist max-w-[52%]">{a}</dt><dd className="tnum text-right">{b}</dd></div>)}
      </dl>
      <div className={`mt-3 grid gap-1.5 ${r.views.length > 4 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {r.views.map((v, i) => <button key={v.name[1]} type="button" aria-pressed={i === step} className="chip justify-center px-2 text-[0.7813rem]" onClick={() => visitRegion(id, i)}>{l(v.name)}</button>)}
      </div>
      <div className="mt-2 border-t border-white/10 pt-1 text-[0.8125rem] max-[899px]:hidden"><Toggle label={t('rgAlways')} on={always} onChange={() => toggleRegion(id)} /></div>
      <p className="border-t border-white/10 pt-2 text-xs leading-relaxed text-mist max-[899px]:mt-2 short:hidden">{l(r.note)}</p>
      <p className="mt-1.5 text-xs leading-relaxed max-[899px]:hidden">{r.sources.map((s, i) => { const src = SOURCES[s]; return <span key={s} className="text-mist">{i > 0 && ' · '}{src.url ? <a href={src.url} target="_blank" rel="noreferrer" className="text-cyan hover:underline">{src.name}</a> : src.name}</span> })}</p>
    </motion.aside>
  )
}
