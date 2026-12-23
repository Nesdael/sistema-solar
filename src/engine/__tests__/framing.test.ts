import { describe, expect, it } from 'vitest'
import { clearestYaw, fitOverview, freeArea, ringDrop } from '../framing'
import type { Box } from '../labelLayout'

const R = 392
/** Paneles medidos en la aplicación. */
const DESK: Box[] = [
  { x: 350, y: 13, w: 647, h: 74 }, { x: 13, y: 13, w: 193, h: 50 }, { x: 1161, y: 13, w: 192, h: 48 }, { x: 13, y: 81, w: 48, h: 480 },
  { x: 13, y: 598, w: 288, h: 157 }, { x: 383, y: 668, w: 600, h: 86 }, { x: 1061, y: 598, w: 292, h: 157 },
]
const PHONE: Box[] = [{ x: 9, y: 62, w: 372, h: 90 }, { x: 9, y: 165, w: 48, h: 48 }, { x: 9, y: 692, w: 365, h: 54 }, { x: 9, y: 748, w: 372, h: 86 }]
const CASES: [string, number, number, Box[]][] = [['escritorio', 1366, 768, DESK], ['móvil', 390, 844, PHONE], ['sin paneles', 1920, 1080, []], ['ultrapanorámica', 3440, 1440, []]]

/** Puntos de la órbita en pantalla, con la misma cámara que la aplicación. */
function ring(w: number, h: number, panels: Box[]): [number, number][] {
  const s = { w, h, fov: 45, radius: R }, f = fitOverview(s, panels), k = h / 2 / Math.tan(Math.PI / 8)
  return Array.from({ length: 180 }, (_, i) => {
    const a = (i / 90) * Math.PI, z = f.dist - R * Math.cos(f.pitch) * Math.cos(a)
    return [f.cx + (k * R * Math.sin(a)) / z, f.cy - ringDrop(s, f.dist, f.pitch) + (k * R * Math.sin(f.pitch) * Math.cos(a)) / z]
  })
}

describe('encuadre de la vista general', () => {
  it.each(CASES)('la órbita de Neptuno no toca paneles ni bordes: %s', (_, w, h, panels) => {
    for (const [x, y] of ring(w, h, panels)) {
      expect(x > 0 && x < w && y > 0 && y < h).toBe(true)
      expect(panels.some((p) => x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h)).toBe(false)
    }
  })
  it.each(CASES)('aprovecha el hueco: %s', (_, w, h, panels) => {
    const { area } = freeArea(panels, w, h), pts = ring(w, h, panels)
    const ws = Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])), hs = Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]))
    expect(Math.max(ws / area.w, hs / area.h)).toBeGreaterThan(0.8)
  })
  it('mira más desde arriba en vertical que en horizontal', () => {
    const at = (w: number, h: number): number => fitOverview({ w, h, fov: 45, radius: R }, []).pitch
    expect(at(390, 844)).toBeGreaterThan(at(1920, 800))
  })
  it('un cajón abierto a la izquierda empuja el centro a la derecha', () => {
    const s = { w: 1366, h: 768, fov: 45, radius: R }
    expect(fitOverview(s, [...DESK, { x: 70, y: 81, w: 330, h: 470 }]).cx).toBeGreaterThan(fitOverview(s, DESK).cx + 100)
  })
  it('no falla si los paneles ocupan toda la pantalla', () => {
    const f = fitOverview({ w: 390, h: 844, fov: 45, radius: R }, [{ x: 0, y: 0, w: 390, h: 844 }, { x: 0, y: 0, w: 390, h: 400 }, { x: 0, y: 410, w: 390, h: 400 }])
    expect(Number.isFinite(f.dist) && f.dist > R).toBe(true)
  })
})

describe('giro de la vista general', () => {
  const s = { w: 1366, h: 768, fov: 45, radius: R }, fit = fitOverview(s, DESK)
  it('separa dos planetas alineados con la cámara', () => {
    // Con giro 0 la cámara está en +X: los dos quedan detrás del Sol, en la misma columna.
    expect(Math.abs(clearestYaw([[0, 0, 0], [-200, 0, 0], [-230, 0, 0]], s, fit, 0))).toBeGreaterThan(0.1)
  })
  it('prefiere ver la cara iluminada', () => {
    const yaw = clearestYaw([[0, 0, 0], [300, 0, 0]], s, fit, 0)
    expect(Math.cos(yaw)).toBeLessThan(0.5)
  })
  it('no gira si ya están separados', () => {
    expect(clearestYaw([[0, 0, 0], [0, 0, 200], [0, 0, -200]], s, fit, 0)).toBeCloseTo(0)
  })
})
