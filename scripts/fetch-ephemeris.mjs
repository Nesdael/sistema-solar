/**
 * Genera los datos orbitales de satélites, cuerpos menores y sondas a partir de
 * JPL Horizons (https://ssd.jpl.nasa.gov/horizons/), y los valores de referencia
 * usados en las pruebas.   node scripts/fetch-ephemeris.mjs [--all]
 * Sin --all solo añade los cuerpos que faltan y conserva los demás.
 */
import fs from 'node:fs'
const ALL = process.argv.includes('--all')
const read = (f) => (ALL || !fs.existsSync(f) ? {} : JSON.parse(fs.readFileSync(f, 'utf8')))
const API = 'https://ssd.jpl.nasa.gov/api/horizons.api'
async function hz(params) {
  const q = new URLSearchParams({ format: 'text', OBJ_DATA: "'NO'", REF_PLANE: "'ECLIPTIC'", CSV_FORMAT: "'YES'", ...params })
  for (let k = 0; k < 4; k++) {
    const txt = await (await fetch(`${API}?${q}`)).text()
    const m = txt.match(/\$\$SOE\n([\s\S]*?)\$\$EOE/)
    if (m) return m[1].trim().split('\n').map((l) => l.split(',').map((c) => c.trim()))
    if (k === 3) throw new Error(JSON.stringify(params) + txt.slice(0, 800))
    await new Promise((r) => setTimeout(r, 1500))
  }
}
const span = (d) => ({ START_TIME: `'${d}'`, STOP_TIME: `'${d.slice(0, 8)}${String(+d.slice(8) + 1).padStart(2, '0')}'`, STEP_SIZE: "'2d'" })
const elements = async (cmd, center, date) => {
  const r = (await hz({ COMMAND: `'${cmd}'`, CENTER: `'${center}'`, EPHEM_TYPE: "'ELEMENTS'", OUT_UNITS: center === '500@10' || center === '500@0' ? "'AU-D'" : "'KM-D'", ...span(date), STEP_SIZE: "'1d'" }))[0]
  const [jd, , e, , i, node, peri, , n, M, , a] = r.map(Number)
  return { epoch: jd, a, e, i, node, peri, M, n }
}
const vectors = async (cmd, center, extra) => (await hz({ COMMAND: `'${cmd}'`, CENTER: `'${center}'`, EPHEM_TYPE: "'VECTORS'", OUT_UNITS: "'AU-D'", VEC_TABLE: "'2'", ...extra })).map((r) => [Number(r[0]), ...r.slice(2, 8).map(Number)])
const mod = (x) => ((x % 360) + 360) % 360

const moons = {
  phobos: [401, 499, 0.31891], deimos: [402, 499, 1.262441], io: [501, 599, 1.769138], europa: [502, 599, 3.551181], ganymede: [503, 599, 7.154553], callisto: [504, 599, 16.689017],
  mimas: [601, 699, 0.942422], enceladus: [602, 699, 1.370218], tethys: [603, 699, 1.887802], dione: [604, 699, 2.736915], rhea: [605, 699, 4.518212], titan: [606, 699, 15.945421], iapetus: [608, 699, 79.3215],
  miranda: [705, 799, 1.413479], ariel: [701, 799, 2.520379], umbriel: [702, 799, 4.144177], titania: [703, 799, 8.705872], oberon: [704, 799, 13.463239], triton: [801, 899, 5.876854], charon: [901, 999, 6.38723],
  dysnomia: [120136199, 920136199, 15.785899],
}
const MOONS = 'src/astronomy/data/moons.json', SMALL = 'src/astronomy/data/small-bodies.json', PROBES = 'src/astronomy/data/probes.json', FIXTURES = 'src/astronomy/__tests__/horizons-fixtures.json'
const out = read(MOONS)
for (const [id, [cmd, c, P]] of Object.entries(moons)) {
  if (out[id]) continue
  const a = await elements(cmd, `500@${c}`, '2026-01-01')
  const b = await elements(cmd, `500@${c}`, '2029-01-01')
  // Movimiento medio real a partir del argumento de latitud en dos épocas.
  const dNode = ((b.node - a.node + 540) % 360) - 180
  const du = mod(b.peri + b.M - a.peri - a.M + dNode * Math.cos((a.i * Math.PI) / 180))
  const dt = b.epoch - a.epoch
  const revs = Math.round((dt / P) - du / 360)
  const n = (revs * 360 + du) / dt
  if (Math.abs(360 / n / P - 1) > 2e-3) console.warn('revisar', id, 360 / n, P)
  out[id] = { ...a, n: +n.toFixed(8) }
}

// Lunas menores de Plutón: Caronte altera sus elementos osculadores, así que se usa una órbita circular
// con el radio y el período medios publicados (Porter y Canup, 2023) y la fase de Horizons.
for (const [id, [cmd, a, P]] of Object.entries({ styx: [905, 42656, 20.16155], nix: [902, 48694, 24.85463], kerberos: [904, 57783, 32.16756], hydra: [903, 64738, 38.20177] })) {
  if (out[id]) continue
  const r = (await hz({ COMMAND: `'${cmd}'`, CENTER: "'500@9'", EPHEM_TYPE: "'ELEMENTS'", OUT_UNITS: "'KM-D'", ...span('2026-01-01'), STEP_SIZE: "'1d'" }))[0].map(Number)
  out[id] = { epoch: r[0], a, e: 0, i: r[4], node: r[5], peri: 0, M: +mod(r[6] + r[10]).toFixed(6), n: +(360 / P).toFixed(8) }
}
// Sin datos en Horizons. Haumea: Proudfoot y otros (2024), eclíptica J2000; períodos de Ragozzine y Brown (2009).
out.hiiaka ??= { epoch: 2454615, a: 49371, e: 0.0542, i: 77.394, node: 13.11, peri: 98.34, M: 154.53, n: +(360 / 49.462).toFixed(8) }
out.namaka ??= { epoch: 2454615, a: 25506, e: 0.2179, i: 69.005, node: 23.725, peri: 118.35, M: 185.19, n: +(360 / 18.2783).toFixed(8) }
// Luna de Makemake: Bamberger (2025). Solo se conocen el tamaño, el período y el ángulo con la visual, 83,7°:
// el nodo se elige para cumplirlo y la fase es arbitraria.
if (!out.mk2) {
  const [, x, y, z] = (await vectors('136472;', '500@399', { TLIST: "'2457140.5'" }))[0]
  const d = Math.hypot(x, y, z), D = Math.PI / 180, i = 75
  let best = [9, 0]
  for (let node = 0; node < 360; node += 0.05) {
    const pole = [Math.sin(node * D) * Math.sin(i * D), -Math.cos(node * D) * Math.sin(i * D), Math.cos(i * D)]
    const off = Math.abs(Math.acos((pole[0] * x + pole[1] * y + pole[2] * z) / d) / D - 83.7)
    if (off < best[0]) best = [off, node]
  }
  out.mk2 = { epoch: 2457140.5, a: 22250, e: 0, i, node: +best[1].toFixed(2), peri: 0, M: 0, n: +(360 / 18.023).toFixed(8) }
}
// Dimorphos, antes y después de DART: órbita circular con el radio medio y la fase de Horizons.
const LATER = 'src/astronomy/data/later.json', later = read(LATER)
/** Impacto de DART: 26 de septiembre de 2022, 23:14:24 UTC. */
const IMPACT = 2459849.468333
if (!out.dimorphos || !later.dimorphos) {
  const at = async (date) => {
    const r = await elements(120065803, '500@920065803', date)
    return { ...r, u: mod(r.peri + r.M) }
  }
  const fit = async (from, to, hours) => {
    const a = await at(from), b = await at(to), dt = b.epoch - a.epoch
    // Órbita retrógrada: el argumento de latitud crece igual, así que basta con contar vueltas.
    const turns = Math.round((dt * 24) / hours - mod(b.u - a.u) / 360)
    const n = (turns * 360 + mod(b.u - a.u)) / dt
    console.log('dimorphos', from, 'período', (360 / n) * 24, 'h')
    return { epoch: a.epoch, i: a.i, node: a.node, e: 0, peri: 0, M: +a.u.toFixed(4), n: +n.toFixed(8) }
  }
  out.dimorphos = { ...(await fit('2022-09-20', '2022-09-26', 11.921487)), a: 1.189 }
  later.dimorphos = { from: IMPACT, ...(await fit('2022-10-20', '2026-12-01', 11.3674)), a: 1.152 }
}
fs.writeFileSync(MOONS, JSON.stringify(out, null, 1))

const small = { pluto: '999', ceres: '1;', vesta: '4;', eros: '433;', itokawa: '25143;', bennu: '101955;', eris: '136199;', haumea: '136108;', makemake: '136472;', sedna: '90377;', apophis: '99942;', pallas: '2;', ryugu: '162173;', psyche: '16;', didymos: '65803;' }
const sm = read(SMALL)
// Sedna, respecto al centro de masas del sistema solar: tan lejos, los elementos heliocéntricos falsean el afelio y el período.
for (const [id, cmd] of Object.entries(small)) sm[id] ??= await elements(cmd, id === 'sedna' ? '500@0' : '500@10', '2026-12-01')
fs.writeFileSync(SMALL, JSON.stringify(sm, null, 1))
// Cometas: los planetas y sus propios chorros cambian la órbita en cada vuelta, así que cada paso por el perihelio
// lleva sus elementos. Se pasa de unos a otros a medio camino, en el punto más lejano del Sol.
const COMETS = 'src/astronomy/data/comets.json', comets = read(COMETS)
const osculating = async (cmd, jd) => {
  const r = (await hz({ COMMAND: `'${cmd}'`, CENTER: "'500@10'", EPHEM_TYPE: "'ELEMENTS'", OUT_UNITS: "'AU-D'", TLIST: `'${jd}'` }))[0].map(Number)
  return { epoch: r[0], a: +r[11].toFixed(8), e: +r[2].toFixed(9), i: +r[4].toFixed(6), node: +r[5].toFixed(6), peri: +r[6].toFixed(6), M: +r[9].toFixed(8), n: +r[8].toPrecision(10), tp: r[7] }
}
/** Todos los pasos por el perihelio desde uno conocido, hacia atrás y hacia delante. */
const passages = async (cmd, tp, first, last) => {
  const list = []
  for (const dir of [-1, 1]) {
    let t = tp
    while (t > first && t < last) {
      let el = await osculating(cmd, Math.round(t))
      // El tirón de Júpiter puede adelantar o retrasar el paso muchos días: se repite en la fecha hallada.
      for (let k = 0; k < 4 && Math.abs(el.tp - el.epoch) > 1; k++) el = await osculating(cmd, Math.round(el.tp))
      if (el.tp < first || el.tp > last) break
      if (dir === 1 || el.tp < tp - 100) list.push(el)
      t = el.tp + (dir * 360) / el.n
    }
  }
  list.sort((a, b) => a.epoch - b.epoch)
  return list.map(({ tp: p, ...el }, i) => ({ from: i ? Math.round((list[i - 1].tp + p) / 2) : 0, ...el }))
}
/** Un solo paso, con las fechas en las que conviene renovar los elementos. */
const single = async (cmd, ...at) => { const out = []; for (const [from, jd] of at) { const { tp, ...el } = await osculating(cmd, jd); out.push({ from, ...el }) } return out }
if (!comets.halley) {
  const list = await passages('DES=1P;CAP;', 2446470.96, 2305450, 2540000)
  // Hoy está cerca del afelio, a mitad de camino entre dos pasos: elementos propios entre 2010 y 2040.
  const { tp, ...now } = await osculating('DES=1P;CAP;', 2461375), k = list.findIndex((p) => p.epoch > 2461375)
  list.splice(k, 0, { from: 2455500, ...now })
  list[k + 1].from = 2466200
  comets.halley = list
}
comets.encke ??= await passages('DES=2P;CAP;', 2460240.03, 2433282, 2473460)
comets.churyumov ??= await passages('DES=67P;CAP;', 2457247.59, 2433282, 2473460)
comets.halebopp ??= await single('DES=C/1995 O1;CAP;', [0, 2450540], [2455000, 2461375])
comets.neowise ??= await single('DES=C/2020 F3;CAP;', [0, 2459034], [2461000, 2461375])
comets.oumuamua ??= await single('DES=1I;', [0, 2458006], [2458600, 2459600])
comets.borisov ??= await single('DES=2I;', [0, 2458826], [2459600, 2461375])
// 3I pasó a 0,36 UA de Júpiter el 16 de marzo de 2026.
comets.atlas ??= await single('DES=3I;', [0, 2460978], [2461115, 2461250])
fs.writeFileSync(COMETS, JSON.stringify(comets))
// Apofis cambia de órbita el 13 de abril de 2029: otros elementos después, y vectores respecto a la Tierra durante el paso.
const FLYBY = 'src/astronomy/data/apophis-2029.json', PASS = 2462240.407
later.apophis ??= { from: PASS, ...(await elements('99942;', '500@10', '2029-08-01')) }
fs.writeFileSync(LATER, JSON.stringify(later, null, 1))
if (ALL || !fs.existsSync(FLYBY)) {
  const rows = []
  for (const [a, b, step] of [['2029-03-14', '2029-04-10', '3d'], ['2029-04-11', '2029-04-13 06:00', '3h'], ['2029-04-13 08:00', '2029-04-14 12:00', '20m'], ['2029-04-14 15:00', '2029-04-17', '3h'], ['2029-04-18', '2029-05-15', '3d']])
    rows.push(...(await vectors('99942;', '500@399', { START_TIME: `'${a}'`, STOP_TIME: `'${b}'`, STEP_SIZE: `'${step}'` })))
  fs.writeFileSync(FLYBY, JSON.stringify(rows.map((r) => r.map((v, k) => (k ? +v.toPrecision(8) : +v.toFixed(6))))))
}

const probes = read(PROBES)
for (const [id, cmd, start] of [['voyager1', -31, '1977-09-07'], ['voyager2', -32, '1977-08-22']]) {
  if (probes[id]) continue
  const early = await vectors(cmd, '500@10', { START_TIME: `'${start}'`, STOP_TIME: "'1990-01-01'", STEP_SIZE: "'20d'" })
  const late = await vectors(cmd, '500@10', { START_TIME: "'1990-02-01'", STOP_TIME: "'2030-01-01'", STEP_SIZE: "'730d'" })
  probes[id] = [...early, ...late].map((r) => r.map((v, k) => (k ? +v.toFixed(k > 3 ? 7 : 5) : v)))
}
fs.writeFileSync(PROBES, JSON.stringify(probes))

const TLIST = "'2378500.5 2415020.5 2440422.5 2451545.0 2460310.5 2469000.5'"
const fx = read(FIXTURES)
for (const [id, cmd, c] of [['mercury', 199, '500@10'], ['venus', 299, '500@10'], ['earth', 399, '500@10'], ['mars', 499, '500@10'], ['jupiter', 599, '500@10'], ['saturn', 699, '500@10'], ['uranus', 799, '500@10'], ['neptune', 899, '500@10'], ['moon', 301, '500@399']])
  fx[id] ??= (await vectors(cmd, c, { TLIST })).map((r) => r.slice(0, 4))
const mt = "'2461200.5 2461400.5'"
for (const [id, [cmd, c]] of Object.entries({ ...moons, styx: [905, 9], nix: [902, 9], kerberos: [904, 9], hydra: [903, 9] })) fx[id] ??= (await vectors(cmd, `500@${c}`, { TLIST: mt })).map((r) => r.slice(0, 4))
for (const [id, cmd] of [['eris', '136199;'], ['haumea', '136108;'], ['makemake', '136472;'], ['sedna', '90377;'], ['pallas', '2;'], ['psyche', '16;'], ['ryugu', '162173;'], ['didymos', '65803;']]) fx[id] ??= (await vectors(cmd, '500@10', { TLIST: "'2451545.0 2461400.5'" })).map((r) => r.slice(0, 4))
for (const [id, cmd, at] of [['halley', 'DES=1P;CAP;', '2418800.5 2446480.5 2461375.5 2474030.5'], ['encke', 'DES=2P;CAP;', '2444600.5 2454200.5 2461440.5'], ['churyumov', 'DES=67P;CAP;', '2447800.5 2456900.5 2457300.5 2461375.5'], ['halebopp', 'DES=C/1995 O1;CAP;', '2450000.5 2450540.5 2461375.5'], ['neowise', 'DES=C/2020 F3;CAP;', '2458900.5 2459054.5 2461375.5'], ['oumuamua', 'DES=1I;', '2457900.5 2458046.5 2461375.5'], ['borisov', 'DES=2I;', '2458725.5 2458846.5 2461375.5'], ['atlas', 'DES=3I;', '2460858.5 2460978.5 2461375.5']])
  fx[id] ??= (await vectors(cmd, '500@10', { TLIST: `'${at}'` })).map((r) => r.slice(0, 4))
// Apofis respecto a la Tierra: un mes antes del paso, en el punto más próximo y dos días después. Dimorphos, antes y después de DART.
fx.apophisEarth ??= (await vectors('99942;', '500@399', { TLIST: "'2462215.7 2462240.40625 2462242.6'" })).map((r) => r.slice(0, 4))
fx.dimorphos ??= (await vectors(120065803, '500@920065803', { TLIST: "'2459848.0 2459849.4 2460000.5 2460600.5 2461375.5'" })).map((r) => r.slice(0, 4))
fs.writeFileSync(FIXTURES, JSON.stringify(fx, null, 1))
console.log('ok')
