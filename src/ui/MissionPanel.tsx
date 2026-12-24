import { Play } from 'lucide-react'
import { getBody } from '@/data'
import { MISSION_GROUPS, MISSIONS, type MissionId } from '@/data/missions'
import { playMission, selectBody } from '@/engine/actions'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { BodyIcon } from './common'
import { STATUS, yearsOf } from './MissionCard'

function Row({ id }: { id: MissionId }) {
  const { l, t } = useT()
  const here = useApp((s) => s.mission === id || (s.mission === null && s.selected === id))
  const x = MISSIONS[id], b = getBody(id), [key, color] = STATUS[x.status]
  return (
    <div className={`flex items-center gap-1 rounded-lg pr-1 transition-colors hover:bg-white/8 ${here ? 'bg-electric/20' : ''}`}>
      <button type="button" aria-current={here || undefined} onClick={() => selectBody(id)} className="flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 text-left">
        <BodyIcon id={id} size={26} />
        <span className="min-w-0"><span className="block truncate">{l(b.name)}</span><span className="tnum flex items-center gap-1.5 text-xs text-mist"><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />{yearsOf(x, t('msSince'))} · {t(key)}</span></span>
      </button>
      <button type="button" className="icon-btn" aria-label={`${t('msPlay')}: ${l(b.name)}`} title={t('msPlay')} onClick={() => playMission(id, 0, true)}><Play size={16} /></button>
    </div>
  )
}

const TITLES: Record<keyof typeof MISSION_GROUPS, Key> = { earth: 'msNearEarth', moon: 'msToMoon', mars: 'msToMars', deep: 'msDeep' }

/** Todas las misiones, por el lugar en el que trabajan. Al abrirlo se dibujan sus trayectorias. */
export function MissionPanel() {
  const { t } = useT()
  return (
    <>
      <p className="px-2 pb-1 text-xs leading-relaxed text-mist">{t('msNote')}</p>
      {(Object.keys(TITLES) as (keyof typeof TITLES)[]).map((k) => (
        <section key={k} aria-label={t(TITLES[k])}>
          <h3 className="px-2 pt-2.5 pb-1 text-xs text-mist">{t(TITLES[k])}</h3>
          {MISSION_GROUPS[k].map((id) => <Row key={id} id={id} />)}
        </section>
      ))}
    </>
  )
}
