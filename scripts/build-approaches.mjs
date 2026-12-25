/** Acercamientos de asteroides a la Tierra según el CNEOS de la NASA. Escribe `src/data/approaches.json`. */
import { writeFileSync } from 'node:fs'

const FROM = '2024-01-01', TO = '2040-01-01', LD = 384400 / 149597870.7
const r = await fetch(`https://ssd-api.jpl.nasa.gov/cad.api?date-min=${FROM}&date-max=${TO}&dist-max=5LD&h-max=23.5&fullname=true&sort=date`)
if (!r.ok) throw new Error(`${r.status} cad.api`)
const { fields, data } = await r.json(), at = (k) => fields.indexOf(k)
const list = data.map((x) => ({
  name: x[at('fullname')].trim().replace(/^\((.+)\)$/, '$1'), jd: +(+x[at('jd')]).toFixed(4),
  // Distancia al centro de la Tierra, en miles de km; velocidad en km/s; magnitud absoluta.
  km: Math.round((+x[at('dist')] * 149597870.7) / 1000), v: +(+x[at('v_rel')]).toFixed(1), h: +x[at('h')],
}))
writeFileSync('src/data/approaches.json', JSON.stringify({ updated: new Date().toISOString().slice(0, 10), from: +FROM.slice(0, 4), to: +TO.slice(0, 4) - 1, moon: Math.round(1 / LD), list }) + '\n')
console.log(list.length)
