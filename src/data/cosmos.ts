/** Lugares más allá del sistema solar y textos de los dieciséis niveles de escala. Posiciones en pársecs desde el Sol, ejes galácticos. */
import type { Vec3 } from '@/astronomy/constants'
import { equatorialDir, galacticDir, LY_PC, SUN_GC, type Level } from '@/astronomy/cosmos'
import { GALAXIES, galaxyOf } from './galaxies'
import { clusterReach, STAR_CLUSTERS, starClusterOf, type StarCluster } from './starClusters'
import { rsPc } from '@/astronomy/blackHole'
import { BLACK_HOLES } from './blackHoles'
import { EVENTS, STAGE_PC } from './events'
import { NEBULAE } from './nebulae'
import { EXTRA_STARS } from './stars'
import type { L } from './types'
import raw from './deepsky.json'

export type DeepKind = 'star' | 'planet' | 'arm' | 'centre' | 'galaxy' | 'cluster' | 'nebula' | 'starcluster' | 'void' | 'blackhole' | 'event'
export interface DeepPlace {
  id: string
  kind: DeepKind
  name: L
  also: readonly string[]
  readonly pos: Vec3
  /** Radio que se encuadra, en pársecs. */
  radius: number
  text?: L
  /** Dónde está, cuando una distancia no tendría sentido. */
  here?: L
  /** Distancia mal conocida. */
  loose?: boolean
  spectral?: string
  mag?: number
  /** Magnitud absoluta visual. */
  abs?: number
  type?: string
  group?: string
  /** Estrella anfitriona y planeta en el catálogo de exoplanetas. */
  host?: string
  planet?: string
}
const at = (l: number, b: number, pc: number): Vec3 => { const d = galacticDir(l, b); return [d[0] * pc, d[1] * pc, d[2] * pc] }
const slug = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Nombres tradicionales en español; el resto conserva el de la Unión Astronómica Internacional. */
const ES: Record<string, string> = { Sirius: 'Sirio', Canopus: 'Canopo', Arcturus: 'Arturo', Procyon: 'Proción', Aldebaran: 'Aldebarán', Spica: 'Espiga', Pollux: 'Pólux', Castor: 'Cástor', Regulus: 'Régulo', Rigil: 'Rigil', 'Rigil Kentaurus': 'Alfa Centauri A', Toliman: 'Alfa Centauri B', Polaris: 'Estrella Polar', Algol: 'Algol', Capella: 'Capela', Mirach: 'Mirach', Bellatrix: 'Bellatrix' }
const EN: Record<string, string> = { 'Rigil Kentaurus': 'Alpha Centauri A', Toliman: 'Alpha Centauri B' }
const stars: DeepPlace[] = (raw.stars as [string, string, number, number, number, number, string, number, number][]).map(([es, en, ra, dec, pc, mag, spectral, safe]) => {
  const d = equatorialDir(ra, dec)
  return { id: `star-${slug(en)}`, kind: 'star', name: [ES[es] ?? es, EN[en] ?? en], also: [en], pos: [d[0] * pc, d[1] * pc, d[2] * pc], radius: 0.6, spectral, mag, abs: mag - 5 * Math.log10(pc / 10), loose: !safe }
})

const extra: DeepPlace[] = EXTRA_STARS.map(({ ra, dec, pc, ...x }) => { const d = equatorialDir(ra, dec); return { ...x, kind: 'star', pos: [d[0] * pc, d[1] * pc, d[2] * pc], radius: 0.6 } })

export interface LocalGalaxy { id: string; type: string; pos: Vec3; mv: number; half: number; pa: number; e: number }
const group = raw.localGroup as [string, string, string, string, number, number, number, number | null, number | null, number | null, number | null][]
const MV: Record<string, number> = { Andromeda: -21.5 }
/** Ángulo de posición y achatamiento que faltan en el catálogo para la espiral de Andrómeda. */
const SHAPE: Record<string, [number, number]> = { Andromeda: [38, 0.78], Triangulum: [23, 0.44] }
export const LOCAL: readonly LocalGalaxy[] = group.map(([n, , type, , l, b, kpc, mv, half, pa, e]) => ({ id: `gal-${slug(n)}`, type, pos: at(l, b, kpc * 1000), mv: mv ?? MV[n] ?? -8, half: half ?? 300 * 10 ** (-0.12 * ((mv ?? MV[n] ?? -8) + 8)), pa: SHAPE[n]?.[0] ?? pa ?? 0, e: SHAPE[n]?.[1] ?? e ?? 0.2 }))
const galaxies: DeepPlace[] = group.map(([n, alt, type, sub, , , , mv], i) => {
  const g = LOCAL[i]!, v = galaxyOf(g.id)
  return { id: g.id, kind: 'galaxy', name: v?.name ?? [n, n], also: [n, ...alt.split(',').filter(Boolean), ...(v?.also ?? [])], pos: g.pos, radius: v?.radius ?? Math.max(400, g.half * 4), text: v?.text, type, abs: mv ?? MV[n], group: sub }
})

/** Las galaxias enanas, sin dibujo propio, se muestran como un enjambre de estrellas con su tamaño, su brillo y su achatamiento medidos. */
const DWARFS = new Map<string, StarCluster>(LOCAL.flatMap((g, i) => {
  if (galaxyOf(g.id)) return []
  const young = /I/.test(g.type), none: L = ['', '']
  return [[g.id, { id: g.id, place: g.id, name: none, also: [], ra: i + 3, dec: 0, pc: 0, half: g.half, globular: false, old: !young, flat: Math.min(0.65, g.e), stars: none, age: none, hot: young ? 13000 : 7200, n: Math.round(Math.max(420, Math.min(6500, 420 * 10 ** (-0.1 * (g.mv + 2))))), text: none } as unknown as StarCluster] as const]
}))
/** Cúmulo o galaxia enana de un lugar. */
export const swarmOf = (place: string | null): StarCluster | undefined => starClusterOf(place) ?? (place ? DWARFS.get(place) : undefined)

const visits: DeepPlace[] = GALAXIES.filter((g) => g.at || g.id === 'milkyway').map((g) => {
  const d = g.at ? equatorialDir(g.at[0], g.at[1]) : null, pc = g.at?.[2] ?? 0
  return { id: g.place, kind: 'galaxy', name: g.name, also: g.also, pos: d ? [d[0] * pc, d[1] * pc, d[2] * pc] : [-SUN_GC[0], 0, -SUN_GC[2]], radius: g.radius, text: g.text, type: g.type, loose: g.loose }
})

const arm = (id: string, name: L, l: number, b: number, kpc: number, text: L): DeepPlace => ({ id: `arm-${id}`, kind: 'arm', name, also: [], pos: at(l, b, kpc * 1000), radius: 2200, text })
const regions: DeepPlace[] = [
  { id: 'centre', kind: 'centre', name: ['Centro galáctico · Sagitario A*', 'Galactic centre · Sagittarius A*'], also: ['Sgr A*', 'Sagitario A', 'agujero negro', 'black hole', 'centro de la galaxia'], pos: [-SUN_GC[0], 0, -SUN_GC[2]], radius: 3200, text: ['En el centro de la Vía Láctea hay un agujero negro de unos 4,3 millones de masas solares, rodeado por la barra y el bulbo de estrellas viejas.', 'At the centre of the Milky Way there is a black hole of about 4.3 million solar masses, surrounded by the bar and the bulge of old stars.'] },
  arm('orion', ['Brazo de Orión', 'Orion Arm'], 75, 0, 2, ['El brazo local, donde está el Sol. Es más corto que los principales y no se sabe con seguridad si es una rama o un segmento suelto.', 'The local arm, home of the Sun. It is shorter than the main ones, and it is not certain whether it is a branch or a separate segment.']),
  arm('perseus', ['Brazo de Perseo', 'Perseus Arm'], 125, 0, 2.6, ['Uno de los brazos principales, por fuera de la órbita del Sol. Contiene los restos de Casiopea A y la nebulosa del Cangrejo.', 'One of the main arms, outside the Sun’s orbit. It holds the Cassiopeia A remnant and the Crab Nebula.']),
  arm('sagittarius', ['Brazo de Sagitario-Carina', 'Sagittarius–Carina Arm'], 330, 0, 1.6, ['El brazo que queda justo hacia dentro del Sol. En él están las nebulosas del Águila y de Carina.', 'The arm just inwards from the Sun. The Eagle and Carina nebulae lie in it.']),
  arm('scutum', ['Brazo de Escudo-Centauro', 'Scutum–Centaurus Arm'], 318, 0, 4.6, ['Brazo principal que nace en un extremo de la barra.', 'Main arm that starts at one end of the bar.']),
  arm('norma', ['Brazo de Norma', 'Norma Arm'], 338, 0, 6, ['Brazo interior, oculto en luz visible por el polvo; se estudia en radio e infrarrojo.', 'Inner arm, hidden in visible light by dust; it is studied in radio and infrared.']),
]
const SHOWN: L = ['Las galaxias que ves son representativas y se dibujan ampliadas.', 'The galaxies shown are representative and drawn enlarged.']
const cluster = (id: string, name: L, l: number, b: number, mpc: number, r: number, text: L): DeepPlace => ({ id: `cl-${id}`, kind: 'cluster', name, also: [], pos: at(l, b, mpc * 1e6), radius: r * 1e6, text: [`${text[0]} ${SHOWN[0]}`, `${text[1]} ${SHOWN[1]}`] })
const clusters: DeepPlace[] = [
  cluster('virgo', ['Cúmulo de Virgo', 'Virgo Cluster'], 283.8, 74.5, 16.5, 2.5, ['El cúmulo grande más cercano, con más de mil galaxias. En su centro está M87, la del primer agujero negro fotografiado.', 'The nearest large cluster, with more than a thousand galaxies. At its centre is M87, home of the first black hole ever imaged.']),
  cluster('fornax', ['Cúmulo de Fornax', 'Fornax Cluster'], 236.7, -53.6, 20, 1.6, ['Segundo cúmulo más rico en nuestro entorno, después de Virgo.', 'Second richest cluster in our neighbourhood, after Virgo.']),
  cluster('centaurus', ['Cúmulo de Centauro', 'Centaurus Cluster'], 302.4, 21.6, 52, 4, ['Forma parte de Laniakea, el supercúmulo en el que vivimos.', 'Part of Laniakea, the supercluster we live in.']),
  cluster('hydra', ['Cúmulo de Hidra', 'Hydra Cluster'], 269.6, 26.5, 58, 4, ['También dentro de Laniakea.', 'Also within Laniakea.']),
  cluster('norma', ['Cúmulo de Norma', 'Norma Cluster'], 325.3, -7.2, 68, 4, ['Cerca del Gran Atractor, la zona hacia la que fluyen las galaxias de Laniakea.', 'Near the Great Attractor, the region towards which Laniakea’s galaxies flow.']),
  cluster('perseus', ['Cúmulo de Perseo', 'Perseus Cluster'], 150.6, -13.3, 74, 5, ['Uno de los cúmulos más brillantes en rayos X. Pertenece al supercúmulo vecino Perseo-Piscis.', 'One of the brightest clusters in X-rays. It belongs to the neighbouring Perseus–Pisces supercluster.']),
  cluster('coma', ['Cúmulo de Coma', 'Coma Cluster'], 58.1, 88, 100, 6, ['Con él dedujo Fritz Zwicky en 1933 que faltaba materia: la materia oscura.', 'With it, Fritz Zwicky inferred in 1933 that matter was missing: dark matter.']),
  cluster('shapley', ['Supercúmulo de Shapley', 'Shapley Supercluster'], 312, 30.7, 205, 25, ['La mayor concentración de galaxias de nuestro entorno. Atrae también a la Vía Láctea.', 'The largest concentration of galaxies in our surroundings. It also pulls on the Milky Way.']),
  { id: 'cl-m81', kind: 'cluster', name: ['Grupo de M81', 'M81 Group'], also: ['M81', 'Bode'], pos: at(142.1, 40.9, 3.6e6), radius: 0.5e6, text: ['Grupo vecino del nuestro, con la galaxia de Bode y la del Cigarro. ' + SHOWN[0], 'A neighbour of our group, with Bode’s Galaxy and the Cigar Galaxy. ' + SHOWN[1]] },
  { id: 'cl-cena', kind: 'cluster', name: ['Grupo de Centaurus A', 'Centaurus A Group'], also: ['M83'], pos: at(309.5, 19.4, 3.7e6), radius: 0.6e6, text: ['Contiene la radiogalaxia más cercana. ' + SHOWN[0], 'Home to the nearest radio galaxy. ' + SHOWN[1]] },
]
const nebulae: DeepPlace[] = NEBULAE.map((n) => { const d = equatorialDir(n.ra, n.dec); return { id: `neb-${n.id}`, kind: 'nebula', name: n.name, also: n.also, pos: [d[0] * n.pc, d[1] * n.pc, d[2] * n.pc], radius: n.radius, text: n.text, loose: n.loose } })
const starClusters: DeepPlace[] = STAR_CLUSTERS.map((c) => { const d = equatorialDir(c.ra, c.dec); return { id: `sc-${c.id}`, kind: 'starcluster', name: c.name, also: c.also, pos: [d[0] * c.pc, d[1] * c.pc, d[2] * c.pc], radius: clusterReach(c), text: c.text, loose: c.loose } })
const holes: DeepPlace[] = BLACK_HOLES.map((h) => { const d = equatorialDir(h.ra, h.dec); return { id: `bh-${h.id}`, kind: 'blackhole', name: h.name, also: h.also, pos: h.id === 'sgr-a' ? [-SUN_GC[0], 0, -SUN_GC[2]] : [d[0] * h.pc, d[1] * h.pc, d[2] * h.pc], radius: rsPc(h.mass), text: h.text, loose: h.loose } })
// Los del Sol y la Tierra se montan aparte, a un pársec: su escenario no cabe entre los planetas.
const events: DeepPlace[] = EVENTS.map((e) => { const d = equatorialDir(e.ra, e.dec); return { id: `ev-${e.id}`, kind: 'event', name: e.name, also: e.also, pos: [d[0] * (e.pc || 1.1), d[1] * (e.pc || 1.1), d[2] * (e.pc || 1.1)], radius: STAGE_PC, text: e.text, loose: e.loose, here: e.here } })
/** Centro y radio del vacío de Boötes, en megapársecs. */
export const BOOTES: { at: Vec3; radius: number } = { at: equatorialDir(222.5, 46).map((x) => x * 215) as unknown as Vec3, radius: 50 }
const vast: DeepPlace[] = [
  { id: 'void-bootes', kind: 'void', name: ['Vacío de Boötes', 'Boötes Void'], also: ['Gran Vacío', 'Great Nothing', 'Boyero', 'vacío cósmico', 'cosmic void'], pos: [BOOTES.at[0] * 1e6, BOOTES.at[1] * 1e6, BOOTES.at[2] * 1e6], radius: BOOTES.radius * 1e6, loose: true, text: ['Una burbuja casi sin galaxias, de unos 330 millones de años luz. Se conocen unas 60 donde cabría esperar unas 2000. Se descubrió en 1981 al medir distancias, y la esfera dibujada solo marca su tamaño aproximado; lo que queda delante y detrás se ve atenuado.', 'A bubble with almost no galaxies, some 330 million light-years across. About 60 are known where some 2,000 would be expected. It was discovered in 1981 by measuring distances, and the sphere drawn only marks its approximate size; what lies in front and behind is dimmed.'] },
  { id: 'great-attractor', kind: 'cluster', name: ['Gran Atractor', 'Great Attractor'], also: ['Laniakea', 'atractor'], pos: at(307, 9, 65e6), radius: 26e6, loose: true, text: ['La zona hacia la que se mueven las galaxias de Laniakea, también la nuestra. No es un objeto, sino una concentración de galaxias y materia oscura difícil de ver: queda detrás del polvo de la Vía Láctea.', 'The region towards which the galaxies of Laniakea move, ours included. It is not an object but a concentration of galaxies and dark matter that is hard to see: it lies behind the dust of the Milky Way.'] },
]
export const DEEP_PLACES: readonly DeepPlace[] = [...regions, ...nebulae, ...stars, ...extra, ...starClusters, ...visits, ...galaxies, ...clusters, ...vast, ...holes, ...events]
const BY_ID = new Map(DEEP_PLACES.map((p) => [p.id, p]))
export const deepPlace = (id: string): DeepPlace | undefined => BY_ID.get(id)
/** Añade los lugares de un catálogo que se descarga aparte. */
export const registerPlaces = (list: readonly DeepPlace[]): void => { for (const p of list) if (!BY_ID.has(p.id)) BY_ID.set(p.id, p) }

/** Rótulos: entre qué distancias de la cámara (pc) se ofrece cada nombre. */
export const DEEP_LABELS: readonly { id: string; name: L; pos: Vec3; from: number; to: number }[] = [
  { id: 'sun', name: ['Sol', 'Sun'], pos: [0, 0, 0], from: 9, to: 9000 },
  { id: 'us', name: ['Estás aquí · Vía Láctea', 'You are here · Milky Way'], pos: [-SUN_GC[0], 0, 0], from: 26e4, to: 1.2e9 },
  ...regions.map((p) => ({ id: p.id, name: p.id === 'centre' ? (['Centro galáctico', 'Galactic centre'] as L) : p.name, pos: p.pos, from: 1500, to: 9e4 })),
  // Los Pilares están dentro del Águila: su nombre solo sale desde ella.
  ...nebulae.map((p) => (p.id === 'neb-pillars' ? { id: p.id, name: p.name, pos: p.pos, from: 4, to: 60 } : { id: p.id, name: p.name, pos: p.pos, from: 120, to: p.id === 'neb-tarantula' ? 2e5 : 9000 })),
  // Las estrellas más brillantes y las más cercanas; el catálogo ya viene ordenado por brillo.
  ...stars.filter((p) => !p.loose && (p.mag! < 1.6 || Math.hypot(...p.pos) < 6)).map((p) => ({ id: p.id, name: p.name, pos: p.pos, from: 0.5, to: Math.max(30, Math.hypot(...p.pos) * 7) })),
  ...galaxies.filter((p) => p.abs !== undefined && p.abs < -13.2).map((p) => ({ id: p.id, name: p.name, pos: p.pos, from: Math.hypot(...p.pos) * 0.3, to: p.abs! < -18 ? 6e6 : 2.6e6 })),
  ...visits.filter((p) => p.id !== 'gal-milky-way').map((p) => ({ id: p.id, name: p.name, pos: p.pos, from: p.radius * 8, to: Math.hypot(...p.pos) * 1.6 })),
  ...starClusters.map((p) => ({ id: p.id, name: p.name, pos: p.pos, from: Math.max(25, Math.hypot(...p.pos) * 0.35), to: Math.max(500, Math.hypot(...p.pos) * 3.5) })),
  ...holes.filter((p) => p.id === 'bh-gaia-bh1' || p.id === 'bh-cygnus-x1').map((p) => ({ id: p.id, name: p.name, pos: p.pos, from: 25, to: Math.hypot(...p.pos) * 3 })),
  ...vast.map((p) => ({ id: p.id, name: p.name, pos: p.pos, from: p.radius * 0.8, to: Math.hypot(...p.pos) * 5 })),
  ...clusters.map((p) => ({ id: p.id, name: p.name, pos: p.pos, from: p.radius * 1.2, to: Math.hypot(...p.pos) * 6 })),
  { id: 'laniakea', name: ['Laniakea', 'Laniakea'], pos: at(307, 9, 62e6), from: 1.1e8, to: 9e8 },
  { id: 'cmb', name: ['Fondo cósmico de microondas', 'Cosmic microwave background'], pos: at(90, 45, 13.87e9), from: 12e9, to: 1e12 },
]

export type Provenance = 'observed' | 'mixed' | 'artistic'
/** Textos de cada nivel. `made`: qué parte de lo que se ve está medida. */
export const LEVEL_INFO: Record<Level, { name: L; size: L; text: L; made: Provenance }> = {
  surface: { name: ['Superficie terrestre', 'Earth’s surface'], size: ['Kilómetros', 'Kilometres'], text: ['El suelo que pisamos, con imágenes de satélite.', 'The ground we walk on, with satellite imagery.'], made: 'observed' },
  orbit: { name: ['Órbita baja', 'Low orbit'], size: ['400 km de altura', '400 km up'], text: ['Donde vuelan la Estación Espacial Internacional y la mayoría de los satélites.', 'Where the International Space Station and most satellites fly.'], made: 'observed' },
  moon: { name: ['Sistema Tierra-Luna', 'Earth–Moon system'], size: ['384 400 km', '384,400 km'], text: ['La luz tarda 1,3 segundos en ir de la Luna a la Tierra.', 'Light takes 1.3 seconds to travel from the Moon to the Earth.'], made: 'observed' },
  inner: { name: ['Sistema solar interior', 'Inner solar system'], size: ['Hasta 5 UA', 'Out to 5 AU'], text: ['Los cuatro planetas rocosos y el cinturón de asteroides.', 'The four rocky planets and the asteroid belt.'], made: 'observed' },
  outer: { name: ['Sistema solar exterior', 'Outer solar system'], size: ['Hasta 30 UA', 'Out to 30 AU'], text: ['Los gigantes: Júpiter, Saturno, Urano y Neptuno.', 'The giants: Jupiter, Saturn, Uranus and Neptune.'], made: 'observed' },
  kuiper: { name: ['Cinturón de Kuiper', 'Kuiper belt'], size: ['De 30 a 50 UA', '30 to 50 AU'], text: ['Mundos helados como Plutón, Haumea y Makemake.', 'Icy worlds such as Pluto, Haumea and Makemake.'], made: 'mixed' },
  heliosphere: { name: ['Heliosfera', 'Heliosphere'], size: ['Unas 120 UA', 'About 120 AU'], text: ['La burbuja del viento solar. Solo las dos Voyager la han cruzado.', 'The bubble of the solar wind. Only the two Voyagers have crossed it.'], made: 'mixed' },
  oort: { name: ['Nube de Oort', 'Oort cloud'], size: ['Hasta 1,6 años luz', 'Out to 1.6 light-years'], text: ['Reserva de cometas que nadie ha visto directamente; se deduce de sus órbitas.', 'A reservoir of comets nobody has seen directly; it is inferred from their orbits.'], made: 'mixed' },
  stars: { name: ['Vecindario estelar', 'Stellar neighbourhood'], size: ['Decenas de años luz', 'Tens of light-years'], text: ['Las estrellas más próximas en su lugar real, medido por Hipparcos y Gaia. La mayoría son enanas rojas que no se ven a simple vista: aquí se realzan.', 'The nearest stars in their real places, measured by Hipparcos and Gaia. Most are red dwarfs invisible to the naked eye: they are enhanced here.'], made: 'observed' },
  arm: { name: ['Brazo de Orión', 'Orion Arm'], size: ['Miles de años luz', 'Thousands of light-years'], text: ['Nuestro rincón de la galaxia, entre los brazos de Sagitario y de Perseo.', 'Our corner of the galaxy, between the Sagittarius and Perseus arms.'], made: 'mixed' },
  galaxy: { name: ['Vía Láctea', 'Milky Way'], size: ['100 000 años luz', '100,000 light-years'], text: ['Una galaxia espiral barrada de entre 100 000 y 400 000 millones de estrellas. Nadie la ha visto desde fuera: la forma sale de mapas de radio y de estrellas, y las estrellas dibujadas son representativas.', 'A barred spiral galaxy of 100 to 400 billion stars. Nobody has seen it from outside: its shape comes from radio and star maps, and the stars drawn are representative.'], made: 'mixed' },
  local: { name: ['Grupo Local', 'Local Group'], size: ['10 millones de años luz', '10 million light-years'], text: ['La Vía Láctea, Andrómeda, el Triángulo y unas cien galaxias enanas, en su posición real.', 'The Milky Way, Andromeda, Triangulum and about a hundred dwarf galaxies, in their real positions.'], made: 'observed' },
  virgo: { name: ['Supercúmulo de Virgo', 'Virgo Supercluster'], size: ['110 millones de años luz', '110 million light-years'], text: ['Decenas de grupos y cúmulos alrededor del de Virgo. Cada punto es una galaxia catalogada.', 'Dozens of groups and clusters around Virgo. Each point is a catalogued galaxy.'], made: 'observed' },
  laniakea: { name: ['Laniakea', 'Laniakea'], size: ['520 millones de años luz', '520 million light-years'], text: ['La cuenca de galaxias que fluyen hacia una misma zona. Su límite, dibujado de forma aproximada, se definió en 2014 y sigue en estudio.', 'The basin of galaxies flowing towards the same region. Its boundary, drawn approximately, was defined in 2014 and is still being studied.'], made: 'mixed' },
  web: { name: ['Red cósmica', 'Cosmic web'], size: ['Miles de millones de años luz', 'Billions of light-years'], text: ['Filamentos y vacíos. El centro son galaxias reales; el resto es una simulación con las mismas estadísticas, no un mapa.', 'Filaments and voids. The centre shows real galaxies; the rest is a simulation with the same statistics, not a map.'], made: 'mixed' },
  universe: { name: ['Universo observable', 'Observable universe'], size: ['93 000 millones de años luz', '93 billion light-years'], text: ['Todo lo que la luz ha tenido tiempo de mostrarnos. El borde es el fondo de microondas que midió WMAP, de cuando el universo tenía 380 000 años. Los puntos son cuásares reales, solo hacia donde se ha rastreado el cielo. No es el límite del universo, solo el de lo que vemos.', 'Everything light has had time to show us. The edge is the microwave background measured by WMAP, from when the universe was 380,000 years old. The dots are real quasars, only where the sky has been surveyed. It is not the edge of the universe, only of what we can see.'], made: 'observed' },
}
export const ly = (pc: number): number => pc / LY_PC
