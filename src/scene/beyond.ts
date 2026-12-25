/** Dibujos de «Más allá de lo conocido»: unos con sombreador y otros sobre un lienzo 2D. */
import * as THREE from 'three'
import { drake, kardashev, rotation, warp } from '@/astronomy/frontier'
import { topicOf, type TopicId } from '@/data/beyond'
import type { L } from '@/data/types'
import { hasTrack, momentOf, rawOf, trackOf, valuesOf } from '@/engine/beyond'
import { useApp } from '@/store/useApp'
import { BEYOND_FRAG, NEEDS_SKY } from './shaders/beyond'

export interface Rect { x: number; y: number; w: number; h: number }
interface Pen { c: CanvasRenderingContext2D; r: Rect; v: number[]; time: number; dt: number; l: (t: L) => string; look: { x: number; y: number }; first: boolean }
const TAU = Math.PI * 2
/** Azar repetible. */
function dice(seed: number): () => number { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
const glow = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a = 1): void => { if (r <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'transparent'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1 }
const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, color = '#cbd5e1', align: CanvasTextAlign = 'center', font = '12px Inter, sans-serif'): void => { c.font = font; c.textAlign = align; c.shadowColor = '#000'; c.shadowBlur = 5; c.fillStyle = color; c.fillText(s, x, y); c.shadowBlur = 0 }

/* ---------- Galaxia de puntos ---------- */
interface Dot { r: number; a: number; h: number; s: number; tone: number; arm: boolean }
const DOTS: Dot[] = (() => {
  const d = dice(7), out: Dot[] = []
  for (let i = 0; i < 5600; i++) {
    const bulge = d() < 0.16, r = bulge ? Math.abs(d() + d() + d() - 1.5) * 3.2 : Math.min(24, -6.4 * Math.log(1 - d() * 0.98)), arm = !bulge && d() < 0.72, k = Math.floor(d() * 4)
    const a = arm ? k * (TAU / 4) + Math.log(Math.max(0.6, r)) * 3.4 + (d() + d() - 1) * 0.36 * (1 + 2.4 / (r + 1)) : d() * TAU
    out.push({ r, a, h: (d() - 0.5) * (bulge ? 2.2 : 0.5), s: 0.9 + d() ** 3 * 1.9, tone: bulge ? d() * 0.35 : 0.3 + d() * 0.7, arm })
  }
  return out
})()
const TONES = ['#ffd9a0', '#ffe9c9', '#fff6ea', '#dfe8ff', '#a9c6ff']
const toneOf = (t: number): string => TONES[Math.min(4, Math.floor(t * 5))]!
/** Coloca un punto del disco en pantalla. */
const place = (p: Pen, r: number, a: number, h: number, size: number, tilt: number): [number, number] => { const u = a + p.look.x; return [p.r.x + p.r.w / 2 + Math.cos(u) * r * size, p.r.y + p.r.h / 2 + Math.sin(u) * r * size * tilt - h * size * Math.sqrt(1 - tilt * tilt)] }
const tiltOf = (p: Pen, base = 0.42): number => Math.max(0.12, Math.min(1, base + p.look.y * 0.6))

const angles = DOTS.map((d) => d.a)
function darkMatter(p: Pen): void {
  const { c, r, v } = p, halo = v[0]! / 100, base = Math.min(r.w, r.h * 1.5) / 2, size = (base * 0.86) / 24, tilt = tiltOf(p), cx = r.x + r.w / 2, cy = r.y + r.h / 2 - r.h * 0.08, q = { ...p, r: { ...r, y: r.y - r.h * 0.08 } }
  if (p.first) DOTS.forEach((d, i) => { angles[i] = d.a })
  c.save(); c.translate(cx, cy); c.scale(1, 0.72); glow(c, 0, 0, base * 1.05, 'rgb(120 96 255 / .5)', halo * 0.75); c.restore()
  c.globalCompositeOperation = 'lighter'
  glow(c, cx, cy, size * 6, 'rgb(255 214 150 / .85)', 0.8)
  DOTS.forEach((d, i) => {
    angles[i]! += (p.dt * rotation(d.r, halo) * 0.011) / Math.max(0.7, d.r)
    // Sin la masa que falta, las estrellas de fuera van demasiado deprisa para quedarse.
    const [x, y] = place(q, d.r, angles[i]!, d.h, size, tilt)
    c.fillStyle = toneOf(d.tone); c.globalAlpha = 0.8; c.fillRect(x, y, d.s, d.s)
  })
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'
  // Curva de giro.
  const g = panel(p, 0.52), X = (k: number): number => g.x + 40 + (k / 25) * (g.w - 54), Y = (s: number): number => g.y + g.h - 26 - (s / 250) * (g.h - 44)
  text(c, p.l(['Velocidad de giro según la distancia al centro', 'Rotation speed by distance from the center']), g.x + 12, g.y + 16, '#cbd5e1', 'left')
  c.strokeStyle = 'rgb(255 255 255 / .16)'; c.lineWidth = 1; for (const s of [0, 100, 200]) { c.beginPath(); c.moveTo(X(0), Y(s)); c.lineTo(X(25), Y(s)); c.stroke(); text(c, String(s), X(0) - 5, Y(s) + 4, '#94a3b8', 'right', '11px Inter, sans-serif') }
  const line = (h: number, color: string, dash: number[]): void => { c.strokeStyle = color; c.lineWidth = 2; c.setLineDash(dash); c.beginPath(); for (let k = 1.4; k <= 25; k += 0.3) c.lineTo(X(k), Y(rotation(k, h))); c.stroke(); c.setLineDash([]) }
  line(1, '#94a3b8', [4, 4]); line(halo, '#a78bfa', [])
  text(c, p.l(['km/s · línea de puntos: lo que se mide', 'km/s · dotted line: what is measured']), g.x + g.w - 12, g.y + g.h - 8, '#94a3b8', 'right', '11px Inter, sans-serif')
}
/** Recuadro de una gráfica, abajo del hueco libre. */
function panel(p: Pen, share: number): Rect {
  const { c, r } = p, w = Math.min(430, r.w - 16), h = Math.min(150, Math.max(92, r.h * 0.24 * (share + 0.5))), x = r.x + (r.w - w) / 2, y = r.y + r.h - h - 6
  c.fillStyle = 'rgb(8 15 32 / .78)'; c.strokeStyle = 'rgb(148 163 184 / .22)'; c.lineWidth = 1; c.beginPath(); c.roundRect(x, y, w, h, 12); c.fill(); c.stroke()
  return { x, y, w, h }
}

/* ---------- Tamaño del universo ---------- */
const FIELD = (() => { const d = dice(23); return Array.from({ length: 190 }, () => { const seed = Math.floor(d() * 1e6), k = dice(seed), arms = d() < 0.6; const u = d() * TAU, z = d() * 2 - 1, far = 1.45 * Math.cbrt(d()), q = Math.sqrt(1 - z * z) * far; return { x: Math.cos(u) * q, y: z * far, z: Math.sin(u) * q, s: 0.5 + d() * 0.8, turn: d() * TAU, flat: 0.3 + d() * 0.6, tone: d(), pts: Array.from({ length: 34 }, () => { const r = k() ** 1.4, a = arms ? Math.floor(k() * 2) * Math.PI + r * 4.5 + (k() - 0.5) * 0.8 : k() * TAU; return [r, a, k() * TAU, 0.6 + k()] as const }) } }) })()
function expansion(p: Pen, id: TopicId): void {
  const { c, r, v } = p, tr = trackOf(id, id === 'dark-energy' || id === 'crunch' || id === 'rip' ? v[1]! : 0), now = momentOf(tr, v[0]!), a = Math.max(0, tr.at(now)), cx = r.x + r.w / 2, cy = r.y + r.h * 0.42, S = Math.min(r.w, r.h) * 0.42
  // Se dibuja el mismo grupo de galaxias; lo que cambia es la distancia entre ellas.
  const shown = a < 1 ? a ** 0.75 : 1 + Math.log(Math.max(1, a)) * 0.75, hot = Math.max(0, Math.min(1, (0.16 - a) / 0.15)), gone = id === 'rip' ? Math.max(0, Math.min(1, Math.log10(Math.max(1, a)) / 1.6 - 0.35)) : 0, old = id === 'freeze' || id === 'dark-energy' ? Math.max(0, Math.min(1, now / (id === 'freeze' ? 75 : 60))) : 0
  c.save(); c.beginPath(); c.rect(0, 0, 9999, 9999); c.clip()
  if (hot > 0) { glow(c, cx, cy, S * 3, 'rgb(255 176 96)', hot * 0.9); glow(c, cx, cy, S * 1.4, 'rgb(255 244 220)', hot * hot) }
  c.globalCompositeOperation = 'lighter'
  const ca = Math.cos(p.look.x + p.time * 0.02), sa = Math.sin(p.look.x + p.time * 0.02), cb = Math.cos(p.look.y), sb = Math.sin(p.look.y)
  for (const g of FIELD) {
    const x0 = g.x * ca + g.z * sa, z0 = g.z * ca - g.x * sa, y0 = g.y * cb - z0 * sb, z1 = z0 * cb + g.y * sb, d = 3.2 - z1 * shown
    if (d < 0.35) continue
    const k = (S * 3) / d, x = cx + x0 * shown * k * 0.9, y = cy + y0 * shown * k * 0.9, size = (S * 0.085 * g.s * 3) / d, fade = Math.min(1, (d - 0.35) * 2) * (1 - old * 0.72) * (1 - hot * 0.7)
    if (x < -90 || x > innerWidth + 90 || y < -90 || y > innerHeight + 90) continue
    if (gone < 1) glow(c, x, y, size * 0.75, old > 0.5 ? 'rgb(255 150 100 / .9)' : g.tone < 0.5 ? 'rgb(255 214 160 / .9)' : 'rgb(180 206 255 / .9)', fade * (1 - gone) * 0.9)
    c.fillStyle = old > 0.55 ? '#ff9d6e' : g.tone < 0.4 ? '#ffe2bd' : '#cfdcff'
    for (const [pr, pa, fly, ps] of g.pts) {
      const q = pr * size * (1 + gone * 0.5), an = pa + g.turn + p.time * 0.06, out = gone * gone * S * 1.3 * ps
      c.globalAlpha = fade * (1 - gone * 0.55) * 0.85
      c.fillRect(x + Math.cos(an) * q + Math.cos(fly) * out, y + Math.sin(an) * q * g.flat + Math.sin(fly) * out, 1.3, 1.3)
    }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.restore()
  // Curva del tamaño.
  const g = panel(p, 0.52), top = id === 'crunch' ? 1.15 * Math.max(...Array.from({ length: 60 }, (_, i) => tr.at(momentOf(tr, i / 59)))) : id === 'bounce' ? 1.15 : 4, X = (t: number): number => g.x + 14 + ((t - tr.from) / (tr.to - tr.from)) * (g.w - 28), Y = (s: number): number => g.y + g.h - 26 - (s / top) * (g.h - 52)
  text(c, p.l(['Distancia entre galaxias a lo largo del tiempo', 'Distance between galaxies over time']), g.x + 12, g.y + 16, '#cbd5e1', 'left')
  c.save(); c.beginPath(); c.rect(g.x + 4, g.y + 20, g.w - 8, g.h - 24); c.clip()
  const draw = (to: number, color: string, w: number): void => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (let k = 0; k <= 160; k++) { const t = tr.from + ((to - tr.from) * k) / 160; c.lineTo(X(t), Y(tr.at(t))) } c.stroke() }
  draw(tr.to, 'rgb(148 163 184 / .5)', 1.5); draw(now, '#22d3ee', 2.4); c.restore()
  if (tr.to > 0.5 || id === 'bounce') { const h = Math.min(tr.to, 0); c.strokeStyle = 'rgb(255 255 255 / .3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(X(h), g.y + 22); c.lineTo(X(h), g.y + g.h - 22); c.stroke(); text(c, p.l(['Hoy', 'Today']), Math.min(g.x + g.w - 18, X(h)), g.y + g.h - 8, '#94a3b8', 'center', '11px Inter, sans-serif') }
  text(c, id === 'bounce' ? p.l(['Universo anterior', 'Earlier universe']) : 'Big Bang', g.x + 12, g.y + g.h - 8, '#94a3b8', 'left', '11px Inter, sans-serif')
  if (tr.end !== 'none') text(c, tr.end === 'rip' ? 'Big Rip' : 'Big Crunch', g.x + g.w - 12, g.y + g.h - 8, '#ffb28a', 'right', '11px Inter, sans-serif')
  c.fillStyle = '#22d3ee'; c.beginPath(); c.arc(X(now), Y(Math.min(top, a)), 4.5, 0, TAU); c.fill()
}

/* ---------- Antimateria ---------- */
function antimatter(p: Pen): void {
  const { c, r } = p, cx = r.x + r.w / 2, cy = r.y + r.h / 2, k = (p.time % 4.2) / 4.2, W = Math.min(r.w * 0.36, 360), hit = 0.46, power = 0.65 + 0.35 * ((rawOf('antimatter')[0]! + 9) / 12)
  c.globalCompositeOperation = 'lighter'
  if (k < hit) {
    const u = (k / hit) ** 1.7, x = W * (1 - u), y = Math.sin(u * 9) * 14 * (1 - u)
    for (const s of [-1, 1]) {
      const px = cx + s * x, py = cy + s * y, color = s < 0 ? '96 165 250' : '251 113 133'
      for (let i = 1; i < 14; i++) glow(c, cx + s * (x + i * 9 * (0.3 + u)), cy + s * y, 15 - i, `rgb(${color} / .5)`, 1 - i / 14)
      glow(c, px, py, 74, `rgb(${color} / .75)`); c.fillStyle = `rgb(${color})`; c.beginPath(); c.arc(px, py, 17, 0, TAU); c.fill(); glow(c, px - 5, py - 6, 12, 'rgb(255 255 255 / .9)')
      c.globalCompositeOperation = 'source-over'; text(c, s < 0 ? '−' : '+', px, py + 7, '#fff', 'center', '600 20px Inter, sans-serif')
      text(c, p.l(s < 0 ? ['Electrón', 'Electron'] : ['Positrón (antimateria)', 'Positron (antimatter)']), px, py + 48, '#e2e8f0'); c.globalCompositeOperation = 'lighter'
    }
  } else {
    const u = (k - hit) / (1 - hit), f = (1 - u) ** 2.2
    glow(c, cx, cy, (60 + u * 420) * power, 'rgb(255 244 214 / .95)', f); glow(c, cx, cy, 90 * power, 'rgb(255 255 255)', f)
    c.strokeStyle = `rgb(255 226 160 / ${f * 0.9})`; c.lineWidth = 2.5; c.beginPath(); c.arc(cx, cy, u * W * 1.15, 0, TAU); c.stroke()
    // Dos fotones de rayos gamma en sentidos opuestos.
    for (const s of [-1, 1]) {
      const head = 20 + u * W * 1.35, an = -0.5
      c.strokeStyle = `rgb(190 160 255 / ${Math.min(1, (1 - u) * 1.8)})`; c.lineWidth = 3; c.beginPath()
      for (let i = 0; i <= 60; i++) { const d = head - 130 + (130 * i) / 60; if (d < 0) continue; const w = Math.sin(i * 0.95) * 15 * Math.sin((i / 60) * Math.PI); c.lineTo(cx + s * (Math.cos(an) * d) - Math.sin(an) * w, cy + s * (Math.sin(an) * d) + Math.cos(an) * w) }
      c.stroke()
    }
    c.globalCompositeOperation = 'source-over'; if (u > 0.12) text(c, p.l(['Rayos gamma: energía pura', 'Gamma rays: pure energy']), cx, cy + Math.min(150, r.h * 0.34), `rgb(226 232 240 / ${Math.min(1, (1 - u) * 2.2)})`)
  }
  c.globalCompositeOperation = 'source-over'
}

/* ---------- Dimensiones ---------- */
function hyper(p: Pen): void {
  const { c, r, v } = p, n = Math.round(v[0]!), w4 = (v[1]! * Math.PI) / 180 + (n === 4 ? p.time * 0.32 : 0), cx = r.x + r.w / 2, cy = r.y + r.h / 2, S = Math.min(r.w, r.h) * 0.3, ay = p.look.x + (n >= 3 ? 0.55 + p.time * 0.16 : 0), ax = n >= 3 ? -0.42 + p.look.y : 0
  const pts = Array.from({ length: 1 << n }, (_, i) => {
    let [x, y, z, w] = [i & 1 ? 1 : -1, n > 1 ? (i & 2 ? 1 : -1) : 0, n > 2 ? (i & 4 ? 1 : -1) : 0, n > 3 ? (i & 8 ? 1 : -1) : 0]
    if (n > 3) { ;[x, w] = [x * Math.cos(w4) - w * Math.sin(w4), x * Math.sin(w4) + w * Math.cos(w4)]; ;[y, z] = [y * Math.cos(w4 * 0.4) - z * Math.sin(w4 * 0.4), y * Math.sin(w4 * 0.4) + z * Math.cos(w4 * 0.4)] }
    const k = n > 3 ? 2.1 / (3 - w) : 1; x *= k; y *= k; z *= k
    ;[x, z] = [x * Math.cos(ay) + z * Math.sin(ay), z * Math.cos(ay) - x * Math.sin(ay)]; ;[y, z] = [y * Math.cos(ax) - z * Math.sin(ax), z * Math.cos(ax) + y * Math.sin(ax)]
    const d = 5 / (5 - z)
    return { x: cx + x * d * S * (n > 3 ? 0.78 : 1), y: cy - y * d * S * (n > 3 ? 0.78 : 1), z, w }
  })
  c.lineCap = 'round'
  const hues = ['#22d3ee', '#60a5fa', '#a78bfa', '#fbbf24'], edges: [number, number, number][] = []
  for (let i = 0; i < pts.length; i++) for (let b = 0; b < n; b++) if (!(i & (1 << b))) edges.push([i, i | (1 << b), b])
  edges.sort((a, b) => pts[a[0]]!.z + pts[a[1]]!.z - pts[b[0]]!.z - pts[b[1]]!.z)
  for (const [a, b, h] of edges) { const A = pts[a]!, B = pts[b]!, near = 0.55 + 0.25 * ((A.z + B.z) / 2); c.globalAlpha = Math.max(0.22, Math.min(1, near)); c.strokeStyle = hues[h]!; c.shadowColor = hues[h]!; c.shadowBlur = 12; c.lineWidth = 3; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke() }
  c.shadowBlur = 0; c.globalAlpha = 1
  for (const q of pts) { glow(c, q.x, q.y, 14, 'rgb(226 244 255 / .9)'); c.fillStyle = '#f8fafc'; c.beginPath(); c.arc(q.x, q.y, 4, 0, TAU); c.fill() }
  text(c, p.l(([['Una dimensión: una línea', 'One dimension: a line'], ['Dos: un cuadrado', 'Two: a square'], ['Tres: un cubo', 'Three: a cube'], ['Cuatro: la sombra de un hipercubo', 'Four: the shadow of a hypercube']] as const)[n - 1]!), cx, r.y + r.h - 18, '#e2e8f0', 'center', '14px Inter, sans-serif')
}

/* ---------- Mundos que se separan ---------- */
function parallel(p: Pen): void {
  const { c, r, v } = p, n = Math.round(v[0]!), x0 = r.x + r.w * 0.05, x1 = r.x + r.w * 0.95, y0 = r.y + 26, y1 = r.y + r.h - 40, dx = (x1 - x0) / (n + 1)
  const Y = (level: number, i: number): number => y0 + ((i + 0.5) / 2 ** level) * (y1 - y0), flow = (p.time * 0.22) % 1
  c.lineCap = 'round'
  for (let lv = 0; lv <= n; lv++) for (let i = 0; i < 2 ** lv; i++) {
    const xa = x0 + dx * lv, xb = xa + dx, y = Y(lv, i), alpha = Math.max(0.3, 0.95 - lv * 0.07), hue = lv === 0 ? '#e2e8f0' : i % 2 ? '#fb7185' : '#60a5fa'
    c.globalAlpha = alpha; c.strokeStyle = hue; c.lineWidth = Math.max(1, 4.5 - lv * 0.42); c.beginPath()
    if (lv === 0) c.moveTo(xa, y); else { const py = Y(lv - 1, i >> 1); c.moveTo(xa, py); c.bezierCurveTo(xa + dx * 0.35, py, xa + dx * 0.25, y, xa + dx * 0.6, y) }
    c.lineTo(xb, y); c.stroke()
    if (lv < 7) { const px = xa + dx * flow, py = lv === 0 ? y : flow > 0.6 ? y : Y(lv - 1, i >> 1) + (y - Y(lv - 1, i >> 1)) * (flow / 0.6) ** 2 * (3 - (2 * flow) / 0.6); glow(c, px, py, 11, lv === 0 ? 'rgb(255 255 255)' : i % 2 ? 'rgb(255 170 185)' : 'rgb(170 205 255)', 0.9) }
  }
  c.globalAlpha = 1
  for (let lv = 0; lv < n; lv++) { const x = x0 + dx * (lv + 1); c.strokeStyle = 'rgb(255 255 255 / .12)'; c.setLineDash([3, 5]); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y0 - 6); c.lineTo(x, y1 + 6); c.stroke(); c.setLineDash([]); if (dx > 26) text(c, String(lv + 1), x, y1 + 20, '#94a3b8', 'center', '11px Inter, sans-serif') }
  text(c, p.l(['Cada línea es un mundo; en cada medición se separan dos', 'Each line is a world; each measurement splits them in two']), r.x + r.w / 2, r.y + r.h - 4, '#94a3b8')
}

/* ---------- Vida en la galaxia ---------- */
const SUN_AT = { r: 8.2, a: 2.2 }
function lifeGalaxy(p: Pen, lit: (d: Dot, i: number, far: number) => number, wave?: number): void {
  const { c, r } = p, size = Math.min(r.w * 0.98, r.h * 1.4) / 44, tilt = tiltOf(p, 0.62), sx = Math.cos(SUN_AT.a) * SUN_AT.r, sy = Math.sin(SUN_AT.a) * SUN_AT.r
  c.globalCompositeOperation = 'lighter'
  glow(c, r.x + r.w / 2, r.y + r.h / 2, size * 7, 'rgb(255 214 150 / .7)', 0.7)
  DOTS.forEach((d, i) => {
    const dx = Math.cos(d.a) * d.r - sx, dy = Math.sin(d.a) * d.r - sy, k = lit(d, i, Math.hypot(dx, dy)), [x, y] = place(p, d.r, d.a, d.h, size, tilt)
    if (k > 0) { c.globalAlpha = Math.min(1, k); c.fillStyle = k > 1 ? '#fff' : '#4ade80'; c.fillRect(x - 0.6, y - 0.6, d.s + 1.6, d.s + 1.6) } else { c.globalAlpha = 0.5; c.fillStyle = toneOf(d.tone); c.fillRect(x, y, d.s, d.s) }
  })
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'
  if (wave !== undefined && wave < 34) { c.strokeStyle = 'rgb(134 239 172 / .55)'; c.lineWidth = 1.5; c.beginPath(); for (let k = 0; k <= 90; k++) { const an = (k / 90) * TAU, wx = sx + Math.cos(an) * wave, wy = sy + Math.sin(an) * wave, [x, y] = place(p, Math.hypot(wx, wy), Math.atan2(wy, wx), 0, size, tilt); c.lineTo(x, y) } c.stroke() }
  const [x, y] = place(p, SUN_AT.r, SUN_AT.a, 0, size, tilt)
  c.strokeStyle = '#22d3ee'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.stroke(); text(c, p.l(['Nosotros', 'Us']), x, y + 22, '#a5f0fc')
}
const rank = (() => { const d = dice(91); return DOTS.map(() => d()) })()
function fermi(p: Pen): void {
  const reach = p.v[0]! * 34
  lifeGalaxy(p, (_, i, far) => (far < reach * (0.92 + 0.16 * rank[i]!) ? 1 : 0), reach)
}
function drakeView(p: Pen): void {
  const v = p.v, n = drake({ stars: v[0]!, planets: v[1]!, worlds: v[2]!, life: v[3]!, mind: v[4]!, signal: v[5]!, years: v[6]! }), share = Math.min(0.9, n < 1 ? 0 : n <= 1200 ? n / DOTS.length : 0.35 + 0.1 * Math.log10(n / 1200))
  lifeGalaxy(p, (_, i) => { if (rank[i]! >= share) return 0; const k = Math.sin(p.time * 1.4 + rank[i]! * 900); return k > 0.96 ? 1.6 : 0.62 + 0.38 * k })
  text(p.c, p.l(n < 1 ? ['Seguramente, solo nosotros', 'Probably just us'] : n > 1200 ? ['Cada punto verde son varias civilizaciones', 'Each green dot is several civilizations'] : ['Cada punto verde es una civilización', 'Each green dot is one civilization']), p.r.x + p.r.w / 2, p.r.y + p.r.h - 6, '#cbd5e1')
}

/* ---------- Escala de Kardashev ---------- */
const CITY = (() => { const d = dice(5); return Array.from({ length: 2400 }, () => { const u = d() * TAU, z = d() * 2 - 1, land = Math.sin(u * 2 + z * 3) + Math.cos(u * 3 - z * 4) * 0.8; return { u, z, k: d() * (land > 0.1 ? 0.75 : 1), s: 0.8 + d() * 1.3 } }) })()
function kardashevView(p: Pen): void {
  const { c, r, v } = p, K = kardashev(v[0]!), cx = r.x + r.w / 2, cy = r.y + r.h * 0.46, S = Math.min(r.w, r.h), fade = (a: number, b: number): number => Math.max(0, Math.min(1, (K - a) / (b - a)))
  const planet = 1 - fade(1.05, 1.25), star = fade(1.05, 1.25) * (1 - fade(2.05, 2.3)), gal = fade(2.05, 2.3)
  if (gal > 0) { c.globalAlpha = gal; const share = Math.min(1, Math.max(0.004, 10 ** ((K - 3) * 1.6))), q = { ...p, r: { ...r, h: r.h * 0.92 } }; const size = Math.min(q.r.w * 0.98, q.r.h * 1.4) / 44, tilt = tiltOf(p, 0.55); c.globalCompositeOperation = 'lighter'; glow(c, cx, q.r.y + q.r.h / 2, size * 7, 'rgb(255 214 150 / .7)', gal * 0.7); DOTS.forEach((d, i) => { const on = rank[i]! < share, [x, y] = place(q, d.r, d.a + p.time * 0.01, d.h, size, tilt); c.globalAlpha = gal * (on ? 1 : 0.4); c.fillStyle = on ? '#ffb347' : toneOf(d.tone); c.fillRect(x, y, d.s + (on ? 1 : 0), d.s + (on ? 1 : 0)) }); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over' }
  if (star > 0) {
    const R = S * 0.13, share = Math.max(0.02, Math.min(1, (K - 1.1) / 0.95)); c.globalAlpha = star
    glow(c, cx, cy, R * 4.4, 'rgb(255 206 120 / .8)', star * (1.05 - share * 0.7)); c.globalAlpha = star; c.fillStyle = '#fff0cf'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill()
    for (let ring = 0; ring < 9; ring++) { const rr = R * (1.55 + ring * 0.2), tilt = 0.25 + 0.6 * Math.abs(Math.sin(ring * 1.7)), turn = ring * 0.85 + p.look.x; for (let k = 0; k < 70; k++) { if ((k * 0.618 + ring * 0.37) % 1 > share) continue; const an = (k / 70) * TAU + p.time * (0.05 + 0.02 * ring) * (ring % 2 ? 1 : -1), ex = Math.cos(an) * rr, ey = Math.sin(an) * rr * tilt, x = cx + ex * Math.cos(turn) - ey * Math.sin(turn), y = cy + ex * Math.sin(turn) + ey * Math.cos(turn); if (Math.sin(an) < 0 && Math.hypot(x - cx, y - cy) < R) continue; c.fillStyle = Math.sin(an) > 0 ? '#5b7fb8' : '#ffd38a'; c.globalAlpha = star * 0.95; c.fillRect(x - 2.6, y - 1.7, 5.2, 3.4) } }
    c.globalAlpha = 1
  }
  if (planet > 0) {
    const R = S * 0.27, share = Math.min(1, Math.max(0.03, (K - 0.45) / 0.6)); c.globalAlpha = planet; glow(c, cx, cy, R * 1.35, 'rgb(70 130 255 / .55)', planet * 0.9); c.globalAlpha = planet
    const g = c.createRadialGradient(cx - R * 0.45, cy - R * 0.45, R * 0.1, cx, cy, R); g.addColorStop(0, '#1d4078'); g.addColorStop(0.7, '#0a1c3c'); g.addColorStop(1, '#040a18'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'
    for (const q of CITY) { const u = q.u + p.time * 0.06 + p.look.x, s = Math.sqrt(1 - q.z * q.z), z = Math.cos(u) * s; if (z < 0.04 || q.k > share) continue; c.globalAlpha = planet * Math.min(1, z * 1.6) * 0.95; c.fillStyle = '#ffc56b'; c.fillRect(cx + Math.sin(u) * s * R, cy - q.z * R, q.s + 0.4, q.s + 0.4) }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'
  }
  // Regla con los tres niveles.
  const x0 = r.x + r.w * 0.1, x1 = r.x + r.w * 0.9, y = r.y + r.h - 40, X = (k: number): number => x0 + ((k - 0.5) / 2.6) * (x1 - x0)
  c.strokeStyle = 'rgb(255 255 255 / .3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke()
  const marks: [number, L][] = [[1, ['Nivel 1: un planeta', 'Level 1: a planet']], [2, ['Nivel 2: una estrella', 'Level 2: a star']], [3, ['Nivel 3: una galaxia', 'Level 3: a galaxy']]]
  for (const [k, name] of marks) { c.fillStyle = K >= k ? '#ffb347' : '#94a3b8'; c.beginPath(); c.arc(X(k), y, 4.5, 0, TAU); c.fill(); const s = p.l(name); text(c, r.w < 420 ? s.split(':')[0]! : s, Math.min(x1 + 10, X(k)), y + 21, '#cbd5e1', k === 3 ? 'right' : 'center') }
  c.fillStyle = '#22d3ee'; c.beginPath(); c.moveTo(X(0.73), y - 5); c.lineTo(X(0.73) - 5, y - 14); c.lineTo(X(0.73) + 5, y - 14); c.fill(); text(c, p.l(['Nosotros', 'Us']), X(0.73), y - 19, '#a5f0fc')
  c.strokeStyle = '#ffb347'; c.lineWidth = 2; c.beginPath(); c.arc(X(Math.max(0.5, K)), y, 9, 0, TAU); c.stroke()
}

/* ---------- Curvatura ---------- */
function warpView(p: Pen): void {
  const { c, r, v } = p, speed = v[0]!, sharp = 9 - (v[1]! / 100) * 7, cx = r.x + r.w / 2, cy = r.y + r.h * 0.5, S = Math.min(r.w / 7.2, r.h / 4.6), yaw = -0.55 + p.look.x, tilt = Math.max(0.15, Math.min(1.3, 0.62 + p.look.y)), N = 46, half = 3.6
  // La malla retrocede: la nave va quieta dentro de su burbuja.
  const step = (half * 2) / N, slide = (p.time * speed * 0.5) % step, put = (x: number, y: number, z: number): [number, number, number] => { const a = x * Math.cos(yaw) - y * Math.sin(yaw), b = x * Math.sin(yaw) + y * Math.cos(yaw), d = 8 / (8 - b * Math.cos(tilt)); return [cx + a * S * d, cy + b * S * Math.sin(tilt) * d - z * S * Math.cos(tilt) * d, b] }
  const H = (x: number, y: number): number => Math.max(-1.25, Math.min(1.25, warp(x, y, speed, 1.1, sharp) * 0.32))
  const rows: { b: number; draw: () => void }[] = []
  const line = (pts: [number, number][]): void => { for (let i = 1; i < pts.length; i++) { const [xa, ya] = pts[i - 1]!, [xb, yb] = pts[i]!, za = H(xa, ya), zb = H(xb, yb), A = put(xa, ya, za), B = put(xb, yb, zb), z = (za + zb) / 2, k = Math.min(1, Math.abs(z) * 1.5), edge = Math.max(0, 1 - Math.hypot(xa, ya) / half) ** 0.5; rows.push({ b: A[2], draw: () => { c.strokeStyle = z > 0 ? `rgb(${96 + 155 * k} ${130 + 10 * k} ${190 - 60 * k})` : `rgb(${96 - 60 * k} ${130 + 80 * k} ${190 + 60 * k})`; c.globalAlpha = edge * (0.28 + 0.7 * k); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke() } }) } }
  for (let i = 0; i <= N; i++) { const y = -half + i * step; line(Array.from({ length: N * 2 + 1 }, (_, k) => [-half + (k * step) / 2, y])) }
  for (let i = 0; i <= N; i++) { const x = -half + i * step - slide + step; line(Array.from({ length: N * 2 + 1 }, (_, k) => [x, -half + (k * step) / 2])) }
  rows.sort((a, b) => a.b - b.b); c.lineWidth = 1.3
  let ship = false
  const drawShip = (): void => { const [a] = [put(0.42, 0, 0.14)], b = put(-0.36, 0.17, 0.1), d = put(-0.36, -0.17, 0.1), t = put(-0.3, 0, 0.3), m = put(0, 0, 0.12); c.globalAlpha = 1; glow(c, m[0], m[1], S * 0.75, 'rgb(190 225 255 / .5)'); const tri = (q: [number, number, number][], f: string): void => { c.fillStyle = f; c.beginPath(); q.forEach((s) => c.lineTo(s[0], s[1])); c.closePath(); c.fill() }; tri([a!, b, d], '#64748b'); tri([a!, b, t], '#e2e8f0'); tri([a!, d, t], '#a3b3c9') }
  for (const q of rows) { if (!ship && q.b > 0.05) { drawShip(); ship = true } q.draw() }
  if (!ship) drawShip()
  c.globalAlpha = 1
  const f = put(2.3, 0, -0.75), b = put(-2.3, 0, 0.95)
  if (speed > 0.05) { text(c, p.l(['Delante, el espacio se encoge', 'Ahead, space shrinks']), Math.max(r.x + 90, Math.min(r.x + r.w - 90, f[0])), Math.max(r.y + 20, Math.min(r.y + r.h - 12, f[1] + 24)), '#7dd3fc'); text(c, p.l(['Detrás, se estira', 'Behind, it stretches']), Math.max(r.x + 60, Math.min(r.x + r.w - 60, b[0])), Math.max(r.y + 20, b[1] - 24), '#fdba9a') }
}

const DRAW: Partial<Record<TopicId, (p: Pen) => void>> = { 'dark-matter': darkMatter, antimatter, dimensions: hyper, parallel, fermi, drake: drakeView, kardashev: kardashevView, warp: warpView }
/** Uniformes de cada escena con sombreador. */
const packed = (id: TopicId, v: number[]): [number, number, number, number] => (id === 'travel' ? [v[0]!, 0, 0, 0] : [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0, 0])

export class BeyondView {
  private readonly gl: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly cam = new THREE.Camera()
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  private readonly blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  private readonly mats = new Map<TopicId, THREE.ShaderMaterial>()
  private readonly ready = new Set<TopicId>()
  private readonly soft: number[] = [0, 0, 0, 0]
  private milky: THREE.Texture | null = null
  private readonly over: HTMLCanvasElement
  private ratio = 1
  private last = 0
  private shown: TopicId | null = null
  private born = 0
  private gone = false
  look = { x: 0, y: 0 }
  rect: Rect = { x: 0, y: 0, w: 1, h: 1 }

  constructor(canvas: HTMLCanvasElement, over: HTMLCanvasElement) {
    this.over = over
    this.gl = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
    this.quad.frustumCulled = false; this.blank.needsUpdate = true
    this.scene.add(this.quad)
  }
  resize(w: number, h: number, dpr: number): void { this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false); this.ratio = Math.min(2, devicePixelRatio); this.over.width = w * this.ratio; this.over.height = h * this.ratio }
  private make(id: TopicId): THREE.ShaderMaterial | undefined {
    const frag = BEYOND_FRAG[id], old = this.mats.get(id)
    if (!frag || old) return old
    if (NEEDS_SKY.includes(id) && !this.milky) { const t = (this.milky = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/milky_way_4k.webp`)); t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4 }
    const v = (value: unknown): { value: unknown } => ({ value })
    const m = new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag, depthTest: false, uniforms: { uRes: v(new THREE.Vector2()), uShift: v(new THREE.Vector2()), uLook: v(new THREE.Vector2()), uTime: v(0), uF: v(0), uA: v(1), uMode: v(0), uSteps: v(40), uTex: v(NEEDS_SKY.includes(id) ? this.milky : this.blank), uTex2: v(this.blank), uTex3: v(this.blank), uP: v(new THREE.Vector4()) } })
    this.mats.set(id, m)
    const probe = new THREE.Scene(), q = new THREE.Mesh(this.quad.geometry, m)
    q.frustumCulled = false; probe.add(q)
    void this.gl.compileAsync(probe, this.cam).catch(() => undefined).then(() => { if (!this.gone) this.ready.add(id) })
    return m
  }
  frame(time: number, id: TopicId, reduced: boolean): void {
    const dt = Math.min(0.1, time - this.last), first = this.shown !== id, topic = topicOf(id)!, v = valuesOf(topic), t = reduced ? 30 : 30 + (time % 3000), i = useApp.getState().lang === 'es' ? 0 : 1, c = this.over.getContext('2d')!, W = this.over.width / this.ratio, H = this.over.height / this.ratio, r = this.rect
    this.last = time
    const p = packed(id, v)
    if (first) { this.shown = id; this.born = time; this.look = { x: 0, y: 0 }; p.forEach((x, k) => { this.soft[k] = x }) }
    p.forEach((x, k) => { this.soft[k]! += (x - this.soft[k]!) * (1 - Math.exp(-dt * 9)) })
    const m = this.make(id)
    if (m && this.ready.has(id)) {
      const u = m.uniforms, el = this.gl.domElement
      ;(u.uRes!.value as THREE.Vector2).set(el.width, el.height)
      ;(u.uShift!.value as THREE.Vector2).set(((r.x + r.w / 2) * 2 - W) / H, (H - (r.y + r.h / 2) * 2) / H)
      ;(u.uLook!.value as THREE.Vector2).set(this.look.x, this.look.y)
      ;(u.uP!.value as THREE.Vector4).set(this.soft[0]!, this.soft[1]!, this.soft[2]!, 0)
      u.uTime!.value = t
      this.quad.material = m; this.quad.visible = true
    } else this.quad.visible = false
    this.gl.setClearColor(0x030712, 1); this.gl.render(this.scene, this.cam)
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0); c.clearRect(0, 0, W, H)
    const pen: Pen = { c, r, v, time: t, dt: reduced ? 0 : dt, l: (x) => x[i]!, look: this.look, first }
    c.save()
    if (hasTrack(id)) expansion(pen, id); else DRAW[id]?.(pen)
    c.restore()
    const veil = 1 - Math.min(1, (time - this.born) / 0.5)
    if (veil > 0) { c.globalAlpha = veil; c.fillStyle = '#030712'; c.fillRect(0, 0, W, H); c.globalAlpha = 1 }
  }
  dispose(): void { this.gone = true; for (const m of this.mats.values()) m.dispose(); this.milky?.dispose(); this.blank.dispose(); this.quad.geometry.dispose(); this.gl.dispose() }
}
