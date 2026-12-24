/**
 * Recorridos de Apolo 11 y 13. No hay efemérides publicadas de sus naves, así que se reconstruyen: se integra la
 * gravedad de la Tierra, la Luna y el Sol entre los datos de «Apollo by the Numbers» (NASA SP-2000-4029): estado al
 * salir hacia la Luna, hora y altura junto a ella, órbita lunar y estado al reentrar. La integración ajusta la
 * velocidad para que todos esos puntos se cumplan. Unidades: km y segundos, en la eclíptica J2000.
 */
import { rows } from './horizons.mjs'

const AU = 149597870.7, DEG = Math.PI / 180, FT = 0.0003048, NMI = 1.852
const MU = { earth: 398600.4418, moon: 4902.8, sun: 1.32712440018e11 }, RE = 6378.137, RM = 1737.4
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mul = (a, k) => a.map((x) => x * k), unit = (a) => mul(a, 1 / len(a))
const turn = (v, axis, t) => add(add(mul(v, Math.cos(t)), cross(axis, v), Math.sin(t)), axis, dot(axis, v) * (1 - Math.cos(t)))
/** Dirección de un punto de la Tierra (giro medio de la IAU, el mismo que usa ORBITA). */
function ground(lat, lon, jd) {
  const a = (lon + 190.147 + 360.9856235 * (jd - 2451545) + 90) * DEG, b = lat * DEG, e = 23.4392911 * DEG
  const [x, y, z] = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]
  return [x, Math.cos(e) * y + Math.sin(e) * z, -Math.sin(e) * y + Math.cos(e) * z]
}
const POLE = [0, Math.sin(23.4392911 * DEG), Math.cos(23.4392911 * DEG)]

/** Estado a partir de latitud, longitud, altura, velocidad inercial, ángulo de ascenso y rumbo. */
function state(p) {
  const up = ground(p.lat, p.lon, p.jd), east = unit(cross(POLE, up)), north = cross(up, east)
  const h = add(mul(north, Math.cos(p.head * DEG)), east, Math.sin(p.head * DEG))
  return { t: 0, r: mul(up, RE + p.alt), v: mul(add(mul(h, Math.cos(p.fpa * DEG)), up, Math.sin(p.fpa * DEG)), p.speed) }
}

export async function reconstruct(m) {
  // Fechas en UTC: Horizons usa TDB, unos 40 s por delante en aquellos años.
  const T0 = m.launch, DT = 40.2 / 86400, sec = (g) => { const [h, a, s] = g.split(':').map(Number); return h * 3600 + a * 60 + s }
  const bodies = {}
  for (const [id, c] of [['moon', 301], ['sun', 10]]) bodies[id] = await rows(c, 399, T0 - 0.5 + DT, T0 + 12 + DT, '1h')
  const body = (id, t) => {
    const s = bodies[id], h = 3600, x = (t + 43200) / h, i = Math.max(0, Math.min(s.length - 2, Math.floor(x))), u = x - i, p = s[i], q = s[i + 1], u2 = u * u, u3 = u2 * u
    return [1, 2, 3].map((k) => AU * ((2 * u3 - 3 * u2 + 1) * p[k] + (u3 - 2 * u2 + u) * p[k + 3] / 24 + (3 * u2 - 2 * u3) * q[k] + (u3 - u2) * q[k + 3] / 24))
  }
  const moonV = (t) => mul(add(body('moon', t + 30), body('moon', t - 30), -1), 1 / 60)
  const acc = (r, t) => {
    let a = mul(r, -MU.earth / len(r) ** 3)
    for (const id of ['moon', 'sun']) { const b = body(id, t), d = add(b, r, -1); a = add(add(a, d, MU[id] / len(d) ** 3), b, -MU[id] / len(b) ** 3) }
    return a
  }
  /** Runge-Kutta con el paso según lo cerca que está cada cuerpo. */
  const fly = (s, to, log) => {
    let { t, r, v } = s
    const sign = Math.sign(to - t)
    while (Math.abs(to - t) > 1e-6) {
      const dm = len(add(r, body('moon', t), -1)), h = sign * Math.min(Math.abs(to - t), 900, 0.03 * Math.sqrt(len(r) ** 3 / MU.earth), 0.03 * Math.sqrt(dm ** 3 / MU.moon))
      const a1 = acc(r, t), v2 = add(v, a1, h / 2), a2 = acc(add(r, v, h / 2), t + h / 2), v3 = add(v, a2, h / 2), a3 = acc(add(r, v2, h / 2), t + h / 2), v4 = add(v, a3, h), a4 = acc(add(r, v3, h), t + h)
      r = r.map((x, i) => x + (h / 6) * (v[i] + 2 * v2[i] + 2 * v3[i] + v4[i]))
      v = v.map((x, i) => x + (h / 6) * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i]))
      t += h
      log?.push([t, ...r, ...v])
    }
    return { t, r, v }
  }
  /** Ajusta la velocidad de salida hasta cumplir tres condiciones a la llegada. */
  const shoot = (s, to, miss, limit) => {
    let v = [...s.v], e = miss(fly({ ...s, v }, to))
    for (let k = 0; k < 60 && Math.max(...e.map(Math.abs)) > 0.05; k++) {
      const J = [0, 1, 2].map((i) => { const w = [...v], d = 1e-6; w[i] += d; return mul(add(miss(fly({ ...s, v: w }, to)), e, -1), 1 / d) })
      const det = (a, b, c) => dot(a, cross(b, c)), D = det(...J), n = mul(e, -1)
      let step = [det(n, J[1], J[2]) / D, det(J[0], n, J[2]) / D, det(J[0], J[1], n) / D]
      if (len(step) > limit) step = mul(step, limit / len(step))
      for (let g = 1; ; g /= 2) {
        const w = add(v, step, g), f = miss(fly({ ...s, v: w }, to))
        if (len(f) < len(e) || g < 1e-3) { v = w; e = f; break }
      }
    }
    if (Math.max(...e.map(Math.abs)) > 5) throw new Error(`${m.name}: no converge, ${e.map((x) => x.toFixed(1))}`)
    return { ...s, v }
  }
  const jd = (t) => T0 + t / 86400
  /** Punto por delante de la Luna, por donde pasaban las Apolo, y luego la altura exacta sobre ella. */
  const toMoon = (s, t, alt) => {
    const c = body('moon', t), f = unit(moonV(t))
    let best = null
    for (const off of [4000, 6000, 9000, 12000, 16000]) {
      try {
        const a = shoot(s, t, (e) => add(add(e.r, c, -1), f, -off), 0.05)
        const pole = unit(cross(c, moonV(t)))
        const got = shoot(a, t, (e) => { const d = add(e.r, c, -1), w = add(e.v, moonV(t), -1); return [len(d) - RM - alt, dot(unit(d), w) * 1000, dot(d, pole)] }, 0.02)
        // Hay varias soluciones: vale la que menos se aparta de la velocidad publicada.
        if (!best || len(add(got.v, s.v, -1)) < len(add(best.v, s.v, -1))) best = got
      } catch { /* Desde ese punto no converge. */ }
    }
    if (!best) throw new Error(`${m.name}: sin paso por la Luna`)
    return best
  }

  const tli = { ...state({ ...m.tli, jd: jd(sec(m.tli.get)) }), t: sec(m.tli.get) }, near = sec(m.near.get)
  const out = toMoon(tli, near, m.near.alt)
  console.log(m.name, 'corrección al salir', (len(add(out.v, tli.v, -1)) * 1000).toFixed(1), 'm/s')

  // Órbita de espera: circular, en el plano de salida, hacia atrás desde el encendido.
  const path = [], n = unit(cross(tli.r, out.v)), wait = RE + 185.2, ws = Math.sqrt(MU.earth / wait ** 3), burn = sec(m.burn), start = sec(m.orbit), a0 = turn(unit(tli.r), n, -m.arc)
  for (let t = start; t < burn; t += 150) { const u = turn(a0, n, ws * (t - burn)); path.push([t, ...mul(u, wait), ...mul(cross(n, u), ws * wait)]) }
  path.push([burn, ...mul(a0, wait), ...mul(cross(n, a0), ws * wait)], [tli.t, ...out.r, ...out.v])
  const arrive = fly(out, near, path), entry = { ...state({ ...m.entry, jd: jd(sec(m.entry.get)) }), t: sec(m.entry.get) }
  let back
  if (m.leave) {
    const t1 = sec(m.leave.get)
    back = toMoon(entry, t1, m.leave.alt)
    const go = fly(back, t1), rel = (s) => ({ r: add(s.r, body('moon', s.t), -1), v: add(s.v, moonV(s.t), -1) }), a = rel(arrive), b = rel(go)
    // Vueltas a la Luna entre la llegada y la salida: el plano pasa poco a poco de uno a otro.
    const na = unit(cross(a.r, a.v)), nb = unit(cross(b.r, b.v)), T = t1 - near
    const flat = (nn) => { const u = unit(add(unit(a.r), nn, -dot(unit(a.r), nn))); return [u, cross(nn, u)] }
    const [ux, uy] = flat(nb), end = Math.atan2(dot(b.r, uy), dot(b.r, ux)), turns = Math.round(T / m.period - end / (2 * Math.PI)), total = turns * 2 * Math.PI + end
    console.log('  ', 'vueltas', (total / 2 / Math.PI).toFixed(2), 'período', (T / 60 / (total / 2 / Math.PI)).toFixed(1), 'min; ángulo entre planos', (Math.acos(dot(na, nb)) / DEG).toFixed(1))
    /** Ángulo recorrido: uniforme, salvo un ajuste para pasar sobre el lugar del alunizaje a su hora. */
    let bend = 0
    const over = sec(m.over.get)
    const angle = (t) => (total * (t - near)) / T + bend * (t < over ? (t - near) / (over - near) : (t1 - t) / (t1 - over))
    const at = (t) => {
      const x = (t - near) / T, nn = unit(add(mul(na, 1 - x), nb, x)), [x1, y1] = flat(nn), g = angle(t), first = Math.max(0, 1 - (t - near) / m.oval)
      const r = RM + m.low + (first > 0 ? (m.high - m.low) * 0.5 * (1 - Math.cos(g)) * Math.min(1, first * 6) : 0)
      const e = Math.min(1, (t - near) / 900), z = Math.min(1, (t1 - t) / 900), R = r + (len(a.r) - r) * (1 - e) + (len(b.r) - r) * (1 - z)
      return add(mul(x1, R * Math.cos(g)), y1, R * Math.sin(g))
    }
    const c = body('moon', over), xm = mul(unit(c), -1), ym = cross(unit(cross(c, moonV(over))), xm), p = at(over), lon = Math.atan2(dot(p, ym), dot(p, xm)) / DEG
    // La órbita es retrógrada: avanzar resta longitud.
    bend = -((((m.over.lon - lon) % 360) + 540) % 360 - 180) * DEG
    console.log('  ', 'longitud al alunizar', lon.toFixed(1), 'ajuste', (bend / DEG).toFixed(1))
    for (let t = near + 240; t < t1; t += 240) { const c = body('moon', t), v = mul(add(at(t + 1), at(t - 1), -1), 0.5); path.push([t, ...add(at(t), c), ...add(v, moonV(t))]) }
    console.log('  ', 'impulso de vuelta', (Math.abs(len(b.v) - Math.sqrt(MU.moon / len(b.r))) * 1000).toFixed(0), 'm/s')
  } else {
    const t1 = sec(m.pc2), go = fly(arrive, t1, path)
    // Desde la reentrada hacia atrás, hasta el punto del encendido que los devolvió antes a casa.
    const c = go.r
    let g = { ...entry }
    for (const off of [30000, 10000, 0]) g = shoot(g, t1, (e) => add(add(e.r, c, -1), unit(moonV(t1)), -off), 0.05)
    back = g
    console.log('  ', 'impulso tras la Luna', (len(add(fly(back, t1).v, go.v, -1)) * 1000).toFixed(0), 'm/s')
  }
  console.log('  ', 'corrección al volver', (len(add(back.v, entry.v, -1)) * 1000).toFixed(1), 'm/s')
  const home = []
  fly(back, m.leave ? sec(m.leave.get) : sec(m.pc2), home)
  path.push(...home.reverse(), [entry.t, ...back.r, ...back.v])
  // Descenso hasta el mar.
  const t2 = sec(m.splash.get), fall = (t) => {
    const x = Math.min(1, (t - entry.t) / (t2 - entry.t)), e = 1 - (1 - x) ** 2.2, a = ground(m.entry.lat, m.entry.lon, jd(t)), b = ground(m.splash.lat, m.splash.lon, jd(t))
    return mul(unit(add(mul(a, 1 - e), b, e)), RE + m.entry.alt * (1 - x) ** 1.6)
  }
  for (let t = entry.t + 60; t < t2; t += 60) path.push([t, ...fall(t), ...mul(add(fall(t + 1), fall(t - 1), -1), 0.5)])
  path.push([t2, ...fall(t2), ...mul(add(fall(t2), fall(t2 - 2), -1), 0.5)])
  const k = 86400 / AU, moon = (t) => [...body('moon', t), ...moonV(t)]
  const line = (s) => [jd(s[0]), ...s.slice(1, 4).map((x) => x / AU), ...s.slice(4).map((x) => x * k)]
  const clean = path.filter((s, i) => !i || s[0] - path[i - 1][0] > 1)
  return { earth: clean.map(line), moon: clean.map((s) => { const c = moon(s[0]); return line([s[0], ...s.slice(1).map((x, i) => x - c[i])]) }) }
}

export const APOLLO = {
  apollo11: {
    name: 'Apolo 11', launch: Date.parse('1969-07-16T13:32:00Z') / 86400000 + 2440587.5, orbit: '0:11:49.33', burn: '2:44:16.2', arc: 0.482,
    tli: { get: '2:50:13.03', lat: 9.983, lon: -164.8373, alt: 180.581 * NMI, speed: 35545.6 * FT, fpa: 7.367, head: 60.073 },
    near: { get: '75:55:47.9', alt: 111 }, over: { get: '102:45:39.9', lon: 23.473 }, low: 111, high: 314, oval: 15600, period: 7110,
    leave: { get: '135:23:42.28', alt: 111 },
    entry: { get: '195:03:05.7', lat: -3.19, lon: 171.96, alt: 121.92, speed: 36194.4 * FT, fpa: -6.48, head: 50.18 },
    splash: { get: '195:18:35', lat: 13.3, lon: -169.15 },
  },
  apollo13: {
    name: 'Apolo 13', launch: Date.parse('1970-04-11T19:13:00Z') / 86400000 + 2440587.5, orbit: '0:12:39.83', burn: '2:35:46.3', arc: 0.484,
    // La tabla da −3,86° de latitud, que no cuadra con el rumbo, la inclinación ni el nodo de la misma tabla: con ellos sale −8,86°.
    tli: { get: '2:41:47.15', lat: -8.805, lon: 167.2074, alt: 182.445 * NMI, speed: 35538.4 * FT, fpa: 7.635, head: 59.318 },
    near: { get: '77:08:34.6', alt: 254.3 }, pc2: '79:27:38.95',
    entry: { get: '142:40:45.7', lat: -28.23, lon: 173.44, alt: 121.92, speed: 36210.6 * FT, fpa: -6.269, head: 77.21 },
    splash: { get: '142:54:41', lat: -21.63, lon: -165.37 },
  },
}
