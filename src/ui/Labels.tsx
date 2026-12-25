import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { AU_KM } from '@/astronomy/constants'
import { BODIES, getBody, type BodyData } from '@/data'
import { goToPlace, selectBody } from '@/engine/actions'
import { project, projectPoint, rig } from '@/engine/camera'
import { usePilot } from '@/engine/pilot'
import { clock } from '@/engine/clock'
import { depthScale, GROUP_OF, inside, overlaps, placeLabel, SLOT, type Anchor, type Box, type Disc, type Slot, type Spot } from '@/engine/labelLayout'
import { localDirection } from '@/engine/cyclones'
import { groundLabels, worldLabels, type GroundLabel } from '@/engine/ground'
import { orbitMarks, type MarkKind } from '@/engine/orbitMarks'
import { canVisit, isHidden, shapeOf } from '@/engine/surfaces'
import { isMinorCraft, world } from '@/engine/world'
import { useT } from '@/i18n'
import { pointer } from '@/scene/Pointer'
import { useApp } from '@/store/useApp'
import { au, km } from './format'
import { OrbitMarks } from './OrbitMarks'
import { RegionMarks } from './RegionMarks'
import { CosmosMarks } from './Scales'
import { SystemMarks } from './Stars'
import { deep, GAL_TO_SCENE } from '@/engine/deep'
import { DEEP_LABELS } from '@/data/cosmos'
import { regionMarks } from '@/engine/regionMarks'
import { SITE_COLOR } from './WorldPanel'

const centre = new THREE.Vector3(), ray = new THREE.Vector3()
const PRIORITY = { star: 0, planet: 1, dwarf: 2, tno: 2, moon: 3, station: 4, probe: 4, comet: 5, interstellar: 5, asteroid: 6 } as const
// Dentro de cada tipo, los más grandes eligen sitio antes.
const ORDER = [...BODIES].sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind] || b.radiusKm - a.radiusKm)

const SIDE: Slot[] = [SLOT.right, SLOT.left, SLOT.below, SLOT.above]
const UNDER: Slot[] = [SLOT.below, SLOT.above, SLOT.right, SLOT.left]
const OVER: Slot[] = [SLOT.above, SLOT.below]
/** Lo que un nombre no puede pisar. Los diálogos no cuentan: ya oscurecen toda la escena. */
const COVERS = '.glass:not([role=dialog]):not([data-card]), [data-cover]'

interface Tag { text: HTMLElement; key: string; w: number; h: number; slot: Slot | null; on: boolean; dx: number; dy: number; box: Box }

const spot = new THREE.Vector3()
/** Rótulos geográficos a la vez, según el tamaño de la pantalla. */
const placeLimit = (): number => (innerWidth < 900 ? 12 : 26)

/** Nombres y marcadores en DOM, colocados sin pasar por React en cada fotograma. */
export function Labels() {
  const { l, lang, t } = useT()
  const root = useRef<HTMLDivElement>(null)
  const halo = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const backdrop = useApp((s) => s.labelView.backdrop)
  const [places, setPlaces] = useState<GroundLabel[]>([])
  const placesNow = useRef(places)
  placesNow.current = places
  const hovered = useApp((s) => (s.hovered === s.selected ? null : s.hovered))
  useEffect(() => {
    const els = new Map([...root.current!.querySelectorAll<HTMLElement>('[data-id]')].map((e) => [e.dataset.id!, e]))
    const tags = new WeakMap<HTMLElement, Tag>()
    /** Textos visibles ahora mismo, donde están dibujados. */
    const drawn = new Set<Tag>()
    const o = { x: 0, y: 0, z: 0 }
    // Colección viva: sigue a los rótulos que React pone y quita.
    const marks = root.current!.getElementsByClassName('orbit-mark') as HTMLCollectionOf<HTMLElement>
    const spots = root.current!.getElementsByClassName('region-mark') as HTMLCollectionOf<HTMLElement>
    const towns = root.current!.getElementsByClassName('place') as HTMLCollectionOf<HTMLElement>
    const far = root.current!.getElementsByClassName('cosmos-mark') as HTMLCollectionOf<HTMLElement>
    let raf = 0, last = 0, listed = -Infinity, scanned = -Infinity, fonts = 0
    let panels: Box[] = []
    let fast = false
    void document.fonts?.ready.then(() => { fonts++ })

    /** Ajusta el tamaño de letra y mide el texto solo cuando algo cambia. */
    const size = (el: HTMLElement, px: number): Tag => {
      let g = tags.get(el)
      if (!g) tags.set(el, g = { text: el.querySelector<HTMLElement>('.tag')!, key: '', w: 0, h: 0, slot: null, on: false, dx: 0, dy: 0, box: { x: 0, y: 0, w: 0, h: 0 } })
      const fs = Math.max(10.5, Math.round(px * 2) / 2)
      const key = `${fs}|${fonts}|${g.text.textContent}`
      if (g.key !== key) {
        el.style.fontSize = `${fs}px`
        g.key = key
        g.w = g.text.offsetWidth
        g.h = g.text.offsetHeight
      }
      return g
    }
    const put = (el: HTMLElement, g: Tag, a: Disc, spot: Spot, k: number): void => {
      const dx = spot.box.x - a.x, dy = spot.box.y - a.y
      // Al cambiar de lado se desliza. No al aparecer ni con el tiempo acelerado: iría por detrás de su cuerpo.
      const near = !g.on || fast || (g.slot === spot.slot && Math.hypot(dx - g.dx, dy - g.dy) < 3)
      g.dx = near ? dx : g.dx + (dx - g.dx) * k
      g.dy = near ? dy : g.dy + (dy - g.dy) * k
      g.box = { ...spot.box, x: a.x + g.dx, y: a.y + g.dy }
      // Si al deslizarse pisara otro nombre, salta directo a su sitio.
      if (!near) for (const q of drawn) if (q !== g && overlaps(g.box, q.box)) {
        g.dx = dx
        g.dy = dy
        g.box = spot.box
        break
      }
      g.slot = spot.slot
      el.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px)`
      g.text.style.translate = `${g.dx.toFixed(1)}px ${g.dy.toFixed(1)}px`
    }
    const toggle = (el: HTMLElement, on: boolean): void => {
      const g = tags.get(el)
      if (!g || g.on === on) return
      g.on = on
      if (on) drawn.add(g)
      else {
        drawn.delete(g)
        g.slot = null
      }
      el.classList.toggle('on', on)
    }

    const frame = (now: number): void => {
      raf = requestAnimationFrame(frame)
      const s = useApp.getState()
      const k = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) * 14)
      last = now
      const view = s.labelView
      fast = !clock.paused && Math.abs(clock.rate) >= 86400
      const on = s.showLabels && s.phase === 'explore' && !s.travel && !s.xray && !s.sky
      const low = rig.mode === 'geo'
      if (s.phase === 'explore' && now - scanned > 150) {
        scanned = now
        panels = [...document.querySelectorAll(COVERS)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0).map((r) => ({ x: r.left - 3, y: r.top - 3, w: r.width + 6, h: r.height + 6 }))
        rig.setPanels(panels)
      }
      const W = rig.width, H = rig.height
      const focus = s.selected ?? (s.tour && rig.target !== 'center' ? rig.target : null)
      const front = focus ? world.get(focus) : null
      const ref = rig.mode === 'free' ? rig.clearance * 6 : rig.camera.position.length()

      // 1. Discos que pueden tapar a otros, con su profundidad.
      const solid: (Disc & { z: number; id: string })[] = []
      if (on) for (const w of world.bodies) {
        if (!w.visible || w.px < 10) continue
        project(w.data.id, o)
        if (o.z > 0) solid.push({ x: o.x, y: o.y, z: o.z, r: w.px / 2, id: w.data.id })
      }
      // A ras de suelo el mundo no cabe en un disco: se mira si la línea hasta el cuerpo lo atraviesa.
      const ground = front?.host ? world.get(front.host) : null
      const sunk = (id: string): boolean => {
        if (!ground || !id || id === ground.data.id) return false
        const c = world.relative(ground.pos, centre).sub(rig.camera.position), d = world.relative(world.get(id).pos, ray).sub(rig.camera.position), L = d.length(), t = c.dot(d.divideScalar(L))
        return t > 0 && t < L && c.lengthSq() - t * t < (ground.radius * 0.985) ** 2
      }
      const blocked = (id: string): boolean => (id !== focus && sunk(id)) || solid.some((d) => d.id !== id && o.z > d.z && Math.hypot(o.x - d.x, o.y - d.y) < d.r * 0.98)

      // 2. Qué cuerpos pueden llevar nombre.
      const list: { b: BodyData; a: Anchor; px: number; dist: number }[] = []
      for (const b of ORDER) {
        const w = world.get(b.id)
        let show = on && !low && deep.solar && w.visible && !view.off.includes(GROUP_OF[b.kind]) && !view.hidden.includes(b.id) && !(s.pilot && (b.id === usePilot.getState().dest || !['star', 'planet', 'dwarf', 'moon'].includes(b.kind)))
        const sat = b.parent !== undefined && b.parent !== 'sun'
        if (show && b.id === focus) show = w.px < H * 0.3
        else if (show && sat && world.mode !== 'compare') {
          const p = world.get(b.parent!)
          show = p.px > (b.id === 'moon' ? 34 : 70) && w.camDist < p.camDist * 3 && w.px < H * 0.4
        } else if (show && (b.kind === 'asteroid' || b.kind === 'comet' || b.kind === 'interstellar' || (b.kind === 'probe' && isMinorCraft(b.id)))) show = (b.kind === 'probe' && s.drawer === 'missions') || s.drawer === 'asteroids' || w.px > 4 || w.camDist < rig.cur.dist * 0.6
        if (show && b.id !== focus && !sat && front && world.mode === 'visual' && rig.mode === 'orbit' && rig.cur.dist < front.radius * 14 && b.kind !== 'planet' && b.kind !== 'star') show = false
        if (s.event === 'apophis' && b.id === 'apophis') show = on && w.visible
        if (show) {
          project(b.id, o)
          show = o.z > 0 && o.x > 0 && o.x < W && o.y > 0 && o.y < H && w.px < H * 0.7 && !blocked(b.id) && !(w.px < 26 && panels.some((q) => inside(q, o.x, o.y)))
        }
        if (show) {
          const r = Math.max(5, w.px / 2)
          list.push({ b, a: { x: o.x, y: o.y, r, rx: r * (b.id === 'saturn' && w.px > 7 ? 2.2 : w.reach) }, px: w.px, dist: w.camDist })
        } else toggle(els.get(b.id)!, false)
      }

      // 3. Sitio para cada uno: primero el seleccionado y el señalado.
      const rank = (id: string): number => (id === focus ? 0 : id === s.hovered ? 1 : 2)
      if (focus || s.hovered) list.sort((p, q) => rank(p.b.id) - rank(q.b.id))
      const taken = [...panels]
      const discs = list.map((x) => x.a)
      const area = { w: W, h: H, taken, discs }
      const row = world.mode === 'compare'
      for (const { b, a, px, dist } of list) {
        const el = els.get(b.id)!
        const major = b.kind === 'planet' || b.kind === 'star'
        const g = size(el, (b.id === focus ? 13.5 : major ? 13 : 11.5) * (row ? 1 : depthScale(dist, ref)) * view.size)
        // En la fila comparativa se alternan arriba y abajo para que los mundos pequeños no se pisen.
        const order = row ? (px < 90 && s.compareIds.indexOf(b.id) % 2 === 1 ? OVER : UNDER) : px > 26 ? UNDER : SIDE
        const spot = placeLabel(a, g.w, g.h, order, g.slot, area)
        if (spot) {
          taken.push(spot.box)
          put(el, g, a, spot, k)
          el.classList.toggle('dot', px <= 7)
          el.classList.toggle('chosen', b.id === focus)
        }
        toggle(el, spot !== null)
      }

      // 4. Rótulos de la órbita: mismas reglas, pero ceden el sitio a los nombres.
      for (const el of marks) {
        const m = el.dataset.mark as MarkKind
        let show = on && !low && orbitMarks.show[m] && orbitMarks.id === el.dataset.body
        if (show) {
          projectPoint(orbitMarks.pos[m], o)
          show = o.z > 0 && o.x > 0 && o.x < W && o.y > 0 && o.y < H && !blocked('') && !panels.some((q) => inside(q, o.x, o.y))
        }
        if (show) {
          const a = { x: o.x, y: o.y, r: 9, rx: 9 }
          const g = size(el, 11.5 * view.size)
          const spot = placeLabel(a, g.w, g.h, SIDE, g.slot, area)
          show = spot !== null
          if (spot) {
            taken.push(spot.box)
            put(el, g, a, spot, k)
          }
        }
        toggle(el, show)
      }

      // Estrellas, galaxias y cúmulos: la dirección se calcula desde la cámara, en pársecs.
      for (const el of far) {
        const p = DEEP_LABELS[Number(el.dataset.i)]!, mine = s.deep === p.id
        let show = on && rig.mode === 'deep' && ((deep.pc > p.from && deep.pc < p.to) || mine) && !(mine && deep.target?.fit && deep.pc < deep.target.fit * 3) && !deep.near
        if (show) {
          const c = deep.cam
          spot.set(p.pos[0] - c[0], p.pos[1] - c[1], p.pos[2] - c[2]).applyMatrix3(GAL_TO_SCENE).normalize().multiplyScalar(rig.cur.dist).add(rig.camera.position)
          projectPoint([spot.x, spot.y, spot.z], o)
          show = o.z > 0 && o.x > 0 && o.x < W && o.y > 0 && o.y < H && !panels.some((q) => inside(q, o.x, o.y))
        }
        if (show) {
          const a = { x: o.x, y: o.y, r: 6, rx: 6 }, g = size(el, (mine ? 13.5 : 12) * view.size), at = placeLabel(a, g.w, g.h, SIDE, g.slot, area)
          show = at !== null
          if (at) {
            taken.push(at.box)
            put(el, g, a, at, k)
            el.classList.toggle('chosen', mine)
          }
        }
        toggle(el, show)
      }

      // Rótulos de la región visitada.
      for (const el of spots) {
        const at = regionMarks.get(el.dataset.key!)
        let show = on && !low && at !== undefined
        if (show) {
          projectPoint(at!, o)
          show = o.z > 0 && o.x > 0 && o.x < W && o.y > 0 && o.y < H && !panels.some((q) => inside(q, o.x, o.y))
        }
        if (show) {
          const a = { x: o.x, y: o.y, r: 9, rx: 9 }, g = size(el, 12.5 * view.size), spot = placeLabel(a, g.w, g.h, SIDE, g.slot, area)
          show = spot !== null
          if (spot) {
            taken.push(spot.box)
            put(el, g, a, spot, k)
          }
        }
        toggle(el, show)
      }

      // 5. Lugares del mundo más próximo. La lista se renueva unas veces por segundo; la posición, en cada fotograma.
      const home = low ? rig.geoBody : canVisit(rig.target) ? rig.target : 'earth', e = world.get(home), [wide, tall] = shapeOf(home)
      const layers = home === 'earth' ? s.geoView.borders || s.geoView.grid : !isHidden(home, s) && (s.worldView.sites || s.worldView.names)
      const terra = s.phase === 'explore' && !s.travel && !s.xray && world.mode !== 'compare' && e.visible && e.px > (home === 'earth' ? 260 : 190) && !s.sky && (layers || s.place !== null || (low && home === 'earth'))
      if (now - listed > 220) {
        listed = now
        const next = !terra ? [] : home === 'earth' ? groundLabels(s.geoView, s.place, placeLimit()) : worldLabels(home, s.worldView, s.place, placeLimit() * 2)
        const cur = placesNow.current
        for (const g of drawn) if (!g.text.isConnected) drawn.delete(g)
        if (next.length !== cur.length || next.some((p, i) => p.key !== cur[i]!.key || p.kind === 'line')) setPlaces(next)
      }
      for (const el of towns) {
        const p = placesNow.current[Number(el.dataset.i)]
        let show = terra && p !== undefined && p.key === el.dataset.key
        if (show && p) {
          const [x, y, z] = localDirection(p.place.lon, p.place.lat)
          spot.set(x * wide, y * tall, z * wide).applyQuaternion(e.quat).multiplyScalar(e.radius)
          projectPoint([e.pos[0] + spot.x, e.pos[1] + spot.y, e.pos[2] + spot.z], o)
          show = o.z > 0 && o.x > 0 && o.x < W && o.y > 0 && o.y < H && !panels.some((b) => inside(b, o.x, o.y))
        }
        if (show && p) {
          const free = p.kind === 'country' || p.kind === 'line' || p.kind === 'region'
          const g = size(el, (p.kind === 'pin' ? 14.5 : p.kind === 'country' ? 12.5 : p.place.pop > 1e6 ? 13 : 11.5) * view.size)
          // Países, regiones y paralelos no llevan punto: su nombre va centrado en el sitio.
          const a = free ? { x: o.x - g.w / 2, y: o.y, r: 0, rx: 0 } : { x: o.x, y: o.y, r: 5, rx: 5 }
          const at = placeLabel(a, g.w, g.h, SIDE, g.slot, area)
          show = at !== null
          if (at) {
            taken.push(at.box)
            put(el, g, a, at, k)
          }
        }
        toggle(el, show)
      }

      // Durante un vuelo el cuerpo ya no está bajo el puntero: la tarjeta quedaría suelta.
      if (s.hovered && (rig.flying || s.free || s.travel)) useApp.setState({ hovered: null })
      const h = s.hovered === s.selected ? null : s.hovered
      if (h && halo.current && world.get(h).visible) {
        project(h, o)
        const d = Math.max(26, world.get(h).px + 14)
        halo.current.style.width = halo.current.style.height = `${d}px`
        halo.current.style.transform = `translate(${o.x - d / 2}px,${o.y - d / 2}px)`
        halo.current.style.opacity = d < H * 1.1 ? '1' : '0'
      } else if (halo.current) halo.current.style.opacity = '0'
      if (card.current) {
        const cw = card.current.offsetWidth, ch = card.current.offsetHeight
        card.current.style.transform = `translate(${Math.min(pointer.x + 20, W - cw - 12)}px,${Math.min(pointer.y + 20, H - ch - 12)}px)`
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  // La tarjeta sigue al puntero en la escena; desde la barra de planetas solo se resalta el cuerpo.
  const b = hovered && !pointer.dock ? getBody(hovered) : null
  return (
    <div ref={root} className={`pointer-events-none fixed inset-0 z-10 overflow-hidden ${backdrop ? 'backed' : ''}`}>
      {ORDER.map((x) => (
        <button key={x.id} type="button" tabIndex={-1} onWheel={(e) => rig.zoom(Math.exp(Math.max(-140, Math.min(140, e.deltaY)) * 0.0021))} data-id={x.id} className={`label ${x.kind === 'planet' || x.kind === 'star' ? '' : 'minor'}`} onClick={() => selectBody(x.id)} onPointerMove={(e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.dock = false; if (useApp.getState().hovered !== x.id && !rig.flying) useApp.setState({ hovered: x.id }) }} onPointerLeave={() => useApp.setState({ hovered: null })}>
          <i style={{ color: x.color }} /><span className="tag">{l(x.name)}</span>
        </button>
      ))}
      <OrbitMarks />
      <RegionMarks />
      <CosmosMarks />
      <SystemMarks />
      {places.map((p, i) => p.kind === 'city' || p.kind === 'site' || p.kind === 'region'
        ? <button key={p.key} type="button" tabIndex={-1} data-i={i} data-key={p.key} className={`label minor place ${p.kind === 'region' ? 'region' : 'dot'}`} onWheel={(e) => rig.zoom(Math.exp(Math.max(-140, Math.min(140, e.deltaY)) * 0.0021), { x: e.clientX, y: e.clientY })} onClick={() => goToPlace(p.place)}>{p.kind !== 'region' && <i style={p.place.site && { color: SITE_COLOR[p.place.site.kind] }} />}<span className="tag">{l(p.place.name)}</span></button>
        : <span key={p.key} data-i={i} data-key={p.key} className={`label place ${p.kind === 'pin' ? 'chosen dot' : `minor ${p.kind}`}`}>{p.kind === 'pin' && <i />}<span className="tag">{l(p.place.name)}</span></span>)}
      <div ref={halo} className="halo" />
      {b && (
        <div ref={card} data-card className="glass absolute top-0 left-0 w-56 rounded-xl px-3.5 py-3">
          <div className="font-display text-base font-medium">{l(b.name)}</div>
          <div className="text-xs text-mist">{l(b.subtitle)}</div>
          {b.id !== 'sun' && <div className="mt-2 border-t border-white/10 pt-2 text-[0.8125rem]"><span className="text-mist">{t('distSunNow')}</span><div className="tnum">{au(Math.hypot(...world.get(b.id).au), lang)}<span className="block text-xs text-mist">{km(Math.hypot(...world.get(b.id).au) * AU_KM, lang)}</span></div></div>}
        </div>
      )}
    </div>
  )
}
