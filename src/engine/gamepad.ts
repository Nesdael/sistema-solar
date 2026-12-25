/**
 * Mandos (Gamepad API). Módulo aparte: escribe en `PAD` (cámara y nave) y en `gr.stick` (superficie), y usa las mismas
 * acciones que el teclado. Solo gasta tiempo mientras hay un mando conectado.
 */
import { create } from 'zustand'
import { DOCK_IDS } from '@/data'
import { useApp } from '@/store/useApp'
import { enterFree, goOverview, onBump, selectBody } from './actions'
import { PAD, rig } from './camera'
import { assign, brandOf, DEFAULT_MAP, nextRect, PAD_ACTIONS, readMap, shape, type PadAction, type PadBrand, type PadMap } from './padMap'
import { brake, focus, setAuto, usePilot } from './pilot'
import { gr, hop, setFly, turnHead, useGround } from './walk'

interface Prefs { map: PadMap; speed: number; dead: number; invert: boolean; swap: boolean; shake: boolean }
interface PadState extends Prefs {
  /** Nombre del mando conectado, o nulo. */
  name: string | null; brand: PadBrand; standard: boolean; canShake: boolean
  /** Las palancas mueven el foco por los menús en vez de la cámara. */
  menus: boolean
  /** Acción a la espera de que se pulse su botón nuevo. */
  learning: PadAction | null
}
const KEY = 'orbita:mando', BASE: Prefs = { map: DEFAULT_MAP, speed: 1, dead: 0.14, invert: false, swap: false, shake: true }
function read(): Prefs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>, n = (x: unknown, a: number, b: number, d: number): number => (typeof x === 'number' && x >= a && x <= b ? x : d)
    return { map: readMap(v.map), speed: n(v.speed, 0.3, 2.5, 1), dead: n(v.dead, 0.05, 0.4, 0.14), invert: v.invert === true, swap: v.swap === true, shake: v.shake !== false }
  } catch { return { ...BASE } }
}
export const usePad = create<PadState>(() => ({ ...read(), name: null, brand: 'xbox', standard: true, canShake: false, menus: false, learning: null }))
export function setPad(p: Partial<Prefs>): void {
  usePad.setState(p)
  const { map, speed, dead, invert, swap, shake } = usePad.getState()
  try { localStorage.setItem(KEY, JSON.stringify({ map, speed, dead, invert, swap, shake })) } catch { /* sin almacenamiento */ }
}
export const resetPad = (): void => setPad({ ...BASE, map: { ...DEFAULT_MAP } })

let index = -1, frame = 0, last = 0, was: boolean[] = [], repeat = 0, lastShake = 0, stirred = false
const active = (): Gamepad | null => (index < 0 ? null : (navigator.getGamepads()[index] ?? null))

/** Vibración breve. No hace nada sin mando, sin motor o con movimiento reducido. */
export function rumble(strong: number, weak: number, ms: number): void {
  const s = usePad.getState(), a = active()?.vibrationActuator
  if (!a || !s.shake || useApp.getState().reducedMotion) return
  void a.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }).catch(() => undefined)
}

/* ---------- Menús ---------- */
const CONTROLS = 'button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]'
const rectOf = (e: Element): { x: number; y: number; w: number; h: number } => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } }
/** Controles que se pueden usar ahora: los del diálogo abierto o todos los que estén a la vista. */
function controls(): HTMLElement[] {
  const box = [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')].at(-1) ?? document.body
  return [...box.querySelectorAll<HTMLElement>(CONTROLS)].filter((e) => {
    const r = e.getBoundingClientRect()
    if (r.width < 4 || r.height < 4 || e.closest('[inert],[aria-hidden="true"]') || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false
    const x = r.x + r.width / 2, y = r.y + r.height / 2
    // Lo que está fuera de la vista solo cuenta si se llega desplazando su panel.
    const over = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight ? document.elementFromPoint(x, y) : null
    if (over && (e.contains(over) || over.contains(e))) return true
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      if ((p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) || (p.scrollWidth > p.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(p).overflowX))) {
        const b = p.getBoundingClientRect()
        return x < b.left || x > b.right || y < b.top || y > b.bottom
      }
    }
    return false
  })
}
function moveFocus(dx: number, dy: number): void {
  const list = controls(), now = document.activeElement as HTMLElement | null, here = now && list.includes(now) ? now : null
  if (here && dx && here instanceof HTMLInputElement && here.type === 'range') { if (dx > 0) here.stepUp(); else here.stepDown(); here.dispatchEvent(new Event('input', { bubbles: true })); return }
  if (here && dx && here instanceof HTMLSelectElement) { const i = here.selectedIndex + dx; if (i >= 0 && i < here.options.length) { here.selectedIndex = i; here.dispatchEvent(new Event('change', { bubbles: true })) } return }
  const other = here ? list.filter((e) => e !== here && !e.contains(here)) : list
  const el = here ? other[nextRect(rectOf(here), other.map(rectOf), dx, dy)] : (list.find((e) => e.closest('aside,[role="dialog"],main,[role="main"]')) ?? list[0])
  if (!el) return
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function press(): void {
  const el = document.activeElement as HTMLElement | null
  if (!el || el === document.body || !controls().includes(el)) { moveFocus(0, 1); return }
  el.click()
}
/** Lo mismo que la tecla Escape: cada pantalla ya sabe qué cerrar. */
function back(): void {
  const s = useApp.getState()
  if (usePad.getState().menus && !s.modal && !s.searchOpen && !s.drawer) { usePad.setState({ menus: false }); (document.activeElement as HTMLElement | null)?.blur(); return }
  (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }))
}
function scroll(dy: number): void {
  const from = document.activeElement ?? document.body
  let p: Element | null = from
  while (p && !(p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement
  p?.scrollBy(0, dy)
}

/* ---------- Bucle ---------- */
type Where = 'menus' | 'look' | 'ship' | 'walk'
function where(): Where {
  const s = useApp.getState()
  if (usePad.getState().menus || s.phase !== 'explore' || s.modal || s.searchOpen || s.tutorial !== null || s.whatIf !== null || s.observatory || s.life || s.history || s.beyond !== null || s.versus || s.academy !== null) return 'menus'
  return s.walk !== null ? 'walk' : s.free ? 'ship' : 'look'
}
const still = (): void => {
  if (!stirred) return
  stirred = false
  Object.assign(PAD, { x: 0, y: 0, z: 0, roll: 0, fast: 0, slow: 0 }); Object.assign(gr.stick, { forward: 0, right: 0, up: 0 }); gr.pad.fast = gr.pad.slow = 0
}
function step(dir: -1 | 1): void {
  const s = useApp.getState(), i = DOCK_IDS.indexOf(s.selected ?? ''), n = DOCK_IDS.length
  selectBody(DOCK_IDS[i < 0 ? (dir > 0 ? 0 : n - 1) : (i + dir + n) % n]!)
}
/** Lo que hace cada botón al pulsarlo. */
const DO: Partial<Record<PadAction, () => void>> = {
  open: () => { usePad.setState({ menus: true }); moveFocus(0, 1) },
  pause: () => useApp.getState().togglePause(), free: () => { if (!useApp.getState().sky && !useApp.getState().travel) enterFree() }, home: goOverview,
  prev: () => step(-1), next: () => step(1), faster: () => { const s = useApp.getState(); s.setRate(s.rateIndex + 1) }, slower: () => { const s = useApp.getState(); s.setRate(s.rateIndex - 1) },
  orbits: () => useApp.setState((s) => ({ showOrbits: !s.showOrbits })), labels: () => useApp.setState((s) => ({ showLabels: !s.showLabels })),
  focus: () => { if (useApp.getState().pilot) focus() }, brake: () => { if (useApp.getState().pilot) brake() }, view: () => { if (useApp.getState().pilot) usePilot.setState((s) => ({ view: s.view === 'first' ? 'third' : 'first' })) },
  auto: () => { if (!useApp.getState().pilot) return; const s = usePilot.getState(), way = s.craft === 'suit' ? 'home' : 'go'; setAuto(s.auto === way ? null : way) },
  jump: hop, fly: () => setFly(!useGround.getState().fly), lamp: () => useGround.setState((s) => ({ lamp: !s.lamp })),
}

function tick(now: number): void {
  frame = requestAnimationFrame(tick)
  const pad = active(), dt = Math.min(0.06, (now - last) / 1000)
  last = now
  if (!pad || document.hidden) { still(); return }
  const s = usePad.getState(), down = pad.buttons.map((b) => b.pressed || b.value > 0.5), before = was
  was = down
  if (s.learning) {
    const n = down.findIndex((d, i) => d && !before[i])
    if (n >= 0) { setPad({ map: assign(s.map, s.learning, n) }); usePad.setState({ learning: null }) }
    return
  }
  const tap = (n: number): boolean => !!down[n] && !before[n]
  let l = shape(pad.axes[0] ?? 0, pad.axes[1] ?? 0, s.dead), r = shape(pad.axes[2] ?? 0, pad.axes[3] ?? 0, s.dead)
  if (s.swap) [l, r] = [r, l]
  const lt = pad.buttons[6]?.value ?? 0, rt = pad.buttons[7]?.value ?? 0, at = where()
  document.documentElement.classList.toggle('pad', at === 'menus')
  if (tap(s.map.back)) { back(); return }
  if (tap(s.map.menu)) { const menus = at !== 'menus'; usePad.setState({ menus }); if (menus) moveFocus(0, 1); else (document.activeElement as HTMLElement | null)?.blur(); return }
  if (at === 'menus') {
    still()
    if (tap(0)) { press(); return }
    // La cruceta y la palanca izquierda mueven el foco; al mantenerlas, se repite.
    const dx = down[15] || l[0] > 0.45 ? 1 : down[14] || l[0] < -0.45 ? -1 : 0, dy = down[13] || l[1] > 0.45 ? 1 : down[12] || l[1] < -0.45 ? -1 : 0
    if (!dx && !dy) repeat = 0
    else if (!repeat || now > repeat) { repeat = now + (repeat ? 110 : 380); if (Math.abs(l[0]) > Math.abs(l[1]) || !dy) moveFocus(dx, 0); else moveFocus(0, dy) }
    if (r[1]) scroll(r[1] * dt * 1100)
    return
  }
  const turn = s.speed * dt * 2.1, tilt = s.invert ? -1 : 1, set = at
  for (const a of Object.keys(DO) as PadAction[]) if (PAD_ACTIONS[a].set === set && tap(s.map[a])) DO[a]!()
  stirred = true
  if (at === 'walk') {
    Object.assign(gr.stick, { right: l[0], forward: -l[1], up: +!!down[s.map.jump] - +!!down[s.map.sink] }); gr.pad.fast = rt; gr.pad.slow = lt
    if (r[0] || r[1]) turnHead(r[0] * turn, -r[1] * turn * tilt)
    return
  }
  if (at === 'ship') {
    Object.assign(PAD, { x: l[0], y: +!!down[s.map.up] - +!!down[s.map.down], z: l[1], roll: +!!down[s.map.rollR] - +!!down[s.map.rollL], fast: rt, slow: lt })
    if (r[0] || r[1]) rig.rotate(r[0] * turn, r[1] * turn * tilt)
    // Con los motores a fondo, un temblor leve y continuo.
    if (rt > 0.6 && Math.hypot(l[0], l[1]) > 0.3 && now - lastShake > 180) { lastShake = now; rumble(0.05, 0.16 * rt, 200) }
    return
  }
  still()
  if (useApp.getState().travel) return
  if (r[0] || r[1]) rig.rotate(-r[0] * turn, r[1] * turn * tilt)
  if (l[0] || l[1]) { if (rig.mode === 'orbit' || rig.mode === 'geo') rig.panBy(-l[0] * dt * 0.7 * s.speed, -l[1] * dt * 0.7 * s.speed); else rig.rotate(-l[0] * turn, l[1] * turn * tilt) }
  if (rt > 0.04 || lt > 0.04) rig.zoom(Math.exp((lt - rt) * dt * 1.7 * s.speed))
}

/** Empieza a escuchar mandos. Devuelve cómo dejar de hacerlo. */
export function watchPads(onJoin: (name: string) => void, onLeave: () => void): () => void {
  if (typeof navigator === 'undefined' || !('getGamepads' in navigator)) return () => undefined
  const join = (p: Gamepad): void => {
    if (index >= 0 && active()) return
    index = p.index; was = p.buttons.map((b) => b.pressed); last = performance.now()
    usePad.setState({ name: p.id.replace(/\s*\((?:standard|vendor|xinput).*$/i, '').trim() || 'Gamepad', brand: brandOf(p.id), standard: p.mapping === 'standard', canShake: !!p.vibrationActuator })
    cancelAnimationFrame(frame); frame = requestAnimationFrame(tick)
    onJoin(usePad.getState().name!)
  }
  const on = (e: GamepadEvent): void => join(e.gamepad)
  const off = (e: GamepadEvent): void => {
    if (e.gamepad.index !== index) return
    stop(); onLeave()
    const other = navigator.getGamepads().find((g) => g && g.index !== e.gamepad.index)
    if (other) join(other)
  }
  const stop = (): void => { cancelAnimationFrame(frame); index = -1; was = []; still(); document.documentElement.classList.remove('pad'); usePad.setState({ name: null, menus: false, learning: null }) }
  addEventListener('gamepadconnected', on); addEventListener('gamepaddisconnected', off)
  onBump.fire = () => rumble(0.7, 0.35, 240)
  // Un toque suave al llegar de un viaje.
  const land = useApp.subscribe((s, p) => { if (s.arrival && !p.arrival) rumble(0.35, 0.2, 320) })
  const already = navigator.getGamepads().find((g) => g)
  if (already) join(already)
  return () => { land(); onBump.fire = () => undefined; removeEventListener('gamepadconnected', on); removeEventListener('gamepaddisconnected', off); stop() }
}
