/**
 * De dónde sale lo que se muestra de cada cuerpo y con qué certeza (CLAUDE2.md, §36).
 * Regla general por tipo de cuerpo, con excepciones por id. Detalle en SCIENTIFIC_SOURCES.md.
 */
import type { BodyData, L } from './types'

export type Certainty = 'observed' | 'calculated' | 'estimated' | 'artistic' | 'procedural' | 'hypothesis' | 'fiction'
export type Aspect = 'look' | 'position' | 'data' | 'interior'
export interface Evidence { aspect: Aspect; certainty: Certainty; note?: L; sources: readonly SourceId[] }
export interface EvidenceSheet { /** Fecha de la última revisión de la ficha. */ reviewed: string; items: readonly Evidence[] }

export const SOURCES = {
  nssdc: { name: 'NASA NSSDCA', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/' },
  standish: { name: 'JPL, Standish', url: 'https://ssd.jpl.nasa.gov/planets/approx_pos.html' },
  horizons: { name: 'JPL Horizons', url: 'https://ssd.jpl.nasa.gov/horizons/' },
  sats: { name: 'JPL, satellites', url: 'https://ssd.jpl.nasa.gov/sats/phys_par/' },
  sbdb: { name: 'JPL Small-Body Database', url: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html' },
  sss: { name: 'Solar System Scope', url: 'https://www.solarsystemscope.com/textures/' },
  usgs: { name: 'USGS Astrogeology', url: 'https://astrogeology.usgs.gov/search' },
  models: { name: 'NASA 3D Resources', url: 'https://github.com/nasa/NASA-3D-Resources' },
  nasa: { name: 'NASA Science', url: 'https://science.nasa.gov/solar-system/' },
  meeus: { name: 'Meeus, Astronomical Algorithms', url: null },
  pluto: { name: 'NASA PIA11707', url: 'https://photojournal.jpl.nasa.gov/catalog/PIA11707' },
  ceres: { name: 'NASA PIA20354', url: 'https://photojournal.jpl.nasa.gov/catalog/PIA20354' },
  enceladus: { name: 'NASA PIA18435', url: 'https://photojournal.jpl.nasa.gov/catalog/PIA18435' },
  sicardy11: { name: 'Sicardy et al. 2011', url: 'https://doi.org/10.1038/nature10550' },
  szakats22: { name: 'Szakáts et al. 2022', url: 'https://arxiv.org/abs/2211.07987' },
  bernstein23: { name: 'Bernstein et al. 2023', url: 'https://arxiv.org/abs/2303.13445' },
  brown23: { name: 'Brown & Butler 2023', url: 'https://arxiv.org/abs/2307.04848' },
  ortiz17: { name: 'Ortiz et al. 2017', url: 'https://doi.org/10.1038/nature24051' },
  proudfoot24: { name: 'Proudfoot et al. 2024', url: 'https://arxiv.org/abs/2403.12782' },
  ortiz12: { name: 'Ortiz et al. 2012', url: 'https://doi.org/10.1038/nature11597' },
  protopapa25: { name: 'Protopapa et al. 2025', url: 'https://arxiv.org/abs/2509.06772' },
  bamberger25: { name: 'Bamberger 2025', url: 'https://arxiv.org/abs/2509.05880' },
  pal12: { name: 'Pál et al. 2012', url: 'https://arxiv.org/abs/1204.0899' },
  weaver16: { name: 'Weaver et al. 2016', url: 'https://doi.org/10.1126/science.aae0030' },
  porter23: { name: 'Porter & Canup 2023', url: 'https://arxiv.org/abs/2306.08602' },
} as const satisfies Record<string, { name: string; url: string | null }>
export type SourceId = keyof typeof SOURCES

type Part = Omit<Evidence, 'aspect'>
const p = (certainty: Certainty, sources: readonly SourceId[], note?: L): Part => ({ certainty, sources, note })

const FILLED: L = ['mapa real, con las zonas nunca fotografiadas rellenas', 'real map, with areas never photographed filled in']
const INVENTED: L = ['superficie inventada sobre un tamaño y un tono medidos', 'invented surface on a measured size and tone']
const DAYS_OFF: L = ['la fase puede tener varios días de error', 'the phase may be off by several days']

const byMap = (source: SourceId, ids: readonly string[], note?: L): [string, Part][] => ids.map((id) => [id, p('observed', [source], note)])
/** Aspecto de los cuerpos con mapa, según de dónde procede. */
const LOOK: Record<string, Part> = Object.fromEntries([
  ...byMap('sss', ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'moon']),
  ...byMap('usgs', ['io', 'europa', 'ganymede', 'callisto', 'mimas', 'tethys', 'dione', 'rhea', 'iapetus']),
  ...byMap('usgs', ['triton'], FILLED),
  ...byMap('models', ['phobos', 'deimos', 'titan', 'charon']),
  ...byMap('models', ['miranda', 'ariel', 'umbriel', 'titania', 'oberon'], FILLED),
  ...byMap('pluto', ['pluto'], FILLED), ...byMap('ceres', ['ceres']), ...byMap('enceladus', ['enceladus']),
  ['sun', p('procedural', ['nasa'], ['manchas y erupciones generadas: no son las de esta fecha', 'generated spots and eruptions: not those of this date'])],
])

const SPECIFIC: Record<string, Partial<Record<Aspect, Part>>> = {
  moon: { position: p('calculated', ['meeus']) },
  iss: { position: p('estimated', ['nasa'], ['órbita real; el punto en el que está es ilustrativo', 'real orbit; the point it occupies is illustrative']) },
  eris: { data: p('observed', ['sicardy11', 'szakats22', 'bernstein23']) },
  dysnomia: { data: p('estimated', ['brown23', 'bernstein23'], ['tamaño con unos 50 km de margen', 'size uncertain by about 50 km']) },
  haumea: { data: p('observed', ['ortiz17', 'proudfoot24']) },
  hiiaka: { data: p('estimated', ['proudfoot24']), position: p('estimated', ['proudfoot24'], DAYS_OFF) },
  namaka: { data: p('estimated', ['proudfoot24']), position: p('estimated', ['proudfoot24'], DAYS_OFF) },
  makemake: { data: p('observed', ['ortiz12', 'protopapa25']) },
  mk2: { data: p('estimated', ['bamberger25']), position: p('estimated', ['bamberger25'], ['orientación y fase ilustrativas', 'orientation and phase are illustrative']) },
  sedna: { data: p('estimated', ['pal12', 'sbdb'], ['tamaño incierto y masa desconocida', 'uncertain size and unknown mass']) },
}
for (const id of ['styx', 'nix', 'kerberos', 'hydra']) {
  SPECIFIC[id] = {
    look: p('artistic', ['weaver16'], ['forma aproximada a partir de sus medidas; color uniforme', 'shape approximated from its measured size; uniform color']),
    data: p('observed', ['weaver16', 'porter23']),
    position: p('calculated', ['horizons', 'porter23'], ['órbita simplificada a un círculo', 'orbit simplified to a circle']),
  }
}

function look(b: BodyData): Part {
  if (b.noMap) return p('artistic', [], INVENTED)
  if (b.kind === 'asteroid') return p('observed', ['models'], ['forma medida por una sonda; color uniforme', 'shape measured by a probe; uniform color'])
  if (b.kind === 'comet') return p('artistic', [], ['núcleo y colas recreados', 'recreated nucleus and tails'])
  if (b.kind === 'probe' || b.kind === 'station') return p('observed', ['models'], ['modelo de la NASA, ampliado', 'NASA model, enlarged'])
  return LOOK[b.id]!
}

/** Procedencia de todo lo que se muestra de un cuerpo. */
export function evidenceOf(b: BodyData): EvidenceSheet {
  const own = SPECIFIC[b.id] ?? {}
  const item = (aspect: Aspect, fallback: Part): Evidence => ({ aspect, ...(own[aspect] ?? fallback) })
  const items = [item('look', look(b))]
  if (b.id !== 'sun') items.push(item('position', p('calculated', [b.kind === 'planet' ? 'standish' : 'horizons'])))
  const small = b.kind === 'asteroid' || b.kind === 'comet' || b.kind === 'tno'
  items.push(item('data', p('observed', small ? ['sbdb', 'nasa'] : b.kind === 'moon' ? ['sats', 'nasa'] : b.kind === 'probe' || b.kind === 'station' ? ['nasa'] : ['nssdc', 'nasa'])))
  if (b.layers) items.push(item('interior', p('estimated', ['nasa'], ['modelos indirectos: nadie ha visto el interior', 'indirect models: nobody has seen the inside'])))
  return { reviewed: b.noMap ? '2026-12-23' : '2026-12-22', items }
}
