/**
 * De dónde sale lo que se muestra de cada cuerpo y con qué certeza (CLAUDE2.md, §36).
 * Regla general por tipo de cuerpo, con excepciones por id. Detalle en SCIENTIFIC_SOURCES.md.
 */
import { missionOf } from './missions'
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
  naif: { name: 'NASA NAIF, DART', url: 'https://naif.jpl.nasa.gov/pub/naif/pds/pds4/dart/dart_spice/' },
  jaxa: { name: 'ISAS/JAXA', url: 'https://data.darts.isas.jaxa.jp/pub/hayabusa2/' },
  jaxaItokawa: { name: 'ISAS/JAXA', url: 'https://data.darts.isas.jaxa.jp/pub/hayabusa/shape/' },
  gaskell: { name: 'Gaskell 2008, NASA PDS', url: 'https://sbn.psi.edu/pds/resource/erosshape.html' },
  damit: { name: 'DAMIT', url: 'https://damit.cuni.cz/projects/damit/' },
  durech26: { name: 'Ďurech et al. 2026', url: 'https://arxiv.org/abs/2604.24566' },
  marsset20: { name: 'Marsset et al. 2020', url: 'https://doi.org/10.1038/s41550-019-1007-5' },
  thomas23: { name: 'Thomas et al. 2023', url: 'https://arxiv.org/abs/2303.02077' },
  daly23: { name: 'Daly et al. 2023', url: 'https://arxiv.org/abs/2303.02248' },
  hera26: { name: 'ESA, Hera', url: 'https://www.esa.int/articles/about-us/directorates/operations/space-safety/hera/hera-reveals-stadium-sized-asteroid-crater-left-after-spacecraft-impact' },
  aerith: { name: 'Seiichi Yoshida', url: 'http://www.aerith.net/comet/weekly/current.html' },
  gaskell17: { name: 'Gaskell et al. 2017, NASA PDS', url: 'https://pdssbn.astro.umd.edu/holdings/ro-c-multi-5-67p-shape-v2.0/dataset.shtml' },
  mashchenko19: { name: 'Mashchenko 2019', url: 'https://arxiv.org/abs/1906.03696' },
  jewitt20: { name: 'Jewitt et al. 2020', url: 'https://arxiv.org/abs/1912.05422' },
  hui26: { name: 'Hui et al. 2026', url: 'https://arxiv.org/abs/2601.21569' },
  gillan26: { name: 'Gillan et al. 2026', url: 'https://arxiv.org/abs/2603.01383' },
  porter23: { name: 'Porter & Canup 2023', url: 'https://arxiv.org/abs/2306.08602' },
  voyager: { name: 'NASA, Voyager', url: 'https://science.nasa.gov/mission/voyager/interstellar-mission/' },
  nasaPioneer10: { name: 'NASA, Pioneer 10', url: 'https://science.nasa.gov/mission/pioneer-10/' },
  nasaPioneer11: { name: 'NASA, Pioneer 11', url: 'https://science.nasa.gov/mission/pioneer-11/' },
  nasaGalileo: { name: 'NASA, Galileo', url: 'https://science.nasa.gov/mission/galileo/' },
  nasaCassini: { name: 'NASA, Cassini', url: 'https://science.nasa.gov/mission/cassini/' },
  nasaNewHorizons: { name: 'NASA, New Horizons', url: 'https://science.nasa.gov/mission/new-horizons/' },
  nasaJuno: { name: 'NASA, Juno', url: 'https://science.nasa.gov/mission/juno/' },
  nssdcSputnik: { name: 'NASA NSSDCA, Sputnik 1', url: 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1957-001B' },
  esaVostok: { name: 'ESA, The flight of Vostok 1', url: 'https://www.esa.int/About_Us/ESA_history/50_years_of_humans_in_space/The_flight_of_Vostok_1' },
  nasaHubble: { name: 'NASA, Hubble', url: 'https://science.nasa.gov/mission/hubble/' },
  nasaIss: { name: 'NASA, International Space Station', url: 'https://www.nasa.gov/international-space-station/' },
  nasaWebb: { name: 'NASA, Webb', url: 'https://science.nasa.gov/mission/webb/' },
  nasaApollo11: { name: 'NASA, Apollo 11', url: 'https://www.nasa.gov/mission/apollo-11/' },
  nasaApollo13: { name: 'NASA, Apollo 13', url: 'https://www.nasa.gov/mission/apollo-13/' },
  apolloNumbers: { name: 'Orloff, Apollo by the Numbers (NASA SP-2000-4029)', url: 'https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf' },
  nasaArtemis1: { name: 'NASA, Artemis I', url: 'https://www.nasa.gov/mission/artemis-i/' },
  nasaArtemis2: { name: 'NASA, Artemis II', url: 'https://www.nasa.gov/mission/artemis-ii/' },
  nasaCuriosity: { name: 'NASA, Curiosity', url: 'https://science.nasa.gov/mission/msl-curiosity/' },
  nasaPerseverance: { name: 'NASA, Perseverance', url: 'https://science.nasa.gov/mission/mars-2020-perseverance/' },
  nasaIngenuity: { name: 'NASA, Ingenuity', url: 'https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/' },
  nasaParker: { name: 'NASA, Parker Solar Probe', url: 'https://science.nasa.gov/mission/parker-solar-probe/' },
  mccomas12: { name: 'McComas et al. 2012', url: 'https://doi.org/10.1126/science.1221054' },
  mccomas15: { name: 'McComas et al. 2015', url: 'https://doi.org/10.1088/0067-0049/220/2/22' },
  parker61: { name: 'Parker 1961', url: 'https://doi.org/10.1086/147153' },
  shue97: { name: 'Shue et al. 1997', url: 'https://doi.org/10.1029/97JA00196' },
  bagenal: { name: 'LASP, Magnetospheres of the Outer Planets', url: 'https://lasp.colorado.edu/mop/' },
  nasaVanAllen: { name: 'NASA, Van Allen belts', url: 'https://science.nasa.gov/biological-physical/stories/van-allen-belts/' },
  nasaOort: { name: 'NASA, Oort cloud', url: 'https://science.nasa.gov/solar-system/oort-cloud/facts/' },
  nasaKuiper: { name: 'NASA, Kuiper belt', url: 'https://science.nasa.gov/solar-system/kuiper-belt/facts/' },
  nasaLagrange: { name: 'NASA, Lagrange points', url: 'https://science.nasa.gov/solar-system/resources/faq/what-are-lagrange-points/' },
  imap: { name: 'NASA, IMAP', url: 'https://science.nasa.gov/blogs/imap/2026/01/12/nasas-imap-mission-reaches-its-destination' },
  brown21: { name: 'Brown & Batygin 2021', url: 'https://arxiv.org/abs/2108.09868' },
  brown24: { name: 'Brown et al. 2024', url: 'https://arxiv.org/abs/2401.17977' },
  siraj25: { name: 'Siraj et al. 2025', url: 'https://arxiv.org/abs/2410.18170' },
} as const satisfies Record<string, { name: string; url: string | null }>
export type SourceId = keyof typeof SOURCES

type Part = Omit<Evidence, 'aspect'>
const p = (certainty: Certainty, sources: readonly SourceId[], note?: L): Part => ({ certainty, sources, note })

const FILLED: L = ['mapa real, con las zonas nunca fotografiadas rellenas', 'real map, with areas never photographed filled in']
const INVENTED: L = ['superficie inventada sobre un tamaño y un tono medidos', 'invented surface on a measured size and tone']
const DAYS_OFF: L = ['la fase puede tener varios días de error', 'the phase may be off by several days']

const LOST: L = ['sin contacto: su posición actual es una predicción', 'out of contact: its current position is a prediction']

const byMap = (source: SourceId, ids: readonly string[], note?: L): [string, Part][] => ids.map((id) => [id, p('observed', [source], note)])
/** Aspecto de los cuerpos con mapa, según de dónde procede. */
const LOOK: Record<string, Part> = Object.fromEntries([
  ...byMap('sss', ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'moon']),
  ...byMap('usgs', ['io', 'europa', 'ganymede', 'callisto', 'mimas', 'tethys', 'dione', 'rhea', 'iapetus']),
  ...byMap('usgs', ['triton'], FILLED),
  ...byMap('models', ['phobos', 'deimos', 'titan', 'charon']),
  ...byMap('models', ['miranda', 'ariel', 'umbriel', 'titania', 'oberon'], ['mapa real en el sur; en el norte, nunca fotografiado, el relieve es inventado', 'real map in the south; in the never-photographed north, the relief is invented']),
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
  apophis: { position: p('calculated', ['horizons'], ['incluye el paso de 2029; después de esa fecha pierde precisión con los años', 'includes the 2029 flyby; beyond it, precision fades over the years']) },
  dimorphos: {
    look: p('artistic', ['naif', 'hera26'], ['forma medida hasta el choque; cráter y tambaleo recreados', 'measured shape until the impact; recreated crater and tumbling']),
    position: p('calculated', ['horizons', 'thomas23'], ['órbita simplificada a un círculo, con el cambio de 2022', 'orbit simplified to a circle, with the 2022 change']),
    data: p('estimated', ['daly23', 'hera26'], ['la masa supone la misma densidad que Didymos', 'mass assumes the same density as Didymos']),
  },
  churyumov: { look: p('observed', ['gaskell17'], ['forma medida por Rosetta; color, coma y colas recreados', 'shape measured by Rosetta; recreated color, coma and tails']) },
  oumuamua: { look: p('hypothesis', ['mashchenko19'], ['disco: la forma más probable de las propuestas', 'disk: the likeliest of the proposed shapes']), data: p('estimated', ['sbdb', 'mashchenko19'], ['solo se midió su brillo', 'only its brightness was measured']) },
  borisov: { data: p('estimated', ['sbdb', 'jewitt20'], ['tamaño: límite máximo', 'size: upper limit']) },
  atlas: { data: p('estimated', ['sbdb', 'hui26', 'gillan26'], ['tamaño y giro aproximados', 'approximate size and spin']) },
  pioneer10: { position: p('calculated', ['horizons'], LOST) },
  pioneer11: { position: p('calculated', ['horizons'], LOST), look: p('observed', ['models'], ['modelo de Pioneer 10, su gemela, ampliado', 'model of Pioneer 10, its twin, enlarged']) },
  sedna: { data: p('estimated', ['pal12', 'sbdb'], ['tamaño incierto y masa desconocida', 'uncertain size and unknown mass']) },
}
for (const id of ['styx', 'nix', 'kerberos', 'hydra']) {
  SPECIFIC[id] = {
    look: p('artistic', ['weaver16'], ['forma aproximada a partir de sus medidas; color uniforme', 'shape approximated from its measured size; uniform color']),
    data: p('observed', ['weaver16', 'porter23']),
    position: p('calculated', ['horizons', 'porter23'], ['órbita simplificada a un círculo', 'orbit simplified to a circle']),
  }
}

/** Asteroides: la forma está medida; el grano y los tonos de la superficie, no. */
const PROBED: L = ['forma medida por una sonda; detalle fino y color recreados', 'shape measured by a probe; recreated fine detail and color']
const REMOTE: L = ['forma obtenida con telescopios; detalle y color recreados', 'shape obtained with telescopes; recreated detail and color']
const SHAPE: Record<string, Part> = {
  vesta: p('observed', ['models'], PROBED), bennu: p('observed', ['models'], PROBED), eros: p('observed', ['gaskell'], PROBED), itokawa: p('observed', ['jaxaItokawa'], PROBED),
  ryugu: p('observed', ['jaxa'], PROBED), didymos: p('observed', ['naif'], PROBED),
  pallas: p('estimated', ['damit', 'marsset20'], REMOTE), psyche: p('estimated', ['damit'], REMOTE), apophis: p('estimated', ['damit', 'durech26'], REMOTE),
}

/** Naves sin un modelo 3D libre: scene/handmade.ts. */
const HANDMADE = new Set(['sputnik1', 'vostok1', 'artemis1', 'artemis2'])
const ILLUSTRATIVE: L = ['órbita real; el punto exacto es ilustrativo', 'real orbit; the exact position is illustrative']
const PATHS: Record<string, Part> = {
  sputnik1: p('estimated', ['nssdcSputnik'], ILLUSTRATIVE), hubble: p('estimated', ['horizons'], ILLUSTRATIVE), iss: p('estimated', ['horizons'], ILLUSTRATIVE),
  vostok1: p('estimated', ['esaVostok'], ['calculada con la órbita y las horas publicadas', 'computed from the published orbit and times']),
  apollo11: p('estimated', ['apolloNumbers', 'horizons'], ['reconstruida entre los datos publicados', 'reconstructed between the published data']), apollo13: p('estimated', ['apolloNumbers', 'horizons'], ['reconstruida entre los datos publicados', 'reconstructed between the published data']),
}

function look(b: BodyData): Part {
  if (b.noMap) return p('artistic', [], INVENTED)
  if (b.kind === 'asteroid') return SHAPE[b.id]!
  if (b.kind === 'comet' || b.kind === 'interstellar') return p('artistic', [], ['núcleo, coma y colas recreados', 'recreated nucleus, coma and tails'])
  if (HANDMADE.has(b.id)) return p('estimated', [missionOf(b.id)!.source], ['modelo propio, a partir de sus medidas', 'our own model, built from its dimensions'])
  if (b.kind === 'probe' || b.kind === 'station') return p('observed', ['models'], ['modelo de la NASA, ampliado', 'NASA model, enlarged'])
  return LOOK[b.id]!
}

/** Procedencia de todo lo que se muestra de un cuerpo. */
export function evidenceOf(b: BodyData): EvidenceSheet {
  const own = SPECIFIC[b.id] ?? {}
  const item = (aspect: Aspect, fallback: Part): Evidence => ({ aspect, ...(own[aspect] ?? fallback) })
  const items = [item('look', look(b))]
  if (b.id !== 'sun') items.push(item('position', PATHS[b.id] ?? p('calculated', [b.kind === 'planet' ? 'standish' : 'horizons'])))
  const small = b.kind === 'asteroid' || b.kind === 'comet' || b.kind === 'interstellar' || b.kind === 'tno'
  items.push(item('data', p('observed', small ? ['sbdb', 'nasa'] : b.kind === 'moon' ? ['sats', 'nasa'] : b.kind === 'probe' || b.kind === 'station' ? [missionOf(b.id)!.source] : ['nssdc', 'nasa'])))
  if (b.layers) items.push(item('interior', p('estimated', ['nasa'], ['modelos indirectos: nadie ha visto el interior', 'indirect models: nobody has seen the inside'])))
  return { reviewed: b.noMap || b.kind === 'asteroid' || b.kind === 'comet' || b.kind === 'interstellar' || b.kind === 'probe' || b.kind === 'station' ? '2026-12-23' : '2026-12-22', items }
}
