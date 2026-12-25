/** Observa lo que se hace en la aplicación y lo apunta en la Academia. */
import { findBody } from '@/data'
import { holeOf } from '@/data/blackHoles'
import { eventOf } from '@/data/events'
import { useApp, type AppState } from '@/store/useApp'
import { flush, mark, useAcademy } from './academy'

/** Claves de lo que se ve en cada momento. */
export function keysOf(s: AppState): string[] {
  const k: string[] = []
  // Al cerrar la Academia se vuelve a mirar todo: así cuenta para un reto lo que ya estaba delante.
  if (s.phase !== 'explore' || s.academy !== null) return k
  // Los recorridos automáticos también enseñan cosas, pero las pasan demasiado deprisa para contarlas.
  if (s.selected && findBody(s.selected) && !s.travel && !s.cine) k.push(`body:${s.selected}`)
  if (s.deep && !s.travel && !s.cine) {
    k.push(`deep:${s.deep}`)
    const hole = s.deep === 'centre' ? 'sgr-a' : holeOf(s.deep)?.id, ev = eventOf(s.deep)?.id
    if (hole) k.push(`hole:${hole}`)
    if (ev) k.push(`event:${ev}`)
    if (s.deep.startsWith('gal-')) k.push(`galaxy:${s.deep.slice(4)}`)
  }
  if (s.mission) k.push(`mission:${s.mission}`)
  if (s.region) k.push(`region:${s.region}`)
  if (s.event) k.push(`flyby:${s.event}`)
  if (s.walk) k.push(`walk:${s.walk}`)
  if (s.whatIf && s.whatIf !== 'creator') k.push(`sim:${s.whatIf}`)
  if (s.beyond) k.push(`topic:${s.beyond}`)
  if (s.life) k.push('life')
  if (s.history) k.push('history')
  if (s.versus) k.push('versus')
  if (s.observatory) k.push('observatory')
  if (s.pilot) k.push('pilot')
  if (s.drawer === 'lab') k.push(`lab:${s.lab}`)
  if (s.level === 'universe') k.push('level:universe')
  if (s.arrival) k.push('trip')
  return k
}
/** Milisegundos que hay que quedarse mirando algo para que cuente. */
const STAY = 900
export function watchAcademy(): () => void {
  let before = new Set<string>(), arrival = useApp.getState().arrival
  const wait = new Map<string, ReturnType<typeof setTimeout>>()
  const look = (s: AppState): void => {
    if (s.arrival && s.arrival !== arrival) { const km = s.arrival.km; useAcademy.setState((a) => ({ trips: a.trips + 1, km: a.km + (Number.isFinite(km) ? km : 0) })) }
    arrival = s.arrival
    const now = new Set(keysOf(s))
    for (const k of now) if (!before.has(k)) wait.set(k, setTimeout(() => { wait.delete(k); mark(k) }, k === 'trip' ? 0 : STAY))
    for (const k of before) if (!now.has(k)) { clearTimeout(wait.get(k)); wait.delete(k) }
    before = now
  }
  look(useApp.getState())
  const stops = [useApp.subscribe(look)]
  let alive = true
  // Estos dos módulos solo se cargan si hacen falta en otro sitio: aquí se esperan sin prisa.
  const later = setTimeout(() => {
    void import('./life').then(({ useLife }) => { if (alive) stops.push(useLife.subscribe((s) => { if (useApp.getState().life && s.stages[s.stage]?.id === 'supernova' && s.f > 0.03) mark('supernova') })) })
    void import('./maker').then(({ useMaker }) => { if (alive) stops.push(useMaker.subscribe((s, p) => { if (s.saved.length > p.saved.length) mark('made') })) })
  }, 5000)
  const clock = setInterval(() => { if (!document.hidden && useApp.getState().phase === 'explore') useAcademy.setState((a) => ({ seconds: a.seconds + 15 })) }, 15000)
  addEventListener('pagehide', flush)
  return () => { alive = false; clearTimeout(later); clearInterval(clock); removeEventListener('pagehide', flush); for (const t of wait.values()) clearTimeout(t); for (const f of stops) f() }
}
