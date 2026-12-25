import { describe, expect, it } from 'vitest'
import { NOW, scaleAt, tempAt, YEAR_S } from '../expansion'

describe('expansión del universo', () => {
  it('hoy vale 1 y 2,7 K', () => { expect(scaleAt(NOW)).toBeCloseTo(1, 6); expect(tempAt(NOW)).toBeCloseTo(2.7255, 4) })
  it('los átomos se forman a unos 3000 K', () => { expect(tempAt(3.8e5)).toBeGreaterThan(2700); expect(tempAt(3.8e5)).toBeLessThan(3200) })
  it('al segundo había unos 10 000 millones de grados', () => { const t = tempAt(1 / YEAR_S); expect(t).toBeGreaterThan(0.8e10); expect(t).toBeLessThan(2e10) })
  it('MoM-z14, con desplazamiento 14,44, se ve a unos 280 millones de años', () => { const z = 1 / scaleAt(2.8e8) - 1; expect(z).toBeGreaterThan(13.8); expect(z).toBeLessThan(15.2) })
  it('crece siempre y sin saltos', () => {
    let last = 0
    for (let e = -20; e < 10.2; e += 0.05) { const a = scaleAt(10 ** e); expect(a).toBeGreaterThan(last); if (last) expect(a / last).toBeLessThan(1.13); last = a }
  })
})
