/**
 * Planetas de otras estrellas. Uso: node scripts/build-exoplanets.mjs [carpeta-de-originales]
 *
 * Tabla «Planetary Systems Composite Parameters» de NASA Exoplanet Archive (https://exoplanetarchive.ipac.caltech.edu),
 * agrupada por estrella y redondeada. DOI 10.26133/NEA13.
 */
import fs from 'node:fs'
import path from 'node:path'

const dir = process.argv[2] ?? '.assets-raw', f = path.join(dir, 'exo.csv')
fs.mkdirSync(dir, { recursive: true })
if (!fs.existsSync(f)) {
  const cols = 'pl_name,hostname,sy_dist,ra,dec,discoverymethod,disc_year,pl_rade,pl_bmasse,pl_bmassprov,pl_eqt,pl_orbper,pl_orbsmax,pl_orbeccen,pl_insol,st_teff,st_rad,st_mass,st_lum,st_age,st_spectype,sy_vmag,sy_snum,cb_flag,pl_controv_flag,pl_radelim,pl_bmasselim'
  const r = await fetch(`https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=csv&query=${encodeURIComponent(`select ${cols} from pscomppars`)}`)
  if (!r.ok) throw new Error(`${r.status}`)
  fs.writeFileSync(f, await r.text())
}
const split = (l) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, '').replace(/""/g, '"'))
const [head, ...lines] = fs.readFileSync(f, 'utf8').trim().split(/\r?\n/)
const names = split(head)
const rows = lines.map((l) => { const v = split(l); return Object.fromEntries(names.map((n, i) => [n, v[i] ?? ''])) })
// El archivo mezcla los dos nombres del mismo sistema: se queda el conocido.
for (const r of rows) for (const k of ['pl_name', 'hostname']) r[k] = r[k].replace('KOI-351', 'Kepler-90')
const n = (s, digits = 4) => (s === '' || !Number.isFinite(+s) ? null : +(+s).toPrecision(digits))
const METHODS = [...new Set(rows.map((r) => r.discoverymethod))].sort()
// De dónde sale la masa: medida, mínima (depende de la inclinación) o deducida del radio.
const mass = (r) => (r.pl_bmasse === '' ? 0 : +r.pl_bmasselim === 1 ? 4 : r.pl_bmassprov === 'Mass' || r.pl_bmassprov === 'Msin(i)/sin(i)' ? 1 : r.pl_bmassprov.startsWith('Msin') ? 2 : 3)
const hosts = new Map()
for (const r of rows) {
  if (r.sy_dist === '' || !(+r.sy_dist > 0)) continue
  let h = hosts.get(r.hostname)
  if (!h) hosts.set(r.hostname, h = [r.hostname, n(r.ra, 7), n(r.dec, 7), n(r.sy_dist, 5), n(r.st_teff), n(r.st_rad), n(r.st_mass), n(r.st_lum), n(r.st_age, 3), r.st_spectype.trim() || null, n(r.sy_vmag), +r.sy_snum || 1, []])
  // «~» sustituye al nombre de la estrella.
  const name = r.pl_name.startsWith(r.hostname) ? `~${r.pl_name.slice(r.hostname.length)}` : r.pl_name
  const flags = (+r.cb_flag ? 1 : 0) | (+r.pl_controv_flag ? 2 : 0) | (+r.pl_radelim ? 4 : 0)
  h[12].push([name, METHODS.indexOf(r.discoverymethod), +r.disc_year || null, n(r.pl_rade), n(r.pl_bmasse), mass(r), n(r.pl_eqt), n(r.pl_orbper, 7), n(r.pl_orbsmax), n(r.pl_orbeccen, 3), n(r.pl_insol), flags])
}
for (const h of hosts.values()) h[12].sort((a, b) => (a[7] ?? 1e12) - (b[7] ?? 1e12))
const out = { date: new Date(fs.statSync(f).mtimeMs).toISOString().slice(0, 10), methods: METHODS, hosts: [...hosts.values()].sort((a, b) => a[3] - b[3]) }
fs.writeFileSync('public/data/exoplanets.json', JSON.stringify(out))
console.log({ filas: rows.length, estrellas: out.hosts.length, planetas: out.hosts.reduce((a, h) => a + h[12].length, 0), sinDistancia: rows.filter((r) => r.sy_dist === '').length, bytes: fs.statSync('public/data/exoplanets.json').size, metodos: METHODS })
