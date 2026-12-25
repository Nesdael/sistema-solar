import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { exitFree, release, selectBody } from '@/engine/actions'
import { pick, rig } from '@/engine/camera'
import { satLayer } from '@/engine/satLayer'
import { useApp } from '@/store/useApp'

/** Posición del puntero para la tarjeta flotante (sin pasar por React). */
export const pointer = { x: 0, y: 0, /** El cuerpo resaltado se ha señalado en la barra de planetas. */ dock: false }

/** Ratón, rueda y gestos táctiles sobre el lienzo. */
export function Pointer() {
  const el = useThree((s) => s.gl.domElement)
  useEffect(() => {
    const active = new Map<number, { x: number; y: number }>()
    let moved = 0
    let pinch = 0
    let lastTap = { t: 0, id: null as string | null }
    const at = (e: { clientX: number; clientY: number }): { x: number; y: number } => {
      const r = el.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const idle = (): boolean => { const s = useApp.getState(); return s.phase === 'explore' && !s.free && !s.travel && !s.sky }
    const still = (): boolean => idle() && !rig.flying
    const hover = (id: string | null): void => {
      pointer.dock = false
      if (useApp.getState().hovered !== id) useApp.setState({ hovered: id })
      el.style.cursor = id || useApp.getState().satHover ? 'pointer' : active.size ? 'grabbing' : 'grab'
    }
    const down = (e: PointerEvent): void => {
      if (useApp.getState().phase !== 'explore') return
      try { el.setPointerCapture(e.pointerId) } catch { /* puntero ya liberado */ }
      active.set(e.pointerId, at(e))
      if (active.size === 1) moved = 0
      pinch = 0
    }
    const move = (e: PointerEvent): void => {
      const s = useApp.getState()
      const p = at(e)
      pointer.x = p.x
      pointer.y = p.y
      if (s.free && document.pointerLockElement === el) {
        rig.rotate(e.movementX * 0.0022, e.movementY * 0.0022)
        return
      }
      const prev = active.get(e.pointerId)
      if (!prev) {
        if (!still() || e.pointerType !== 'mouse') return
        const sat = satLayer.pick(p.x, p.y, 9)
        if (s.satHover !== sat) useApp.setState({ satHover: sat })
        // Sobre el suelo no hay nada que señalar salvo los rótulos.
        hover(sat || rig.mode === 'geo' ? null : pick(p.x, p.y, 16))
        return
      }
      const dx = p.x - prev.x, dy = p.y - prev.y
      active.set(e.pointerId, p)
      moved += Math.abs(dx) + Math.abs(dy)
      if (active.size === 2) {
        const [a, b] = [...active.values()] as [{ x: number; y: number }, { x: number; y: number }]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch > 0) rig.zoom(pinch / Math.max(d, 1))
        pinch = d
        rig.panBy(dx / rig.height / 2, dy / rig.height / 2)
      } else if (e.buttons & 6 || e.shiftKey) rig.panBy(dx / rig.height, dy / rig.height)
      else rig.rotate((dx / rig.height) * 3.4 * (s.free ? 0.5 : 1), (dy / rig.height) * 3.4 * (s.free ? 0.5 : 1))
      if (moved > 6) { rig.drift = 0; rig.glide = null; hover(null) }
    }
    const up = (e: PointerEvent): void => {
      const tap = active.size === 1 && moved < 6 && e.type === 'pointerup' && e.button === 0
      active.delete(e.pointerId)
      pinch = 0
      if (tap && useApp.getState().pilot && e.pointerType === 'mouse' && document.pointerLockElement !== el) {
        try { void Promise.resolve(el.requestPointerLock()).catch(() => undefined) } catch { /* se gira arrastrando */ }
        return
      }
      if (!tap || !idle()) return
      const p = at(e)
      const now = performance.now()
      // Durante el vuelo del primer clic el cuerpo se mueve: el doble clic recuerda el último.
      const double = now - lastTap.t < 380
      const sat = satLayer.pick(p.x, p.y, e.pointerType === 'mouse' ? 9 : 18)
      if (sat) { useApp.setState({ sat }); return }
      if (rig.mode === 'geo') {
        if (double) rig.zoom(0.35, p)
        lastTap = { t: now, id: null }
        if (useApp.getState().sat) useApp.setState({ sat: null })
        return
      }
      const id = double && lastTap.id ? lastTap.id : pick(p.x, p.y, e.pointerType === 'mouse' ? 16 : 28)
      lastTap = { t: now, id }
      const s = useApp.getState()
      if (s.xray) return
      // Tocar el vacío suelta lo elegido, salvo en pleno vuelo o con un recorrido o una misión en marcha.
      if (!id) { if (s.selected && !double && !rig.flying && !s.tour && !s.mission && !s.event && !s.region && !s.light && s.scale !== 'compare') release(); return }
      selectBody(id, double ? { zoom: 0.62 } : {})
    }
    const wheel = (e: WheelEvent): void => {
      e.preventDefault()
      if (useApp.getState().phase !== 'explore') return
      const d = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY
      rig.zoom(Math.exp(Math.max(-140, Math.min(140, d)) * 0.0021), at(e))
    }
    // Al pasar del lienzo a un nombre, ese nombre ya ha marcado su cuerpo: no se borra.
    const leave = (e: PointerEvent): void => { if (!active.size && !(e.relatedTarget instanceof Element && e.relatedTarget.closest('.label'))) hover(null) }
    const menu = (e: Event): void => e.preventDefault()
    let wasLocked = false
    const lock = (): void => {
      const locked = document.pointerLockElement === el
      // En la nave, soltar el ratón solo devuelve el cursor para usar los mandos.
      if (wasLocked && !locked && useApp.getState().free && !useApp.getState().pilot) exitFree()
      wasLocked = locked
    }
    el.style.touchAction = 'none'
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('contextmenu', menu)
    document.addEventListener('pointerlockchange', lock)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('contextmenu', menu)
      document.removeEventListener('pointerlockchange', lock)
    }
  }, [el])
  return null
}
