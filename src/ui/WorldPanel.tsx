import { Cloud, Flame, Orbit, Sunrise } from 'lucide-react'
import { sfx } from '@/audio/audio'
import { getBody } from '@/data'
import { PLUME_VIEW } from '@/data/plumes'
import type { SiteKind } from '@/data/sites'
import { crossRings, enterSky, goToPlace, viewPlumes } from '@/engine/actions'
import { canVisit } from '@/engine/surfaces'
import { placesOf, SITE_PLACES } from '@/engine/worlds'
import { useT, type Key } from '@/i18n'
import { useApp, type WorldView } from '@/store/useApp'
import { Toggle } from './common'

export const SITE_COLOR: Record<SiteKind, string> = { crewed: '#fbbf24', rover: '#5eead4', lander: '#93c5fd', impact: '#fb7185', region: '#c6d2e2' }
export const SITE_KIND: Record<SiteKind, Key> = { crewed: 'kindCrewed', rover: 'kindRover', lander: 'kindLander', impact: 'kindImpact', region: 'kindRegion' }
/** En singular, para la ficha de un lugar. */
export const SITE_ONE: Record<SiteKind, Key> = { crewed: 'oneCrewed', rover: 'oneRover', lander: 'oneLander', impact: 'oneImpact', region: 'oneRegion' }
const KINDS: SiteKind[] = ['crewed', 'rover', 'lander', 'impact', 'region']
const LAYERS: [keyof WorldView, Key, Key][] = [['sites', 'wSites', 'wSitesNote'], ['names', 'wNames', 'wNamesNote'], ['grid', 'gGrid', 'wGridNote']]

/** Desde dónde se mira el cielo de Marte si no se ha elegido un lugar: Curiosity, en el cráter Gale. */
export const SKY_PLACE = SITE_PLACES.find((p) => p.id === 'mars-curiosity')!

/** Qué parte de lo que se ve es una recreación. */
const ART: Record<string, Key> = { jupiter: 'artJupiter', saturn: 'artSaturn', uranus: 'artUranus', neptune: 'artNeptune', io: 'artIo', enceladus: 'artEnceladus', triton: 'artTriton' }
const GIANTS = new Set(['jupiter', 'saturn', 'uranus', 'neptune'])

/** Botones propios de cada mundo: volcanes, géiseres y anillos. */
export function WorldActions({ id, className = '' }: { id: string; className?: string }) {
  const { t } = useT()
  if (id === 'saturn') return <button type="button" className={`chip ${className}`} onClick={crossRings}><Orbit size={15} />{t('crossRings')}</button>
  if (!PLUME_VIEW[id]) return null
  return <button type="button" className={`chip ${className}`} onClick={() => viewPlumes(id)}><Flame size={15} />{t(id === 'io' ? 'seeVolcanoes' : 'seeGeysers')}</button>
}

/** Capas y lugares de cualquier mundo menos la Tierra. */
export function WorldPanel() {
  const { t, l } = useT()
  const id = useApp((s) => s.geo?.body ?? s.selected)
  const view = useApp((s) => s.worldView)
  const place = useApp((s) => s.place?.id)
  const clear = useApp((s) => s.venusRadar)
  const haze = useApp((s) => !s.titanClear)
  const bolts = useApp((s) => s.venusBolts)
  const exo = useApp((s) => s.exosphere)
  const set = useApp((s) => s.set)
  if (!id || id === 'earth' || !canVisit(id)) return <p className="p-4 text-mist">{t('wPick')}</p>
  const places = placesOf(id), landed = places.some((p) => p.site!.kind !== 'region')
  const layers = GIANTS.has(id) ? LAYERS.filter(([k]) => k !== 'names') : LAYERS
  return (
    <div className="overflow-y-auto p-4">
      <h2 className="mb-1.5 font-display text-base font-medium">{l(getBody(id).name)}</h2>
      {layers.map(([k, name, note]) => <Toggle key={k} label={t(k === 'sites' && !landed ? 'wSpots' : name)} note={t(k === 'sites' && !landed ? 'wSpotsNote' : id === 'mars' && k === 'sites' ? 'wSitesMars' : note)} on={view[k]} onChange={(v) => { sfx('click'); set({ worldView: { ...view, [k]: v } }) }} />)}
      {id === 'venus' && (
        <div className="mt-1 border-t border-white/10 pt-1">
          <Toggle label={t('noAir')} note={t('noAirNote')} on={clear} onChange={(v) => { sfx('click'); set({ venusRadar: v }) }} />
          <Toggle label={t('bolts')} note={t('boltsNote')} on={bolts} onChange={(v) => { sfx('click'); set({ venusBolts: v, ...(v ? { venusRadar: false } : {}) }) }} />
        </div>
      )}
      {id === 'titan' && <div className="mt-1 border-t border-white/10 pt-1"><Toggle label={t('titanAir')} note={t('titanAirNote')} on={!haze} onChange={(v) => { sfx('click'); set({ titanClear: v }) }} /></div>}
      {id === 'titan' && haze && <p className="mt-2 flex gap-2 text-xs leading-relaxed text-mist"><Cloud size={14} className="mt-0.5 shrink-0" />{t('titanHidden')}</p>}
      <WorldActions id={id} className="mt-2 w-full justify-center" />
      {id === 'mercury' && <div className="mt-1 border-t border-white/10 pt-1"><Toggle label={t('exo')} note={t('exoNote')} on={exo} onChange={(v) => { sfx('click'); set({ exosphere: v }) }} /></div>}
      {id === 'mars' && <button type="button" className="chip mt-2 w-full justify-center" onClick={() => enterSky(SKY_PLACE)}><Sunrise size={15} />{t('marsSky')}</button>}
      {id === 'venus' && !clear && <p className="mt-2 flex gap-2 text-xs leading-relaxed text-mist"><Cloud size={14} className="mt-0.5 shrink-0" />{t('venusHidden')}</p>}
      {KINDS.map((k) => {
        const list = places.filter((p) => p.site!.kind === k)
        if (!list.length) return null
        if (k !== 'region') list.sort((a, b) => a.site!.date!.localeCompare(b.site!.date!))
        return (
          <section key={k} className="mt-3.5">
            <h3 className="flex items-center gap-2 pb-1 text-xs text-mist">{k !== 'region' && <i className="h-2 w-2 rounded-full" style={{ background: SITE_COLOR[k] }} />}{t(SITE_KIND[k])}</h3>
            {list.map((p) => (
              <button key={p.id} type="button" aria-pressed={place === p.id} onClick={() => goToPlace(p)} className={`-mx-2 flex w-[calc(100%+16px)] items-baseline gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 ${place === p.id ? 'bg-electric/20' : ''}`}>
                <span className="min-w-0 flex-1">{l(p.name)}</span>
                {p.site!.date && <span className="tnum text-xs text-mist">{p.site!.date.slice(0, 4)}</span>}
              </button>
            ))}
          </section>
        )
      })}
      {id === 'venus' && <p className="mt-3 text-xs leading-relaxed text-mist">{t('venusError')}</p>}
      {ART[id] && <p className="mt-3 text-xs leading-relaxed text-mist">{t(ART[id])}</p>}
    </div>
  )
}
