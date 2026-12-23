/**
 * Imágenes de satélite por teselas: Sentinel-2 cloudless 2016, de EOX (CC BY 4.0), en proyección
 * de latitud y longitud. Aquí se decide cuáles hacen falta; las dibuja `scene/EarthTiles.ts`.
 */
import { localDirection } from './cyclones'

export const TILE_URL = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless/default/WGS84'
/** A este nivel, un píxel son unos 10 m: la resolución de Sentinel-2. */
export const MAX_Z = 13
export const TILE_PX = 256

export interface TileId { z: number; x: number; y: number }
export const tileKey = ({ z, x, y }: TileId): string => `${z}/${y}/${x}`
export const tileUrl = (t: TileId): string => `${TILE_URL}/${tileKey(t)}.jpg`
export const parentOf = ({ z, x, y }: TileId): TileId | null => (z > 0 ? { z: z - 1, x: x >> 1, y: y >> 1 } : null)
export const childrenOf = ({ z, x, y }: TileId): TileId[] => [0, 1, 2, 3].map((k) => ({ z: z + 1, x: x * 2 + (k & 1), y: y * 2 + (k >> 1) }))

/** Bordes en grados. */
export function tileBounds({ z, x, y }: TileId): { west: number; north: number; size: number } {
  const size = 180 / 2 ** z
  return { west: -180 + x * size, north: 90 - y * size, size }
}
export function tileAt(lon: number, lat: number, z: number): TileId {
  const size = 180 / 2 ** z
  return { z, x: Math.min(2 ** (z + 1) - 1, Math.max(0, Math.floor((lon + 180) / size))), y: Math.min(2 ** z - 1, Math.max(0, Math.floor((90 - lat) / size))) }
}

export interface TileView {
  /** Cámara en radios terrestres y ejes del modelo. */
  cam: readonly [number, number, number]
  /** Píxeles por radián en el centro de la imagen. */
  focal: number
  /** Si una esfera (centro y radio, en radios terrestres) entra en el encuadre. */
  sees: (x: number, y: number, z: number, r: number) => boolean
  /** Píxeles de pantalla que puede ocupar un píxel de la tesela antes de pedir más detalle. */
  coarse: number
  limit: number
}
export interface WantedTile extends TileId { /** Distancia de su centro a la cámara. */ dist: number }

/** Teselas que cubren lo visible con el detalle justo, de la más cercana a la más lejana. */
export function selectTiles(v: TileView): WantedTile[] {
  const [cx, cy, cz] = v.cam, d = Math.hypot(cx, cy, cz), horizon = Math.acos(Math.min(1, 1 / d))
  const out: WantedTile[] = []
  let queue: TileId[] = [{ z: 0, x: 0, y: 0 }, { z: 0, x: 1, y: 0 }]
  while (queue.length) {
    const next: TileId[] = []
    for (const t of queue) {
      const { west, north, size } = tileBounds(t)
      const lat = north - size / 2, [x, y, z] = localDirection(west + size / 2, lat)
      // Radio angular: en los niveles bajos la esquina más lejana puede no estar en la diagonal.
      const rad = t.z < 2 ? Math.PI / 2 : ((size * Math.PI) / 360) * Math.SQRT2
      if (Math.acos(Math.max(-1, Math.min(1, (x * cx + y * cy + z * cz) / d))) - rad > horizon || !v.sees(x, y, z, 2 * Math.sin(rad / 2))) continue
      const dist = Math.max(d - 1, Math.hypot(x - cx, y - cy, z - cz) - rad)
      const px = (((size * Math.PI) / 180 / TILE_PX) * v.focal) / Math.max(dist, 1e-9)
      if (t.z < MAX_Z && px > v.coarse) next.push(...childrenOf(t))
      else out.push({ ...t, dist: Math.hypot(x - cx, y - cy, z - cz) })
    }
    queue = next
  }
  return out.sort((a, b) => a.dist - b.dist).slice(0, v.limit)
}
