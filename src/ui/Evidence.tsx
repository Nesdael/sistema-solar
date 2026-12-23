import { ChevronDown } from 'lucide-react'
import type { BodyData } from '@/data'
import { evidenceOf, SOURCES, type Aspect, type Certainty } from '@/data/evidence'
import { useT, type Key } from '@/i18n'

const ASPECT: Record<Aspect, Key> = { look: 'evLook', position: 'evPosition', data: 'evData', interior: 'interior' }
export const CERTAINTY: Record<Certainty, [Key, string]> = {
  observed: ['ceObserved', 'var(--color-cyan)'], calculated: ['ceCalculated', 'var(--color-electric)'], estimated: ['ceEstimated', '#fbbf24'],
  hypothesis: ['ceHypothesis', '#fb923c'], artistic: ['ceArtistic', '#a78bfa'], procedural: ['ceProcedural', '#a78bfa'], fiction: ['ceFiction', '#f472b6'],
}

/** Qué es real y qué no de lo que se ve, con sus fuentes. */
export function EvidenceNote({ b }: { b: BodyData }) {
  const { t, l, lang } = useT()
  const { reviewed, items } = evidenceOf(b)
  const date = new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(reviewed))
  return (
    <details className="group mt-5 border-t border-white/10 pt-1">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg py-2.5 font-display font-medium [&::-webkit-details-marker]:hidden">{t('evidence')}<ChevronDown size={16} aria-hidden className="text-mist transition-transform group-open:rotate-180" /></summary>
      <dl className="pb-1">
        {items.map((e) => {
          const [key, color] = CERTAINTY[e.certainty]
          return (
            <div key={e.aspect} className="border-t border-white/7 py-2.5">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-mist">{t(ASPECT[e.aspect])}</dt>
                <dd className="flex items-center gap-2 text-right font-medium"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />{t(key)}</dd>
              </div>
              {(e.note || e.sources.length > 0) && (
                <dd className="mt-1 text-xs leading-relaxed text-mist">
                  {e.note && <span className="block first-letter:uppercase">{l(e.note)}.</span>}
                  {e.sources.map((id, i) => {
                    const s = SOURCES[id]
                    return <span key={id}>{i > 0 && ' · '}{s.url ? <a href={s.url} target="_blank" rel="noreferrer" className="text-cyan hover:underline">{s.name}</a> : s.name}</span>
                  })}
                </dd>
              )}
            </div>
          )
        })}
      </dl>
      <p className="border-t border-white/7 pt-2.5 text-xs text-mist">{t('evReviewed').replace('{d}', date)}</p>
    </details>
  )
}
