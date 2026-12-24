import { motion } from 'framer-motion'
import { Layers, MapPin, Rocket, Sunrise, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { sfx } from '@/audio/audio'
import { getBody } from '@/data'
import { ROVER_STATUS } from '@/data/sites'
import { enterSky, leaveGround } from '@/engine/actions'
import { projectPoint } from '@/engine/camera'
import { solarTime } from '@/engine/geo'
import { satLayer } from '@/engine/satLayer'
import { world } from '@/engine/world'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { coords, km, num, simDate } from './format'
import { SITE_ONE } from './WorldPanel'

/** Origen de las imágenes de cerca y qué conviene saber de ellas. */
const IMAGERY: Record<string, { credit: string; note: Key }> = {
  moon: { credit: 'LRO WAC · NASA/GSFC/Arizona State University', note: 'imMoon' },
  mars: { credit: 'Viking MDIM 2.1 · NASA/JPL/USGS', note: 'imMars' },
  mercury: { credit: 'MESSENGER MDIS · NASA/JHUAPL/Carnegie Institution', note: 'imMercury' },
  venus: { credit: 'Magellan · NASA/JPL/USGS', note: 'imVenus' },
  io: { credit: 'Galileo, Voyager · NASA/JPL/USGS', note: 'imGalileo' },
  europa: { credit: 'Galileo, Voyager · NASA/JPL/USGS', note: 'imGalileo' },
  ganymede: { credit: 'Juno, Galileo, Voyager · NASA/JPL/USGS', note: 'imJuno' },
  callisto: { credit: 'Galileo, Voyager · NASA/JPL/USGS', note: 'imGalileo' },
  titan: { credit: 'Cassini RADAR · NASA/JPL-Caltech/ASI/USGS', note: 'imTitan' },
  enceladus: { credit: 'Cassini ISS · NASA/JPL-Caltech/SSI', note: 'imEnceladus' },
}
const day = (iso: string): Date => new Date(`${iso}T00:00Z`)

/** Barra de la vista del suelo: dónde se está, a qué altura y de quién son las imágenes. */
export function GeoHud() {
  const { t, lang } = useT()
  const geo = useApp((s) => s.geo)
  const drawer = useApp((s) => s.drawer)
  const set = useApp((s) => s.set)
  if (!geo) return null
  const mine = geo.body === 'earth' ? 'earth' : 'world', open = drawer === mine, source = IMAGERY[geo.body]
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass pointer-events-auto max-w-full rounded-xl px-1.5 py-1" aria-label={t('groundView')}>
      <div className="flex items-center gap-1">
        <span className="tnum px-2 text-[0.8125rem] leading-tight whitespace-nowrap max-[899px]:text-xs">{coords(geo.lat, geo.lon, lang, geo.km < 150 ? 3 : 1)}<span className="ml-2.5 text-mist"><span className="max-sm:hidden">{t('altitude')} </span>{km(geo.km < 100 ? Math.round(geo.km * 10) / 10 : Math.round(geo.km), lang)}</span></span>
        <button type="button" className="chip ml-auto h-8 border-0 px-2.5 text-xs" aria-pressed={open} onClick={() => { sfx('open'); set({ drawer: open ? null : mine }) }}><Layers size={14} />{t(mine === 'world' ? 'places' : 'layers')}</button>
        <button type="button" className="chip h-8 border-0 px-2.5 text-xs" onClick={leaveGround} aria-label={t('leaveGround')}><Rocket size={14} /><span className="max-sm:hidden">{t('leaveGround')}</span></button>
      </div>
      {geo.failed && !geo.imagery && <p role="status" className="px-2 pb-1 text-xs text-[#fcd9a0]">{t('tilesError')}</p>}
      {geo.imagery && source && <p className="px-2 pb-1 text-[0.6875rem] leading-snug text-mist">{source.credit}, <a className="underline decoration-white/25 hover:text-snow" href="https://trek.nasa.gov" target="_blank" rel="noreferrer">Solar System Treks</a></p>}
      {geo.imagery && !source && (
        <p className="px-2 pb-1 text-[0.6875rem] leading-snug text-mist">
          <a className="underline decoration-white/25 hover:text-snow" href="https://cloudless.eox.at" target="_blank" rel="noreferrer">Sentinel-2 cloudless</a> {t('by')} <a className="underline decoration-white/25 hover:text-snow" href="https://eox.at" target="_blank" rel="noreferrer">EOX</a>, <a className="underline decoration-white/25 hover:text-snow" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. {t('copernicus')}
        </p>
      )}
    </motion.section>
  )
}

const inv = new THREE.Quaternion(), sun = new THREE.Vector3()

/** Ficha del lugar elegido en el buscador. */
export function PlaceCard() {
  const { t, l, lang } = useT()
  const place = useApp((s) => s.place)
  const imagery = useApp((s) => s.geo?.imagery ?? false)
  const set = useApp((s) => s.set)
  // Se actualiza con el reloj de la simulación.
  useApp((s) => Math.floor(s.jd * 1440))
  if (!place) return null
  const body = place.body ?? 'earth', e = world.get(body), site = place.site, rover = site && ROVER_STATUS[site.id]
  const { hours: east, elevation } = solarTime(place.lon, place.lat, sun.copy(e.sunDir).applyQuaternion(inv.copy(e.quat).invert()))
  // En Venus, que gira al revés, el Sol sale por el oeste.
  const hours = body === 'venus' ? 24 - east : east
  const light: Key = elevation > 0 ? 'daylight' : elevation > -18 && (body === 'earth' || body === 'mars') ? 'twilight' : 'nighttime'
  const minutes = Math.floor(hours * 60) % 1440
  const where = [place.region && l(place.region) !== l(place.name) ? l(place.region) : null, place.country ? l(place.country) : null].filter(Boolean).join(', ')
  // En móvil, un sitio con reseña solo muestra lo esencial, para no tapar el mapa.
  const row = (k: Key, v: string, extra = false) => <div className={extra && site ? 'flex justify-between gap-4 py-0.5 max-[899px]:hidden' : 'flex justify-between gap-4 py-0.5'}><dt className="text-mist">{t(k)}</dt><dd className="tnum text-right">{v}</dd></div>
  return (
    <motion.aside initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass pointer-events-auto w-full rounded-2xl p-4 max-[899px]:max-w-md max-[899px]:p-3 short:py-1.5" aria-label={l(place.name)}>
      <div className="flex items-start gap-2">
        <MapPin size={18} className="mt-1 shrink-0 text-cyan" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl leading-tight font-medium break-words max-[899px]:text-base">{l(place.name)}</h2>
          <p className="text-xs text-mist">{[place.body ? l(getBody(body).name) : null, place.capital ? t('capital') : place.kind === 'country' ? t('countryKind') : place.feature ? l(place.feature) : site ? t(SITE_ONE[site.kind]) : null, where].filter(Boolean).join(' · ')}</p>
        </div>
        <button type="button" className="icon-btn -mt-1 -mr-1.5" aria-label={t('close')} onClick={() => set({ place: null })}><X size={16} /></button>
      </div>
      {site && <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:text-xs short:hidden">{l(site.note)}</p>}
      <dl className="mt-2 text-[0.8125rem] short:hidden">
        {site?.date && row('arrival', simDate(day(site.date), lang))}
        {site?.agency && row('agency', site.agency === 'URSS' && lang === 'en' ? 'USSR' : site.agency, true)}
        {rover && row('driven', `${km(rover.km, lang)} ${t('until').replace('{d}', simDate(day(rover.date), lang))}`, true)}
        {(place.km ?? site?.km) !== undefined && row('extent', km((place.km ?? site?.km)!, lang))}
        {row('coordinates', coords(place.lat, place.lon, lang), true)}
        {place.pop > 0 && row('population', num(place.pop, lang))}
        {row('solarTime', `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')} · ${t(light)}`)}
      </dl>
      {body === 'mars' && <button type="button" className="chip mt-2 w-full justify-center" onClick={() => enterSky(place)}><Sunrise size={15} />{t('skyHere')}</button>}
      {imagery && <p className="mt-2 border-t border-white/10 pt-2 text-xs leading-relaxed text-mist max-[899px]:hidden">{t(IMAGERY[body]?.note ?? 'imageryNote')}</p>}
    </motion.aside>
  )
}

/** Nombre y datos del satélite señalado o elegido; sigue al punto en pantalla. */
export function SatCard() {
  const { t, lang } = useT()
  const id = useApp((s) => s.satHover ?? s.sat)
  const ref = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!id) return
    let raf = 0
    const o = { x: 0, y: 0, z: 0 }
    const f = (): void => {
      raf = requestAnimationFrame(f)
      const el = ref.current, i = satLayer.indexOf(id), p = i < 0 ? null : satLayer.scene(i)
      if (!el) return
      if (p) projectPoint(p, o)
      const on = p !== null && o.z > 0
      el.style.opacity = on ? '1' : '0'
      if (!on) return
      const w = el.offsetWidth, h = el.offsetHeight
      el.style.transform = `translate(${Math.max(8, Math.min(innerWidth - w - 8, o.x + 14))}px,${Math.max(8, Math.min(innerHeight - h - 8, o.y - h / 2))}px)`
      const d = satLayer.facts(i)
      if (text.current) text.current.textContent = `${km(Math.round(d.km), lang)} · ${num(Math.round(d.speed * 100) / 100, lang)} km/s`
    }
    f()
    return () => cancelAnimationFrame(raf)
  }, [id, lang])
  if (!id) return null
  return (
    <div ref={ref} data-card className="glass pointer-events-none fixed top-0 left-0 z-10 rounded-xl px-3 py-2 opacity-0">
      <div className="font-display text-sm font-medium">{satLayer.sats[satLayer.indexOf(id)]?.name}</div>
      <div className="text-xs text-mist">{t('altitude')} <span ref={text} className="tnum" /></div>
    </div>
  )
}
