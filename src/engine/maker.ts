/** El creador en marcha: diseño abierto, sistemas guardados, archivos, enlaces y ensayo de estabilidad. */
import { create } from 'zustand'
import { AU_KM } from '@/astronomy/constants'
import { Gravity } from '@/astronomy/gravity'
import { buildSystem, design, framing, makePiece, packSystem, parseSystem, randomSystem, readSystem, tidyPiece, unpackSystem, writeSystem, type Kind, type Piece, type System } from '@/data/maker'
import type { L } from '@/data/types'
import { useApp } from '@/store/useApp'
import { bodies, bodyOf, lab, openScenario, useLab } from './lab'

export const CREATOR = 'creator'
export interface Trial { running: boolean; /** Días simulados. */ days: number; hits: { a: string; b: string }[]; lost: string[] }
interface MakerState { def: System; saved: System[]; trial: Trial | null; message: L | null; /** Diseños anteriores, para deshacer. */ undo: System[] }

const DRAFT = 'orbita:creador', KEEP = 'orbita:sistemas', MAX_SAVED = 30
const stored = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
const store = (k: string, v: unknown): boolean => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }
const outer = (s: System): object => JSON.parse(writeSystem(s)) as object
const good = (v: unknown): System[] => { const r = readSystem(v); return 'ok' in r ? [r.ok] : [] }
function first(): System {
  const last = good(stored(DRAFT))[0]
  return last ?? randomSystem('ORBITA')
}
const list = stored(KEEP)
export const useMaker = create<MakerState>()(() => ({ def: first(), saved: Array.isArray(list) ? list.flatMap(good) : [], trial: null, message: null, undo: [] }))
design.def = useMaker.getState().def

/** Días de estela cuando se sigue a un mundo de cerca. */
const CLOSE = 3
let ticket = 0, lastEdit = { key: '', t: 0 }
/** Dirección hacia la estrella desde el mundo que se sigue. */
function sunSide(): number {
  const b = bodyOf(useLab.getState().focus), sun = bodies().find((x) => x.lum > 0)
  return b && sun && b !== sun ? Math.atan2(b.p[1] - sun.p[1], sun.p[0] - b.p[0]) : 0
}
/** Cambia el diseño y vuelve a empezar la simulación. `frame`: encuadra el sistema entero. */
function apply(def: System, o: { frame?: boolean; select?: string | null; undo?: boolean } = {}): void {
  const old = useMaker.getState(), chosen = o.select === undefined ? useLab.getState().selected : o.select
  design.def = def
  ticket++
  useMaker.setState({ def, trial: null, message: null, undo: o.undo === false ? old.undo : [...old.undo, old.def].slice(-40) })
  store(DRAFT, outer(def))
  if (useApp.getState().whatIf !== CREATOR && useLab.getState().id !== CREATOR) return
  const before = sunSide()
  openScenario(CREATOR)
  // Al volver al principio, el mundo que se sigue está en otro punto de su órbita: la cámara conserva el lado iluminado.
  const turn = sunSide() - before
  if (!o.frame) { lab.cam.yaw += turn; lab.cam.goal.yaw += turn }
  if (o.frame) { const f = framing(def); useLab.setState({ rate: f.rate, focus: 'center' }); lab.cam.goal.dist = f.dist }
  if (!o.frame && bodyOf(useLab.getState().focus)) lab.span = CLOSE
  useLab.setState({ selected: def.pieces.some((p) => p.id === chosen) ? chosen : null })
}
/** Cambiar una pieza ya no es «el sistema de esta semilla». */
const edited = (s: System, pieces: Piece[]): System => ({ ...s, seed: '', pieces })

export const generate = (seed: string): void => apply(randomSystem(seed.trim().slice(0, 40) || 'ORBITA'), { frame: true, select: null })
/** Semilla nueva, corta y fácil de escribir. */
export const anySeed = (): string => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('')
export function addPiece(kind: Kind): void {
  const s = useMaker.getState().def, p = makePiece(s, kind, useLab.getState().selected ?? undefined)
  if (!p) { useMaker.setState({ message: s.pieces.length >= 40 ? ['No caben más de 40 piezas.', 'No more than 40 pieces fit.'] : ['Para añadir una luna hace falta un planeta.', 'You need a planet before adding a moon.'] }); return }
  apply(edited(s, [...s.pieces, p]), { select: p.id })
  // Que quepa en la vista, si se estaba mirando el sistema entero.
  if (useLab.getState().focus === 'center' && p.kind !== 'moon') lab.cam.goal.dist = Math.max(lab.cam.goal.dist, p.a * 1.7)
}
export function editPiece(id: string, change: Partial<Piece>): void {
  const s = useMaker.getState().def, key = id + Object.keys(change).join(), t = performance.now(), going = key === lastEdit.key && t - lastEdit.t < 900
  lastEdit = { key, t }
  // Mover una barra es un solo cambio que deshacer.
  apply(edited(s, s.pieces.map((p) => (p.id === id ? tidyPiece({ ...p, ...change }) : p))), { undo: !going })
}
/** Quita una pieza y sus lunas. La última estrella no se puede quitar. */
export function dropPiece(id: string): void {
  const s = useMaker.getState().def, p = s.pieces.find((x) => x.id === id)
  if (!p) return
  if (p.kind === 'star' && s.pieces.filter((x) => x.kind === 'star').length < 2) { useMaker.setState({ message: ['El sistema necesita al menos una estrella.', 'The system needs at least one star.'] }); return }
  apply(edited(s, s.pieces.filter((x) => x.id !== id && x.around !== id)), { select: null })
}
/** Se acerca a una pieza y la sigue; con `null`, vuelve a mostrar el sistema entero. */
export function approach(id: string | null): void {
  const b = bodyOf(id), sun = bodies().find((x) => x.lum > 0)
  useLab.setState({ focus: b ? b.id : 'center' })
  lab.past = []
  lab.future = null
  if (!b) { const f = framing(design.def); lab.cam.goal.dist = f.dist; lab.cam.goal.pitch = 0.7; lab.span = f.trail; useLab.setState({ rate: f.rate }); return }
  // De cerca, el tiempo va despacio.
  lab.span = CLOSE
  useLab.setState({ rate: 0.1 })
  // Por el lado iluminado y a unos pocos radios.
  const full = 2 * Math.PI, yaw = b.lum || !sun ? lab.cam.yaw : Math.atan2(b.p[1] - sun.p[1], sun.p[0] - b.p[0]) + 0.75
  Object.assign(lab.cam.goal, { yaw: yaw + Math.round((lab.cam.yaw - yaw) / full) * full, pitch: 0.35, dist: (b.r / AU_KM) * (b.world?.ring ? 7 : 5) })
}
export const rename = (name: string): void => { const s = useMaker.getState().def; apply({ ...s, seed: '', name: name.slice(0, 40) }) }
export const blank = (): void => { const s: System = { name: '', seed: '', pieces: [] }, star = makePiece(s, 'star')!; apply({ ...s, pieces: [star] }, { frame: true, select: null }) }
export function undo(): void {
  const all = useMaker.getState().undo, last = all.at(-1)
  if (!last) return
  useMaker.setState({ undo: all.slice(0, -1) })
  apply(last, { undo: false })
}

export function keepSystem(): void {
  const { def, saved } = useMaker.getState(), next = [def, ...saved.filter((s) => s.name !== def.name)].slice(0, MAX_SAVED), ok = store(KEEP, next.map(outer))
  useMaker.setState({ saved: next, message: ok ? ['Guardado en este navegador.', 'Saved in this browser.'] : ['No se ha podido guardar: el navegador no deja sitio.', 'Could not save: the browser has no room.'] })
}
export const openKept = (s: System): void => apply(s, { frame: true, select: null })
export function forget(s: System): void { const saved = useMaker.getState().saved.filter((x) => x !== s); store(KEEP, saved.map(outer)); useMaker.setState({ saved }) }

export function exportSystem(): void {
  const { def } = useMaker.getState(), a = document.createElement('a'), url = URL.createObjectURL(new Blob([writeSystem(def)], { type: 'application/json' }))
  a.href = url
  a.download = `${(def.name || 'sistema').normalize('NFD').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
export async function importSystem(file: File): Promise<void> {
  const r = file.size > 300000 ? { error: ['El archivo es demasiado grande.', 'The file is too large.'] as L } : parseSystem(await file.text().catch(() => ''))
  if ('ok' in r) apply(r.ok, { frame: true, select: null }); else useMaker.setState({ message: r.error })
}
/** Texto del sistema para la dirección web. */
export const packed = (): string => packSystem(useMaker.getState().def)
/** Abre el sistema que viene en una dirección. */
export function openPacked(t: string): void {
  const s = unpackSystem(t)
  if (s) apply(s, { frame: true, select: null }); else useMaker.setState({ message: ['El enlace está incompleto: se muestra tu último sistema.', 'The link is incomplete: showing your last system.'] })
}

/** Calcula el futuro del sistema durante unos segundos y cuenta quién choca o se escapa. */
export async function tryOut(seconds = 4): Promise<void> {
  const mine = ++ticket, { def } = useMaker.getState(), g = new Gravity(buildSystem(def).filter((b) => b.m > 0)), far = Math.max(...def.pieces.map((p) => p.a)) * 6
  const read = (running: boolean): Trial => {
    const stars = g.bodies.filter((b) => def.pieces.find((p) => p.id === b.id)?.kind === 'star'), lost: string[] = []
    for (const p of def.pieces) {
      const b = g.bodies.find((x) => x.id === p.id), h = p.around ? g.bodies.find((x) => x.id === p.around) : stars[0]
      if (!b || !h || b === h) continue
      const d = Math.hypot(b.p[0] - h.p[0], b.p[1] - h.p[1], b.p[2] - h.p[2])
      if (d > (p.around ? p.a * 12 : far)) lost.push(p.id)
    }
    return { running, days: g.t, hits: g.impacts.map((i) => ({ a: i.into, b: i.gone })), lost }
  }
  useMaker.setState({ trial: read(true) })
  for (const end = performance.now() + seconds * 1000; performance.now() < end;) {
    const t = performance.now()
    while (performance.now() - t < 7) g.advance(1e7, 200)
    await new Promise((r) => { requestAnimationFrame(r) })
    if (mine !== ticket) return
    useMaker.setState({ trial: read(true) })
  }
  useMaker.setState({ trial: read(false) })
}
