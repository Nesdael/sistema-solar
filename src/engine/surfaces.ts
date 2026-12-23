/** Mundos a cuya superficie se puede bajar: imágenes, alturas y qué se ve en cada una. */
import { tileKey, type TileId } from './tiles'

export interface Surface {
  /** Radio medio. */
  km: number
  /** Altura mínima de la cámara, según el detalle de las imágenes. */
  minKm: number
  url: (t: TileId) => string
  maxZ: number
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
  venus: { km: 6051.8, minKm: 25, url: trek('Venus/EQ/Venus_Magellan_LeftLook_mosaic_global_75m', 'png'), maxZ: 9, tiles: [2500, 4400], flat: [1200, 3000], relief: [2800, 4500], tint: [1.15, 0.72, 0.36, 1.3] },
}
export const surfaceOf = (id: string): Surface => SURFACES[id]!
export const canVisit = (id: string): boolean => id in SURFACES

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
