import { AnimatePresence, motion } from 'framer-motion'
import { Building2, Cloud, Flag, History, MapPin, Mountain, Orbit, Rocket, Scale, Search, Sparkle, Star, Waves, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BODIES, findBody, getBody, type BodyKind } from '@/data'
import { REGIONS, REGION_IDS, type Region } from '@/data/regions'
import { DEEP_PLACES, deepPlace, type DeepPlace } from '@/data/cosmos'
import { SYNONYMS } from '@/data/synonyms'
import type { L } from '@/data/types'
import { changeScale, goToPlace, selectBody, travelTo, visitDeep, visitRegion } from '@/engine/actions'
import { loadAtlas, parseCoords, searchPlaces, type Atlas, type Place } from '@/engine/geo'
import { exoNow, filterExo, loadExo, NO_FILTER, type Exo } from '@/engine/exo'
import { command, find } from '@/engine/search'
import { world } from '@/engine/world'
import { featuresNow, loadFeatures, searchWorlds, type Features } from '@/engine/worlds'
import { t as tr, useT } from '@/i18n'
import { useApp, type Recent } from '@/store/useApp'
import { BodyIcon, useCompact, useOutside } from './common'
import { COMMANDS, type Command } from './commands'
import { au, coords, km } from './format'
import { farDistance, KIND } from './Scales'

type Body = (typeof BODIES)[number]
type Hit = { id: string } & ({ body: Body } | { place: Place } | { region: Region } | { deep: DeepPlace } | { cmd: Command })
type Group = { title: L; hits: Hit[] }

const PLACE_ICON = { country: Flag, city: Building2, point: MapPin, site: Rocket, feature: Mountain } as const
const KINDS: [L, BodyKind[]][] = [
  [['Sol, planetas y planetas enanos', 'Sun, planets and dwarf planets'], ['star', 'planet', 'dwarf', 'tno']], [['Lunas', 'Moons'], ['moon']],
  [['Asteroides y cometas', 'Asteroids and comets'], ['asteroid', 'comet', 'interstellar']], [['Misiones y naves', 'Missions and spacecraft'], ['probe', 'station']],
]
const T = {
  suggested: ['Sugerencias', 'Suggestions'], recent: ['Recientes', 'Recent'], clear: ['Borrar', 'Clear'], regions: ['Regiones y fenómenos', 'Regions and phenomena'], places: ['Lugares', 'Places'], deep: ['Estrellas y galaxias', 'Stars and galaxies'], exo: ['Exoplanetas', 'Exoplanets'], tools: ['Herramientas', 'Tools'], settings: ['Configuración', 'Settings'],
  travel: ['Viajar', 'Travel'], fav: ['Añadir a favoritos', 'Add to favorites'], unfav: ['Quitar de favoritos', 'Remove from favorites'], compare: ['Comparar con la Tierra', 'Compare with Earth'],
  keys: ['↑↓ elegir · Intro abrir · Ctrl Intro viajar', '↑↓ choose · Enter open · Ctrl Enter travel'], close: ['Quizá buscabas', 'Did you mean'], on: ['Activado', 'On'], off: ['Desactivado', 'Off'],
} as const satisfies Record<string, L>

const BODY_ENTRIES = BODIES.map((b) => ({ item: b, names: b.name, also: [...(SYNONYMS[b.id] ?? []), ...b.subtitle] }))
const REGION_WORDS: Record<string, readonly string[]> = { mainbelt: ['cinturón de asteroides', 'asteroid belt', 'entre Marte y Júpiter', 'between Mars and Jupiter'] }
const REGION_ENTRIES = REGION_IDS.map((id) => ({ item: REGIONS[id], names: REGIONS[id].name, also: REGION_WORDS[id] ?? [] }))
const DEEP_ENTRIES = DEEP_PLACES.map((p) => ({ item: p, names: p.name, also: p.also }))
const COMMAND_ENTRIES = COMMANDS.map((c) => ({ item: c, names: c.name, also: c.also }))
const SUGGESTED = ['earth', 'moon', 'mars', 'jupiter', 'saturn', 'titan', 'iss', 'apollo11']
const comparable = (b: Body): boolean => b.kind === 'planet' || b.kind === 'dwarf' || b.id === 'sun' || b.id === 'moon'

const fromRecent = (r: Recent): Hit | null => {
  if (r.place) return { id: r.id, place: r.place }
  const [k, id] = [r.id.slice(0, r.id.indexOf(':')), r.id.slice(r.id.indexOf(':') + 1)]
  const far = k === 'deep' ? deepPlace(id) : undefined
  if (far) return { id: r.id, deep: far }
  const body = findBody(id), region = REGIONS[id as keyof typeof REGIONS] as Region | undefined, cmd = COMMANDS.find((c) => c.id === id)
  return k === 'body' && body ? { id: r.id, body } : k === 'region' && region ? { id: r.id, region } : k === 'cmd' && cmd ? { id: r.id, cmd } : null
}

/** Compara un cuerpo con la Tierra, o con Marte si es la propia Tierra. */
function compareWith(id: string): void {
  useApp.setState({ compareIds: [id, id === 'earth' ? 'mars' : 'earth'] })
  changeScale('compare')
}

export function SearchBox() {
  const { t, l, lang } = useT()
  const open = useApp((s) => s.searchOpen), set = useApp((s) => s.set), recent = useApp((s) => s.recent), favorites = useApp((s) => s.favorites)
  const [atlas, setAtlas] = useState<Atlas | null>(null)
  const [features, setFeatures] = useState<Features | null>(featuresNow)
  const [exo, setExo] = useState<Exo | null>(exoNow)
  const compact = useCompact()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  useOutside(box, open, () => set({ searchOpen: false }))
  const { verb, rest } = useMemo(() => command(q), [q])

  const groups = useMemo((): Group[] => {
    if (!q.trim()) {
      const old = recent.map(fromRecent).filter((h) => h !== null)
      return [...(old.length ? [{ title: T.recent, hits: old }] : []), { title: T.suggested, hits: SUGGESTED.map((id) => ({ id: `body:${id}`, body: getBody(id) })) }]
    }
    const bodies = find(rest, verb === 'compare' ? BODY_ENTRIES.filter((e) => comparable(e.item)) : BODY_ENTRIES, 14)
    const out: (Group & { best: number })[] = KINDS.flatMap(([title, kinds]) => {
      const of = bodies.filter((r) => kinds.includes(r.item.kind))
      return of.length ? [{ title, best: of[0]!.rank, hits: of.map((r): Hit => ({ id: `body:${r.item.id}`, body: r.item })) }] : []
    })
    if (verb === 'travel') {
      const far = find(rest, DEEP_ENTRIES, 6)
      if (far.length) out.push({ title: T.deep, best: far[0]!.rank + 0.15, hits: far.map((r) => ({ id: `deep:${r.item.id}`, deep: r.item })) })
    }
    if (!verb) {
      const regions = find(q, REGION_ENTRIES, 5), cmds = find(q, COMMAND_ENTRIES, 8), at = parseCoords(q), worlds = searchWorlds(q, features, 10)
      if (regions.length) out.push({ title: T.regions, best: regions[0]!.rank + 0.1, hits: regions.map((r) => ({ id: `region:${r.item.id}`, region: r.item })) })
      const far = find(q, DEEP_ENTRIES, 8)
      if (far.length) out.push({ title: T.deep, best: far[0]!.rank + 0.15, hits: far.map((r) => ({ id: `deep:${r.item.id}`, deep: r.item })) })
      const worldsFar = exo && q.trim().length > 2 ? filterExo(exo, { ...NO_FILTER, text: q }).slice(0, 7) : []
      if (worldsFar.length) out.push({ title: T.exo, best: 1.4, hits: worldsFar.map((p) => ({ id: `deep:${p.id}`, deep: deepPlace(p.id)! })) })
      const spots: Place[] = at ? [{ id: 'point', kind: 'point', name: [coords(at.lat, at.lon, 'es'), coords(at.lat, at.lon, 'en')], ...at, span: 30, pop: 0 }] : [...worlds.filter((p) => p.kind === 'site').slice(0, 5), ...(atlas ? searchPlaces(atlas, q) : []), ...worlds.filter((p) => p.kind === 'feature').slice(0, 5)]
      if (spots.length) out.push({ title: T.places, best: at ? 0 : 2.4, hits: spots.map((place) => ({ id: `place:${place.id}`, place })) })
      for (const [title, g] of [[T.tools, 'tools'], [T.settings, 'settings']] as const) {
        const of = cmds.filter((r) => r.item.group === g)
        if (of.length) out.push({ title, best: of[0]!.rank + 0.2, hits: of.map((r) => ({ id: `cmd:${r.item.id}`, cmd: r.item })) })
      }
    }
    // Si algo coincide tal cual, lo que solo se parece estorba.
    const exact = out.filter((g) => g.best < 5)
    const shown = exact.length ? exact : out.map((g) => ({ ...g, title: T.close }))
    shown.sort((a, b) => a.best - b.best)
    return exact.length ? shown : shown.length ? [{ title: T.close, hits: shown.flatMap((g) => g.hits).slice(0, 6) }] : []
  }, [q, rest, verb, recent, atlas, features, exo])
  const flat = useMemo(() => groups.flatMap((g) => g.hits), [groups])

  // Los lugares pesan unos 800 KB: solo se descargan si se va a buscar.
  useEffect(() => { if (open && !features) loadFeatures().then(setFeatures).catch(() => undefined) }, [open, features])
  useEffect(() => { if (open && !exo) loadExo().then(setExo).catch(() => undefined) }, [open, exo])
  useEffect(() => { if (open && !atlas) loadAtlas().then(setAtlas).catch(() => useApp.getState().notify(tr('geoError'))) }, [open, atlas])
  useEffect(() => { if (open) input.current?.focus(); else { setQ(''); input.current?.blur() } }, [open])
  useEffect(() => setI(0), [q])
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }) }, [i])

  const go = (h: Hit | undefined, how: 'open' | 'travel' | 'compare' = verb ?? 'open'): void => {
    if (!h) return
    const keep: Recent = 'place' in h ? { id: h.id, place: h.place } : { id: h.id }
    set({ searchOpen: false, recent: [keep, ...recent.filter((r) => r.id !== h.id)].slice(0, 6) })
    if ('body' in h) { if (how === 'travel') travelTo(h.body.id); else if (how === 'compare' && comparable(h.body)) compareWith(h.body.id); else selectBody(h.body.id) }
    else if ('region' in h) visitRegion(h.region.id)
    else if ('deep' in h) { if (how === 'travel') travelTo(h.deep.id); else visitDeep(h.deep.id) }
    else if ('place' in h) goToPlace(h.place)
    else h.cmd.run()
  }
  const about = (p: Place): string => (p.body ? [l(getBody(p.body).name), p.feature ? l(p.feature) : p.region ? l(p.region) : null].filter(Boolean).join(' · ') : p.kind === 'point' ? t('pointKind') : p.kind === 'country' ? t('countryKind') : [p.region && l(p.region) !== l(p.name) ? l(p.region) : null, p.country ? l(p.country) : null].filter(Boolean).join(', '))
  /** Distancia a la Tierra en la fecha de la simulación. */
  const far = (b: Body): string | null => {
    if (b.id === 'earth' || !world.get(b.id).exists) return null
    const d = world.distanceKm('earth', b.id)
    return d > 1e7 ? au(d / 149597870.7, lang) : km(d, lang)
  }

  let k = -1
  return (
    <div ref={box} data-tour="search" className="pointer-events-auto relative w-full min-w-0 min-[900px]:max-w-md">
      <div className={`glass flex h-11 items-center gap-2.5 rounded-xl px-3.5 transition-colors ${open ? 'border-cyan/45' : ''}`}>
        <Search size={16} className="shrink-0 text-mist" />
        <input ref={input} value={q} onFocus={() => set({ searchOpen: true })} onChange={(e) => setQ(e.target.value)} placeholder={t(compact ? 'searchShort' : 'search')} aria-label={t('searchShort')} role="combobox" aria-expanded={open} aria-controls="results" aria-activedescendant={open && flat[i] ? `r-${flat[i].id}` : undefined} autoComplete="off" spellCheck={false}
          className="w-full min-w-0 bg-transparent outline-none placeholder:text-mist"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => (x + 1) % Math.max(1, flat.length)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => (x + flat.length - 1) % Math.max(1, flat.length)) }
            else if (e.key === 'Enter') { e.preventDefault(); go(flat[i], e.ctrlKey || e.metaKey ? 'travel' : undefined) }
            else if (e.key === 'Escape') { e.stopPropagation(); set({ searchOpen: false }) }
          }} />
        {q ? <button type="button" className="icon-btn -mr-2.5" aria-label={l(T.clear)} onClick={() => { setQ(''); input.current?.focus() }}><X size={15} /></button> : <kbd className="hidden shrink-0 rounded-md border border-white/15 px-1.5 py-0.5 font-sans text-xs text-mist md:block">Ctrl K</kbd>}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="glass absolute top-13 left-0 z-50 flex max-h-[min(56dvh,520px)] w-full flex-col overflow-hidden rounded-xl max-sm:w-[calc(100vw-24px)]" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
            <div ref={list} id="results" role="listbox" aria-label={t('searchShort')} className="min-h-0 overflow-y-auto p-1.5">
              {groups.map((g) => (
                <div key={g.title[0]} role="group" aria-label={l(g.title)}>
                  <div className="flex items-center justify-between px-2.5 pt-2 pb-1 text-xs text-mist">
                    <span className="flex items-center gap-1.5">{g.title === T.recent && <History size={12} aria-hidden />}{l(g.title)}</span>
                    {g.title === T.recent && <button type="button" className="hover:text-snow" onClick={() => set({ recent: [] })}>{l(T.clear)}</button>}
                  </div>
                  {g.hits.map((h) => {
                    k++
                    const at = k, on = at === i
                    return (
                      <div key={h.id} id={`r-${h.id}`} role="option" aria-selected={on} onPointerMove={() => setI(at)} onClick={() => go(h)} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1 ${on ? 'bg-white/9' : ''}`}>
                        <HitIcon hit={h} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{verb === 'travel' && ('body' in h || 'deep' in h) ? `${l(T.travel)}: ` : ''}{l('body' in h ? h.body.name : 'region' in h ? h.region.name : 'deep' in h ? h.deep.name : 'place' in h ? h.place.name : h.cmd.name)}</span>
                          <span className="block truncate text-xs text-mist">{'body' in h ? l(h.body.subtitle) : 'region' in h ? t('rgKind') : 'deep' in h ? `${l(KIND[h.deep.kind])} · ${h.deep.here ? l(h.deep.here) : farDistance(Math.hypot(...h.deep.pos), lang)}` : 'place' in h ? about(h.place) : h.cmd.on ? l(h.cmd.on() ? T.on : T.off) : null}</span>
                        </span>
                        {'body' in h && on && !compact ? (
                          <span className="flex shrink-0">
                            <Quick label={l(T.travel)} onClick={() => go(h, 'travel')}><Rocket size={15} /></Quick>
                            {comparable(h.body) && <Quick label={l(T.compare)} onClick={() => go(h, 'compare')}><Scale size={15} /></Quick>}
                            <Quick label={l(favorites.includes(h.body.id) ? T.unfav : T.fav)} onClick={() => useApp.getState().toggleFavorite(h.body.id)}><Star size={15} fill={favorites.includes(h.body.id) ? 'currentColor' : 'none'} /></Quick>
                          </span>
                        ) : 'body' in h && far(h.body) && <span className="tnum shrink-0 text-xs text-mist">{far(h.body)}</span>}
                      </div>
                    )
                  })}
                </div>
              ))}
              {!flat.length && <p className="px-3 py-4 text-center text-mist">{t('noResults')}</p>}
            </div>
            <p className="border-t border-white/8 px-3.5 py-2 text-xs text-mist max-[899px]:hidden">{l(T.keys)}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Acción rápida de un resultado. No entra en el orden del tabulador: el teclado usa Ctrl Intro. */
const Quick = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => <button type="button" tabIndex={-1} className="icon-btn !h-8 !w-8" title={label} aria-label={label} onClick={(e) => { e.stopPropagation(); onClick() }}>{children}</button>

function HitIcon({ hit }: { hit: Hit }) {
  if ('body' in hit) return <BodyIcon id={hit.body.id} size={28} />
  const I = 'region' in hit ? Waves : 'deep' in hit ? (hit.deep.kind === 'star' ? Sparkle : hit.deep.kind === 'nebula' ? Cloud : Orbit) : 'cmd' in hit ? hit.cmd.icon : PLACE_ICON[hit.place.site?.kind === 'region' ? 'feature' : hit.place.kind]
  return <span className="grid h-7 w-7 shrink-0 place-items-center text-cyan" style={'region' in hit ? { color: hit.region.color } : undefined}><I size={17} strokeWidth={1.6} /></span>
}
