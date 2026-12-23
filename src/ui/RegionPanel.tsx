import { sfx } from '@/audio/audio'
import { REGION_GROUPS, REGIONS, type RegionId } from '@/data/regions'
import { visitRegion } from '@/engine/actions'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'

export const toggleRegion = (id: RegionId): void => {
  sfx('click')
  useApp.setState((s) => ({ regionView: s.regionView.includes(id) ? s.regionView.filter((x) => x !== id) : [...s.regionView, id] }))
}
const TITLES: Key[] = ['rgBelts', 'rgForces', 'rgEdge']

function Row({ id }: { id: RegionId }) {
  const { l, t } = useT()
  const here = useApp((s) => s.region === id)
  const on = useApp((s) => s.regionView.includes(id))
  const r = REGIONS[id]
  return (
    <div className={`flex items-center gap-2 rounded-lg pr-2 transition-colors hover:bg-white/8 ${here ? 'bg-electric/20' : ''}`}>
      <button type="button" aria-current={here || undefined} onClick={() => visitRegion(id)} className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5 text-left"><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />{l(r.name)}</button>
      <button type="button" role="switch" aria-checked={on} aria-label={`${t('rgAlways')}: ${l(r.name)}`} onClick={() => toggleRegion(id)} className={`relative h-5.5 w-10 shrink-0 rounded-full transition-colors ${on ? 'bg-electric' : 'bg-white/15'}`}>
        <span className={`absolute top-0.75 h-4 w-4 rounded-full bg-white transition-[left] ${on ? 'left-5.25' : 'left-0.75'}`} />
      </button>
    </div>
  )
}

/** Regiones del sistema solar: visitarlas o dejar su capa encendida. */
export function RegionPanel() {
  const { t } = useT()
  const head = (k: Key) => <h3 className="px-2 pt-2.5 pb-1 text-xs text-mist">{t(k)}</h3>
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{t('regions')}</h2>
      <p className="px-4 pb-1 text-xs leading-relaxed text-mist">{t('rgNote')}</p>
      <div className="overflow-y-auto px-2 pb-3">
        {REGION_GROUPS.map((g, i) => <div key={TITLES[i]}>{head(TITLES[i]!)}{g.map((id) => <Row key={id} id={id} />)}</div>)}
        <div className="mt-2 border-t border-white/10">{head('rgHypotheses')}<Row id="nine" /><p className="px-2 pt-1 text-xs leading-relaxed text-mist">{t('rgNineNote')}</p></div>
      </div>
    </>
  )
}
