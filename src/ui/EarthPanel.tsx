import { sfx } from '@/audio/audio'
import { SAT_COLOR } from '@/engine/satLayer'
import type { SatGroup } from '@/engine/satellites'
import { useT, type Key } from '@/i18n'
import { useApp, type GeoView } from '@/store/useApp'
import { Toggle } from './common'

const LAYERS: ['borders' | 'cities' | 'grid', Key, Key][] = [['borders', 'gBorders', 'gBordersNote'], ['cities', 'gCities', 'gCitiesNote'], ['grid', 'gGrid', 'gGridNote']]
const GROUPS: [SatGroup, Key][] = [['visual', 'gBright'], ['gnss', 'gGnss'], ['weather', 'gWeather'], ['geo', 'gGeo']]

/** Capas de la Tierra: fronteras, ciudades, retícula y satélites artificiales. */
export function EarthPanel() {
  const { t } = useT()
  const view = useApp((s) => s.geoView)
  const status = useApp((s) => s.satStatus)
  const fast = useApp((s) => !s.paused && s.rateIndex > 3)
  const set = useApp((s) => s.set)
  const change = (p: Partial<GeoView>): void => { sfx('click'); set({ geoView: { ...view, ...p } }) }
  const pick = (g: SatGroup): void => {
    const groups = view.groups.includes(g) ? view.groups.filter((x) => x !== g) : [...view.groups, g]
    if (groups.length) change({ groups })
  }
  return (
    <div className="overflow-y-auto p-4">
      <h2 className="mb-1.5 font-display text-base font-medium">{t('earthLayers')}</h2>
      {LAYERS.map(([k, name, note]) => <Toggle key={k} label={t(name)} note={t(note)} on={view[k]} onChange={(v) => change({ [k]: v })} />)}
      <div className="mt-1 border-t border-white/10 pt-1">
        <Toggle label={t('gSats')} note={t('gSatsNote')} on={view.sats} onChange={(v) => change({ sats: v })} />
        {view.sats && (
          <>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={t('gSats')}>
              {GROUPS.map(([g, k]) => <button key={g} type="button" className="chip" aria-pressed={view.groups.includes(g)} onClick={() => pick(g)}><i className="h-2 w-2 rounded-full" style={{ background: SAT_COLOR[g] }} />{t(k)}</button>)}
            </div>
            <p role="status" className={`mt-2 text-xs leading-relaxed ${status === 'error' || fast ? 'text-[#fcd9a0]' : 'text-mist'}`}>{t(status === 'loading' ? 'gSatLoading' : status === 'error' ? 'gSatError' : fast ? 'gSatFast' : 'gSatDates')}</p>
          </>
        )}
      </div>
    </div>
  )
}
