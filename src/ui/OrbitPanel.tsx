import { sfx } from '@/audio/audio'
import { useT, type Key } from '@/i18n'
import { useApp, type OrbitView } from '@/store/useApp'
import { Toggle } from './common'

const ROWS: [keyof Omit<OrbitView, 'span'>, Key, Key?][] = [['direction', 'oDirection'], ['apsides', 'oApsides', 'oApsidesNote'], ['incline', 'oIncline', 'oInclineNote'], ['past', 'oPast', 'oPastNote'], ['future', 'oFuture', 'oFutureNote']]
const SPANS: [number, Key][] = [[30, 'oMonth'], [365.25, 'oYear'], [3652.5, 'oDecade'], [0, 'oFull']]

/** Opciones de las órbitas en el menú lateral, para ver el resultado mientras se cambian. */
export function OrbitPanel() {
  const { t } = useT()
  const on = useApp((s) => s.showOrbits)
  const view = useApp((s) => s.orbitView)
  const set = useApp((s) => s.set)
  // Encender una opción con las órbitas ocultas también las muestra: si no, parecería rota.
  const change = (p: Partial<OrbitView>): void => { sfx('click'); set({ orbitView: { ...view, ...p }, showOrbits: true }) }
  return (
    <div className="overflow-y-auto p-4">
      <h2 className="mb-1.5 font-display text-base font-medium">{t('orbitView')}</h2>
      <Toggle label={t('orbits')} on={on} onChange={(v) => { sfx('click'); set({ showOrbits: v }) }} />
      <div className="mt-1 border-t border-white/10 pt-1">
        {ROWS.map(([k, name, note]) => <Toggle key={k} label={t(name)} note={note && t(note)} on={on && view[k]} onChange={(v) => change({ [k]: v })} />)}
      </div>
      {on && (view.past || view.future) && (
        <div className="mt-2 border-t border-white/10 pt-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('oSpan')}>
            {SPANS.map(([d, k]) => <button key={d} type="button" className="chip" aria-pressed={view.span === d} onClick={() => change({ span: d })}>{t(k)}</button>)}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-mist">{t('oSpanNote')}</p>
        </div>
      )}
    </div>
  )
}
