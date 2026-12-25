import { AnimatePresence, motion } from 'framer-motion'
import { Bot, ChevronLeft, ChevronRight, Home, Menu, X } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { sfx } from '@/audio/audio'
import { BODIES, byKind, childrenOf, findBody, getBody, WORLD_KINDS } from '@/data'
import { goOverview, selectBody } from '@/engine/actions'
import { useT, type Key } from '@/i18n'
import { useApp, type Drawer, type Lang } from '@/store/useApp'
import { BodyIcon, IconButton } from './common'
import { EarthPanel } from './EarthPanel'
import { LabelPanel } from './LabelPanel'
import { LabPanel } from './Lab'
import { RegionPanel } from './RegionPanel'
import { ScalePanel } from './Scales'
import { CosmologyPanel } from './Cosmology'
import { HolePanel } from './BlackHoles'
import { EventPanel } from './CosmicEvents'
import { TripPanel } from './Trips'
import { StructurePanel } from './StarClusters'
import { GalaxyPanel } from './Galaxies'
import { NebulaPanel } from './Nebulae'
import { ExoPanel, StarPanel } from './Stars'
import { MissionPanel } from './MissionPanel'
import { CamerasPanel, CinePanel, PhotosPanel } from './Cinema'
import { CATEGORIES, categoryOf, parentOf } from './menu'
import { OrbitPanel } from './OrbitPanel'
import { WorldPanel } from './WorldPanel'

/** Cajones con texto, más anchos que las listas. */
const AlmanacPanel = lazy(() => import('./Almanac'))
const OrionPanel = lazy(() => import('./Orion').then((m) => ({ default: m.OrionPanel })))
export const WIDE: Drawer[] = ['orion', 'almanac', 'lab', 'orbits', 'labels', 'earth', 'world', 'regions', 'scales', 'stars', 'exo', 'nebulae', 'galaxies', 'structures', 'cosmology', 'trips', 'holes', 'events', 'missions', 'cine', 'cameras', 'photos']
/** Títulos de los cajones que son una lista. */
const TITLES: Partial<Record<Exclude<Drawer, null>, Key>> = { planets: 'planets', moons: 'moons', asteroids: 'asteroids', missions: 'missions', favorites: 'favorites' }

export function SideMenu() {
  const { t, l } = useT()
  const { drawer, menuOpen, set } = useApp(useShallow((s) => ({ drawer: s.drawer, menuOpen: s.menuOpen, set: s.set })))
  const from = categoryOf(drawer) ? undefined : parentOf(drawer)
  return (
    <div className="pointer-events-auto flex items-start gap-3">
      <nav data-tour="menu" className="side-nav glass flex flex-col rounded-xl p-0.5 max-[899px]:max-h-[calc(100dvh-330px)] short:max-h-[calc(100dvh-215px)] max-[899px]:overflow-y-auto max-[899px]:[scrollbar-width:none]" aria-label={t('menu')}>
        <IconButton icon={menuOpen ? X : Menu} label={menuOpen ? t('close') : t('menu')} side="right" expanded={menuOpen} onClick={() => set({ menuOpen: !menuOpen, ...(menuOpen ? { drawer: null } : {}) })} />
        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }} exit={{ height: 0, opacity: 0, overflow: 'hidden' }} style={{ overflow: 'hidden' }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}>
              <IconButton icon={Home} label={t('overview')} side="right" onClick={() => { set({ drawer: null }); goOverview() }} />
              {CATEGORIES.map((c) => {
                const on = drawer === c.id || from?.id === c.id
                return <IconButton key={c.id} icon={c.icon} label={l(c.name)} side="right" on={on} onClick={() => { sfx('open'); set({ drawer: on ? null : c.id }) }} />
              })}
              <IconButton icon={Bot} label={l(['Preguntar a ORION', 'Ask ORION'])} side="right" on={drawer === 'orion'} onClick={() => { sfx('open'); set({ drawer: drawer === 'orion' ? null : 'orion' }) }} />
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
      <AnimatePresence mode="wait">
        {drawer && (
          <motion.aside key={drawer} aria-label={drawer === 'orion' ? 'ORION' : categoryOf(drawer) ? l(categoryOf(drawer)!.name) : undefined} className={`glass flex flex-col rounded-2xl ${WIDE.includes(drawer) && drawer !== 'lab' ? 'max-h-[min(100dvh-84px-11.4rem,620px)] max-[899px]:max-h-[calc(100dvh-325px)] short:max-h-[calc(100dvh-180px)]' : 'max-h-[min(66dvh,560px,100dvh-84px-11.4rem)] max-[899px]:max-h-[min(62dvh,560px,calc(100dvh-325px))] short:max-h-[calc(100dvh-180px)]'} ${WIDE.includes(drawer) ? 'w-[min(20.6rem,calc(100vw-84px))]' : 'w-[min(17.5rem,calc(100vw-84px))]'}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.16 }}>
            {from && <button type="button" className="flex shrink-0 items-center gap-1.5 self-start px-3.5 pt-3 text-xs text-mist transition-colors hover:text-snow" onClick={() => { sfx('back'); set({ drawer: from.id }) }}><ChevronLeft size={14} />{l(from.name)}</button>}
            <DrawerBody drawer={drawer} />
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Contenido de una categoría del menú. */
function CategoryList({ category: c }: { category: (typeof CATEGORIES)[number] }) {
  const { l } = useT()
  const state = useApp()
  return (
    <>
      <h2 className="px-4 pt-4 pb-2 font-display text-base font-medium">{l(c.name)}</h2>
      <div className="overflow-y-auto px-2 pb-2">
        {c.items.map((it) => (
          <button key={it.name[0]} type="button" aria-pressed={it.on?.(state)} onClick={() => {
            sfx('open')
            if (it.open) state.set({ drawer: it.open })
            else { if (innerWidth < 900) state.set({ drawer: null, menuOpen: false }); it.run?.() }
          }} className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/8 aria-pressed:bg-electric/20">
            <it.icon size={18} strokeWidth={1.6} className="shrink-0 text-cyan" />
            <span className="min-w-0 flex-1"><span className="block">{l(it.name)}</span>{it.note && <span className="block text-xs text-mist">{l(it.note)}</span>}</span>
            {it.open && <ChevronRight size={15} className="shrink-0 text-mist" />}
          </button>
        ))}
      </div>
    </>
  )
}

const AGO: [number, Intl.RelativeTimeFormatUnit][] = [[86400e3, 'day'], [3600e3, 'hour'], [60e3, 'minute']]
function ago(at: number, lang: Lang): string {
  const f = new Intl.RelativeTimeFormat(lang, { numeric: 'auto', style: 'short' }), d = Date.now() - at
  const u = AGO.find(([ms]) => d >= ms)
  return u ? f.format(-Math.floor(d / u[0]), u[1]) : f.format(0, 'second')
}
function HistoryList() {
  const { l, lang } = useT()
  const visited = useApp((s) => s.visited), set = useApp((s) => s.set)
  const rows = visited.filter((v) => findBody(v.id))
  return (
    <>
      <div className="flex items-baseline justify-between px-4 pt-3 pb-2"><h2 className="font-display text-base font-medium">{l(['Historial', 'History'])}</h2>{rows.length > 0 && <button type="button" className="text-xs text-mist hover:text-snow" onClick={() => set({ visited: [] })}>{l(['Borrar', 'Clear'])}</button>}</div>
      <div className="overflow-y-auto px-2 pb-2">
        {rows.map((v) => <Row key={v.id} id={v.id} note={ago(v.at, lang)} />)}
        {!rows.length && <p className="px-2 pb-3 text-mist">{l(['Aquí aparecerán los mundos que visites. Solo se guarda en este dispositivo.', 'The worlds you visit will appear here. It is only stored on this device.'])}</p>}
      </div>
    </>
  )
}

function DrawerBody({ drawer }: { drawer: Exclude<Drawer, null> }) {
  const { t, l } = useT()
  const favorites = useApp((s) => s.favorites)
  const category = categoryOf(drawer)
  if (category) return <CategoryList category={category} />
  if (drawer === 'history') return <HistoryList />
  if (drawer === 'cine') return <CinePanel />
  if (drawer === 'cameras') return <CamerasPanel />
  if (drawer === 'photos') return <PhotosPanel />
  if (drawer === 'lab') return <LabPanel />
  if (drawer === 'orbits') return <OrbitPanel />
  if (drawer === 'labels') return <LabelPanel />
  if (drawer === 'earth') return <EarthPanel />
  if (drawer === 'regions') return <RegionPanel />
  if (drawer === 'scales') return <ScalePanel />
  if (drawer === 'stars') return <StarPanel />
  if (drawer === 'exo') return <ExoPanel />
  if (drawer === 'structures') return <StructurePanel />
  if (drawer === 'almanac') return <Suspense fallback={null}><AlmanacPanel /></Suspense>
  if (drawer === 'orion') return <Suspense fallback={null}><OrionPanel /></Suspense>
  if (drawer === 'events') return <EventPanel />
  if (drawer === 'holes') return <HolePanel />
  if (drawer === 'trips') return <TripPanel />
  if (drawer === 'cosmology') return <CosmologyPanel />
  if (drawer === 'galaxies') return <GalaxyPanel />
  if (drawer === 'nebulae') return <NebulaPanel />
  if (drawer === 'world') return <WorldPanel />
  const groups: [string | null, string[]][] =
    drawer === 'planets' ? [[null, byKind('star', 'planet', 'dwarf', 'tno').map((b) => b.id)]]
    : drawer === 'moons' ? BODIES.map((p): [string, string[]] => [l(p.name), childrenOf(p.id).filter((m) => m.kind === 'moon').map((m) => m.id)]).filter(([, ids]) => ids.length > 0)
    : drawer === 'asteroids' ? ([['cAsteroids', 'asteroid'], ['cComets', 'comet'], ['cInterstellar', 'interstellar']] as const).map(([k, kind]): [string, string[]] => [t(k), byKind(kind).map((b) => b.id)])
    : drawer === 'missions' ? []
    : [[null, favorites]]
  const title = TITLES[drawer]
  return (
    <>
      <h2 className="px-4 pt-4 pb-2 font-display text-base font-medium">{title && t(title)}</h2>
      <div className="overflow-y-auto px-2 pb-2">
        {drawer === 'missions' && <MissionPanel />}
        {groups.map(([g, ids]) => (
          <div key={g ?? 'all'}>
            {g && <h3 className="px-2 pt-2.5 pb-1 text-xs text-mist">{g}</h3>}
            {ids.map((id) => <Row key={id} id={id} />)}
          </div>
        ))}
        {drawer === 'favorites' && !favorites.length && <p className="px-2 pb-3 text-mist">{t('noFavorites')}</p>}
        {drawer === 'missions' && <MissionList />}
      </div>
    </>
  )
}

function Row({ id, note }: { id: string; note?: string }) {
  const { l } = useT()
  const on = useApp((s) => s.selected === id)
  const b = getBody(id)
  return (
    <button type="button" onClick={() => selectBody(id)} className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 ${on ? 'bg-electric/20' : ''}`}>
      <BodyIcon id={id} size={26} />
      <span className="min-w-0"><span className="block truncate">{l(b.name)}</span><span className="block truncate text-xs text-mist">{note ?? l(b.subtitle)}</span></span>
    </button>
  )
}

/** Misiones agrupadas por destino, con enlace al cuerpo visitado. */
function MissionList() {
  const { l, t } = useT()
  return (
    <>
      <h3 className="px-2 pt-3 pb-1 text-xs text-mist">{t('timeline')}</h3>
      {byKind(...WORLD_KINDS).filter((b) => b.missions?.length).flatMap((b) => b.missions!.map((m) => ({ b, m }))).sort((x, y) => +x.m.year - +y.m.year).map(({ b, m }) => (
        <button key={b.id + String(m.name)} type="button" onClick={() => selectBody(b.id)} className="flex w-full gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-white/8">
          <span className="tnum w-9 shrink-0 pt-px text-xs text-cyan">{m.year}</span>
          <span><span className="block">{typeof m.name === 'string' ? m.name : l(m.name)}</span><span className="block text-xs text-mist">{l(b.name)}</span></span>
        </button>
      ))}
    </>
  )
}
