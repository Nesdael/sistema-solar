import { describe, expect, it } from 'vitest'
import { arrival, eventHorizon } from '@/astronomy/cosmos'
import { DEEP_PLACES } from '@/data/cosmos'
import { SPEEDS } from '@/data/speeds'
import { hohmann, planTrip, shipSeconds, spotDistance, transferOf } from '../trips'

const YEAR = 365.25 * 86400
describe('viajes', () => {
  it('trece velocidades de menor a mayor, con las reales por debajo de la luz', () => {
    const v = SPEEDS.map((s) => s.kms)
    expect([...v].sort((a, b) => a - b)).toEqual(v)
    for (const s of SPEEDS) if (s.kind === 'real' || s.kind === 'science') expect(s.kms).toBeLessThan(299792.458)
  })
  it('distancias entre mundos, estrellas y galaxias', () => {
    expect(spotDistance('earth', 'moon')).toBeGreaterThan(356000)
    expect(spotDistance('earth', 'moon')).toBeLessThan(407000)
    expect(spotDistance('sun', 'star-rigil-kentaurus') / 9.4607e12).toBeCloseTo(4.35, 1)
    expect(spotDistance('earth', 'neb-orion')).toBeCloseTo(spotDistance('neb-orion', 'earth'), 3)
  })
  it('tiempos: la luz tarda 8 minutos del Sol a la Tierra y una Voyager, decenas de miles de años hasta la estrella más cercana', () => {
    expect(planTrip('sun', 'earth', 'light').seconds! / 60).toBeCloseTo(8.3, 0)
    const y = planTrip('sun', 'star-rigil-kentaurus', 'voyager').seconds! / YEAR
    expect(y).toBeGreaterThan(74000)
    expect(y).toBeLessThan(79000)
  })
  it('a bordo pasa menos tiempo cuanto más cerca de la luz', () => {
    expect(shipSeconds(100, 0.9 * 299792.458)).toBeCloseTo(43.59, 1)
    expect(shipSeconds(100, 17)).toBeCloseTo(100, 5)
    expect(shipSeconds(100, 299792.458)).toBeNull()
  })
  it('la expansión alarga los viajes y pone un límite', () => {
    expect(arrival(1, 1)!).toBeCloseTo(0.00326, 4)
    expect(arrival(1000, 1)!).toBeGreaterThan(3.27)
    expect(arrival(eventHorizon() * 1.01, 1)).toBeNull()
    expect(arrival(eventHorizon() * 0.9, 1)).not.toBeNull()
    expect(planTrip('earth', 'cl-coma', 'voyager').seconds).toBeNull()
    expect(planTrip('earth', 'cl-coma', 'light').seconds! / YEAR / 1e6).toBeGreaterThan(326)
  })
  it('transferencia a Marte: unos 259 días, con 44° de ventaja y ventanas cada 780 días', () => {
    const t = hohmann(1, 1.5237, 0, (44.3 * Math.PI) / 180)
    expect(t.days).toBeCloseTo(259, 0)
    expect(Math.min(t.wait!, 780 - t.wait!)).toBeLessThan(3)
    // Recién pasada la ocasión, hay que esperar casi todo el ciclo.
    expect(hohmann(1, 1.5237, 0, (40 * Math.PI) / 180).wait!).toBeGreaterThan(740)
    // Hacia dentro también: a Venus, unos 146 días y 584 entre ventanas.
    expect(hohmann(1, 0.7233, 0, 0).days).toBeCloseTo(146, 0)
    expect(hohmann(1, 0.7233, 0, 0).wait!).toBeLessThan(584)
  })
  it('entre los planetas de la aplicación también hay ruta', () => {
    expect(transferOf('earth', 'mars')!.days).toBeCloseTo(259, 0)
    expect(transferOf('earth', 'neptune')!.days / 365.25).toBeCloseTo(30.6, 0)
    expect(transferOf('earth', 'mars')!.wait!).toBeLessThan(781)
    expect(transferOf('earth', 'sun')).toBeNull()
  })
  it('a la Luna, unos cinco días; entre estrellas no hay transferencia', () => {
    // Entre el perigeo y el apogeo cambia un poco.
    for (const [a, b] of [['earth', 'moon'], ['moon', 'earth']] as const) { expect(transferOf(a, b)!.days).toBeGreaterThan(4.3); expect(transferOf(a, b)!.days).toBeLessThan(5.5) }
    expect(transferOf('earth', 'star-sirius')).toBeNull()
    expect(transferOf('earth', 'iss')).toBeNull()
  })
  it('todos los lugares dan un resultado finito o ninguno', () => {
    for (const p of DEEP_PLACES) for (const s of ['walk', 'light', 'hyper'] as const) { const t = planTrip('earth', p.id, s); expect(t.km).toBeGreaterThan(0); expect(t.seconds === null || Number.isFinite(t.seconds)).toBe(true) }
  })
})
