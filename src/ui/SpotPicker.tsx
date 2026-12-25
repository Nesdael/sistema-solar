import { LocateFixed, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { L } from '@/data/types'
import { loadAtlas, parseCoords, searchPlaces, type Atlas } from '@/engine/geo'
import { locate, setSpot, useSpot } from '@/engine/spot'
import { useT } from '@/i18n'
import { IconButton } from './common'

/** Elige el lugar desde el que se mira: por nombre, por coordenadas o con la ubicación del dispositivo. */
export function SpotPicker() {
  const { l } = useT(), spot = useSpot((s) => s.spot), [text, setText] = useState<string | null>(null), [atlas, setAtlas] = useState<Atlas | null>(null), [bad, setBad] = useState(false)
  useEffect(() => { if (text !== null && !atlas) void loadAtlas().then(setAtlas).catch(() => setBad(true)) }, [text, atlas])
  const at = text ? parseCoords(text) : null, found = text && atlas && !at ? searchPlaces(atlas, text, 5).filter((p) => p.kind === 'city' || p.kind === 'country') : []
  const pick = (name: L, lat: number, lon: number, pop?: number): void => { setSpot({ name, lat, lon, ...(pop ? { pop } : {}) }); setText(null) }
  if (text === null) return <div className="flex items-center gap-2"><MapPin size={14} className="shrink-0 text-cyan" /><span className="min-w-0 flex-1 truncate">{spot ? <>{l(spot.name)}{spot.guess && <span className="text-mist"> · {l(['por tu zona horaria', 'from your time zone'])}</span>}</> : l(['Sin lugar elegido', 'No place chosen'])}</span><button type="button" className="chip h-8" onClick={() => setText('')}>{l(spot ? ['Cambiar', 'Change'] : ['Elegir lugar', 'Choose place'])}</button></div>
  return (
    <div>
      <div className="flex gap-1.5"><input autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setText(null) } else if (e.key === 'Enter') { const p = found[0]; if (at) pick([text, text], at.lat, at.lon); else if (p) pick(p.name, p.lat, p.lon, p.kind === 'city' ? p.pop : undefined) } }} placeholder={l(['Ciudad o coordenadas', 'City or coordinates'])} aria-label={l(['Lugar', 'Place'])} className="h-9 min-w-0 flex-1 rounded-lg border border-white/15 bg-black/25 px-2.5" /><IconButton icon={LocateFixed} label={l(['Usar mi ubicación', 'Use my location'])} onClick={() => void locate().then(() => setText(null)).catch(() => setBad(true))} /></div>
      {bad && <p role="alert" className="mt-1 text-xs text-[#fca5a5]">{l(['No se ha podido obtener. Escribe una ciudad.', 'Could not get it. Type a city.'])}</p>}
      <ul className="mt-1">{at && <li><button type="button" className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-white/8" onClick={() => pick([text, text], at.lat, at.lon)}>{text}</button></li>}{found.map((p) => <li key={p.id}><button type="button" className="w-full truncate rounded-lg px-2 py-1.5 text-left hover:bg-white/8" onClick={() => pick(p.name, p.lat, p.lon, p.kind === 'city' ? p.pop : undefined)}>{l(p.name)}{p.country && <span className="text-mist"> · {l(p.country)}</span>}</button></li>)}</ul>
    </div>
  )
}
