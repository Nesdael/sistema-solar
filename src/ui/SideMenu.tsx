import { AnimatePresence, motion } from 'framer-motion'
import { FlaskConical, Globe, Home, Menu, Moon, Navigation, Orbit, Rocket, Route, Scale, Sparkles, Star, Tag, Waves, X, type LucideIcon } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { sfx } from '@/audio/audio'
import { BODIES, byKind, childrenOf, getBody, WORLD_KINDS } from '@/data'
import { changeScale, enterFree, goOverview, leaveCompare, selectBody, startTour } from '@/engine/actions'
import { useT, type Key } from '@/i18n'
import { useApp, type Drawer } from '@/store/useApp'
import { BodyIcon, IconButton } from './common'
import { EarthPanel } from './EarthPanel'
import { LabelPanel } from './LabelPanel'
import { LabPanel } from './Lab'
import { RegionPanel } from './RegionPanel'
import { MissionPanel } from './MissionPanel'
import { OrbitPanel } from './OrbitPanel'
import { WorldPanel } from './WorldPanel'

const DRAWERS: [Exclude<Drawer, null>, Key, LucideIcon][] = [['planets', 'planets', Globe], ['moons', 'moons', Moon], ['asteroids', 'asteroids', Sparkles], ['regions', 'regions', Waves], ['missions', 'missions', Rocket]]

/** Cajones con texto, más anchos que las listas. */
export const WIDE: Drawer[] = ['lab', 'orbits', 'labels', 'earth', 'world', 'regions', 'missions']

export function SideMenu() {
  const { t } = useT()
  const { drawer, menuOpen, scale, set } = useApp(useShallow((s) => ({ drawer: s.drawer, menuOpen: s.menuOpen, scale: s.scale, set: s.set })))
  const toggle = (d: Exclude<Drawer, null>): void => { sfx('open'); set({ drawer: drawer === d ? null : d }) }
  const item = (d: Exclude<Drawer, null>, k: Key, I: LucideIcon) => <IconButton key={d} icon={I} label={t(k)} side="right" on={drawer === d} onClick={() => toggle(d)} />
  return (
    <div className="pointer-events-auto flex items-start gap-3">
      <nav className="side-nav glass flex flex-col rounded-xl p-0.5 max-[899px]:max-h-[calc(100dvh-330px)] short:max-h-[calc(100dvh-215px)] max-[899px]:overflow-y-auto max-[899px]:[scrollbar-width:none]" aria-label={t('menu')}>
        <IconButton icon={menuOpen ? X : Menu} label={menuOpen ? t('close') : t('menu')} side="right" expanded={menuOpen} onClick={() => set({ menuOpen: !menuOpen, ...(menuOpen ? { drawer: null } : {}) })} />
        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }} exit={{ height: 0, opacity: 0, overflow: 'hidden' }} style={{ overflow: 'hidden' }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}>
              <IconButton icon={Home} label={t('overview')} side="right" onClick={() => { set({ drawer: null }); goOverview() }} />
              {DRAWERS.map(([d, k, I]) => item(d, k, I))}
              <IconButton icon={Scale} label={t('compare')} side="right" on={scale === 'compare'} onClick={() => (scale === 'compare' ? leaveCompare() : changeScale('compare'))} />
              <IconButton icon={Route} label={t('tour')} side="right" onClick={startTour} />
              <IconButton icon={Navigation} label={t('free')} side="right" onClick={enterFree} />
              {item('orbits', 'orbitView', Orbit)}
              {item('labels', 'labels', Tag)}
              {item('lab', 'lab', FlaskConical)}
              {item('favorites', 'favorites', Star)}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
      <AnimatePresence mode="wait">
        {drawer && (
          <motion.aside key={drawer} className={`glass flex flex-col rounded-2xl ${WIDE.includes(drawer) && drawer !== 'lab' ? 'max-h-[max(62dvh,min(100dvh-265px,620px))] max-[899px]:max-h-[calc(100dvh-325px)] short:max-h-[calc(100dvh-180px)]' : 'max-h-[min(62dvh,560px)] max-[899px]:max-h-[min(62dvh,560px,calc(100dvh-325px))] short:max-h-[calc(100dvh-180px)]'} ${WIDE.includes(drawer) ? 'w-[min(330px,calc(100vw-84px))]' : 'w-[min(270px,calc(100vw-84px))]'}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.2 }}>
            <DrawerBody drawer={drawer} />
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  )
}

function DrawerBody({ drawer }: { drawer: Exclude<Drawer, null> }) {
  const { t, l } = useT()
  const favorites = useApp((s) => s.favorites)
  if (drawer === 'lab') return <LabPanel />
  if (drawer === 'orbits') return <OrbitPanel />
  if (drawer === 'labels') return <LabelPanel />
  if (drawer === 'earth') return <EarthPanel />
  if (drawer === 'regions') return <RegionPanel />
  if (drawer === 'world') return <WorldPanel />
  const groups: [string | null, string[]][] =
    drawer === 'planets' ? [[null, byKind('star', 'planet', 'dwarf', 'tno').map((b) => b.id)]]
    : drawer === 'moons' ? BODIES.map((p): [string, string[]] => [l(p.name), childrenOf(p.id).filter((m) => m.kind === 'moon').map((m) => m.id)]).filter(([, ids]) => ids.length > 0)
    : drawer === 'asteroids' ? ([['cAsteroids', 'asteroid'], ['cComets', 'comet'], ['cInterstellar', 'interstellar']] as const).map(([k, kind]): [string, string[]] => [t(k), byKind(kind).map((b) => b.id)])
    : drawer === 'missions' ? []
    : [[null, favorites]]
  const title: Key = drawer === 'favorites' ? 'favorites' : DRAWERS.find((d) => d[0] === drawer)![1]
  return (
    <>
      <h2 className="px-4 pt-4 pb-2 font-display text-base font-medium">{t(title)}</h2>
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

function Row({ id }: { id: string }) {
  const { l } = useT()
  const on = useApp((s) => s.selected === id)
  const b = getBody(id)
  return (
    <button type="button" onClick={() => selectBody(id)} className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 ${on ? 'bg-electric/20' : ''}`}>
      <BodyIcon id={id} size={26} />
      <span className="min-w-0"><span className="block truncate">{l(b.name)}</span><span className="block truncate text-xs text-mist">{l(b.subtitle)}</span></span>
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
