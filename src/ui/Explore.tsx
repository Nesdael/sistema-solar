import { motion } from 'framer-motion'
import { Map as MapIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getBody } from '@/data'
import { rig } from '@/engine/camera'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { Dock, Minimap, TimeBar } from './Bottom'
import { IconButton, useCompact } from './common'
import { Dialogs } from './Dialogs'
import { InfoPanel } from './InfoPanel'
import { Labels } from './Labels'
import { CompareBar, FreeHud, TourHud, TravelHud } from './Modes'
import { SideMenu } from './SideMenu'
import { Brand, ScaleNote, ScaleSwitch, SearchBox, TopActions } from './TopBar'
import { useKeys } from './useKeys'

/** Interfaz de exploración: decide qué se muestra en cada modo. */
export function Explore() {
  const { t, l } = useT()
  const selected = useApp((s) => s.selected)
  const compact = useCompact()
  const free = useApp((s) => s.free)
  const travelling = useApp((s) => s.travel !== null)
  const touring = useApp((s) => s.tour !== null)
  const comparing = useApp((s) => s.scale === 'compare')
  const panel = useApp((s) => s.selected !== null && s.panelOpen)
  const table = useApp((s) => s.compareData)
  const [map, setMap] = useState(false)
  useKeys()

  // Desplaza el encuadre para que los paneles no tapen el cuerpo enfocado.
  useEffect(() => {
    const place = (): void => {
      const side = Math.min(430, Math.max(320, innerWidth * 0.25)) + 16
      const quiet = free || travelling
      rig.shift.gx = !quiet && panel && !compact ? side / 2 / innerWidth : 0
      rig.shift.gy = quiet ? 0 : panel && compact ? 0.2 : comparing ? (table ? (compact ? 0.16 : 0.24) : 0.07) : touring ? (compact ? 0.18 : 0.12) : 0
    }
    place()
    addEventListener('resize', place)
    return () => { removeEventListener('resize', place); rig.shift.gx = rig.shift.gy = 0 }
  }, [panel, compact, free, travelling, touring, comparing, table])

  const base = !free && !travelling && !touring
  return (
    <>
      <Labels />
      {/* Los lectores de pantalla no ven el vuelo de la cámara: se anuncia el destino. */}
      <p role="status" className="sr-only">{selected ? l(getBody(selected).name) : t('overview')}</p>
      <motion.div className="pointer-events-none fixed inset-0 z-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 0.3 }}>
        {!travelling && (
          <header className="absolute inset-x-3 top-3 z-30 min-[900px]:inset-x-4 min-[900px]:top-4">
            <div className="flex items-start justify-between gap-4">
              <Brand />
              {base && !compact && <div className="min-w-0 max-w-[660px] flex-1"><div className="flex gap-2"><SearchBox /><ScaleSwitch /></div><ScaleNote /></div>}
              <TopActions />
            </div>
            {base && compact && <div className="mt-2.5"><div className="flex gap-2"><SearchBox /><ScaleSwitch /></div><ScaleNote /></div>}
          </header>
        )}
        {base && <div className="absolute top-42 left-3 z-20 min-[900px]:top-21 min-[900px]:left-4"><SideMenu /></div>}
        {base && !comparing && (compact ? (
          <footer className="absolute inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] flex flex-col items-center gap-2">
            {map && <Minimap />}
            <div className="flex items-center gap-2"><TimeBar /><div className="glass pointer-events-auto rounded-xl p-0.5"><IconButton side="top" icon={MapIcon} label={t('showMap')} on={map} onClick={() => setMap(!map)} /></div></div>
            <Dock />
          </footer>
        ) : (
          <footer className="absolute inset-x-4 bottom-4 grid grid-cols-[minmax(max-content,1fr)_minmax(0,max-content)_minmax(max-content,1fr)] items-end gap-3">
            <div className="justify-self-start"><TimeBar /></div>
            <Dock />
            <div className="justify-self-end"><Minimap /></div>
          </footer>
        ))}
        {base && comparing && <footer className="absolute inset-x-3 min-[900px]:inset-x-20 bottom-[max(12px,env(safe-area-inset-bottom))]"><CompareBar /></footer>}
        {free && <FreeHud />}
        {travelling && <TravelHud />}
        {touring && <TourHud />}
      </motion.div>
      {base && <InfoPanel />}
      <Dialogs />
    </>
  )
}
