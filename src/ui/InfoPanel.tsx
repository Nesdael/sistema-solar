import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { ArrowLeft, Bot, ChevronDown, ChevronLeft, ChevronRight, Cloud, CloudOff, Footprints, Layers, MapPin, Rocket, Scale, ScanLine, Star, Sunrise, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { apsides } from '@/astronomy/apsides'
import { COMET_MODELS } from '@/astronomy/comets'
import { AU_KM } from '@/astronomy/constants'
import { semiMajorAxisAu } from '@/astronomy/ephemeris'
import { probeSpeed } from '@/astronomy/probes'
import { visViva } from '@/astronomy/kepler'
import { dateFromJd } from '@/astronomy/time'
import { sfx } from '@/audio/audio'
import { missionOf } from '@/data/missions'
import { childrenOf, getBody, isWorld, meanSpeed, physical, type BodyData } from '@/data'
import { changeScale, enterSky, goOverview, release, selectBody, toggleXray, travelTo } from '@/engine/actions'
import { RELIEF } from '@/engine/relief'
import { canVisit, landable, WALK_GAS } from '@/engine/surfaces'
import { world } from '@/engine/world'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { CometNow } from './CometNow'
import { arrowNav, Bar, BodyIcon, Counter, useCompact, useShort, useOutside } from './common'
import { EncounterButton } from './EncounterCard'
import { MissionButton, MissionFacts } from './MissionCard'
import { RegionButton } from './RegionCard'
import { EvidenceNote } from './Evidence'
import { approxDate, au, duration, km, num, sci } from './format'
import { MoonPhase } from './MoonPhase'
import { apsisNames, inclinationOf } from './OrbitMarks'
import { SKY_PLACE, WorldActions } from './WorldPanel'
import { XrayPanel } from './XrayPanel'

type Tab = 'tabGeneral' | 'tabPhysical' | 'tabOrbit' | 'tabExplore' | 'tabFacts'
const TABS: Tab[] = ['tabGeneral', 'tabPhysical', 'tabOrbit', 'tabExplore', 'tabFacts']

export function InfoPanel() {
  const { t, l } = useT()
  const selected = useApp((s) => s.selected)
  const open = useApp((s) => s.panelOpen)
  const xray = useApp((s) => s.xray)
  const set = useApp((s) => s.set)
  const narrow = useCompact(), short = useShort(), compact = narrow && !short
  const placed = useApp((s) => s.place !== null || s.event !== null || s.region !== null || s.mission !== null)
  const drawer = useApp((s) => s.drawer)
  const mission = useApp((s) => s.mission !== null)
  const [tall, setTall] = useState(false)
  const drag = useDragControls()
  useEffect(() => setTall(false), [selected])
  const show = selected !== null && open
  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.aside
            key={compact ? 'sheet' : short ? 'edge' : 'side'}
            aria-label={l(getBody(selected).name)}
            className={compact
              ? 'glass pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-3xl pb-[env(safe-area-inset-bottom)]'
              : short ? 'glass pointer-events-auto fixed inset-y-0 right-0 z-30 flex w-[42vw] flex-col rounded-l-2xl pt-3 pr-[env(safe-area-inset-right)]'
              : 'glass pointer-events-auto fixed top-20 right-4 bottom-46 z-20 flex w-[clamp(320px,25vw,430px)] flex-col rounded-2xl'}
            initial={compact ? { y: '100%' } : { x: 40, opacity: 0 }}
            animate={compact ? { y: 0, height: tall ? '84dvh' : '46dvh' } : { x: 0, opacity: 1 }}
            exit={compact ? { y: '100%' } : { x: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 32 }}
            {...(compact ? { drag: 'y' as const, dragControls: drag, dragListener: false, dragConstraints: { top: 0, bottom: 0 }, dragElastic: 0.35, onDragEnd: (_: unknown, i: { offset: { y: number }; velocity: { y: number } }) => {
              const d = i.offset.y + i.velocity.y * 0.15
              if (d < -50) setTall(true)
              else if (d > 60) { if (tall) setTall(false); else set({ panelOpen: false }) }
            } } : {})}
          >
            {compact && <button type="button" className="mx-auto w-full touch-none py-3" aria-label={tall ? t('hidePanel') : t('showPanel')} onPointerDown={(e) => drag.start(e)} onClick={() => setTall(!tall)}><span className="mx-auto block h-1 w-10 rounded-full bg-white/30" /></button>}
            {xray ? <XrayPanel /> : <Content key={selected} b={getBody(selected)} />}
          </motion.aside>
        )}
      </AnimatePresence>
      {/* En móvil, la ficha del lugar ocupa ese hueco. */}
      {selected && !open && !mission && !(narrow && (placed || drawer)) && (
        <motion.div className="glass pointer-events-auto fixed top-20 right-4 z-20 flex items-center rounded-xl pr-1 max-[899px]:top-auto max-[899px]:right-3 max-[899px]:bottom-42" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <button type="button" className="flex items-center gap-2.5 rounded-xl py-2 pr-1.5 pl-3" onClick={() => { sfx('open'); set({ panelOpen: true }) }} aria-label={t('showPanel')}>
          <ChevronLeft size={16} className="text-mist" /><BodyIcon id={selected} size={24} /><PanelName id={selected} /></button>
          <button type="button" className="icon-btn" title={l(['Soltar (Esc)', 'Let go (Esc)'])} aria-label={l(['Soltar', 'Let go'])} onClick={release}><X size={16} /></button>
        </motion.div>
      )}
    </>
  )
}
function PanelName({ id }: { id: string }) {
  const { l } = useT()
  return <span className="font-display">{l(getBody(id).name)}</span>
}

function Content({ b }: { b: BodyData }) {
  const { t, l } = useT()
  const [tab, setTab] = useState<Tab>('tabGeneral')
  const { favorites, compareIds, venusRadar, titanClear, scale, drawer, set, toggleFavorite, toggleCompare } = useApp(useShallow((s) => ({ favorites: s.favorites, compareIds: s.compareIds, venusRadar: s.venusRadar, titanClear: s.titanClear, scale: s.scale, drawer: s.drawer, set: s.set, toggleFavorite: s.toggleFavorite, toggleCompare: s.toggleCompare })))
  const fav = favorites.includes(b.id)
  const comparable = isWorld(b)
  return (
    <>
      <header className="px-5 pt-3 pb-3 max-[899px]:pt-0">
        <div className="flex items-center">
        <div className="min-w-0 flex-1"><Crumbs b={b} /></div>
        <button type="button" className="icon-btn" aria-pressed={fav} aria-label={t('favorite')} onClick={() => { sfx('click'); toggleFavorite(b.id) }}><Star size={18} fill={fav ? 'currentColor' : 'none'} /></button>
        <button type="button" className="icon-btn max-[899px]:hidden" aria-label={t('hidePanel')} onClick={() => set({ panelOpen: false })}><ChevronRight size={18} /></button>
        <button type="button" className="icon-btn -mr-1.5" title={l(['Soltar y cerrar (Esc)', 'Let go and close (Esc)'])} aria-label={l(['Soltar y cerrar', 'Let go and close'])} onClick={release}><X size={18} /></button>
        </div>
        <h2 className="font-display text-[1.75rem] leading-tight font-medium break-words">{l(b.name)}</h2>
        <p className="mt-0.5 text-mist">{l(b.subtitle)}</p>
      </header>
      {scale !== 'compare' && (
        <div className="flex flex-wrap gap-1.5 px-5 pb-3">
          <TravelMenu id={b.id} />
          {b.layers && <button type="button" className="chip" onClick={() => toggleXray(b.id)}><ScanLine size={15} />{t('xray')}</button>}
          {comparable && <button type="button" className="chip" onClick={() => { if (!compareIds.includes(b.id)) toggleCompare(b.id); changeScale('compare') }}><Scale size={15} />{t('addCompare')}</button>}
          {b.id === 'earth' && <button type="button" className="chip" aria-pressed={drawer === 'earth'} onClick={() => { sfx('open'); set({ drawer: drawer === 'earth' ? null : 'earth', menuOpen: true }) }}><Layers size={15} />{t('layers')}</button>}
          {b.id !== 'earth' && canVisit(b.id) && <button type="button" className="chip" aria-pressed={drawer === 'world'} onClick={() => { sfx('open'); set({ drawer: drawer === 'world' ? null : 'world', menuOpen: true }) }}><MapPin size={15} />{t('places')}</button>}
          {b.id === 'venus' && <button type="button" className="chip" aria-pressed={venusRadar} onClick={() => { sfx('click'); set({ venusRadar: !venusRadar }) }}>{venusRadar ? <CloudOff size={15} /> : <Cloud size={15} />}{t('noAir')}</button>}
          {b.id === 'titan' && <button type="button" className="chip" aria-pressed={titanClear} onClick={() => { sfx('click'); set({ titanClear: !titanClear }) }}>{titanClear ? <CloudOff size={15} /> : <Cloud size={15} />}{t('titanAir')}</button>}
          {landable(b.id) && <button type="button" className="chip" onClick={() => set({ walk: b.id })}><Footprints size={15} />{l(WALK_GAS.includes(b.id) ? ['Entrar en sus nubes', 'Dive into its clouds'] : ['Pisar la superficie', 'Walk on the surface'])}</button>}
          <button type="button" className="chip" aria-pressed={drawer === 'orion'} onClick={() => { sfx('open'); set({ drawer: drawer === 'orion' ? null : 'orion', menuOpen: true }) }}><Bot size={15} />{l(['Preguntar', 'Ask'])}</button>
          <WorldActions id={b.id} />
          <MissionButton id={b.id} /><EncounterButton id={b.id} /><RegionButton id={b.id} />
          {b.id === 'mars' && <button type="button" className="chip" onClick={() => enterSky(SKY_PLACE)}><Sunrise size={15} />{t('marsSky')}</button>}
        </div>
      )}
      <div role="tablist" aria-label={l(b.name)} onKeyDown={arrowNav} className="flex justify-between gap-2.5 overflow-x-auto border-b border-white/10 px-5 min-[900px]:max-[1359px]:gap-1.5 min-[900px]:max-[1359px]:px-4 [scrollbar-width:none]">
        {TABS.map((k) => (
          <button key={k} type="button" role="tab" id={`tab-${k}`} aria-controls="info-tab" tabIndex={tab === k ? 0 : -1} aria-selected={tab === k} onClick={() => { sfx('click'); setTab(k) }} className={`relative shrink-0 pt-1 pb-2.5 text-[0.7813rem] tracking-tight transition-colors ${tab === k ? 'text-snow' : 'text-mist hover:text-snow'}`}>
            {t(k)}{tab === k && <motion.span layoutId="tab" className="absolute inset-x-0 -bottom-px h-0.5 rounded bg-cyan" />}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="info-tab" aria-labelledby={`tab-${tab}`} tabIndex={0} data-scroll className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 select-text">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          {tab === 'tabGeneral' && b.id === 'moon' && <MoonPhase />}
          {tab === 'tabGeneral' && COMET_MODELS[b.id] && <CometNow id={b.id} color={b.color} />}
          {tab === 'tabGeneral' && <General b={b} onPick={selectBody} />}
          {tab === 'tabPhysical' && <Physical b={b} />}
          {tab === 'tabOrbit' && <OrbitTab b={b} />}
          {tab === 'tabExplore' && <ExploreTab b={b} />}
          {tab === 'tabFacts' && <ol className="space-y-3.5">{b.facts.map((f, i) => <li key={i} className="flex gap-3.5 leading-relaxed"><span className="tnum w-4 shrink-0 font-display text-lg leading-snug text-cyan">{i + 1}</span>{l(f)}</li>)}</ol>}
        </motion.div>
      </div>
    </>
  )
}

/** Camino hasta el cuerpo y vuelta al anterior. */
function Crumbs({ b }: { b: BodyData }) {
  const { l } = useT()
  const before = useApp((s) => (s.trail.at(-1) === b.id ? s.trail.at(-2) : s.trail.at(-1)))
  const parent = b.parent && b.parent !== 'sun' ? getBody(b.parent) : null
  const link = 'rounded text-mist transition-colors hover:text-snow'
  const back = (): void => { useApp.setState((s) => ({ trail: s.trail.slice(0, -2) })); selectBody(before!) }
  return (
    <nav aria-label={l(['Ruta de navegación', 'Breadcrumbs'])} className="mb-1 flex min-h-5 flex-wrap items-center gap-x-1.5 text-xs text-mist">
      {before && <button type="button" className="-ml-1 grid h-6 w-6 place-items-center rounded-md hover:bg-white/10 hover:text-snow" title={`${l(['Volver a', 'Back to'])} ${l(getBody(before).name)}`} aria-label={`${l(['Volver a', 'Back to'])} ${l(getBody(before).name)}`} onClick={back}><ArrowLeft size={14} /></button>}
      <button type="button" className={link} onClick={goOverview}>{l(['Sistema solar', 'Solar system'])}</button>
      {parent && <><span aria-hidden>›</span><button type="button" className={link} onClick={() => selectBody(parent.id)}>{l(parent.name)}</button></>}
    </nav>
  )
}

/** Viaje espacial hacia otro mundo desde el cuerpo actual. */
function TravelMenu({ id }: { id: string }) {
  const { t, l } = useT()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useOutside(box, open, () => setOpen(false))
  const dest = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'ceres', 'jupiter', 'saturn', 'titan', 'uranus', 'neptune', 'pluto', 'haumea', 'eris'].filter((x) => x !== id)
  return (
    <div ref={box} className="relative" onKeyDown={(e) => { if (open && e.key === 'Escape') { e.stopPropagation(); setOpen(false); box.current?.querySelector('button')?.focus() } }}>
      <button type="button" className="chip chip-primary" aria-expanded={open} onClick={() => setOpen(!open)}><Rocket size={15} />{t('travelFrom')}<ChevronDown size={14} /></button>
      {open && (
          <div className="absolute top-10 left-0 z-20 grid max-h-64 w-60 grid-cols-2 gap-0.5 overflow-y-auto rounded-xl border border-white/15 bg-deep p-1.5 shadow-2xl">
            {dest.map((d) => <button key={d} type="button" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-white/10" onClick={() => travelTo(d)}><BodyIcon id={d} size={22} /><span className="truncate">{l(getBody(d).name)}</span></button>)}
            <button type="button" className="col-span-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-cyan hover:bg-white/10" onClick={() => { setOpen(false); useApp.setState({ tripPlan: { from: id, to: id === 'mars' ? 'earth' : 'mars' }, drawer: 'trips', menuOpen: true, ...(innerWidth < 900 ? { panelOpen: false } : {}) }) }}><Rocket size={16} />{l(['Otro lugar y velocidad', 'Another place and speed'])}</button>
          </div>
      )}
    </div>
  )
}

const H = ({ children }: { children: ReactNode }) => <h3 className="mt-5 mb-2 font-display font-medium first:mt-0">{children}</h3>
const Note = ({ children }: { children: ReactNode }) => <p className="mt-3 text-xs leading-relaxed text-mist">{children}</p>
function Stat({ k, children, sub }: { k: string; children: ReactNode; sub?: string }) {
  return <div className="flex items-baseline justify-between gap-4 border-b border-white/7 py-2.5"><dt className="text-mist">{k}</dt><dd className="text-right font-medium">{children}{sub && <span className="block text-xs font-normal text-mist">{sub}</span>}</dd></div>
}

export function General({ b, onPick }: { b: BodyData; onPick: (id: string) => void }) {
  const { t, l, lang } = useT()
  const relief = RELIEF[b.id]
  const moons = childrenOf(b.id)
  return (
    <>
      <p className="text-[0.9375rem] leading-relaxed text-pretty">{l(b.desc)}</p>
      <MissionFacts id={b.id} />
      {b.origin && <><H>{t('origin')}</H><p className="leading-relaxed text-snow/85">{l(b.origin)}</p></>}
      {b.features && <><H>{t('features')}</H><ul className="space-y-1.5">{b.features.map((f, i) => <li key={i} className="flex gap-2.5 text-snow/85"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-cyan" />{l(f)}</li>)}</ul></>}
      {moons.length > 0 && <><H>{t('satellites')}</H><div className="flex flex-wrap gap-1.5">{moons.map((m) => <button key={m.id} type="button" className="chip px-2" onClick={() => onPick(m.id)}><BodyIcon id={m.id} size={20} />{l(m.name)}</button>)}</div></>}
      {b.caveat && <Note>{l(b.caveat)}</Note>}
      {b.id === 'earth' && <Note>{t('earthNote')}</Note>}
      {relief && <Note>{t(b.id === 'earth' ? 'reliefEarth' : 'reliefNote').replace('{n}', num(relief.exaggeration, lang))}{b.id === 'venus' && ` ${t('reliefVenus')}`}</Note>}
      <EvidenceNote b={b} />
    </>
  )
}

export function Physical({ b }: { b: BodyData }) {
  const { t, l, lang } = useT()
  const p = physical(b)
  const craft = b.kind === 'probe' || b.kind === 'station'
  const e = getBody('earth')
  // Escala logarítmica: la Tierra queda en el centro de la barra.
  const rel: [Key, number][] = craft || b.id === 'earth' ? [] : ([['diameter', b.radiusKm / e.radiusKm], ['mass', (b.massKg ?? 0) / e.massKg!], ['gravity', (p.gravity ?? 0) / 9.81]] as [Key, number][]).filter((r) => r[1] > 0)
  const times = (v: number): string => (v >= 1 ? `${num(v, lang)}×` : v >= 0.001 ? `${num(v * 100, lang)} %` : `${sci(v, lang)}×`)
  return (
    <>
      <dl>
        {!craft && <Stat k={t('diameter')}><Counter value={b.radiusKm * 2} format={(v) => km(v, lang)} /></Stat>}
        {!craft && <Stat k={t('radius')}>{km(b.radiusKm, lang)}</Stat>}
        {b.axesKm && <Stat k={t('axes')}>{b.axesKm.map((a) => num(a * 2, lang)).join(' × ')} km</Stat>}
        {b.massKg && <Stat k={t('mass')}>{b.massKg < 1e6 ? `${num(b.massKg, lang)} kg` : `${sci(b.massKg, lang)} kg`}</Stat>}
        {p.gravity !== undefined && <Stat k={t('gravity')}><Counter value={p.gravity} format={(v) => `${num(v, lang)} m/s²`} /></Stat>}
        {p.density !== undefined && <Stat k={t('density')}>{num(p.density, lang)} kg/m³</Stat>}
        {b.tempC && <Stat k={t('temperature')} sub={b.tempNote && l(b.tempNote)}>{b.tempC[0] === b.tempC[1] ? `${num(b.tempC[0], lang)} °C` : `${num(b.tempC[0], lang)} / ${num(b.tempC[1], lang)} °C`}</Stat>}
        {p.escape !== undefined && <Stat k={t('escape')}>{p.escape < 0.1 ? `${num(p.escape * 1000, lang)} m/s` : `${num(p.escape, lang)} km/s`}</Stat>}
      </dl>
      {b.composition && (
        <>
          <H>{t('composition')}</H>
          <ul className="space-y-2.5">{b.composition.map((c, i) => <li key={i}><div className="mb-1 flex justify-between"><span>{l(c.name)}</span><span className="tnum text-mist">{num(c.pct, lang)} %</span></div><Bar value={c.pct / 100} color={['var(--color-electric)', 'var(--color-cyan)', 'var(--color-violet)', 'var(--color-mist)'][i % 4]} delay={i * 0.08} /></li>)}</ul>
          {b.compositionNote && <Note>{l(b.compositionNote)}</Note>}
        </>
      )}
      {rel.length > 0 && (
        <>
          <H>{t('vsEarth')}</H>
          <ul className="space-y-3">{rel.map(([k, v]) => {
            const x = Math.max(-1, Math.min(1, Math.log10(v) / 3))
            return <li key={k}><div className="mb-1.5 flex justify-between"><span>{t(k)}</span><span className="tnum text-mist">{times(v)}</span></div><div className="relative h-1.5 rounded-full bg-white/8"><motion.span className="absolute h-full rounded-full bg-electric" initial={{ width: 0 }} animate={{ width: `${Math.abs(x) * 50}%` }} style={x >= 0 ? { left: '50%' } : { right: '50%' }} transition={{ duration: 0.8 }} /><span className="absolute -top-1 left-1/2 h-3.5 w-px bg-cyan" /></div></li>
          })}</ul>
          <Note>{lang === 'es' ? 'Escala logarítmica; la marca central es la Tierra.' : 'Logarithmic scale; the center mark is Earth.'}</Note>
        </>
      )}
    </>
  )
}

export function OrbitTab({ b }: { b: BodyData }) {
  const { t, l, lang } = useT()
  useApp((s) => Math.floor(s.jd * 1440))
  const s = world.get(b.id)
  const r = Math.hypot(...s.au)
  const v = meanSpeed(b)
  const sat = b.parent && b.parent !== 'sun'
  const day = useApp((s) => Math.floor(s.jd))
  const aps = useMemo(() => apsides(b.id, day), [b.id, day])
  const incl = inclinationOf(b.id, day)
  const [near, away] = apsisNames(b), craft0 = b.kind === 'probe' || b.kind === 'station', craft = b.kind === 'probe' ? probeSpeed(b.id, s.orbitJd) : null
  useApp((q) => q.orbits)
  // En una órbita tan alargada la velocidad media no dice nada: se da la de ahora.
  const a = COMET_MODELS[b.id] && semiMajorAxisAu(b.id, day), open = b.ecc !== undefined && b.ecc >= 1
  return (
    <>
      {open && <OpenDiagram ecc={b.ecc!} color={b.color} />}
      {b.id !== 'sun' && b.ecc !== undefined && !open && !sat && <OrbitDiagram ecc={b.ecc} color={b.color} />}
      <dl>
        {b.distAu && <Stat k={t('distSun')} sub={km(b.distAu * AU_KM, lang)}>{au(b.distAu, lang)}</Stat>}
        {b.distKm && sat && <Stat k={`${t('distParent')} ${l(getBody(b.parent!).name)}`}>{km(b.distKm, lang)}</Stat>}
        {b.id !== 'sun' && s.exists && <Stat k={t('distSunNow')} sub={km(r * AU_KM, lang)}>{au(r, lang)}</Stat>}
        {aps && ([[near, aps.peri], [away, aps.aph]] as const).map(([k, p]) => p && <Stat key={k} k={t(k)} sub={approxDate(dateFromJd(p.jd), p.precision, lang) || undefined}>{sat ? km(p.au * AU_KM, lang) : au(p.au, lang)}</Stat>)}
        {incl !== undefined && <Stat k={t('inclination')}>{num(incl, lang)}°</Stat>}
        {b.id !== 'earth' && s.exists && <Stat k={t('distEarthNow')}>{km(world.distanceKm('earth', b.id), lang)}</Stat>}
        {b.rotationH !== undefined && <Stat k={t('dayLen')} sub={b.rotationH < 0 ? t('retro') : undefined}>{duration(Math.abs(b.rotationH) / 24, lang)}</Stat>}
        {b.yearDays && <Stat k={t('yearLen')}>{duration(b.yearDays, lang)}</Stat>}
        {a !== undefined && <Stat k={t('speedNow')}>{num(visViva(r, a), lang)} km/s</Stat>}
        {a !== undefined && open && <Stat k={t('speedInf')}>{num(visViva(Infinity, a), lang)} km/s</Stat>}
        {craft !== null && <Stat k={t('speedNow')}>{num((craft * AU_KM) / 86400, lang)} km/s</Stat>}
        {craft0 && !s.exists && <p className="py-2.5 text-mist">{l(missionOf(b.id)!.state)}</p>}
        {v !== undefined && a === undefined && <Stat k={t('speed')}><Counter value={v} format={(x) => `${num(x, lang)} km/s`} /></Stat>}
        {b.tilt !== undefined && <Stat k={t('tilt')}><span className="inline-flex items-center gap-2.5"><Tilt deg={b.tilt} color={b.color} />{num(b.tilt, lang)}°</span></Stat>}
        {b.moons !== undefined && <Stat k={t('moonCount')}><Counter value={b.moons} format={(x) => String(Math.round(x))} /></Stat>}
        {b.ecc !== undefined && <Stat k={t('ecc')}>{num(b.ecc, lang, 5)}</Stat>}
      </dl>
      {open && <Note>{t('notBound')}</Note>}
    </>
  )
}
function Tilt({ deg, color }: { deg: number; color: string }) {
  return <svg width="26" height="26" viewBox="-13 -13 26 26" aria-hidden><g transform={`rotate(${deg})`}><circle r="6.5" fill={color} opacity=".85" /><path d="M0-12V12" stroke="#f8fafc" strokeWidth="1.2" /><path d="M-6.5 0h13" stroke="#030712" strokeOpacity=".5" /></g></svg>
}
/** Forma real de la hipérbola, con el Sol en su foco y el perihelio a la izquierda. */
function OpenDiagram({ ecc, color }: { ecc: number; color: string }) {
  // Ángulo que recorre desde el perihelio hasta salir del dibujo, medido en el Sol.
  const p = 14 * (1 + ecc), at = (k: number): string => {
    const f = Math.acos(-1 / ecc) * 0.97 * k, r = p / (1 + ecc * Math.cos(f))
    return `${(-r * Math.cos(f)).toFixed(1)} ${(r * Math.sin(f)).toFixed(1)}`
  }
  const d = `M${Array.from({ length: 121 }, (_, i) => at(i / 60 - 1)).join('L')}`
  return (
    <svg viewBox="-60 -50 160 100" className="mb-2 max-h-30 w-full" aria-hidden>
      <motion.path d={d} fill="none" stroke={color} strokeOpacity=".8" strokeWidth="1.2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4 }} />
      <circle r="5" fill="#ffcf7a" />
      <circle cx="-14" r="2.6" fill={color} />
    </svg>
  )
}
/** Forma real de la elipse con el Sol en su foco. */
function OrbitDiagram({ ecc, color }: { ecc: number; color: string }) {
  const a = 88, bb = a * Math.sqrt(1 - ecc * ecc), c = a * ecc
  const h = Math.max(bb, 14)
  const still = useApp((s) => s.reducedMotion)
  return (
    <svg viewBox={`-100 ${-h - 10} 200 ${h * 2 + 20}`} className="mb-2 max-h-30 w-full" aria-hidden>
      <motion.ellipse rx={a} ry={bb} fill="none" stroke={color} strokeOpacity=".7" strokeWidth="1.2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4 }} />
      <circle cx={c} r="5" fill="#ffcf7a" />
      {still ? <circle cx={a} r="4" fill={color} /> : <circle r="4" fill={color}><animateMotion dur="9s" repeatCount="indefinite" path={`M${a} 0A${a} ${bb} 0 1 0 ${-a} 0A${a} ${bb} 0 1 0 ${a} 0`} keyPoints="0;0.5;1" keyTimes={`0;${ecc > 0.4 ? 0.5 : 0.5};1`} calcMode={ecc > 0.4 ? 'spline' : 'linear'} {...(ecc > 0.4 ? { keySplines: '.15 .7 .75 1;.25 0 .85 .3' } : {})} /></circle>}
    </svg>
  )
}

export function ExploreTab({ b }: { b: BodyData }) {
  const { t, l } = useT()
  const [broken, setBroken] = useState<string[]>([])
  const photos = b.photos?.filter((p) => !broken.includes(p.id)) ?? []
  return (
    <>
      {b.discovery && <><H>{t('discovery')}</H><p>{l(b.discovery)}</p></>}
      {photos.length > 0 && <><H>{t(photos.every((p) => p.drawing) ? 'illustration' : 'photos')}</H><div className="space-y-4">{photos.map((p) => <figure key={p.id}><img src={`${import.meta.env.BASE_URL}photos/${p.id}.webp`} alt={l(p.caption)} loading="lazy" onError={() => setBroken((x) => [...x, p.id])} className="max-h-72 w-full rounded-xl bg-black object-contain" /><figcaption className="mt-1.5 text-[0.8125rem]">{l(p.caption)}<span className="block text-xs text-mist">{p.credit}</span></figcaption></figure>)}</div></>}
      {b.missions && <><H>{t('timeline')}</H><ol className="relative ml-1 border-l border-white/15">{b.missions.map((m) => <li key={m.year + String(m.name)} className="relative pb-4 pl-5 last:pb-0"><span className="absolute top-1.5 -left-[4.5px] h-2 w-2 rounded-full bg-cyan" /><span className="tnum text-xs text-cyan">{m.year}</span><div className="font-medium">{typeof m.name === 'string' ? m.name : l(m.name)}</div><div className="text-mist">{l(m.note)}</div></li>)}</ol></>}
      {b.findings && <><H>{t('findings')}</H><ul className="space-y-2">{b.findings.map((f, i) => <li key={i} className="text-snow/85">{l(f)}</li>)}</ul></>}
    </>
  )
}
