import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { sfx } from '@/audio/audio'
import { BODIES } from '@/data'
import { GROUP_OF, type LabelGroup } from '@/engine/labelLayout'
import { useT, type Key } from '@/i18n'
import { useApp, type LabelView } from '@/store/useApp'
import { Toggle } from './common'

const SIZES: [number, Key][] = [[0.88, 'nSmall'], [1, 'nNormal'], [1.25, 'nLarge'], [1.5, 'nHuge']]
const GROUPS: [LabelGroup, Key][] = [['planets', 'nPlanets'], ['dwarfs', 'nDwarfs'], ['moons', 'moons'], ['small', 'asteroids'], ['craft', 'nCraft']]

/** Tamaño, fondo y visibilidad de los nombres, por categorías o uno a uno. */
export function LabelPanel() {
  const { t, l } = useT()
  const on = useApp((s) => s.showLabels)
  const view = useApp((s) => s.labelView)
  const set = useApp((s) => s.set)
  const [open, setOpen] = useState<LabelGroup | null>(null)
  // Igual que en «Órbitas»: cambiar una opción muestra los nombres si estaban ocultos.
  const change = (p: Partial<LabelView>): void => { sfx('click'); set({ labelView: { ...view, ...p }, showLabels: true }) }
  return (
    <div className="overflow-y-auto p-4">
      <h2 className="mb-1.5 font-display text-base font-medium">{t('labels')}</h2>
      <Toggle label={t('nShow')} on={on} onChange={(v) => { sfx('click'); set({ showLabels: v }) }} />
      <Toggle label={t('nBackdrop')} on={on && view.backdrop} onChange={(v) => change({ backdrop: v })} />
      <p className="pt-2" aria-hidden>{t('nSize')}</p>
      <div className="mt-2 mb-3 grid grid-cols-4 gap-1.5" role="group" aria-label={t('nSize')}>
        {SIZES.map(([v, k]) => <button key={v} type="button" className="chip justify-center px-1 max-sm:text-xs" aria-pressed={view.size === v} onClick={() => change({ size: v })}>{t(k)}</button>)}
      </div>
      <div className="border-t border-white/10 pt-1">
        {GROUPS.map(([g, k]) => {
          const shown = on && !view.off.includes(g)
          const bodies = BODIES.filter((b) => GROUP_OF[b.kind] === g)
          const hidden = bodies.filter((b) => view.hidden.includes(b.id)).length
          return (
            <div key={g}>
              <div className="flex items-center gap-1">
                <button type="button" className="icon-btn -ml-2 h-8 w-8" aria-expanded={open === g} aria-label={`${t('nEach')}: ${t(k)}`} onClick={() => setOpen(open === g ? null : g)}><ChevronDown size={16} className={`transition-transform ${open === g ? '' : '-rotate-90'}`} /></button>
                <div className="min-w-0 flex-1"><Toggle label={t(k)} note={hidden ? `${hidden} ${t(hidden === 1 ? 'nHiddenOne' : 'nHiddenMany')}` : undefined} on={shown} onChange={(v) => change({ off: v ? view.off.filter((x) => x !== g) : [...view.off, g] })} /></div>
              </div>
              {open === g && (
                <div className="flex flex-wrap gap-1.5 pt-1 pb-3" role="group" aria-label={t(k)}>
                  {bodies.map((b) => {
                    const seen = !view.hidden.includes(b.id)
                    // Mostrar uno solo enciende también su categoría.
                    return <button key={b.id} type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={shown && seen} onClick={() => change(shown && seen ? { hidden: [...view.hidden, b.id] } : { hidden: view.hidden.filter((x) => x !== b.id), off: view.off.filter((x) => x !== g) })}>{l(b.name)}</button>
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {(view.off.length > 0 || view.hidden.length > 0) && <button type="button" className="chip mt-2" onClick={() => change({ off: [], hidden: [] })}>{t('nAll')}</button>}
      <p className="mt-3 text-xs leading-relaxed text-mist">{t('nNote')}</p>
    </div>
  )
}
