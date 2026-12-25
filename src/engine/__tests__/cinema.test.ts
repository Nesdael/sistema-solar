import { describe, expect, it } from 'vitest'
import { findBody } from '@/data'
import { deepPlace, LEVEL_INFO } from '@/data/cosmos'
import { CINE_TOURS, SAVER } from '@/data/cine'
import { fileName, shotWidth } from '../capture'

describe('modo foto y cinematográfico', () => {
  it('la foto respeta el tamaño pedido si cabe', () => {
    expect(shotWidth(3840, 16 / 9, 16384, 4)).toBe(3840)
    expect(shotWidth(1366, 1366 / 768, 16384, 8)).toBe(1366)
  })
  it('y se reduce si la GPU no llega o faltaría memoria', () => {
    expect(shotWidth(3840, 16 / 9, 2048, 0)).toBe(2048)
    const w = shotWidth(3840, 16 / 9, 16384, 8)
    expect(w).toBeLessThan(3840)
    expect(((w * w) / (16 / 9)) * 8).toBeLessThanOrEqual(34e6)
    // En vertical manda la altura.
    expect(shotWidth(3840, 9 / 16, 4096, 0)).toBeLessThanOrEqual(4096 * (9 / 16))
  })
  it('nombres de archivo sin signos problemáticos', () => {
    expect(fileName('saturno', 'png', new Date('2026-12-24T15:30:12Z'))).toBe('orbita-saturno-2026-12-24-153012.png')
    expect(fileName('', 'mp4')).toMatch(/^orbita-sistema-solar-[\d-]+\.mp4$/)
  })
  it('los recorridos solo visitan cuerpos que existen', () => {
    for (const s of [...SAVER, ...CINE_TOURS.flatMap((t) => t.stops)]) {
      expect(s.deep ? deepPlace(s.deep) : s.level ? LEVEL_INFO[s.level] : findBody(s.body)).toBeDefined()
      expect(s.seconds).toBeGreaterThan(4)
    }
  })
})
