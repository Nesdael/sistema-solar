import { AnimatePresence, motion } from 'framer-motion'
import { Building2, CircleHelp, Flag, MapPin, Mountain, Maximize, Minimize, Rocket, Search, Settings, Volume2, VolumeX, Waves } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { setAudio, sfx } from '@/audio/audio'
import { BODIES, getBody } from '@/data'
import { REGIONS, REGION_IDS, type Region } from '@/data/regions'
import { changeScale, goToPlace, selectBody, visitRegion } from '@/engine/actions'
import { loadAtlas, norm, parseCoords, searchPlaces, type Atlas, type Place } from '@/engine/geo'
import type { ScaleMode } from '@/engine/scale'
import { featuresNow, loadFeatures, searchWorlds, type Features } from '@/engine/worlds'
import { t as tr, useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { arrowNav, BodyIcon, IconButton, useCompact, useOutside } from './common'
import { coords } from './format'
import { Logo } from './Intro'

const SCALES: [ScaleMode, Key, Key][] = [['visual', 'scaleVisual', 'noteVisual'], ['real', 'scaleReal', 'noteReal'], ['compare', 'scaleCompare', 'noteCompare']]

export function Brand() {
  const { t } = useT()
  return (
    <div data-cover className="flex items-center gap-3">
      <Logo size={34} />
      <div className="leading-tight">
        <div className="font-display text-lg font-medium tracking-[.22em]">ORBITA</div>
        <div className="hidden text-xs text-mist sm:block">{t('tagline')}</div>
      </div>
    </div>
  )
}

/** Selector de escala con aviso permanente de qué está simplificado. */
export function ScaleSwitch() {
  const { t } = useT()
  const scale = useApp((s) => s.scale)
  return (
      <div className="glass pointer-events-auto flex h-11 shrink-0 items-stretch rounded-xl p-1" role="radiogroup" aria-label={t('scale')} onKeyDown={arrowNav}>
        {SCALES.map(([m, k]) => (
          <button key={m} type="button" role="radio" aria-checked={scale === m} tabIndex={scale === m ? 0 : -1} onClick={() => changeScale(m)} className={`relative flex-1 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${scale === m ? 'text-snow' : 'text-mist hover:text-snow'}`}>
            {scale === m && <motion.span layoutId="scale" className="absolute inset-0 rounded-lg bg-electric/35" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <span className="relative">{t(k)}</span>
          </button>
        ))}
      </div>
  )
}

/** Aviso permanente de qué está simplificado en la vista actual. */
export function ScaleNote() {
  const { t } = useT()
  const scale = useApp((s) => s.scale)
  const limited = useApp((s) => s.limited)
  return (
    <p data-cover className="mx-auto mt-2 w-fit min-[900px]:mt-1 px-1 text-center text-xs leading-snug text-balance text-[#c3cede] [text-shadow:0_0_6px_#000,0_1px_3px_#000]">
      {t(SCALES.find((s) => s[0] === scale)![2])}{limited && scale !== 'compare' && <span className="block text-[#fcd9a0]">{t('limited')}</span>}
    </p>
  )
}

type Hit = { id: string; body: (typeof BODIES)[number] } | { id: string; place: Place } | { id: string; region: Region }
const PLACE_ICON = { country: Flag, city: Building2, point: MapPin, site: Rocket, feature: Mountain } as const

export function SearchBox() {
  const { t, l } = useT()
  const open = useApp((s) => s.searchOpen)
  const [atlas, setAtlas] = useState<Atlas | null>(null)
  const [features, setFeatures] = useState<Features | null>(featuresNow)
  const set = useApp((s) => s.set)
  const compact = useCompact()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const box = useRef<HTMLDivElement>(null)
  useOutside(box, open, () => set({ searchOpen: false }))
  const bodies = useMemo(() => {
    const n = norm(q.trim())
    if (!n) return BODIES.filter((b) => ['sun', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'titan', 'iss', 'voyager1'].includes(b.id))
    const rank = (b: (typeof BODIES)[number]): number => {
      const names = b.name.map(norm)
      if (names.some((x) => x.startsWith(n))) return 0
      if (names.some((x) => x.split(/[\s/-]/).some((w) => w.startsWith(n)))) return 1
      if (names.some((x) => x.includes(n))) return 2
      return b.subtitle.some((x) => norm(x).includes(n)) ? 3 : 9
    }
    return BODIES.map((b) => [rank(b), b] as const).filter((r) => r[0] < 9).sort((a, b) => a[0] - b[0]).map((r) => r[1])
  }, [q])
  const results = useMemo((): Hit[] => {
    const at = parseCoords(q), worlds = searchWorlds(q, features, 10)
    const spots: Place[] = at ? [{ id: 'point', kind: 'point', name: [coords(at.lat, at.lon, 'es'), coords(at.lat, at.lon, 'en')], ...at, span: 30, pop: 0 }] : [...worlds.filter((p) => p.kind === 'site').slice(0, 5), ...(atlas ? searchPlaces(atlas, q) : []), ...worlds.filter((p) => p.kind === 'feature').slice(0, 5)]
    const n = norm(q.trim()), regions = n.length < 2 ? [] : REGION_IDS.map((id) => REGIONS[id]).filter((r) => r.name.some((x) => norm(x).split(' ').some((w) => w.startsWith(n)) || norm(x).startsWith(n)))
    const exact = bodies.filter((b) => b.name.some((x) => norm(x).startsWith(n)))
    return [...exact.map((body) => ({ id: body.id, body })), ...regions.map((region) => ({ id: `region-${region.id}`, region })), ...bodies.filter((b) => !exact.includes(b)).map((body) => ({ id: body.id, body })), ...spots.map((place) => ({ id: `place-${place.id}`, place }))]
  }, [q, bodies, atlas, features])
  // Los lugares pesan unos 800 KB: solo se descargan si se va a buscar.
  useEffect(() => { if (open && !features) loadFeatures().then(setFeatures).catch(() => undefined) }, [open, features])
  useEffect(() => { if (open && !atlas) loadAtlas().then(setAtlas).catch(() => useApp.getState().notify(tr('geoError'))) }, [open, atlas])
  useEffect(() => { if (open) input.current?.focus(); else { setQ(''); input.current?.blur() } }, [open])
  useEffect(() => setI(0), [q])
  useEffect(() => { list.current?.children[i]?.scrollIntoView({ block: 'nearest' }) }, [i])
  const go = (h?: Hit): void => { if (h) { if ('body' in h) selectBody(h.id); else if ('region' in h) visitRegion(h.region.id); else goToPlace(h.place); set({ searchOpen: false }) } }
  const about = (p: Place): string => (p.body ? [l(getBody(p.body).name), p.feature ? l(p.feature) : p.region ? l(p.region) : null].filter(Boolean).join(' · ') : p.kind === 'point' ? t('pointKind') : p.kind === 'country' ? t('countryKind') : [p.region && l(p.region) !== l(p.name) ? l(p.region) : null, p.country ? l(p.country) : null].filter(Boolean).join(', '))

  return (
    <div ref={box} className="pointer-events-auto relative w-full min-w-0 max-w-md">
      <div className={`glass flex h-11 items-center gap-2.5 rounded-xl px-3.5 transition-colors ${open ? 'border-cyan/45' : ''}`}>
        <Search size={16} className="shrink-0 text-mist" />
        <input ref={input} value={q} onFocus={() => set({ searchOpen: true })} onChange={(e) => setQ(e.target.value)} placeholder={t(compact ? 'searchShort' : 'search')} aria-label={t('searchShort')} role="combobox" aria-expanded={open} aria-controls="results" aria-activedescendant={open && results[i] ? `r-${results[i].id}` : undefined} autoComplete="off" spellCheck={false}
          className="w-full min-w-0 bg-transparent outline-none placeholder:text-mist"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(results.length - 1, x + 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) }
            else if (e.key === 'Enter') go(results[i])
            else if (e.key === 'Escape') { e.stopPropagation(); set({ searchOpen: false }) }
          }} />
        <kbd className="hidden shrink-0 rounded-md border border-white/15 px-1.5 py-0.5 font-sans text-xs text-mist md:block">Ctrl K</kbd>
      </div>
      <AnimatePresence>
        {open && (
            <motion.ul ref={list} id="results" role="listbox" className="glass absolute top-13 left-0 w-full max-sm:w-[calc(100vw-24px)] z-50 max-h-[52dvh] overflow-y-auto rounded-xl p-1.5" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
              {results.map((h, k) => (
                <li key={h.id} id={`r-${h.id}`} role="option" aria-selected={k === i} onPointerEnter={() => setI(k)} onClick={() => go(h)} className={`flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 ${k === i ? 'bg-white/9' : ''}`}>
                  {'body' in h ? <BodyIcon id={h.id} size={28} /> : 'region' in h ? <span className="grid h-7 w-7 shrink-0 place-items-center" style={{ color: h.region.color }}><Waves size={17} strokeWidth={1.6} /></span> : <PlaceIcon place={h.place} />}
                  <span className="min-w-0 truncate max-w-[62%] shrink-0">{l('body' in h ? h.body.name : 'region' in h ? h.region.name : h.place.name)}</span>
                  <span className="ml-auto truncate text-xs text-mist">{'body' in h ? l(h.body.subtitle) : 'region' in h ? t('rgKind') : about(h.place)}</span>
                </li>
              ))}
              {!results.length && <li className="px-3 py-4 text-center text-mist">{t('noResults')}</li>}
            </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

function PlaceIcon({ place }: { place: Place }) {
  const I = PLACE_ICON[place.site?.kind === 'region' ? 'feature' : place.kind]
  return <span className="grid h-7 w-7 shrink-0 place-items-center text-cyan"><I size={17} strokeWidth={1.6} /></span>
}

export function TopActions() {
  const { t, lang } = useT()
  const audio = useApp((s) => s.audio)
  const set = useApp((s) => s.set)
  const [full, setFull] = useState(false)
  useEffect(() => {
    const f = (): void => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  const toggleFull = (): void => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen?.().catch(() => undefined)
  }
  return (
    <div className="glass pointer-events-auto flex rounded-xl p-0.5">
      <button type="button" className="icon-btn font-display text-xs font-medium" aria-label={`${lang.toUpperCase()}. ${t('language')}`} title={t('language')} onClick={() => { const n = lang === 'es' ? 'en' : 'es'; set({ lang: n }); document.documentElement.lang = n }}>{lang.toUpperCase()}</button>
      <IconButton icon={audio ? Volume2 : VolumeX} label={audio ? t('soundOff') : t('soundOn')} on={audio} onClick={() => setAudio(!audio)} />
      {document.fullscreenEnabled && <IconButton className="max-sm:hidden" icon={full ? Minimize : Maximize} label={t('fullscreen')} onClick={toggleFull} />}
      <IconButton className="max-sm:hidden" icon={CircleHelp} label={t('help')} onClick={() => { sfx('open'); set({ modal: 'help' }) }} />
      <IconButton icon={Settings} label={t('settings')} onClick={() => { sfx('open'); set({ modal: 'settings' }) }} />
    </div>
  )
}
