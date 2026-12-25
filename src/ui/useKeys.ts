import { useEffect } from 'react'
import { MAJOR_IDS } from '@/data'
import { beyond, cancelTravel, enterFree, leaveGround, exitFree, goOverview, leaveSky, lookAtSun, release, selectBody, toggleXray } from '@/engine/actions'
import { leaveCine } from '@/engine/cine'
import { CENTER, MOVE_KEYS, rig } from '@/engine/camera'
import { useApp } from '@/store/useApp'

const MOVES: Record<string, keyof typeof MOVE_KEYS> = {
  KeyW: 'forward', KeyS: 'back', KeyA: 'left', KeyD: 'right', Space: 'up', KeyC: 'down',
  ShiftLeft: 'fast', ShiftRight: 'fast', ControlLeft: 'slow', ControlRight: 'slow',
}

/** Esc cierra siempre lo último que se abrió. */
function escape(): void {
  const s = useApp.getState()
  if (s.modal) s.set({ modal: null })
  else if (s.searchOpen) s.set({ searchOpen: false })
  else if (s.tutorial !== null) s.set({ tutorial: null, guided: true })
  else if (s.clean) s.set({ clean: false })
  else if (s.photo) s.set({ photo: false })
  else if (s.cine) leaveCine()
  else if (s.free) exitFree()
  else if (s.travel) cancelTravel()
  else if (s.sky) leaveSky()
  else if (s.xray) toggleXray(s.xray.body)
  else if (s.drawer) s.set({ drawer: null })
  else if (s.sat) s.set({ sat: null })
  else if (rig.mode === 'geo') leaveGround()
  else if (s.tour || s.region || s.mission) goOverview()
  else if (s.deep) s.set({ deep: null, deepCard: false })
  else if (s.selected) release()
  // Sin nada elegido, el siguiente paso atrás es la vista general.
  else if (beyond() || rig.target !== CENTER) goOverview()
}

export function useKeys(): void {
  useEffect(() => {
    const down = (e: KeyboardEvent): void => {
      const s = useApp.getState()
      if (s.phase !== 'explore') return
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
        e.preventDefault()
        if (s.clean || s.photo || s.cine) return
        if (!s.free && !s.travel && !s.tour && !s.modal && !s.sky) s.set({ searchOpen: !s.searchOpen })
        return
      }
      if (e.key === 'Escape') { escape(); return }
      // F3 vale en todos los modos; hay que evitar la búsqueda del navegador.
      if (e.key === 'F3') { e.preventDefault(); if (!e.repeat) s.set({ diagnostics: !s.diagnostics }); return }
      if (s.modal || s.searchOpen) return
      if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as HTMLElement).closest('input,select,textarea')) { s.set({ clean: !s.clean }); return }
      if (s.free) {
        const el = e.target as HTMLElement
        // En los mandos de la nave hay listas y botones: conservan sus teclas.
        if (el.closest('input,select,textarea') || (e.code === 'Space' && el.closest('button') && el.matches(':focus-visible'))) return
        const m = MOVES[e.code]
        if (m) { MOVE_KEYS[m] = true; e.preventDefault() }
        return
      }
      const el = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || el.closest('input,select,textarea')) return
      // Con el foco del teclado en un botón, espacio debe accionarlo.
      if (e.code === 'Space') {
        if (el.closest('button') && el.matches(':focus-visible')) return
        e.preventDefault()
        s.togglePause()
        return
      }
      if (e.key === '?') { s.set({ modal: 'help' }); return }
      if (s.travel) return
      // Con el foco en un texto largo, las flechas lo desplazan.
      if (e.key.startsWith('Arrow') && el.closest('[data-scroll]')) return
      // Sobre el suelo, un paso igual de visible a cualquier altura.
      const turn = rig.mode === 'geo' ? 0.5 : 0.12
      const act: Record<string, () => void> = {
        ArrowLeft: () => rig.rotate(turn, 0), ArrowRight: () => rig.rotate(-turn, 0), ArrowUp: () => rig.rotate(0, turn), ArrowDown: () => rig.rotate(0, -turn),
        '+': () => rig.zoom(0.85), '=': () => rig.zoom(0.85), '-': () => rig.zoom(1.18),
        r: () => (s.sky ? lookAtSun() : rig.resetView()), ',': () => s.setRate(s.rateIndex - 1), '.': () => s.setRate(s.rateIndex + 1),
        p: () => { if (!s.sky && !s.cine) s.set({ photo: !s.photo, clean: false, drawer: null }) },
        o: () => s.set({ showOrbits: !s.showOrbits }), n: () => s.set({ showLabels: !s.showLabels }), f: () => { if (!s.sky) enterFree() }, 0: goOverview,
      }
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const planet = /^[1-8]$/.test(k) ? MAJOR_IDS[+k - 1] : undefined
      if (planet) selectBody(planet)
      else if (act[k]) { act[k](); e.preventDefault() }
    }
    const up = (e: KeyboardEvent): void => { const m = MOVES[e.code]; if (m) MOVE_KEYS[m] = false }
    const blur = (): void => { for (const k of Object.keys(MOVE_KEYS) as (keyof typeof MOVE_KEYS)[]) MOVE_KEYS[k] = false }
    // Ctrl reduce la velocidad y W avanza: juntos cerrarían la pestaña sin este aviso.
    const guard = (e: BeforeUnloadEvent): void => { if (useApp.getState().free && MOVE_KEYS.slow) e.preventDefault() }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', blur)
    addEventListener('beforeunload', guard)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', blur)
      removeEventListener('beforeunload', guard)
    }
  }, [])
}
