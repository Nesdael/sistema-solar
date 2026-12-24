import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { sfx } from '@/audio/audio'
import type { L } from '@/data/types'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { useCompact } from './common'

/** `at`: valor de `data-tour` de lo que se señala. */
const STEPS: { at?: string; title: L; text: L; touch?: L }[] = [
  { title: ['Muévete por el espacio', 'Move through space'], text: ['Arrastra para girar y usa la rueda para acercarte.', 'Drag to rotate and use the wheel to zoom.'], touch: ['Arrastra con un dedo para girar y separa dos dedos para acercarte.', 'Drag with one finger to rotate and spread two fingers to zoom in.'] },
  { at: 'dock', title: ['Viaja a un planeta', 'Travel to a planet'], text: ['Púlsalo aquí o en la escena. Cerca de la Tierra, la Luna o Marte puedes bajar hasta el suelo.', 'Select it here or in the scene. On Earth, the Moon or Mars you can go down to the ground.'] },
  { at: 'time', title: ['Mueve el tiempo', 'Move through time'], text: ['Acelera, retrocede o elige una fecha. Las posiciones son las reales de ese día.', 'Speed up, go back or pick a date. Positions are the real ones for that day.'] },
  { at: 'search', title: ['Encuentra cualquier cosa', 'Find anything'], text: ['Mundos, ciudades, misiones o herramientas. También con Ctrl K.', 'Worlds, cities, missions or tools. Also with Ctrl K.'], touch: ['Mundos, ciudades, misiones o herramientas.', 'Worlds, cities, missions or tools.'] },
  { at: 'menu', title: ['Descubre el resto', 'Discover the rest'], text: ['En el menú están las misiones, las experiencias y el laboratorio.', 'The menu holds the missions, the experiences and the laboratory.'] },
]

/** Guía inicial. No bloquea la escena: se puede probar cada cosa mientras se lee. */
export function Tutorial() {
  const { l } = useT()
  const step = useApp((s) => s.tutorial), set = useApp((s) => s.set)
  const touch = useCompact()
  const [box, setBox] = useState<DOMRect | null>(null)
  const s = step === null ? undefined : STEPS[step]
  useEffect(() => {
    if (!s) return
    const find = (): void => setBox(s.at ? (document.querySelector(`[data-tour=${s.at}]`)?.getBoundingClientRect() ?? null) : null)
    find()
    const id = setInterval(find, 300)
    return () => clearInterval(id)
  }, [s])
  const end = (): void => { sfx('back'); set({ tutorial: null, guided: true }) }
  const go = (n: number): void => { if (n >= STEPS.length) end(); else { sfx('click'); set({ tutorial: n }) } }
  return (
    <AnimatePresence>
      {s && step !== null && (
        <motion.div key="guide" className="pointer-events-none fixed inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {box && s.at && <motion.div aria-hidden className="absolute rounded-2xl border-2 border-cyan shadow-[0_0_28px_rgb(34_211_238/.45)]" initial={false} animate={{ left: box.x - 5, top: box.y - 5, width: box.width + 10, height: box.height + 10 }} transition={{ type: 'spring', stiffness: 240, damping: 30 }} />}
          <section role="dialog" aria-label={l(['Guía inicial', 'Quick guide'])} className="glass pointer-events-auto absolute top-1/2 left-1/2 w-[min(23rem,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-2xl p-5">
            <motion.div key={step} aria-live="polite" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}>
              <h2 className="font-display text-lg font-medium">{l(s.title)}</h2>
              <p className="mt-1.5 leading-relaxed text-[#c3cede]">{l(touch && s.touch ? s.touch : s.text)}</p>
            </motion.div>
            <div className="mt-4 flex items-center gap-2">
              <span className="tnum mr-auto text-xs text-mist">{step + 1} / {STEPS.length}</span>
              {step < STEPS.length - 1 && <button type="button" className="chip border-transparent" onClick={end}>{l(['Saltar', 'Skip'])}</button>}
              {step > 0 && <button type="button" className="chip" onClick={() => go(step - 1)}>{l(['Atrás', 'Back'])}</button>}
              <button type="button" className="chip chip-primary" onClick={() => go(step + 1)}>{l(step < STEPS.length - 1 ? ['Siguiente', 'Next'] : ['Empezar', 'Start'])}</button>
            </div>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
