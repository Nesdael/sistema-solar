/** Dibujos que se manejan en las lecciones de la Academia: un lienzo y un mando. */
import { lookback } from '@/astronomy/cosmos'
import { rsKm } from '@/astronomy/blackHole'
import { LIGHT_KM_S } from '@/astronomy/constants'
import { blackbody } from '@/astronomy/starPhysics'
import { getBody, thumbOf } from '@/data'
import type { Art } from '@/data/courses'
import type { L } from '@/data/types'
import type { Lang } from '@/store/useApp'
import { anyTime, km, num, years } from './format'

type C = CanvasRenderingContext2D
export interface ArtSpec { label: L; min: number; max: number; step: number; start: number; say: (v: number, lang: Lang) => string; draw: (c: C, w: number, h: number, v: number, t: number, i: 0 | 1) => void }

const TAU = Math.PI * 2, SKY = '#050a16'
const images = new Map<string, HTMLImageElement>()
/** Miniatura real de un cuerpo; mientras llega, un círculo de su color. */
function body(c: C, id: string, x: number, y: number, r: number): void {
  let im = images.get(id)
  const src = thumbOf(id)
  if (!im && src) { im = new Image(); im.src = src; images.set(id, im) }
  if (im?.complete && im.naturalWidth) { const k = id === 'saturn' ? 2.2 : 1; c.drawImage(im, x - r * k, y - r * k, r * 2 * k, r * 2 * k) } else { c.fillStyle = getBody(id).color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill() }
}
function text(c: C, s: string, x: number, y: number, color = '#cbd5e1', size = 12, align: CanvasTextAlign = 'center'): void { c.font = `${size}px Inter, sans-serif`; c.textAlign = align; c.fillStyle = color; c.fillText(s, x, y) }
function sun(c: C, x: number, y: number, r: number): void {
  const g = c.createRadialGradient(x, y, r * 0.4, x, y, r * 2.6)
  g.addColorStop(0, '#fff3cf'); g.addColorStop(0.3, '#ffcf6a'); g.addColorStop(0.38, 'rgba(255,170,60,.35)'); g.addColorStop(1, 'rgba(255,150,40,0)')
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, TAU); c.fill()
}
/** Bola con la mitad iluminada; `lit`: hacia dónde está la luz. */
function ball(c: C, x: number, y: number, r: number, day: string, night: string, lit: number): void {
  c.fillStyle = night; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill()
  c.fillStyle = day; c.beginPath(); c.arc(x, y, r, lit - Math.PI / 2, lit + Math.PI / 2); c.fill()
}
const PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const
const PHASES: L[] = [['Luna nueva', 'New Moon'], ['Creciente', 'Waxing crescent'], ['Cuarto creciente', 'First quarter'], ['Gibosa creciente', 'Waxing gibbous'], ['Luna llena', 'Full Moon'], ['Gibosa menguante', 'Waning gibbous'], ['Cuarto menguante', 'Last quarter'], ['Menguante', 'Waning crescent']]
const SEASONS: L[] = [['Junio: verano en el norte', 'June: summer in the north'], ['Septiembre: el día y la noche duran igual', 'September: day and night are equal'], ['Diciembre: verano en el sur', 'December: summer in the south'], ['Marzo: el día y la noche duran igual', 'March: day and night are equal']]
const PLACES: { name: L; km: number }[] = [
  { name: ['La Luna', 'The Moon'], km: 384400 }, { name: ['El Sol', 'The Sun'], km: 1.496e8 }, { name: ['Júpiter', 'Jupiter'], km: 6.29e8 }, { name: ['Neptuno', 'Neptune'], km: 4.35e9 }, { name: ['Próxima Centauri', 'Proxima Centauri'], km: 4.0175e13 },
  { name: ['Betelgeuse', 'Betelgeuse'], km: 6.6e15 }, { name: ['Centro de la galaxia', 'Centre of the galaxy'], km: 2.53e17 }, { name: ['Andrómeda', 'Andromeda'], km: 2.4e19 },
]
const HOLES: [number, L][] = [[3.003e-6, ['la Tierra', 'the Earth']], [1, ['el Sol', 'the Sun']], [21, ['Cygnus X-1', 'Cygnus X-1']], [4.3e6, ['Sagitario A*', 'Sagittarius A*']], [6.5e9, ['M87*', 'M87*']]]
/** Velocidad de una órbita circular desde la montaña del dibujo, en km/s, a ras de suelo. */
const V1 = 7.9
const STARS: L[] = [['Enana roja', 'Red dwarf'], ['Naranja', 'Orange'], ['Amarilla, como el Sol', 'Yellow, like the Sun'], ['Blanca, como Sirio', 'White, like Sirius'], ['Azul, como Rigel', 'Blue, like Rigel'], ['Azul muy caliente', 'Very hot blue']]
const starName = (T: number): L => STARS[T < 3900 ? 0 : T < 5200 ? 1 : T < 6600 ? 2 : T < 10500 ? 3 : T < 20000 ? 4 : 5]!
/** Color de una longitud de onda, en nanómetros. */
function wave(nm: number): [number, number, number] {
  const f = (a: number, b: number): number => Math.max(0, Math.min(1, (nm - a) / (b - a)))
  const fade = nm < 420 ? 0.3 + 0.7 * f(380, 420) : nm > 680 ? 0.25 + 0.75 * f(760, 680) : 1
  const r = nm < 440 ? 0.65 * f(440, 385) : nm < 490 ? 0 : f(495, 580), g = nm < 440 ? 0 : nm < 490 ? f(440, 490) : nm < 580 ? 1 : f(645, 580), b = nm < 490 ? 1 : f(515, 490)
  return [r * fade * 255, g * fade * 255, b * fade * 255]
}

export const ART: Record<Art, ArtSpec> = {
  planets: {
    label: ['Planeta', 'Planet'], min: 0, max: 7, step: 1, start: 2, say: (v, lang) => getBody(PLANETS[v]!).name[lang === 'es' ? 0 : 1],
    draw(c, w, h, v, _t, i) {
      sun(c, 0, h / 2, h * 0.3)
      const x = (k: number): number => w * 0.17 + ((w * 0.79) / 7) * k
      PLANETS.forEach((id, k) => {
        const on = k === v, r = Math.min(w / 24, 8 + Math.cbrt(getBody(id).radiusKm / 6371) * 7) * (on ? 1.45 : 1)
        c.globalAlpha = on ? 1 : 0.65; body(c, id, x(k), h * 0.44, r); c.globalAlpha = 1
        if (on) { const b = getBody(id), tx = Math.max(100, Math.min(w - 100, x(k))); text(c, b.name[i]!, tx, h * 0.44 + r + 26, '#a5f0fc', 15); text(c, `${km(b.radiusKm * 2, i ? 'en' : 'es')} · ${num(b.distAu!, i ? 'en' : 'es')} ${i ? 'AU' : 'UA'}`, tx, h * 0.44 + r + 45) }
      })
    },
  },
  phases: {
    label: ['Posición de la Luna', 'Position of the Moon'], min: 0, max: 360, step: 1, start: 50, say: (v, lang) => PHASES[Math.round(v / 45) % 8]![lang === 'es' ? 0 : 1],
    draw(c, w, h, v, _t, i) {
      const cx = w * 0.36, cy = h / 2, R = Math.min(w * 0.2, h * 0.34), a = Math.PI + (v * Math.PI) / 180
      sun(c, 0, cy, h * 0.13)
      for (let k = -2; k <= 2; k++) { c.strokeStyle = 'rgba(255,217,138,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(h * 0.3, cy + k * h * 0.16); c.lineTo(w * 0.62, cy + k * h * 0.16); c.stroke() }
      c.strokeStyle = 'rgba(148,163,184,.3)'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke()
      // El Sol está a la izquierda: con 0° la Luna queda entre él y la Tierra, y avanza en sentido contrario a las agujas del reloj.
      const mx = cx + Math.cos(a) * R, my = cy - Math.sin(a) * R
      ball(c, cx, cy, h * 0.075, '#5aa3ea', '#132a4a', Math.PI); ball(c, mx, my, h * 0.042, '#e8e6e0', '#333844', Math.PI)
      text(c, i ? 'Earth' : 'Tierra', cx, cy + h * 0.075 + 16)
      // Lo que se ve desde el hemisferio norte.
      const vx = w * 0.8, vr = Math.min(w * 0.14, h * 0.27), ph = (v * Math.PI) / 180, q = Math.cos(ph)
      c.save(); c.beginPath(); c.arc(vx, cy, vr, 0, TAU); c.clip(); body(c, 'moon', vx, cy, vr * 1.05)
      c.fillStyle = 'rgba(4,8,18,.93)'; c.beginPath()
      const right = v <= 180
      c.arc(vx, cy, vr + 1, -Math.PI / 2, Math.PI / 2, right); c.ellipse(vx, cy, Math.abs(q) * (vr + 1), vr + 1, 0, Math.PI / 2, -Math.PI / 2, right ? q > 0 : q < 0); c.fill(); c.restore()
      c.strokeStyle = 'rgba(148,163,184,.4)'; c.beginPath(); c.arc(vx, cy, vr, 0, TAU); c.stroke()
      text(c, i ? 'Seen from Earth' : 'Desde la Tierra', vx, cy + vr + 20)
    },
  },
  seasons: {
    label: ['Lugar de la órbita', 'Place in the orbit'], min: 0, max: 360, step: 1, start: 20, say: (v, lang) => SEASONS[Math.round(v / 90) % 4]![lang === 'es' ? 0 : 1],
    draw(c, w, h, v, _t, i) {
      const cx = w * 0.34, cy = h * 0.5, A = Math.min(w * 0.27, h * 0.75), B = A * 0.36, a = (v * Math.PI) / 180, tilt = 0.409
      c.strokeStyle = 'rgba(148,163,184,.3)'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, cy, A, B, 0, 0, TAU); c.stroke()
      // En junio (0) la Tierra está a la izquierda, con el eje inclinado hacia el Sol, que queda a su derecha.
      const x = cx - Math.cos(a) * A, y = cy + Math.sin(a) * B, front = Math.sin(a) >= 0, r = h * 0.08, axis = (px: number, py: number, R: number): void => { c.strokeStyle = '#a5f0fc'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + Math.sin(tilt) * R * 1.55, py - Math.cos(tilt) * R * 1.55); c.lineTo(px - Math.sin(tilt) * R * 1.55, py + Math.cos(tilt) * R * 1.55); c.stroke() }
      const earth = (): void => { axis(x, y, r); ball(c, x, y, r, '#5aa3ea', '#122746', Math.atan2(cy - y, cx - x)) }
      if (!front) earth()
      sun(c, cx, cy, h * 0.1)
      if (front) earth()
      // La Tierra de cerca, con el Sol a la izquierda: `d` es la latitud a la que da de lleno.
      const d = tilt * Math.cos(a), ex = w * 0.8, R = Math.min(w * 0.15, h * 0.28)
      c.save(); c.translate(ex, cy)
      c.fillStyle = '#122746'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.fillStyle = '#5aa3ea'; c.beginPath(); c.arc(0, 0, R, Math.PI / 2, -Math.PI / 2); c.fill()
      // Visto así, el eje se inclina hacia la luz en junio y hacia la sombra en diciembre.
      c.rotate(-d); c.strokeStyle = 'rgba(248,250,252,.55)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, R, R * 0.12, 0, 0, Math.PI); c.stroke()
      c.strokeStyle = '#a5f0fc'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -R * 1.3); c.lineTo(0, -R); c.moveTo(0, R); c.lineTo(0, R * 1.3); c.stroke(); text(c, 'N', 0, -R * 1.3 - 5, '#a5f0fc'); text(c, 'S', 0, R * 1.3 + 13, '#a5f0fc'); c.restore()
      for (let k = -2; k <= 2; k++) { const yy = cy + k * R * 0.42; c.strokeStyle = 'rgba(255,217,138,.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ex - R * 1.75, yy); c.lineTo(ex - Math.sqrt(R * R - (yy - cy) ** 2) - 4, yy); c.stroke() }
      const deg = Math.round((d * 180) / Math.PI)
      text(c, deg === 0 ? (i ? 'Sun overhead at the equator' : 'Sol en lo alto del ecuador') : `${i ? 'Sun overhead at' : 'Sol en lo alto a'} ${Math.abs(deg)}° ${deg > 0 ? 'N' : 'S'}`, ex, h - 8)
    },
  },
  cannon: {
    label: ['Velocidad de la bala', 'Speed of the ball'], min: 2, max: 13, step: 0.1, start: 5, say: (v, lang) => `${num(v, lang)} km/s · ${v < 7.6 ? (lang === 'es' ? 'cae' : 'it falls') : v < 11.1 ? (lang === 'es' ? 'en órbita' : 'in orbit') : lang === 'es' ? 'se escapa' : 'it escapes'}`,
    draw(c, w, h, v, t) {
      // Unidades: el radio de la Tierra. La montaña mide un 15 % para que se vea; la velocidad se ajusta a su altura.
      const top = 1.15, k = (v / V1) ** 2, R = Math.min(h * 0.32, w * 0.2), cx = w * 0.5, cy = h * (v > 8.4 ? 0.36 : 0.53)
      const s = v > 8.4 ? Math.min(R, (h * 0.6) / (v < 11.1 ? Math.max(1.4, (k * top) / (2 - k)) : 5)) : R
      ball(c, cx, cy, s, '#3d7fc4', '#16355c', -0.9)
      c.fillStyle = '#8b9cb3'; c.beginPath(); c.moveTo(cx - s * 0.09, cy - s * 0.985); c.lineTo(cx, cy - s * top); c.lineTo(cx + s * 0.09, cy - s * 0.985); c.fill()
      const path: [number, number][] = [], mu = 1, v0 = Math.sqrt(mu / top) * (v / V1)
      let x = 0, y = top, vx = v0, vy = 0, hit = false
      for (let n = 0; n < 5200; n++) {
        const r = Math.hypot(x, y)
        if (r < 1) { hit = true; break }
        if (r > 9 || (n > 60 && x < 0 && x + vx * 0.012 >= 0 && y > 0)) break
        const dt = 0.012 * Math.min(4, r ** 1.2), ax = (-mu * x) / r ** 3, ay = (-mu * y) / r ** 3
        vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt
        path.push([cx + x * s, cy - y * s])
      }
      c.strokeStyle = hit ? '#fca5a5' : v < 11.1 ? '#6ee7b7' : '#ffd08a'; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); path.forEach(([px, py], n) => (n ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke(); c.setLineDash([])
      const p = path[Math.min(path.length - 1, Math.floor(((t * 0.28) % 1) * path.length))]
      if (p) { c.fillStyle = '#fff'; c.beginPath(); c.arc(p[0], p[1], 4.5, 0, TAU); c.fill() }
    },
  },
  colour: {
    label: ['Temperatura', 'Temperature'], min: 2600, max: 30000, step: 100, start: 5800, say: (v, lang) => `${num(Math.round((v - 273) / 100) * 100, lang)} °C`,
    draw(c, w, h, T, t, i) {
      const [r, g, b] = blackbody(T), x = w / 2, y = h * 0.44, R = Math.min(h * 0.27, w * 0.2), m = Math.max(r, g, b), f = (z: number, k = 1): string => `rgba(${Math.round((r / m) ** z * 255)},${Math.round((g / m) ** z * 255)},${Math.round((b / m) ** z * 255)},${k})`
      const halo = c.createRadialGradient(x, y, R * 0.7, x, y, R * 2.4)
      halo.addColorStop(0, f(3.4, 0.75)); halo.addColorStop(1, f(3.4, 0)); c.fillStyle = halo; c.fillRect(0, 0, w, h)
      const g2 = c.createRadialGradient(x, y, 0, x, y, R)
      g2.addColorStop(0, f(1.3)); g2.addColorStop(0.7, f(2.8)); g2.addColorStop(1, f(4)); c.fillStyle = g2; c.beginPath(); c.arc(x, y, R * (1 + 0.006 * Math.sin(t * 2)), 0, TAU); c.fill()
      text(c, starName(T)[i]!, x, h - 14, '#f8fafc', 14)
    },
  },
  echo: {
    label: ['Destino', 'Destination'], min: 0, max: PLACES.length - 1, step: 1, start: 1, say: (v, lang) => `${PLACES[v]!.name[lang === 'es' ? 0 : 1]} · ${anyTime(PLACES[v]!.km / LIGHT_KM_S / 31557600, lang)}`,
    draw(c, w, h, v, t, i) {
      const p = PLACES[v]!, y = h * 0.42, x0 = w * 0.14, x1 = w * 0.86, f = (t * 0.22) % 1.15, s = p.km / LIGHT_KM_S / 31557600, lang: Lang = i ? 'en' : 'es', px = x0 + (x1 - x0) * Math.min(1, f)
      c.strokeStyle = 'rgba(148,163,184,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke()
      body(c, 'earth', x0, y, h * 0.09)
      const im = ['moon', 'sun', 'jupiter', 'neptune'][v]
      if (im) body(c, im, x1, y, h * 0.09); else if (v < 6) { c.fillStyle = v === 4 ? '#ff9d6b' : '#ffb27a'; c.shadowColor = c.fillStyle; c.shadowBlur = 24; c.beginPath(); c.arc(x1, y, h * 0.055, 0, TAU); c.fill(); c.shadowBlur = 0 } else { const g = c.createRadialGradient(0, 0, 0, 0, 0, h * 0.16); g.addColorStop(0, '#fff0d0'); g.addColorStop(0.25, '#ffd9a0'); g.addColorStop(0.6, 'rgba(120,150,230,.45)'); g.addColorStop(1, 'rgba(120,150,230,0)'); c.save(); c.translate(x1, y); c.rotate(-0.4); c.scale(1, 0.4); c.fillStyle = g; c.beginPath(); c.arc(0, 0, h * 0.16, 0, TAU); c.fill(); c.restore() }
      // La luz viene hacia nosotros.
      const at = x1 - (px - x0), tail = c.createLinearGradient(at, 0, Math.min(x1, at + w * 0.16), 0); tail.addColorStop(0, '#fff3cf'); tail.addColorStop(1, 'rgba(255,217,138,0)')
      c.strokeStyle = tail; c.lineWidth = 3; c.beginPath(); c.moveTo(at, y); c.lineTo(Math.min(x1, at + w * 0.16), y); c.stroke(); c.fillStyle = '#fff'; c.shadowColor = '#ffd98a'; c.shadowBlur = 14; c.beginPath(); c.arc(at, y, 4.5, 0, TAU); c.fill(); c.shadowBlur = 0
      text(c, p.name[i]!, Math.min(w - 60, x1), y + h * 0.09 + 26); text(c, i ? 'Us' : 'Nosotros', x0, y + h * 0.09 + 26)
      text(c, `${i ? 'You see it as it was' : 'Lo ves como era hace'} ${anyTime(s, lang)}${i ? ' ago' : ''}`, w / 2, h - 16, '#ffd08a', 14)
    },
  },
  horizon: {
    label: ['Masa', 'Mass'], min: -6, max: 10, step: 0.1, start: 0, say: (v, lang) => { const m = 10 ** v, near = HOLES.find(([x]) => Math.abs(Math.log10(x) - v) < 0.12); return near ? `${lang === 'es' ? 'como' : 'like'} ${near[1][lang === 'es' ? 0 : 1]}` : m >= 1e6 ? `${num(+(m / 1e6).toPrecision(2), lang)} ${lang === 'es' ? 'millones de soles' : 'million suns'}` : m >= 0.01 ? `${num(+m.toPrecision(2), lang)} ${lang === 'es' ? 'soles' : 'suns'}` : `${num(+(m * 332946).toPrecision(2), lang)} ${lang === 'es' ? 'Tierras' : 'Earths'}` },
    draw(c, w, h, v, t, i) {
      const wide = rsKm(10 ** v) * 2, lang: Lang = i ? 'en' : 'es', x = w * 0.36, y = h * 0.47, R = h * (0.14 + ((v + 6) / 16) * 0.15)
      const g = c.createRadialGradient(x, y, R * 0.95, x, y, R * 2.1); g.addColorStop(0, '#ffe2b0'); g.addColorStop(0.12, '#ff9d4a'); g.addColorStop(0.5, 'rgba(200,80,20,.28)'); g.addColorStop(1, 'rgba(120,40,10,0)')
      c.save(); c.translate(x, y); c.rotate(t * 0.12); c.scale(1, 0.94); c.translate(-x, -y); c.fillStyle = g; c.beginPath(); c.arc(x, y, R * 2.1, 0, TAU); c.fill(); c.restore()
      c.fillStyle = '#000'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill()
      const REF: [number, L][] = [[0.00001, ['una uña', 'a fingernail']], [0.0017, ['una persona', 'a person']], [0.11, ['un campo de fútbol', 'a football pitch']], [8.8, ['el monte Everest', 'Mount Everest']], [120, ['una provincia', 'a small country']], [12742, ['la Tierra', 'the Earth']], [1.39e6, ['el Sol', 'the Sun']], [3e8, ['la órbita de la Tierra', 'the Earth’s orbit']], [9e9, ['la órbita de Neptuno', 'Neptune’s orbit']]]
      const ref = REF.reduce((a, b) => (Math.abs(Math.log(b[0] / wide)) < Math.abs(Math.log(a[0] / wide)) ? b : a)), n = wide / ref[0]
      const tx = w * 0.75
      text(c, i ? 'Width of the horizon' : 'Ancho del horizonte', tx, y - 24); text(c, wide < 0.001 ? `${num(+(wide * 1e5).toPrecision(2), lang)} cm` : km(+wide.toPrecision(2), lang), tx, y + 4, '#ffd08a', 20)
      text(c, `${num(+n.toPrecision(2), lang)} × ${ref[1][i]!}`, tx, y + 28)
    },
  },
  transit: {
    label: ['Tamaño del planeta', 'Size of the planet'], min: 0.5, max: 15, step: 0.1, start: 11.2, say: (v, lang) => `${num(v, lang)} ${lang === 'es' ? 'Tierras de ancho' : 'Earths wide'}`,
    draw(c, w, h, v, t, i) {
      const R = Math.min(h * 0.24, w * 0.17), x = w / 2, y = h * 0.29, r = (v * 6371) / 695700, f = (t * 0.16) % 1, px = (f * 2 - 1) * 1.7, lang: Lang = i ? 'en' : 'es', deep = r * r
      sun(c, x, y, R * 0.98); c.fillStyle = '#ffe3a3'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill()
      c.fillStyle = '#1b2133'; c.beginPath(); c.arc(x + px * R, y + R * 0.2, Math.max(0.8, r * R), 0, TAU); c.fill()
      // Parte tapada del disco cuando el planeta está a esa distancia del centro.
      const cover = (q: number): number => { const d = Math.hypot(q, 0.2); return d >= 1 + r ? 0 : d <= 1 - r ? deep : (deep * (1 + r - d)) / (2 * r) }
      const x0 = w * 0.16, x1 = w * 0.9, y0 = h * 0.66, y1 = h * 0.9, Y = (q: number): number => y0 + (cover(q) / 0.02) * (y1 - y0)
      c.strokeStyle = 'rgba(148,163,184,.3)'; c.lineWidth = 1; c.strokeRect(x0, y0 - 10, x1 - x0, y1 - y0 + 14)
      c.strokeStyle = '#67e8f9'; c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 160; k++) { const q = (k / 160) * f; const xx = x0 + (x1 - x0) * q, yy = Y((q * 2 - 1) * 1.7); if (k) c.lineTo(xx, yy); else c.moveTo(xx, yy) } c.stroke()
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x0 + (x1 - x0) * f, Y(px), 3.5, 0, TAU); c.fill()
      text(c, i ? 'Light' : 'Luz', x0 - 8, y0 + 8, '#94a3b8', 12, 'right'); text(c, `${i ? 'It dips' : 'Baja un'} ${num(+(deep * 100).toPrecision(2), lang)}${i ? '%' : ' %'}`, w / 2, h - 6, '#ffd08a', 13)
    },
  },
  shift: {
    label: ['Distancia', 'Distance'], min: 0, max: 0.5, step: 0.005, start: 0, say: (z, lang) => (z === 0 ? (lang === 'es' ? 'aquí al lado' : 'right next door') : `${lang === 'es' ? 'su luz ha viajado' : 'its light has travelled'} ${years(lookback(z) * 1e9, lang)}`),
    draw(c, w, h, z, _t, i) {
      const x0 = w * 0.06, x1 = w * 0.94, X = (nm: number): number => x0 + ((nm - 380) / 380) * (x1 - x0), y = h * 0.44, k = h * 0.2
      for (let x = Math.floor(x0); x < x1; x++) { const [r, g, b] = wave(380 + ((x - x0) / (x1 - x0)) * 380); c.fillStyle = `rgb(${r},${g},${b})`; c.fillRect(x, y, 1.6, k); c.globalAlpha = 0.45; c.fillRect(x, y + k + h * 0.09, 1.6, k * 0.55); c.globalAlpha = 1 }
      // Líneas del hidrógeno y del calcio, en nanómetros.
      for (const nm of [393.4, 396.8, 434, 486.1, 656.3]) { const a = X(nm), b = X(nm * (1 + z)); c.fillStyle = '#02040a'; c.fillRect(a - 1, y + k + h * 0.09, 2.2, k * 0.55); if (b < x1) { c.fillRect(b - 1.2, y, 2.6, k); c.strokeStyle = 'rgba(248,250,252,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a, y + k + h * 0.09); c.lineTo(b, y + k); c.stroke() } }
      text(c, i ? 'The light we receive' : 'La luz que llega', x0, y - 8, '#f8fafc', 12, 'left'); text(c, i ? 'The light as it left' : 'La luz al salir', x0, y + k * 1.55 + h * 0.09 + 17, '#94a3b8', 12, 'left')
      const s = Math.max(5, h * 0.13 * (1 - z * 1.35)), gx = w / 2, gy = h * 0.17, g = c.createRadialGradient(0, 0, 0, 0, 0, s * 1.6), m = Math.round(230 - z * 200)
      g.addColorStop(0, '#fff'); g.addColorStop(0.3, `rgba(255,${m},${Math.round(m * 0.8 - z * 60)},.9)`); g.addColorStop(1, 'rgba(255,120,80,0)'); c.save(); c.translate(gx, gy); c.rotate(-0.35); c.scale(1, 0.45); c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 1.6, 0, TAU); c.fill(); c.restore()
      text(c, z === 0 ? '' : `${i ? 'stretched by' : 'estirada un'} ${num(+(z * 100).toPrecision(2), i ? 'en' : 'es')}${i ? '%' : ' %'}`, gx, h * 0.17 + s + 14, '#ffd08a')
    },
  },
}
export const paint = (art: Art, c: C, w: number, h: number, v: number, t: number, i: 0 | 1): void => { c.fillStyle = SKY; c.fillRect(0, 0, w, h); ART[art].draw(c, w, h, v, t, i) }
