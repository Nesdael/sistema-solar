import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getBody } from '@/data'
import { RELIEF } from '@/engine/relief'
import { TIERS } from '@/engine/textures'

/** Alturas extremas publicadas, en km respecto al nivel de referencia de cada mapa. */
const KNOWN: Record<string, { span: number }> = {
  // LOLA: de -9,1 a 10,8. MESSENGER: de -5,4 a 4,5. MOLA: de -8,2 a 21,2. Magallanes: de -2,9 a 11,5.
  moon: { span: 19.9 }, mercury: { span: 9.9 }, mars: { span: 29.4 }, venus: { span: 14.4 },
  // ETOPO 2022: el Himalaya, promediado en celdas de unos 10 km, desde el nivel del mar.
  earth: { span: 6.4 },
}

describe('relieve medido', () => {
  it('cubre la Tierra, la Luna, Mercurio, Marte y Venus', () => expect(Object.keys(RELIEF).sort()).toEqual(['earth', 'mars', 'mercury', 'moon', 'venus']))

  it.each(Object.keys(KNOWN))('el desnivel de %s coincide con el publicado', (id) => {
    const r = RELIEF[id]!
    const km = (r.high - r.low) * getBody(id).radiusKm
    expect(Math.abs(km - KNOWN[id]!.span)).toBeLessThan(0.6)
    expect(r.low).toBeLessThanOrEqual(0)
    expect(r.exaggeration).toBeGreaterThanOrEqual(1)
  })

  it('todos los mapas publicados existen', () => {
    for (const id of Object.keys(RELIEF)) for (const map of ['slopes', 'height'])
      for (const t of TIERS[`${id}_${map}`]!) expect(existsSync(`public/textures/${id}_${map}_${t / 1024}k.webp`), `${id}_${map} ${t}`).toBe(true)
  })
})
