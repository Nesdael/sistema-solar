import { Play } from 'lucide-react'
import { byKind, getBody } from '@/data'
import { MISSION_IDS, MISSIONS, type MissionId } from '@/data/missions'
import { playMission, selectBody } from '@/engine/actions'
import { useT } from '@/i18n'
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

/** Misiones de espacio profundo y estaciones. Al abrirlo se dibujan todas las trayectorias. */
export function MissionPanel() {
  const { l, t } = useT()
  const selected = useApp((s) => s.selected)
  return (
    <>
      <p className="px-2 pb-1 text-xs leading-relaxed text-mist">{t('msNote')}</p>
      <h3 className="px-2 pt-2.5 pb-1 text-xs text-mist">{t('msDeep')}</h3>
      {MISSION_IDS.map((id) => <Row key={id} id={id} />)}
      <h3 className="px-2 pt-2.5 pb-1 text-xs text-mist">{t('msEarthOrbit')}</h3>
      {byKind('station').map((b) => (
        <button key={b.id} type="button" onClick={() => selectBody(b.id)} className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 ${selected === b.id ? 'bg-electric/20' : ''}`}>
          <BodyIcon id={b.id} size={26} /><span className="min-w-0"><span className="block truncate">{l(b.name)}</span><span className="block truncate text-xs text-mist">{l(b.subtitle)}</span></span>
        </button>
      ))}
    </>
  )
}
