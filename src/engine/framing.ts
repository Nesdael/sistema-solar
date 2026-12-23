/**
 * Encuadre de la vista general: busca la distancia, la inclinación y el centro con los que
 * la órbita más lejana cabe en la parte de la pantalla que dejan libre los paneles.
 * Cálculo puro, sin cámara ni DOM.
 */
import type { Box } from './labelLayout'

export interface Fit {
  dist: number
  pitch: number
  /** Centro del hueco libre, en píxeles. */
  cx: number
  cy: number
}
interface Screen { w: number; h: number; fov: number; radius: number }

const GAP = 14
const MIN_PITCH = 0.36
const MAX_PITCH = 1.02
const SAMPLES = 72
const RING = Array.from({ length: SAMPLES }, (_, i) => [Math.sin((i / SAMPLES) * Math.PI * 2), Math.cos((i / SAMPLES) * Math.PI * 2)] as const)

/** Separa los paneles en bordes, que reducen el hueco, y esquinas, que solo hay que esquivar. */
export function freeArea(panels: readonly Box[], w: number, h: number): { area: Box; corners: Box[] } {
  let left = GAP, right = w - GAP, top = GAP, bottom = h - GAP
  const corners: Box[] = []
  for (const p of panels) {
    const x2 = p.x + p.w, y2 = p.y + p.h
    if (p.x < w / 2 && x2 > w / 2) {
      // Un panel que ocupa media pantalla no deja hueco que buscar.
      if (p.h > h * 0.5) continue
      if (p.y + p.h / 2 < h / 2) top = Math.max(top, y2 + GAP)
      else bottom = Math.min(bottom, p.y - GAP)
    } else if (p.y < h / 2 && y2 > h / 2) {
      if (p.w > w * 0.45) continue
      if (x2 < w / 2) left = Math.max(left, x2 + GAP)
      else right = Math.min(right, p.x - GAP)
    } else corners.push({ x: p.x - GAP, y: p.y - GAP, w: p.w + GAP * 2, h: p.h + GAP * 2 })
  }
  return { area: { x: left, y: top, w: Math.max(1, right - left), h: Math.max(1, bottom - top) }, corners }
}

const focal = (s: Screen): number => s.h / 2 / Math.tan((s.fov * Math.PI) / 360)

/** Cuánto baja el centro del dibujo respecto al Sol: la mitad cercana de la órbita se ve más grande. */
export function ringDrop(s: Screen, dist: number, pitch: number): number {
  const c = s.radius * Math.cos(pitch), f = (focal(s) * s.radius * Math.sin(pitch)) / 2
  return f / Math.max(dist - c, dist * 0.2) - f / (dist + c)
}

/** Si la órbita entera queda dentro del hueco y sin tocar ningún panel. */
function fits(s: Screen, area: Box, corners: readonly Box[], dist: number, pitch: number): boolean {
  const k = focal(s) * s.radius, sn = Math.sin(pitch), cs = Math.cos(pitch) * s.radius
  const cx = area.x + area.w / 2, cy = area.y + area.h / 2 - ringDrop(s, dist, pitch)
  for (const [a, b] of RING) {
    const z = dist - cs * b
    if (z <= dist * 0.05) return false
    const x = cx + (k * a) / z, y = cy + (k * sn * b) / z
    if (x < area.x || x > area.x + area.w || y < area.y || y > area.y + area.h) return false
    for (const q of corners) if (x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h) return false
  }
  return true
}

export function fitOverview(s: Screen, panels: readonly Box[]): Fit {
  const { area, corners } = freeArea(panels, s.w, s.h)
  const cx = area.x + area.w / 2, cy = area.y + area.h / 2
  let best: Fit = { dist: s.radius * 3 * Math.max(1, s.h / s.w), pitch: 0.42, cx, cy }
  let size = 0
  // En pantallas altas conviene mirar más desde arriba: la elipse llena mejor el hueco.
  for (let pitch = MIN_PITCH; pitch <= MAX_PITCH; pitch += 0.06) {
    let dist = 0
    for (let d = s.radius * 14; d > s.radius * 1.2; d *= 0.98) {
      if (fits(s, area, corners, d, pitch)) dist = d
      else if (dist) break
    }
    if (!dist) continue
    // Se busca que las órbitas interiores, las más apretadas, ocupen lo más posible.
    const inner = Math.sin(pitch) / dist ** 2
    if (inner > size * 1.01) {
      size = inner
      best = { dist, pitch, cx, cy }
    }
  }
  return best
}

/**
 * Giro que mejor separa los cuerpos en pantalla y más caras iluminadas muestra, sin alejarse mucho del actual.
 * `points` está en unidades de escena, con el Sol en el origen.
 */
export function clearestYaw(points: readonly (readonly [number, number, number])[], s: Screen, fit: Fit, yaw: number): number {
  const f = focal(s), sn = Math.sin(fit.pitch), cs = Math.cos(fit.pitch)
  let best = yaw, low = Infinity
  for (let i = 0; i < 48; i++) {
    const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 24)
    const c = Math.cos(yaw + off), n = Math.sin(yaw + off)
    const px = points.map(([x, y, z]) => {
      const along = x * c - z * n, side = -x * n - z * c
      const depth = Math.max(1e-6, fit.dist - along * cs - y * sn)
      return [(f * side) / depth, (f * (along * sn - y * cs)) / depth] as const
    })
    let cost = Math.abs(off) * 0.05
    // Un planeta entre la cámara y el Sol enseña su cara nocturna.
    for (const [x, , z] of points) cost += (0.2 * Math.max(0, x * c - z * n)) / Math.max(1e-6, Math.hypot(x, z))
    for (let a = 0; a < px.length; a++) for (let b = a + 1; b < px.length; b++) {
      // Un nombre ocupa más a lo ancho que a lo alto.
      const d = Math.hypot((px[a]![0] - px[b]![0]) / 78, (px[a]![1] - px[b]![1]) / 26)
      if (d < 1) cost += (1 - d) ** 2 * 2
    }
    if (cost < low) {
      low = cost
      best = yaw + off
    }
  }
  return best
}
