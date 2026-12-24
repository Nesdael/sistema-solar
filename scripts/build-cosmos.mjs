/**
 * Estrellas y galaxias con distancias. Uso: node scripts/build-cosmos.mjs [carpeta-de-originales]
 *
 * Todo sale del espejo de VizieR en Harvard:
 * - XHIP (V/137D), Anderson y Francis 2012: Hipparcos con distancias, colores y tipos.
 * - GCNS (J/A+A/649/A6), Gaia 2021: estrellas a menos de 30 pc, casi todas invisibles a simple vista.
 * - Grupo Local (J/AJ/144/4), McConnachie 2012.
 * - Galaxias y grupos hasta 3500 km/s (J/ApJ/843/16), Kourkchi y Tully 2017.
 * - Grupos de 2MRS (J/AJ/149/171), Tully 2015: más lejos, distancia según la velocidad media del grupo.
 * - Cuásares de Milliquas 8 (VII/294), Flesch 2023: una muestra.
 * Nombres de estrellas: catálogo de la UAI (IAU-CSN).
 *
 * public/data/stars.bin   cabecera u32 brillantes, u32 cercanas; 8 bytes por estrella
 * public/data/galaxies.bin  cabecera u32 galaxias, u32 cuásares; 8 bytes por galaxia y 6 por cuásar
 * src/data/deepsky.json   estrellas con nombre, Grupo Local y galaxias con nombre
 */
import fs from 'node:fs'
import path from 'node:path'

const V = 'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv'
const SOURCES = {
  'xhip.tsv': [V, '-source=V/137D/XHIP', '-out=HIP,RAJ2000,DEJ2000,Plx,e_Plx,Dist,e_Dist,Vmag,B-V,SpType', 'Vmag=<8.3'],
  'xhipnear.tsv': [V, '-source=V/137D/XHIP', '-out=HIP,RAJ2000,DEJ2000,Plx,e_Plx,Dist,e_Dist,Vmag,B-V,SpType', 'Vmag=>=8.3', 'Plx=>33'],
  'gcns.tsv': [V, '-source=J/A+A/649/A6/table1c', '-out=GaiaEDR3,RA_ICRS,DE_ICRS,Plx,Dist50,Gmag,BPmag,RPmag,WDprob', 'Dist50=<0.03'],
  'lg.tsv': [V, '-source=J/AJ/144/4/catalog', '-out=SubG,n_Name,Name,OName,MType,RAJ2000,DEJ2000,GLON,GLAT,D,VMag,R2,PA,Ell'],
  'near.tsv': [V, '-source=J/ApJ/843/16/table3', '-out=PGC,Name,GLON,GLAT,TT,logK,VLS,Dist,e_Dist,PGC1'],
  'neargroups.tsv': [V, '-source=J/ApJ/843/16/table2', '-out=PGC1,Nm,VLS,Dist,e_Dist,Rg'],
  'far.tsv': [V, '-source=J/AJ/149/171/table5', '-out=PGC,GLON,GLAT,MType,logLKi,<Vcmba>,Nmb,R2t'],
  'qso.tsv': [V, '-source=VII/294/catalog', '-out=RAJ2000,DEJ2000,z,Rmag', 'Type==Q*', 'z=>0.3', 'Rmag=<19'],
  'csn.txt': ['https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt'],
}
const dir = process.argv[2] ?? '.assets-raw/cosmos'
fs.mkdirSync(dir, { recursive: true })
async function raw(name) {
  const f = path.join(dir, name)
  if (!fs.existsSync(f)) {
    const [url, ...q] = SOURCES[name], u = new URL(url)
    for (const p of q) { const i = p.indexOf('='); u.searchParams.set(p.slice(0, i), p.slice(i + 1)) }
    if (q.length) u.searchParams.set('-out.max', 'unlimited')
    const r = await fetch(u)
    if (!r.ok) throw new Error(`${r.status} ${u}`)
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()))
  }
  return fs.readFileSync(f, 'utf8')
}
/** Tabla de VizieR: cabecera, unidades, guiones y filas separadas por tabuladores. */
async function table(name) {
  const rows = (await raw(name)).split(/\r?\n/).filter((l) => l && l[0] !== '#').map((l) => l.split('\t').map((c) => c.trim()))
  const [head, , , ...body] = rows
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])))
}
const N = (s) => (s === '' || s === undefined ? NaN : Number(s))
const D2R = Math.PI / 180
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
/** Azar con semilla: el mismo catálogo da siempre el mismo archivo. */
let seed = 20261224
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
/** Ecuatorial J2000 → galáctica. */
const G = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]]
const eq = (ra, de) => [Math.cos(de * D2R) * Math.cos(ra * D2R), Math.cos(de * D2R) * Math.sin(ra * D2R), Math.sin(de * D2R)]
const toGal = (v) => G.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2])
const gal = (l, b) => eq(l, b)

/* ---------- Estrellas ---------- */
const xhip = [...(await table('xhip.tsv')), ...(await table('xhipnear.tsv'))].map((r) => {
  const plx = N(r.Plx), err = N(r.e_Plx)
  // Con un error de más del 30 % la paralaje no sirve: se usa el valor más cercano compatible con ella.
  const d = plx > 0 && err / plx < 0.3 ? 1000 / plx : 1000 / Math.max(plx + err, 0.4)
  return { hip: +r.HIP, ra: N(r.RAJ2000), de: N(r.DEJ2000), d, sure: plx > 0 && err / plx < 0.3, mag: N(r.Vmag), bv: Number.isFinite(N(r['B-V'])) ? N(r['B-V']) : 0.6, sp: r.SpType }
}).filter((s) => Number.isFinite(s.mag))
const bright = xhip.filter((s) => s.mag < 8.3).sort((a, b) => a.mag - b.mag)
const near = xhip.filter((s) => s.mag >= 8.3)
const cell = (s) => `${Math.round(s.de * 2)}`
const seen = new Map()
for (const s of xhip.filter((s) => s.d < 40)) for (const k of [-1, 0, 1]) { const c = `${Math.round(s.de * 2) + k}`; seen.set(c, [...(seen.get(c) ?? []), s]) }
for (const r of await table('gcns.tsv')) {
  const s = { ra: N(r.RA_ICRS), de: N(r.DE_ICRS), d: N(r.Dist50) * 1000, mag: N(r.Gmag), sure: true, wd: N(r.WDprob) > 0.5 }
  const c = N(r.BPmag) - N(r.RPmag)
  if (!Number.isFinite(s.mag)) continue
  // La misma estrella en los dos catálogos: Hipparcos es de 1991 y las cercanas se mueven.
  const twin = (seen.get(cell(s)) ?? []).some((o) => Math.abs(o.d / s.d - 1) < 0.12 && Math.abs(o.mag - s.mag) < 1.6 && Math.hypot((o.ra - s.ra) * Math.cos(s.de * D2R), o.de - s.de) < 0.07)
  if (twin) continue
  s.bv = Number.isFinite(c) ? clamp(c * 0.82 - 0.02, -0.3, 2.4) : 1.6
  near.push(s)
}
near.sort((a, b) => a.d - b.d)
const all = [...bright, ...near], sb = Buffer.alloc(8 + all.length * 8)
sb.writeUInt32LE(bright.length, 0); sb.writeUInt32LE(near.length, 4)
all.forEach((s, i) => {
  const o = 8 + i * 8
  sb.writeUInt16LE(Math.round((s.ra / 360) * 65535), o)
  sb.writeInt16LE(Math.round((s.de / 90) * 32767), o + 2)
  sb.writeUInt16LE(Math.round(clamp(Math.log10(s.d) / 4, 0, 1) * 65535), o + 4)
  sb.writeUInt8(Math.round(clamp((s.mag + 2) * 11, 0, 255)), o + 6)
  sb.writeUInt8(Math.round(clamp(s.bv, -0.5, 2.5) * 80 + 40), o + 7)
})
fs.writeFileSync('public/data/stars.bin', sb)

/* ---------- Nombres ---------- */
const byHip = new Map(xhip.map((s) => [s.hip, s]))
const names = (await raw('csn.txt')).split(/\r?\n/).filter((l) => l && !/^[#$]/.test(l)).map((l) => ({ name: l.slice(18, 36).trim(), con: l.slice(61, 65).trim(), hip: +(l.match(/\s[VGB]\s+(\d+|_)\s/)?.[1] ?? NaN) }))
const EXTRA = { 'Próxima Centauri|Proxima Centauri': 70890, 'Epsilon Eridani': 16537, 'Tau Ceti': 8102, 'Lalande 21185': 54035, 'Lacaille 9352': 114046, '61 Cygni': 104214, 'Eta Carinae': 0, 'Ross 154': 92403, 'Ross 128': 57548, 'Estrella de Barnard|Barnard’s Star': 87937, 'Estrella de Kapteyn|Kapteyn’s Star': 24186 }
const r3 = (x) => +x.toPrecision(5)
const stars = [], done = new Set()
const push = (s, es, en) => { if (!s || done.has(s.hip)) return; done.add(s.hip); const v = eq(s.ra, s.de); stars.push([es, en, r3(s.ra), r3(s.de), r3(s.d), +s.mag.toFixed(2), s.sp || '', s.sure ? 1 : 0, +s.bv.toFixed(2)]); void v }
for (const [k, hip] of Object.entries(EXTRA)) { const [es, en] = k.split('|'); push(byHip.get(hip), es, en ?? es) }
for (const n of names) { const s = byHip.get(n.hip); if (s && (s.mag < 4.6 || s.d < 15)) push(s, n.name, n.name) }
stars.sort((a, b) => a[5] - b[5])

/* ---------- Grupo Local ---------- */
const lg = (await table('lg.tsv')).filter((r) => N(r.D) > 0 && N(r.D) < 3200).map((r) => ({ name: r.Name.replace(/\s+/g, ' '), alt: r.OName.replace(/\s+/g, ' '), type: r.MType, group: r.SubG, l: N(r.GLON), b: N(r.GLAT), kpc: N(r.D), M: N(r.VMag), r: N(r.R2), pa: N(r.PA), e: N(r.Ell) }))

/* ---------- Galaxias ---------- */
const groups = new Map((await table('neargroups.tsv')).map((r) => [r.PGC1, r]))
const gals = [], known = new Set(), named = []
for (const r of await table('near.tsv')) {
  const g = groups.get(r.PGC1), own = N(r.Dist), e = N(r.e_Dist), many = g && +g.Nm > 3
  let d = own > 0 && e <= 8 && !many ? own : g && N(g.Dist) > 0 ? N(g.Dist) : own > 0 ? own : N(g?.VLS ?? r.VLS) / 75
  known.add(r.PGC)
  if (!(d > 3.2)) continue // Más cerca manda el catálogo del Grupo Local.
  // En un cúmulo, la distancia a cada galaxia no se conoce tan bien: se reparten con el ancho que se ve en el cielo.
  if (many) d += gauss() * Math.min(1.6, N(g.Rg) || 0.3)
  const L = Number.isFinite(N(r.logK)) ? N(r.logK) : 8.5
  if (L < 7.2) continue
  gals.push({ v: gal(N(r.GLON), N(r.GLAT)).map((x) => x * d), L, t: Number.isFinite(N(r.TT)) ? N(r.TT) : 4 })
  named.push({ id: r.PGC, name: r.Name, d, L })
}
const nNear = gals.length
for (const r of await table('far.tsv')) {
  if (known.has(r.PGC)) continue
  const d = N(r['<Vcmba>']) / 75, L = N(r.logLKi)
  if (!(d > 3) || d > 250 || !Number.isFinite(L)) continue
  const dd = d + (+r.Nmb > 2 ? gauss() * Math.min(2.5, N(r.R2t) * 0.5) : 0)
  gals.push({ v: gal(N(r.GLON), N(r.GLAT)).map((x) => x * dd), L, t: clamp(Number.isFinite(N(r.MType)) && N(r.MType) < 20 ? N(r.MType) : 2, -5, 10) })
}
gals.sort((a, b) => b.L - a.L)
/** Distancia comóvil en Mpc: universo plano con los parámetros de Planck 2018. */
const comoving = (z) => { const n = 200; let s = 0; for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * z; s += 1 / Math.sqrt(0.315 * (1 + x) ** 3 + 0.685) } return (299792.458 / 67.4) * (z / n) * s }
const quasars = (await table('qso.tsv')).map((r) => ({ v: toGal(eq(N(r.RAJ2000), N(r.DEJ2000))), z: N(r.z) })).filter((q) => q.z > 0.3 && q.z < 7.7).filter(() => rnd() < 0.42)
const gb = Buffer.alloc(8 + gals.length * 8 + quasars.length * 6)
gb.writeUInt32LE(gals.length, 0); gb.writeUInt32LE(quasars.length, 4)
gals.forEach((g, i) => {
  const o = 8 + i * 8
  g.v.forEach((x, k) => gb.writeInt16LE(Math.round(clamp(x / 256, -1, 1) * 32767), o + k * 2))
  gb.writeUInt8(Math.round(clamp((g.L - 7) / 6, 0, 1) * 255), o + 6)
  gb.writeInt8(Math.round(g.t * 10), o + 7)
})
quasars.forEach((q, i) => { const o = 8 + gals.length * 8 + i * 6, d = comoving(q.z); q.v.forEach((x, k) => gb.writeInt16LE(Math.round(clamp((x * d) / 10000, -1, 1) * 32767), o + k * 2)) })
fs.writeFileSync('public/data/galaxies.bin', gb)
fs.writeFileSync('src/data/deepsky.json', `{"stars":[\n${stars.map((s) => JSON.stringify(s)).join(',\n')}\n],"localGroup":[\n${lg.map((g) => JSON.stringify([g.name, g.alt, g.type, g.group, g.l, g.b, g.kpc, g.M, g.r, g.pa, g.e])).join(',\n')}\n]}\n`)
console.log({ brillantes: bright.length, cercanas: near.length, conNombre: stars.length, local: lg.length, cercanasG: nNear, galaxias: gals.length, cuasares: quasars.length, bytes: [sb.length, gb.length, fs.statSync('src/data/deepsky.json').size] })

/* ---------- Fondo cósmico de microondas ---------- */
// Mapa ILC de nueve años de WMAP (NASA/WMAP Science Team), en HEALPix anidado, a proyección cilíndrica galáctica.
{
  const { default: sharp } = await import('sharp')
  const f = path.join(dir, 'ilc.fits')
  if (!fs.existsSync(f)) fs.writeFileSync(f, Buffer.from(await (await fetch('https://lambda.gsfc.nasa.gov/data/map/dr5/dfp/ilc/wmap_ilc_9yr_v5.fits')).arrayBuffer()))
  const fits = fs.readFileSync(f), NS = 512
  let at = 0
  for (let ends = 0; ends < 2; at += 2880) for (let c = 0; c < 2880; c += 80) if (fits.toString('latin1', at + c, at + c + 8) === 'END     ') { ends++; break }
  const head = fits.toString('latin1', 0, at), row = +head.match(/NAXIS1 *= *(\d+)/g).at(-1).match(/(\d+)$/)[1]
  const spread = (v) => { let r = 0; for (let i = 0; i < 9; i++) r |= ((v >> i) & 1) << (2 * i); return r }
  /** Píxel HEALPix anidado de una dirección (Górski et al. 2005). */
  const pixel = (z, phi) => {
    const za = Math.abs(z), tt = (((phi / (Math.PI / 2)) % 4) + 4) % 4
    let face, ix, iy
    if (za <= 2 / 3) {
      const a = NS * (0.5 + tt), b = NS * z * 0.75, jp = Math.floor(a - b), jm = Math.floor(a + b), fp = Math.floor(jp / NS), fm = Math.floor(jm / NS)
      face = fp === fm ? (fp & 3) + 4 : fp < fm ? fp & 3 : (fm & 3) + 8; ix = jm & (NS - 1); iy = NS - (jp & (NS - 1)) - 1
    } else {
      const n = Math.min(3, Math.floor(tt)), tp = tt - n, tmp = NS * Math.sqrt(3 * (1 - za)), jp = Math.min(NS - 1, Math.floor(tp * tmp)), jm = Math.min(NS - 1, Math.floor((1 - tp) * tmp))
      if (z >= 0) { face = n; ix = NS - jm - 1; iy = NS - jp - 1 } else { face = n + 8; ix = jp; iy = jm }
    }
    return face * NS * NS + spread(ix) + 2 * spread(iy)
  }
  const W = 1024, H = 512, px = Buffer.alloc(W * H)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    // Longitud creciente hacia la derecha, de −180° a 180°. De −0,25 a 0,25 mK.
    const b = Math.PI * (0.5 - (j + 0.5) / H), l = Math.PI * ((2 * (i + 0.5)) / W - 1)
    px[j * W + i] = Math.round(clamp(fits.readFloatBE(at + pixel(Math.sin(b), l) * row) / 0.5 + 0.5, 0, 1) * 255)
  }
  await sharp(px, { raw: { width: W, height: H, channels: 1 } }).blur(1).webp({ quality: 72 }).toFile('public/textures/cmb.webp')
  console.log('cmb', fs.statSync('public/textures/cmb.webp').size, { row })
}
