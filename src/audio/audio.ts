/**
 * Sonido generado por síntesis (Web Audio), sin archivos externos.
 * En el vacío no hay sonido: todo es una representación artística.
 */
import { useApp } from '@/store/useApp'

export type Sfx = 'select' | 'back' | 'open' | 'click' | 'warp' | 'arrive'

/** Acorde (Hz), brillo del filtro y cantidad de ruido para cada lugar. */
interface Mood { chord: readonly number[]; cutoff: number; noise: number; pulse: number }
const SPACE: Mood = { chord: [55, 82.4, 110, 164.8, 246.9], cutoff: 620, noise: 0.05, pulse: 0.05 }
const MOODS: Record<string, Mood> = {
  sun: { chord: [49, 73.4, 98, 146.8, 185], cutoff: 900, noise: 0.22, pulse: 0.16 },
  mercury: { chord: [65.4, 98, 130.8, 155.6, 233.1], cutoff: 520, noise: 0.03, pulse: 0.09 },
  venus: { chord: [51.9, 77.8, 103.8, 123.5, 185], cutoff: 420, noise: 0.18, pulse: 0.04 },
  earth: { chord: [65.4, 98, 130.8, 164.8, 246.9], cutoff: 980, noise: 0.08, pulse: 0.07 },
  moon: { chord: [73.4, 110, 146.8, 220, 277.2], cutoff: 560, noise: 0.02, pulse: 0.05 },
  mars: { chord: [58.3, 87.3, 116.5, 138.6, 207.7], cutoff: 560, noise: 0.15, pulse: 0.06 },
  jupiter: { chord: [36.7, 55, 73.4, 110, 130.8], cutoff: 480, noise: 0.16, pulse: 0.03 },
  saturn: { chord: [43.7, 65.4, 87.3, 130.8, 196], cutoff: 820, noise: 0.06, pulse: 0.05 },
  uranus: { chord: [61.7, 92.5, 123.5, 185, 277.2], cutoff: 1150, noise: 0.09, pulse: 0.04 },
  neptune: { chord: [46.2, 69.3, 92.5, 138.6, 164.8], cutoff: 640, noise: 0.17, pulse: 0.05 },
  pluto: { chord: [82.4, 123.5, 164.8, 246.9, 311.1], cutoff: 700, noise: 0.03, pulse: 0.03 },
}

interface Graph {
  ctx: AudioContext
  music: GainNode
  fx: GainNode
  filter: BiquadFilterNode
  noiseGain: GainNode
  lfo: OscillatorNode
  voices: OscillatorNode[]
}
let g: Graph | null = null

function noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const d = b.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    d[i] = last * 3.5
  }
  return b
}

function impulse(ctx: AudioContext): AudioBuffer {
  const n = ctx.sampleRate * 3.5
  const b = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3
  }
  return b
}

function build(): Graph {
  const ctx = new AudioContext()
  const out = ctx.createDynamicsCompressor()
  out.connect(ctx.destination)
  const music = ctx.createGain()
  const fx = ctx.createGain()
  music.gain.value = 0
  const reverb = ctx.createConvolver()
  reverb.buffer = impulse(ctx)
  const wet = ctx.createGain()
  wet.gain.value = 0.55
  music.connect(out)
  fx.connect(out)
  music.connect(reverb)
  fx.connect(reverb)
  reverb.connect(wet).connect(out)

  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.Q.value = 0.8
  filter.connect(music)
  const voices: OscillatorNode[] = []
  SPACE.chord.forEach((f, i) => {
    for (const det of [-5, 6]) {
      const o = ctx.createOscillator()
      o.type = i < 2 ? 'sine' : 'triangle'
      o.frequency.value = f
      o.detune.value = det
      const v = ctx.createGain()
      v.gain.value = 0.075 / (1 + i * 0.35)
      const pan = ctx.createStereoPanner()
      pan.pan.value = det / 9
      // Respiración lenta e independiente de cada voz.
      const l = ctx.createOscillator()
      l.frequency.value = 0.03 + i * 0.017 + det * 0.001
      const lg = ctx.createGain()
      lg.gain.value = 0.03 / (1 + i * 0.3)
      l.connect(lg).connect(v.gain)
      l.start()
      o.connect(v).connect(pan).connect(filter)
      o.start()
      voices.push(o)
    }
  })
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  lfo.frequency.value = SPACE.pulse
  lfoGain.gain.value = 180
  lfo.connect(lfoGain).connect(filter.frequency)
  lfo.start()

  const n = ctx.createBufferSource()
  n.buffer = noiseBuffer(ctx, 6)
  n.loop = true
  const noiseGain = ctx.createGain()
  noiseGain.gain.value = SPACE.noise
  n.connect(noiseGain).connect(filter)
  n.start()
  return { ctx, music, fx, filter, noiseGain, lfo, voices }
}

function applyMood(id: string | null): void {
  if (!g) return
  const m = (id && MOODS[id]) || SPACE
  const now = g.ctx.currentTime
  g.voices.forEach((o, i) => o.frequency.setTargetAtTime(m.chord[Math.floor(i / 2)]!, now, 1.6))
  g.filter.frequency.setTargetAtTime(m.cutoff, now, 1.6)
  g.noiseGain.gain.setTargetAtTime(m.noise, now, 1.6)
  g.lfo.frequency.setTargetAtTime(m.pulse, now, 1.6)
}

function levels(): void {
  if (!g) return
  const s = useApp.getState()
  const now = g.ctx.currentTime
  g.music.gain.setTargetAtTime(s.audio ? s.audioLevels.music * 0.9 : 0, now, 0.4)
  g.fx.gain.setTargetAtTime(s.audio ? s.audioLevels.fx : 0, now, 0.05)
}

function tone(freq: number, to: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0): void {
  if (!g) return
  const t = g.ctx.currentTime + delay
  const o = g.ctx.createOscillator()
  const v = g.ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(to, t + dur)
  v.gain.setValueAtTime(0.0001, t)
  v.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 4))
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(v).connect(g.fx)
  o.start(t)
  o.stop(t + dur + 0.05)
}

function whoosh(dur: number, vol: number): void {
  if (!g) return
  const t = g.ctx.currentTime
  const n = g.ctx.createBufferSource()
  n.buffer = noiseBuffer(g.ctx, dur)
  const f = g.ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = 1.4
  f.frequency.setValueAtTime(90, t)
  f.frequency.exponentialRampToValueAtTime(1500, t + dur * 0.5)
  f.frequency.exponentialRampToValueAtTime(80, t + dur)
  const v = g.ctx.createGain()
  v.gain.setValueAtTime(0.0001, t)
  v.gain.exponentialRampToValueAtTime(vol, t + dur * 0.45)
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  n.connect(f).connect(v).connect(g.fx)
  n.start(t)
}

export function sfx(name: Sfx): void {
  if (!g || !useApp.getState().audio) return
  if (name === 'select') { tone(520, 780, 0.22, 0.12); tone(1040, 1170, 0.4, 0.04, 'sine', 0.05) }
  else if (name === 'back') tone(620, 390, 0.26, 0.09)
  else if (name === 'open') { tone(330, 660, 0.28, 0.07, 'triangle'); tone(990, 1320, 0.35, 0.03, 'sine', 0.06) }
  else if (name === 'click') tone(880, 820, 0.07, 0.06)
  else if (name === 'arrive') { tone(392, 392, 0.9, 0.08); tone(587, 587, 1.1, 0.06, 'sine', 0.12); tone(784, 784, 1.4, 0.04, 'sine', 0.24) }
  else whoosh(6.5, 0.9)
}

let engine: { low: GainNode; air: GainNode; tone: BiquadFilterNode; osc: OscillatorNode; depth: GainNode; stop: () => void } | null = null
/** Motor de la nave, o respiración dentro del casco. Nulo lo apaga. */
export function hum(craft: 'ship' | 'suit' | null, level: number): void {
  if (!craft || !g || !useApp.getState().audio) { engine?.stop(); engine = null; return }
  const now = g.ctx.currentTime
  if (!engine) {
    const { ctx, fx } = g, osc = ctx.createOscillator(), low = ctx.createGain(), air = ctx.createGain(), tone = ctx.createBiquadFilter(), n = ctx.createBufferSource(), lfo = ctx.createOscillator(), breath = ctx.createGain(), hiss = ctx.createBiquadFilter(), depth = ctx.createGain()
    osc.type = 'sawtooth'; osc.frequency.value = 42; tone.type = 'lowpass'; tone.frequency.value = 160
    n.buffer = noiseBuffer(ctx, 4); n.loop = true
    low.gain.value = air.gain.value = breath.gain.value = depth.gain.value = 0
    hiss.type = 'bandpass'; hiss.frequency.value = 700; hiss.Q.value = 0.7; lfo.frequency.value = 0.24
    osc.connect(low).connect(tone); n.connect(air).connect(tone); tone.connect(fx)
    n.connect(hiss).connect(breath).connect(fx); lfo.connect(depth).connect(breath.gain)
    osc.start(); n.start(); lfo.start()
    engine = { low, air, tone, osc, depth, stop: () => { for (const x of [low, air, depth]) x.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => { osc.stop(); n.stop(); lfo.stop(); tone.disconnect(); breath.disconnect() }, 900) } }
  }
  const ship = craft === 'ship'
  engine.low.gain.setTargetAtTime(ship ? 0.035 + level * 0.07 : 0, now, 0.2)
  engine.air.gain.setTargetAtTime(ship ? 0.05 + level * 0.4 : level * 0.25, now, 0.12)
  engine.tone.frequency.setTargetAtTime(ship ? 130 + level * 520 : 900, now, 0.25)
  engine.osc.frequency.setTargetAtTime(40 + level * 26, now, 0.4)
  engine.depth.gain.setTargetAtTime(ship ? 0 : 0.35, now, 0.5)
}

/** Llamar siempre desde un gesto del usuario. */
export function setAudio(on: boolean): void {
  if (on && !g) g = build()
  if (on) void g?.ctx.resume()
  // En silencio no se sigue sintetizando.
  else setTimeout(() => { if (!useApp.getState().audio) void g?.ctx.suspend() }, 1500)
  // Silenciar detiene también la narración del recorrido.
  useApp.setState(on ? { audio: true } : { audio: false, narration: false })
}

useApp.subscribe((s, p) => {
  if (s.audio !== p.audio || s.audioLevels !== p.audioLevels) levels()
  if (s.selected !== p.selected || s.audio !== p.audio) applyMood(s.selected)
})

// Sin la pestaña a la vista no se sintetiza música; vuelve al regresar.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) void g?.ctx.suspend()
  else if (useApp.getState().audio) void g?.ctx.resume()
})

/** Referencia viva: sin ella el navegador puede descartar la locución y no avisar del final. */
export let current: SpeechSynthesisUtterance | null = null

/** Narración con la voz del sistema. Devuelve la función que la detiene. */
export function speak(text: string, lang: 'es' | 'en', onEnd: () => void): () => void {
  if (typeof speechSynthesis === 'undefined') return () => undefined
  speechSynthesis.cancel()
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang))
  const v = voices.find((x) => /natural|neural|google/i.test(x.name)) ?? voices[0]
  let live = true
  // Chrome corta las locuciones de más de unos 15 s: se lee frase a frase.
  const parts = text.split(/(?<=(?:\p{L}{2}|[\d)»”%])[.!?…])\s+/u)
  const say = (i: number): void => {
    if (!live) return
    const part = parts[i]
    if (part === undefined) { onEnd(); return }
    const u = new SpeechSynthesisUtterance(part)
    u.lang = lang === 'es' ? 'es-ES' : 'en-US'
    if (v) u.voice = v
    u.rate = 0.96
    u.volume = useApp.getState().audioLevels.voice
    u.onend = () => say(i + 1)
    current = u
    speechSynthesis.speak(u)
  }
  say(0)
  return () => { live = false; current = null; speechSynthesis.cancel() }
}
