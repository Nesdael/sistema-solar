import { useEffect, useRef } from 'react'
import { AU_KM } from '@/astronomy/constants'
import { BODIES, getBody } from '@/data'
import { selectBody } from '@/engine/actions'
import { project, projectPoint, rig } from '@/engine/camera'
import { orbitMarks, type MarkKind } from '@/engine/orbitMarks'
import { world } from '@/engine/world'
import { useT } from '@/i18n'
import { pointer } from '@/scene/Pointer'
import { useApp } from '@/store/useApp'
import { au, km } from './format'
import { OrbitMarks } from './OrbitMarks'

const PRIORITY = { star: 0, planet: 1, dwarf: 2, moon: 3, station: 4, probe: 4, comet: 5, asteroid: 6 } as const
const ORDER = [...BODIES].sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind])

/** Nombres y marcadores en DOM, colocados sin pasar por React en cada fotograma. */
export function Labels() {
  const { l, lang, t } = useT()
  const root = useRef<HTMLDivElement>(null)
  const halo = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const hovered = useApp((s) => (s.hovered === s.selected ? null : s.hovered))
  useEffect(() => {
    const els = new Map([...root.current!.querySelectorAll<HTMLElement>('[data-id]')].map((e) => [e.dataset.id!, e]))
    const widths = new Map([...els].map(([id, e]) => [id, e.offsetWidth]))
    const o = { x: 0, y: 0, z: 0 }, f = { x: 0, y: 0, z: 0 }
    // Colección viva: sigue a los rótulos que React pone y quita.
    const marks = root.current!.getElementsByClassName('orbit-mark') as HTMLCollectionOf<HTMLElement>
    let raf = 0
    const frame = (): void => {
      raf = requestAnimationFrame(frame)
      const s = useApp.getState()
      const boxes: [number, number, number][] = []
      const on = s.showLabels && s.phase === 'explore' && !s.travel && !s.xray
      const focus = s.selected ?? (s.tour && rig.target !== 'center' ? rig.target : null)
      const front = focus ? world.get(focus) : null
      if (front) project(front.data.id, f)
      for (const b of ORDER) {
        const el = els.get(b.id)!
        const w = world.get(b.id)
        let show = on && w.visible && b.id !== focus
        const sat = b.parent !== undefined && b.parent !== 'sun'
        if (show && sat) {
          const p = world.get(b.parent!)
          show = p.px > (b.id === 'moon' ? 34 : 70) && w.camDist < p.camDist * 3 && w.px < rig.height * 0.4
        } else if (show && (b.kind === 'asteroid' || b.kind === 'comet')) show = s.drawer === 'asteroids' || w.px > 4 || w.camDist < rig.cur.dist * 0.6
        if (show && !sat && front && world.mode === 'visual' && rig.mode === 'orbit' && rig.cur.dist < front.radius * 14 && b.kind !== 'planet' && b.kind !== 'star') show = false
        if (show) {
          project(b.id, o)
          show = o.z > 0 && o.x > -20 && o.x < rig.width + 20 && o.y > 0 && o.y < rig.height && w.px < rig.height * 0.7
          // Oculto tras el cuerpo enfocado.
          if (show && front && o.z > f.z && Math.hypot(o.x - f.x, o.y - f.y) < front.px / 2) show = false
        }
        if (show) {
          const r = Math.max(4, w.px / 2)
          const row = world.mode === 'compare'
          const below = row || w.px > 26
          // En la fila comparativa se alternan arriba y abajo para que los mundos pequeños no se pisen.
          const above = row && w.px < 90 && s.compareIds.indexOf(b.id) % 2 === 1
          const dot = !below && w.px <= 7
          const x = below ? o.x - widths.get(b.id)! / 2 : dot ? o.x - 8 : o.x + r * (b.id === 'saturn' ? 2.2 : 1) - 10
          const y = above ? o.y - r - 26 : below ? o.y + r + 6 : o.y - 9
          const wd = widths.get(b.id)!
          if (boxes.some((q) => Math.abs(q[1] - y) < 16 && x < q[0] + q[2] && q[0] < x + wd)) show = false
          else {
            boxes.push([x, y, wd])
            el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
            ;(el.firstElementChild as HTMLElement).style.visibility = dot ? 'visible' : 'hidden'
          }
        }
        el.style.opacity = show ? '1' : '0'
        el.style.pointerEvents = show ? 'auto' : 'none'
      }
      // Rótulos de la órbita: ceden el sitio a los nombres.
      for (const el of marks) {
        const k = el.dataset.mark as MarkKind
        let show = on && orbitMarks.show[k] && orbitMarks.id === el.dataset.body
        if (show) {
          projectPoint(orbitMarks.pos[k], o)
          const wd = el.offsetWidth
          const x = o.x + 14 + wd > rig.width ? o.x - 14 - wd : o.x + 14, y = o.y - 9
          show = o.z > 0 && o.x > 0 && o.x < rig.width && o.y > 0 && o.y < rig.height && !boxes.some((q) => Math.abs(q[1] - y) < 18 && x < q[0] + q[2] && q[0] < x + wd)
          if (show && front && o.z > f.z && Math.hypot(o.x - f.x, o.y - f.y) < front.px / 2) show = false
          if (show) {
            boxes.push([x, y, wd])
            el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
          }
        }
        el.style.opacity = show ? '1' : '0'
      }
      // Durante un vuelo el cuerpo ya no está bajo el puntero: la tarjeta quedaría suelta.
      if (s.hovered && (rig.flying || s.free || s.travel)) useApp.setState({ hovered: null })
      const h = s.hovered === s.selected ? null : s.hovered
      if (h && halo.current && world.get(h).visible) {
        project(h, o)
        const d = Math.max(26, world.get(h).px + 14)
        halo.current.style.width = halo.current.style.height = `${d}px`
        halo.current.style.transform = `translate(${o.x - d / 2}px,${o.y - d / 2}px)`
        halo.current.style.opacity = d < rig.height * 1.1 ? '1' : '0'
      } else if (halo.current) halo.current.style.opacity = '0'
      if (card.current) {
        const cw = card.current.offsetWidth, ch = card.current.offsetHeight
        card.current.style.transform = `translate(${Math.min(pointer.x + 20, rig.width - cw - 12)}px,${Math.min(pointer.y + 20, rig.height - ch - 12)}px)`
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [lang])

  const b = hovered ? getBody(hovered) : null
  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {ORDER.map((x) => (
        <button key={x.id} type="button" tabIndex={-1} onWheel={(e) => rig.zoom(Math.exp(Math.max(-140, Math.min(140, e.deltaY)) * 0.0021))} data-id={x.id} className={`label ${x.kind === 'planet' || x.kind === 'star' ? '' : 'minor'}`} onClick={() => selectBody(x.id)} onPointerEnter={(e) => { pointer.x = e.clientX; pointer.y = e.clientY; useApp.setState({ hovered: x.id }) }} onPointerLeave={() => useApp.setState({ hovered: null })}>
          <i style={{ color: x.color }} />{l(x.name)}
        </button>
      ))}
      <OrbitMarks />
      <div ref={halo} className="halo" />
      {b && (
        <div ref={card} className="glass absolute top-0 left-0 w-56 rounded-xl px-3.5 py-3">
          <div className="font-display text-base font-medium">{l(b.name)}</div>
          <div className="text-xs text-mist">{l(b.subtitle)}</div>
          {b.id !== 'sun' && <div className="mt-2 border-t border-white/10 pt-2 text-[13px]"><span className="text-mist">{t('distSunNow')}</span><div className="tnum">{au(Math.hypot(...world.get(b.id).au), lang)}<span className="block text-xs text-mist">{km(Math.hypot(...world.get(b.id).au) * AU_KM, lang)}</span></div></div>}
        </div>
      )}
    </div>
  )
}
