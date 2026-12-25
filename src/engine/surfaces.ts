/** Mundos a cuya superficie se puede bajar: imágenes, alturas y qué se ve en cada una. */
import { tileKey, type TileId } from './tiles'

export interface Surface {
  /** Radio medio. */
  km: number
  /** Altura mínima de la cámara, según el detalle de las imágenes. */
  minKm: number
  /** Imágenes de cerca; sin ellas se ve el mapa general. */
  url?: (t: TileId) => string
  maxZ: number
  /** El mosaico tiene huecos: el mapa general se sigue dibujando debajo. */
  gaps?: boolean
  /** Imágenes en blanco y negro que toman el color del mapa general. */
  hue?: boolean
  /** Cada par: altura en km a la que el efecto termina y a la que empieza al bajar. */
  tiles: [number, number]
  flat: [number, number]
  relief: [number, number]
  clouds?: [number, number]
  air?: [number, number]
  /** Tinte y aclarado de las sombras, para igualar las imágenes con el mapa general. */
  tint: [number, number, number, number]
}

/** Mosaicos públicos de NASA Solar System Treks, en la misma cuadrícula que las imágenes de la Tierra. */
const trek = (path: string, ext = 'jpg') => (t: TileId): string => `https://trek.nasa.gov/tiles/${path}/1.0.0/default/default028mm/${tileKey(t)}.${ext}`
/** Mosaicos que empiezan en el meridiano 0 en vez de en el 180. */
const trekFrom0 = (path: string) => { const url = trek(path, 'png'); return (t: TileId): string => url({ ...t, x: (t.x + 2 ** t.z) % 2 ** (t.z + 1) }) }
const NEVER: [number, number] = [-2, -1]
/** Mundos sin imágenes de cerca: se recorren con su mapa general. */
const plain = (km: number, minKm: number): Surface => ({ km, minKm, maxZ: 0, tiles: NEVER, flat: NEVER, relief: NEVER, tint: [1, 1, 1, 1] })

export const SURFACES: Record<string, Surface> = {
  // Sentinel-2 cloudless 2016, de EOX (CC BY 4.0). A nivel 13, un píxel son unos 10 m.
  earth: { km: 6371, minKm: 5, url: (t) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless/default/WGS84/${tileKey(t)}.jpg`, maxZ: 13, tiles: [1900, 3600], flat: [1900, 4300], relief: [3000, 5000], clouds: [2500, 5400], air: [500, 2600], tint: [1, 1, 1, 1] },
  // LRO WAC: 100 m por píxel.
  moon: { km: 1737.4, minKm: 25, url: trek('Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02'), maxZ: 8, tiles: [700, 1200], flat: [350, 900], relief: [800, 1300], tint: [1, 0.98, 0.94, 2] },
  // Viking MDIM 2.1 en color: 232 m por píxel.
  mars: { km: 3389.5, minKm: 60, url: trek('Mars/EQ/Mars_Viking_MDIM21_ClrMosaic_global_232m'), maxZ: 7, tiles: [1200, 2000], flat: [600, 1400], relief: [1300, 2200], air: [250, 1200], tint: [1, 1, 1, 1] },
  // MESSENGER MDIS: 166 m por píxel de origen, unos 230 en estas teselas.
  mercury: { km: 2439.7, minKm: 60, url: trek('Mercury/EQ/Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_166m'), maxZ: 7, tiles: [900, 1600], flat: [450, 1100], relief: [1000, 1700], tint: [1, 0.96, 0.9, 1.6] },
  // Radar de Magallanes: 75 m por píxel. Solo sin atmósfera.
  venus: { km: 6051.8, minKm: 25, url: trek('Venus/EQ/Venus_Magellan_LeftLook_mosaic_global_75m', 'png'), maxZ: 9, tiles: [2500, 4400], flat: [1200, 3000], relief: [2800, 4500], tint: [1.15, 0.72, 0.36, 1.3], gaps: true },
  // Galileo y Voyager: de 360 m a 1,4 km por píxel.
  io: { km: 1821.6, minKm: 380, url: trek('Io/EQ/Io_GalileoSSI_Voyager_Global_Mosaic_ClrMerge_1km', 'png'), maxZ: 4, tiles: [800, 1300], flat: [450, 1000], relief: NEVER, tint: [1.12, 1.08, 1.05, 1.35] },
  europa: { km: 1560.8, minKm: 160, url: trek('Europa/EQ/Europa_Voyager_GalileoSSI_global_mosaic_500m', 'png'), maxZ: 5, tiles: [600, 1100], flat: [300, 800], relief: NEVER, tint: [1, 1, 1, 1.9], gaps: true, hue: true },
  ganymede: { km: 2631.2, minKm: 120, url: trek('Ganymede/EQ/Ganymede_global_equi_000_359m_Juno', 'png'), maxZ: 6, tiles: [900, 1700], flat: [400, 1200], relief: NEVER, tint: [1, 1, 1, 2.6], gaps: true, hue: true },
  callisto: { km: 2410.3, minKm: 260, url: trek('Callisto/EQ/Callisto_Voyager_GalileoSSI_global_mosaic_1km', 'png'), maxZ: 5, tiles: [900, 1700], flat: [450, 1200], relief: NEVER, tint: [1, 1, 1, 1.7], gaps: true, hue: true },
  // Radar de Cassini, en franjas: 350 m por píxel. Solo sin atmósfera.
  titan: { km: 2574.7, minKm: 140, url: trekFrom0('Titan/EQ/Titan_SAR_HiSAR_MosaicThru_T104_Jan2015_clon180_128ppd'), maxZ: 6, tiles: [900, 1500], flat: [500, 1200], relief: NEVER, tint: [1.05, 0.62, 0.3, 1.2], gaps: true },
  enceladus: { km: 252.1, minKm: 28, url: trek('Enceladus/EQ/Enceladus_cyl_KH'), maxZ: 5, tiles: [100, 180], flat: [50, 130], relief: NEVER, tint: [1, 1, 1, 2.4] },
  mimas: plain(198.2, 70), tethys: plain(531.1, 200), dione: plain(561.4, 200), rhea: plain(763.8, 280), iapetus: plain(734.5, 280), triton: plain(1353.4, 480),
  miranda: plain(235.8, 120), ariel: plain(578.9, 290), umbriel: plain(584.7, 300), titania: plain(788.4, 400), oberon: plain(761.4, 380),
  // Los gigantes no tienen suelo: se sobrevuelan sus nubes.
  jupiter: plain(69911, 14000), saturn: plain(58232, 26000), uranus: plain(25362, 12500), neptune: plain(24622, 9000),
}
export const surfaceOf = (id: string): Surface => SURFACES[id]!
/** Achatamiento de los gigantes por su giro: radios ecuatorial y polar respecto al medio. */
const SHAPE: Record<string, [number, number]> = { jupiter: [1.0226, 0.9563], saturn: [1.035, 0.9336], uranus: [1.0078, 0.9847], neptune: [1.0058, 0.9886] }
export const shapeOf = (id: string): [equator: number, polar: number] => SHAPE[id] ?? [1, 1]
/** Mundos que se exploran a pie y gigantes en cuyas nubes se entra; sus datos se cargan aparte. */
export const WALK_SOLID: readonly string[] = ['earth', 'moon', 'mars', 'mercury', 'venus', 'pluto', 'titan', 'europa', 'enceladus', 'io'], WALK_GAS: readonly string[] = ['jupiter', 'saturn', 'uranus', 'neptune']
export const landable = (id: string): boolean => WALK_SOLID.includes(id) || WALK_GAS.includes(id)
export const canVisit = (id: string): boolean => id in SURFACES
/** Al acercarse mucho, la cámara baja sola hacia las imágenes de cerca. */
export const autoLand = (id: string): boolean => !!SURFACES[id]?.url
/** Una atmósfera opaca tapa el suelo hasta que se quita. */
export const isHidden = (id: string, s: { venusRadar: boolean; titanClear: boolean }): boolean => (id === 'venus' && !s.venusRadar) || (id === 'titan' && !s.titanClear)

const smooth = ([a, b]: [number, number], x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export interface GroundView {
  /** Imágenes de satélite: 0 sin mostrar, 1 opacas. */
  tiles: number
  /** Iluminación uniforme: de cerca se ve de día aunque sea de noche. */
  flat: number
  clouds: number
  air: number
  relief: number
}
/** Qué se ve a cada altura, en radios del cuerpo: nubes, aire y relieve aumentado dejan paso a las imágenes. */
export function groundView(alt: number, id = 'earth'): GroundView {
  const s = surfaceOf(id), h = alt * s.km
  return { tiles: 1 - smooth(s.tiles, h), flat: 1 - smooth(s.flat, h), clouds: s.clouds ? smooth(s.clouds, h) : 1, air: s.air ? smooth(s.air, h) : 1, relief: smooth(s.relief, h) }
}
