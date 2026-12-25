import { describe, expect, it } from 'vitest'
import { BODIES } from '@/data'
import { SYNONYMS } from '@/data/synonyms'
import { command, find, NO_MATCH, rank, typos } from '../search'

const entries = BODIES.map((b) => ({ item: b.id, names: b.name, also: SYNONYMS[b.id] }))
const first = (q: string): string | undefined => find(q, entries)[0]?.item

describe('búsqueda aproximada', () => {
  it('cuenta los errores de escritura', () => {
    expect(typos('marte', 'marte', 2)).toBe(0)
    expect(typos('matre', 'marte', 2)).toBe(1)
    expect(typos('jupitr', 'jupiter', 2)).toBe(1)
    expect(typos('sol', 'saturno', 2)).toBe(3)
  })
  it('ordena de más a menos parecido', () => {
    expect(rank('titan', ['Titán'])).toBe(0)
    expect(rank('tit', ['Titán'])).toBe(1)
    expect(rank('webb', ['Telescopio James Webb'])).toBe(2)
    expect(rank('xyz', ['Titán'])).toBe(NO_MATCH)
    expect(rank('', ['Titán'])).toBe(NO_MATCH)
  })
  it.each([['satruno', 'saturn'], ['jupitre', 'jupiter'], ['mercuri', 'mercury'], ['enselado', 'enceladus'], ['ganimides', 'ganymede'], ['pluton', 'pluto'], ['neptno', 'neptune'], ['curiosty', 'curiosity'], ['Mars', 'mars'], ['planeta rojo', 'mars'], ['red planet', 'mars'], ['estacion espacial', 'iss'], ['luna', 'moon'], ['oumuamua', 'oumuamua']])('«%s» lleva a %s', (q, id) => expect(first(q)).toBe(id))
  it('junta palabras repartidas entre el nombre y sus sinónimos', () => {
    const list = [{ item: 'belt', names: ['Cinturón principal'], also: ['asteroides'] }, { item: 'kuiper', names: ['Cinturón de Kuiper'] }]
    expect(find('cinturón de asteroides', list).map((r) => r.item)).toEqual(['belt'])
    expect(find('cinturon de los', list)).toHaveLength(0)
  })
  it('no propone nada para textos sin sentido', () => expect(find('qwrtzxc', entries)).toHaveLength(0))
  it('no perdona errores en palabras de tres letras', () => expect(find('sml', entries)).toHaveLength(0))
  it('los sinónimos son de cuerpos que existen', () => {
    const ids = new Set(BODIES.map((b) => b.id))
    expect(Object.keys(SYNONYMS).filter((k) => !ids.has(k))).toEqual([])
  })
  it('separa la orden del destino', () => {
    expect(command('viajar a Marte')).toEqual({ verb: 'travel', rest: 'Marte' })
    expect(command('fly to Io')).toEqual({ verb: 'travel', rest: 'Io' })
    expect(command('comparar tierra')).toEqual({ verb: 'compare', rest: 'tierra' })
    expect(command('Irlanda')).toEqual({ verb: null, rest: 'Irlanda' })
  })
})
