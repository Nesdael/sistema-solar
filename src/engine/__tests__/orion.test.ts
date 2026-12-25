import { afterEach, describe, expect, it, vi } from 'vitest'
import { KNOWN } from '@/data/orion'
import { known, mentions, remote, reply, suggest, type Context } from '../orion'
import { pathOf, viewOf } from '../routes'
import { world } from '../world'

world.update(0)
const ctx = (x: Partial<Context> = {}): Context => ({ here: null, about: null, level: 'inner', lang: 'es', deep: false, ...x })
const EN = ctx({ lang: 'en' })

describe('ORION: textos escritos', () => {
  it('cada pregunta propuesta se responde con su propio texto, en los dos idiomas', () => {
    for (const k of KNOWN) for (const q of k.ask) expect(known(q, { here: null, about: null })?.id, q).toBe(k.id)
    for (const k of KNOWN) { if (['size', 'age'].includes(k.id)) continue; expect(reply(k.ask[0], ctx()).from, k.ask[0]).toBe('text'); expect(reply(k.ask[1], EN).from, k.ask[1]).toBe('text') }
  })
  it('sus enlaces existen', () => {
    for (const k of KNOWN) for (const x of k.links ?? []) { const v = viewOf(pathOf(x.to, 'es'), ''); expect(v?.route.kind, JSON.stringify(x.to)).toBe(x.to.kind); if ('id' in x.to) expect((v!.route as { id: string }).id, x.to.id).toBe(x.to.id) }
  })
  it('las seis preguntas de ejemplo del encargo tienen respuesta', () => {
    for (const q of ['¿Por qué Saturno tiene anillos?', '¿Podríamos vivir en Marte?', '¿Qué pasaría si desapareciera la Luna?', '¿Cuánto tardaría en llegar a Andrómeda?', '¿Cómo se forma un agujero negro?', '¿Qué estoy observando actualmente?']) expect(reply(q, ctx()).from, q).not.toBe('none')
  })
  it('la explicación avanzada añade a la sencilla', () => {
    const q = '¿Qué es una supernova?', a = reply(q, ctx()).text, b = reply(q, ctx({ deep: true })).text
    expect(b.startsWith(a)).toBe(true)
    expect(b.length).toBeGreaterThan(a.length + 40)
  })
})
describe('ORION: contexto y datos', () => {
  it('encuentra los lugares que se nombran', () => {
    expect(mentions('¿Es más grande Marte o la Tierra?')).toEqual(['mars', 'earth'])
    expect(mentions('háblame de la nebulosa de Orión')).toEqual(['neb-orion'])
    expect(mentions('que es la via lactea')).toEqual(['gal-milky-way'])
    expect(mentions('the largest moon of Jupiter')).toEqual(['jupiter'])
    expect(mentions('jupitre')).toEqual(['jupiter'])
    expect(mentions('cuanto dura un dia alli')).toEqual([])
  })
  it('sin nombrar nada, habla de lo que se tiene delante', () => {
    expect(reply('¿Por qué tiene anillos?', ctx({ here: 'saturn' })).text).toContain('hielo')
    expect(reply('¿Qué temperatura hace?', ctx({ here: 'venus' })).text).toContain('Venus')
    expect(reply('¿Y cuántas lunas tiene?', ctx({ here: 'saturn', about: 'mars' })).text).toContain('Marte tiene 2')
    expect(reply('¿Qué estoy observando?', ctx({ here: 'titan' })).text).toContain('Estás viendo Titán')
    expect(reply('¿Por qué tiene anillos?', ctx({ here: 'mars' })).from).toBe('none')
  })
  it('responde con los datos de la aplicación', () => {
    expect(reply('¿Cuál es el planeta más grande?', ctx()).text).toContain('Júpiter')
    expect(reply('What is the hottest planet?', EN).text).toContain('Venus')
    expect(reply('la luna más grande de Saturno', ctx()).text).toContain('Titán')
    expect(reply('¿Es Marte más grande que la Tierra?', ctx()).text).toMatch(/^La Tierra mide 1,88 veces/)
    expect(reply('¿Cuánto dura un año en Neptuno?', ctx()).text).toContain('alrededor del Sol')
    expect(reply('distancia entre la Tierra y Andrómeda', ctx()).text).toContain('millones de años luz')
    expect(reply('How long does it take to reach Mars?', EN).text).toMatch(/Voyager 1/)
  })
  it('un «¿por qué?» suelto sigue con lo anterior', () => {
    expect(reply('¿Por qué?', ctx({ about: 'venus', before: '¿Cuál es el planeta más caliente?' })).text).toContain('dióxido de carbono')
    expect(reply('Why?', ctx({ lang: 'en', about: 'venus', before: 'What is the hottest planet?' })).text).toContain('carbon dioxide')
    expect(reply('¿Por qué?', ctx({ before: 'hola que tal' })).from).toBe('none')
  })
  it('pone los artículos', () => {
    expect(reply('¿Cuánto se tarda en llegar a la nebulosa de Orión?', ctx()).text).toContain('a la nebulosa de Orión')
    expect(reply('¿Qué gravedad tiene el Sol?', ctx()).text).toContain('La gravedad del Sol')
  })
  it('reconoce lo que no sabe', () => {
    for (const q of ['¿Quién ganó el mundial?', 'receta de tortilla', 'asdf', '¿Marte juega al fútbol?']) { const a = reply(q, ctx()); expect(a.from, q).toBe('none'); expect(a.next.length).toBeGreaterThan(0) }
  })
  it('todas las sugerencias se saben responder', () => {
    for (const lang of ['es', 'en'] as const) for (const id of [null, 'saturn', 'moon', 'sun', 'pluto', 'halley', 'iss', 'gal-andromeda', 'star-sirius', 'neb-orion', 'centre']) for (const q of suggest(id, lang, [], 12)) expect(reply(q, ctx({ here: id, lang })).from, `${id}: ${q}`).not.toBe('none')
  })
})
describe('ORION: servidor', () => {
  afterEach(() => { vi.unstubAllGlobals() })
  const signal = new AbortController().signal
  it('manda el contexto y saca los enlaces del texto', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ text: 'Se parece a Encélado.' }) })
    vi.stubGlobal('fetch', f)
    const a = await remote('https://example.test').ask('hola', ctx({ here: 'europa' }), signal), sent = JSON.parse((f.mock.calls[0]![1] as { body: string }).body) as { object: { id: string } }
    expect(sent.object.id).toBe('europa')
    expect(a.from).toBe('ai')
    expect(a.about).toBe('enceladus')
  })
  it('falla si no hay texto, para volver a la base local', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) }))
    await expect(remote('https://example.test').ask('hola', ctx(), signal)).rejects.toThrow()
  })
})
