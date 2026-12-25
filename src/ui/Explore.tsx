import { motion } from 'framer-motion'
import { Home, Map as MapIcon, RotateCcw } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { getBody } from '@/data'
import { goOverview } from '@/engine/actions'
import { rig } from '@/engine/camera'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { Dock, Minimap, TimeBar } from './Bottom'
import { IconButton, useCompact, useMedia, useShort } from './common'
import { CineHud, CleanHud, PhotoHud } from './Cinema'
import { Dialogs } from './Dialogs'
import { EncounterCard } from './EncounterCard'
import { GeoHud, PlaceCard, SatCard } from './Ground'
import { InfoPanel } from './InfoPanel'
import { Labels } from './Labels'
import { CompareBar, FreeHud, TourHud } from './Modes'
import { MissionCard } from './MissionCard'
import { RegionCard } from './RegionCard'
import { DeepCard, isBeyond, ScaleSteps } from './Scales'
import { SearchBox } from './SearchBox'
import { SideMenu, WIDE } from './SideMenu'
import { SkyHud } from './SkyHud'
import { Brand, ScaleNote, ScaleSwitch, TopActions } from './TopBar'
import { Tutorial } from './Tutorial'
import { ArrivalCard, TravelHud } from './Trips'
import { useKeys } from './useKeys'

const Pilot = lazy(() => import('./Pilot'))
const Diagnostics = lazy(() => import('./Diagnostics'))

/** Interfaz de exploración: decide qué se muestra en cada modo. */
export function Explore() {
  const { t, l } = useT()
  const selected = useApp((s) => s.selected)
  const compact = useCompact(), short = useShort()
  // Entre tableta y portátil el minimapa se pliega para que quepa la barra de planetas.
  // Con el texto grande las barras ocupan más y el minimapa se pliega antes.
  const textSize = useApp((s) => s.textSize), narrow = useMedia(`(max-width: ${Math.round(1179 * (0.4 + 0.6 * textSize))}px)`)
  const diagnostics = useApp((s) => s.diagnostics)
  const drawer = useApp((s) => s.drawer)
  const free = useApp((s) => s.free), flying = useApp((s) => s.pilot)
  const travelling = useApp((s) => s.travel !== null)
  const touring = useApp((s) => s.tour !== null)
  const comparing = useApp((s) => s.scale === 'compare')
  const panel = useApp((s) => s.selected !== null && s.panelOpen)
  const table = useApp((s) => s.compareData)
  const place = useApp((s) => s.place)
  const event = useApp((s) => s.event)
  const region = useApp((s) => s.region)
  const mission = useApp((s) => s.mission)
  // En pantallas pequeñas el menú abierto va encima: la ficha se aparta para que no se transparente.
  const browsing = useApp((s) => s.menuOpen && (s.drawer !== null || innerWidth < 900))
  const beyond = useApp((s) => isBeyond(s.level) && s.scale !== 'compare'), far = useApp((s) => isBeyond(s.level) && s.scale !== 'compare' && s.deepCard && !s.region)
  const placed = far || place !== null || event !== null || region !== null || mission !== null
  const geo = useApp((s) => s.geo !== null)
  const sky = useApp((s) => s.sky)
  const standing = sky !== null
  const menu = useApp((s) => s.menuOpen)
  const clean = useApp((s) => s.clean), photo = useApp((s) => s.photo), cine = useApp((s) => s.cine !== null)
  // Sin interfaz, en el modo foto y en los recorridos cinematográficos solo se ve la escena.
  const bare = clean || photo || cine
  const searching = useApp((s) => s.searchOpen)
  const [map, setMap] = useState(false)
  useKeys()

  // En pantallas estrechas la ficha taparía el menú y sus cajones: lo último que se abre cierra lo otro.
  useEffect(() => { if (compact && menu) useApp.setState({ panelOpen: false }) }, [compact, menu])
  useEffect(() => { if (compact && panel) useApp.setState({ menuOpen: false, drawer: null }) }, [compact, panel])

  // Desplaza el encuadre para que los paneles no tapen el cuerpo enfocado.
  useEffect(() => {
    const place = (): void => {
      const side = Math.min(430, Math.max(320, innerWidth * 0.25)) + 16
      const quiet = free || travelling || bare
      rig.shift.gx = quiet || !panel ? 0 : short ? 0.21 : compact ? 0 : side / 2 / innerWidth
      rig.shift.gy = quiet ? 0 : standing ? (innerHeight < 520 ? 0.24 : 0) : panel && short ? 0 : panel && compact ? 0.2 : compact && placed ? (event || region || mission || far ? 0.18 : 0.12) : comparing ? (table ? (compact ? 0.16 : 0.24) : 0.07) : touring ? (compact ? 0.18 : 0.12) : 0
    }
    place()
    addEventListener('resize', place)
    return () => { removeEventListener('resize', place); rig.shift.gx = rig.shift.gy = 0 }
  }, [panel, compact, short, free, travelling, touring, comparing, table, placed, event, region, mission, far, standing, bare])

  const base = !free && !travelling && !touring && !sky && !bare
  return (
    <>
      {!bare && <Labels />}
      {/* Los lectores de pantalla no ven el vuelo de la cámara: se anuncia el destino. */}
      <p role="status" className="sr-only">{sky ? `${t('marsSky')}: ${l(sky.name)}` : place ? l(place.name) : selected ? l(getBody(selected).name) : t('overview')}</p>
      <motion.div style={{ right: short && panel && base ? '42vw' : 0 }} className="pointer-events-none fixed inset-0 z-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 0.3 }}>
        {!travelling && !bare && !(flying && compact) && (
          <header className="absolute inset-x-3 top-3 z-30 min-[900px]:inset-x-4 min-[900px]:top-4">
            <div className="flex items-start justify-between gap-4">
              {flying ? <span /> : <Brand />}
              {base && !compact && <div className="min-w-0 max-w-[660px] flex-1"><div className="flex gap-2"><SearchBox /><ScaleSwitch /></div><ScaleNote /></div>}
              <TopActions />
            </div>
            {base && compact && <div className="mt-2.5"><div className="flex gap-2"><SearchBox />{!searching && <ScaleSwitch />}</div><ScaleNote /></div>}
          </header>
        )}
        {base && <div className="absolute top-42 left-3 z-20 min-[900px]:top-21 min-[900px]:left-4"><SideMenu /></div>}
        {base && !comparing && (compact ? (
          <footer className="absolute inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] flex flex-col items-center gap-2">
            {map && (beyond ? <ScaleSteps /> : <Minimap />)}
            {!panel && !browsing && !(map && beyond) && (far ? <DeepCard /> : mission ? <MissionCard /> : region ? <RegionCard /> : event ? <EncounterCard /> : <PlaceCard />)}
            <GeoHud />
            <div className="flex items-center gap-2"><TimeBar /><div className="glass pointer-events-auto rounded-xl p-0.5"><IconButton side="top" icon={MapIcon} label={t('showMap')} on={map} onClick={() => setMap(!map)} /></div></div>
            <div className={geo ? 'contents short:hidden' : 'contents'}><Dock /></div>
          </footer>
        ) : (
          <footer className="absolute inset-x-4 bottom-4 grid grid-cols-[minmax(max-content,1fr)_minmax(0,max-content)_minmax(max-content,1fr)] items-end gap-3">
            <div className="justify-self-start"><TimeBar /></div>
            <div className="flex min-w-0 flex-col items-center gap-2"><GeoHud /><Dock /></div>
            <div className="relative justify-self-end">
              {narrow ? (
                <>
                  {map && <div className={`absolute bottom-full mb-12 ${panel ? 'right-[330px]' : 'right-0'}`}>{beyond ? <ScaleSteps /> : <Minimap />}</div>}
                  <div className="glass pointer-events-auto flex rounded-xl p-0.5">
                    <IconButton side="top" icon={Home} label={t('overview')} onClick={goOverview} />
                    <IconButton side="top" icon={RotateCcw} label={t('resetCam')} onClick={() => rig.resetView()} />
                    <IconButton side="top" icon={MapIcon} label={t('showMap')} on={map} onClick={() => setMap(!map)} />
                  </div>
                </>
              ) : beyond ? <ScaleSteps /> : <Minimap />}
            </div>
          </footer>
        ))}
        {base && comparing && <footer className="absolute inset-x-3 min-[900px]:inset-x-20 bottom-[max(12px,env(safe-area-inset-bottom))]"><CompareBar /></footer>}
        {free && !clean && !flying && <FreeHud />}
        {travelling && <TravelHud />}
        {base && <ArrivalCard />}
        {touring && !clean && <TourHud />}
        {clean ? <CleanHud /> : cine ? <CineHud /> : photo && <PhotoHud />}
        {sky && !clean && <footer className="absolute inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 min-[900px]:inset-x-4 min-[900px]:bottom-4 min-[1300px]:grid min-[1300px]:grid-cols-[1fr_minmax(0,576px)_1fr] min-[1300px]:items-end"><div className="max-[1299px]:order-1 min-[1300px]:justify-self-start"><TimeBar /></div><SkyHud /></footer>}
      </motion.div>
      {flying && <Suspense fallback={null}><Pilot /></Suspense>}
      {base && <InfoPanel />}
      {base && !comparing && !compact && !panel && placed && <div className={`pointer-events-none fixed ${mission ? 'top-21' : 'top-33'} right-4 z-20 w-[clamp(280px,22vw,340px)]`}>{far ? <DeepCard /> : mission ? <MissionCard /> : region ? <RegionCard /> : event ? <EncounterCard /> : <PlaceCard />}</div>}
      {base && !comparing && <SatCard />}
      {diagnostics && (
        <div className={`pointer-events-none fixed top-42 left-[60px] z-30 min-[900px]:top-21 ${drawer === null || !base ? 'min-[900px]:left-[68px]' : WIDE.includes(drawer) ? 'min-[900px]:left-[410px]' : 'min-[900px]:left-[350px]'}`}>
          <Suspense fallback={null}><Diagnostics /></Suspense>
        </div>
      )}
      {base && <Tutorial />}
      <Dialogs />
    </>
  )
}
