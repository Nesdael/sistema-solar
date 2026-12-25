/** Lo que la persona cuenta de sí misma: cuándo nació. Se guarda solo en este dispositivo. */
import { create } from 'zustand'
import { jdFromMs, nowJd } from '@/astronomy/time'
import { useSpot } from './spot'

/** Fecha y hora del reloj del lugar. `zone`: horas respecto a UTC; nulo si se deduce. */
export interface Me { date: string; time: string; zone: number | null }
const KEY = 'orbita:nacimiento', EMPTY: Me = { date: '', time: '12:00', zone: null }
function read(): Me {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Me> | null; return v && typeof v.date === 'string' ? { date: v.date, time: typeof v.time === 'string' && v.time ? v.time : '12:00', zone: typeof v.zone === 'number' ? v.zone : null } : EMPTY } catch { return EMPTY }
}
export const useMe = create<Me>()(read)
useMe.subscribe((s) => { try { if (s.date) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY) } catch { /* sin almacenamiento */ } })
export const forget = (): void => useMe.setState({ ...EMPTY })

/** Horas respecto a UTC en ese lugar y ese día: la del dispositivo si el lugar queda cerca de su zona, o la que toca por longitud. */
export function guessZone(date: string, time: string, lon: number | null): number {
  const d = new Date(`${date}T${time || '12:00'}`), here = Number.isNaN(d.getTime()) ? 0 : -d.getTimezoneOffset() / 60
  return lon === null || Math.abs(lon / 15 - here) < 2.2 ? here : Math.round(lon / 15)
}
/** Momento del nacimiento, o nulo si falta la fecha, no vale o es futura. */
export function birthJd(m: Me, lon: number | null = useSpot.getState().spot?.lon ?? null): number | null {
  const ms = Date.parse(`${m.date}T${m.time || '12:00'}:00Z`)
  if (!/^\d{4}-\d\d-\d\d$/.test(m.date) || Number.isNaN(ms) || m.date < '1900-01-01') return null
  const jd = jdFromMs(ms - (m.zone ?? guessZone(m.date, m.time, lon)) * 3600000)
  return jd <= nowJd() ? jd : null
}
