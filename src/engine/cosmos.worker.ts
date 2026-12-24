/** Genera la galaxia y la red cósmica fuera del hilo principal. */
import { cosmicWeb, galaxyMap, galaxyStars } from './cosmosGen'

export type Job = { kind: 'galaxy'; size: number; stars: number } | { kind: 'web'; n: number }
self.onmessage = (e: MessageEvent<Job>): void => {
  const j = e.data
  if (j.kind === 'galaxy') {
    const map = galaxyMap(j.size), s = galaxyStars(map, j.size, j.stars)
    self.postMessage({ map, ...s }, { transfer: [map.buffer, s.pos.buffer, s.col.buffer] })
  } else { const web = cosmicWeb(j.n); self.postMessage({ web }, { transfer: [web.buffer] }) }
}
