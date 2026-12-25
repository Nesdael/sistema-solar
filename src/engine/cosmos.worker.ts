/** Genera la galaxia, la red cósmica y las nebulosas fuera del hilo principal. */
import { cosmicWeb, galaxyMap, galaxyStars } from './cosmosGen'
import { galaxyVolume, type GalaxyId } from './galaxyGen'
import { detailVolume, nebulaVolume, type NebulaId } from './nebulaGen'

export type Job = { kind: 'galaxy'; size: number; stars: number } | { kind: 'web'; n: number } | { kind: 'nebula'; id: NebulaId; size: number } | { kind: 'detail' } | { kind: 'island'; id: GalaxyId; size: number; stars: number; globulars: number }
self.onmessage = (e: MessageEvent<Job>): void => {
  const j = e.data
  if (j.kind === 'galaxy') {
    const map = galaxyMap(j.size), s = galaxyStars(map, j.size, j.stars)
    self.postMessage({ map, ...s }, { transfer: [map.buffer, s.pos.buffer, s.col.buffer] })
  } else if (j.kind === 'island') { const g = galaxyVolume(j.id, j.size, j.stars, j.globulars); self.postMessage(g, { transfer: [g.data.buffer, g.pos.buffer, g.col.buffer, g.size.buffer] }) } else if (j.kind !== 'web') { const r = j.kind === 'nebula' ? nebulaVolume(j.id, j.size) : { data: detailVolume(), exposure: 1 }; self.postMessage(r, { transfer: [r.data.buffer] }) } else { const web = cosmicWeb(j.n); self.postMessage({ web }, { transfer: [web.buffer] }) }
}
