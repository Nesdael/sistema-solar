/** Detección de capacidades y ajustes gráficos. */
export const LEVELS = ['minimal', 'low', 'medium', 'high', 'ultra', 'cinematic'] as const
export type QualityName = (typeof LEVELS)[number]
export type QualitySetting = QualityName | 'auto'

export interface QualityConfig {
  /** Densidad de píxeles máxima. */
  dpr: number
  /** Densidad mínima: por encima de la pantalla, suaviza la imagen dibujándola más grande. */
  minDpr: number
  /** Si la resolución puede bajar para mantener la fluidez. */
  adaptive: boolean
  segments: number
  maxTexture: number
  asteroids: number
  kuiper: number
  /** Estrellas del catálogo, de la más brillante a la más débil. */
  stars: number
  dust: number
  bloom: boolean
  flare: boolean
  dof: boolean
  /** Intensidad del desenfoque de fondo. */
  bokeh: number
  /** Grano y viñeta. */
  film: boolean
  msaa: number
  atmosphereSteps: number
  /** Pasos de las sombras del terreno; 0 las apaga. */
  reliefSteps: number
  ringRocks: number
  noiseOctaves: number
}

export const QUALITY: Record<QualityName, QualityConfig> = {
  minimal: { dpr: 0.75, minDpr: 0, adaptive: true, segments: 32, maxTexture: 1024, asteroids: 400, kuiper: 700, stars: 5000, dust: 80, bloom: false, flare: false, dof: false, bokeh: 0, film: false, msaa: 0, atmosphereSteps: 4, reliefSteps: 0, ringRocks: 500, noiseOctaves: 2 },
  low: { dpr: 1, minDpr: 0, adaptive: true, segments: 48, maxTexture: 1024, asteroids: 900, kuiper: 1500, stars: 9000, dust: 200, bloom: false, flare: false, dof: false, bokeh: 0, film: true, msaa: 0, atmosphereSteps: 5, reliefSteps: 0, ringRocks: 1200, noiseOctaves: 3 },
  medium: { dpr: 1.25, minDpr: 0, adaptive: true, segments: 72, maxTexture: 2048, asteroids: 2500, kuiper: 4000, stars: 16000, dust: 400, bloom: true, flare: true, dof: false, bokeh: 0, film: true, msaa: 0, atmosphereSteps: 8, reliefSteps: 8, ringRocks: 3000, noiseOctaves: 4 },
  high: { dpr: 1.75, minDpr: 0, adaptive: true, segments: 112, maxTexture: 4096, asteroids: 5000, kuiper: 8000, stars: 42000, dust: 700, bloom: true, flare: true, dof: true, bokeh: 0.8, film: true, msaa: 4, atmosphereSteps: 12, reliefSteps: 11, ringRocks: 6000, noiseOctaves: 5 },
  ultra: { dpr: 2, minDpr: 0, adaptive: true, segments: 180, maxTexture: 8192, asteroids: 9000, kuiper: 14000, stars: 42000, dust: 1000, bloom: true, flare: true, dof: true, bokeh: 0.8, film: true, msaa: 8, atmosphereSteps: 16, reliefSteps: 15, ringRocks: 10000, noiseOctaves: 6 },
  // Prima la imagen sobre la fluidez: pensada para capturas y equipos muy potentes. El modo automático nunca la elige.
  cinematic: { dpr: 2, minDpr: 1.5, adaptive: false, segments: 256, maxTexture: 8192, asteroids: 14000, kuiper: 20000, stars: 42000, dust: 1000, bloom: true, flare: true, dof: true, bokeh: 1.3, film: true, msaa: 8, atmosphereSteps: 24, reliefSteps: 20, ringRocks: 14000, noiseOctaves: 6 },
}

export const pixelRatio = (q: QualityConfig): number => Math.max(q.minDpr, Math.min(devicePixelRatio, q.dpr))
export const isLite = (q: QualityName): boolean => q === 'minimal' || q === 'low'

export function hasWebGL(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

export function detectQuality(): QualityName {
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) return 'low'
  const dbg = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase()
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  const mobile = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency || 4
  if (/swiftshader|llvmpipe|software|basic render/.test(gpu)) return 'low'
  if (mobile) return memory >= 6 && cores >= 8 && maxTex >= 8192 ? 'medium' : 'low'
  if (memory < 4 || cores < 4) return 'low'
  if (/rtx|radeon rx (6|7|9)\d{3}|apple m\d+ (pro|max|ultra)|arc\(?t?m?\)? [ab]7/.test(gpu)) return 'ultra'
  if (/geforce|gtx|radeon rx|apple|arc/.test(gpu)) return 'high'
  return 'medium'
}

/** Fluidez sin tirones incluso en pantallas de 50 Hz, y tiempo de GPU con el que se puede recuperar resolución. */
const MIN_STEADY = 48, RECOVER_MS = 12

/**
 * Resolución dinámica: baja o sube la escala de píxeles según el tiempo medio
 * de fotograma, con histéresis para no oscilar.
 */
export class DynamicResolution {
  scale = 1
  /** Media de la última ventana medida; nula mientras no se completa una. */
  fps: number | null = null
  private acc = 0
  private frames = 0
  private cooldown = 2
  private stalls = 0
  /** Devuelve la nueva escala si cambió. `gpu`: milisegundos medidos, o nulo si el navegador no los da. */
  sample(dt: number, gpu: number | null = null): number | null {
    this.fps = null
    // Un salto suelto es una pestaña inactiva o una carga; varios seguidos, un equipo lento.
    if (dt > 0.25 && ++this.stalls < 4) return null
    if (dt <= 0.25) this.stalls = 0
    this.acc += dt
    this.frames++
    if (this.acc < 1.2) return null
    const fps = this.frames / this.acc
    this.acc = 0
    this.frames = 0
    this.fps = fps
    if (this.cooldown-- > 0) return null
    const prev = this.scale
    if (fps < 45) this.scale = Math.max(0.5, this.scale - (fps < 28 ? 0.2 : 0.1))
    // Una pantalla de 50 o 56 Hz nunca llega a 57 fps: ahí decide el tiempo de GPU.
    else if ((fps > 57 || (fps > MIN_STEADY && gpu !== null && gpu < RECOVER_MS)) && this.scale < 1) this.scale = Math.min(1, this.scale + 0.05)
    if (this.scale === prev) return null
    this.cooldown = this.scale > prev ? 4 : 1
    return this.scale
  }
}

/** Tiempo de GPU con el que cabe el nivel siguiente, que cuesta cerca del doble, dentro de 16,7 ms. */
const HEADROOM_MS = 6.5
/** Ventanas de 1,2 s seguidas para decidir, y segundos de reposo tras cada cambio. */
const SLOW = 5, EASY = 12, REST = 20

/**
 * Nivel de la calidad automática. Baja cuando ni reduciendo la resolución se alcanza una fluidez
 * aceptable y sube cuando la GPU, medida, va sobrada. Un nivel que ya falló no se repite.
 */
export class AutoQuality {
  private slow = 0
  private easy = 0
  private since = 0
  private raised = false
  private ceiling: number
  constructor(detected: QualityName) {
    // Como mucho un nivel sobre el detectado: los siguientes obligan a descargar mapas enormes.
    this.ceiling = Math.min(LEVELS.indexOf('ultra'), LEVELS.indexOf(detected) + 1)
  }
  /** Una ventana de medida. `gpu` es nulo si el navegador no permite medirla: entonces nunca se pasa del nivel actual. */
  sample(level: QualityName, fps: number, scale: number, gpu: number | null, now: number): QualityName | null {
    const k = LEVELS.indexOf(level)
    this.slow = scale <= 0.6 && fps < 40 ? this.slow + 1 : 0
    this.easy = scale >= 1 && fps > MIN_STEADY && gpu !== null && gpu < HEADROOM_MS ? this.easy + 1 : 0
    if (this.slow >= SLOW && k > 0) {
      if (this.raised) this.ceiling = k - 1
      return this.change(k - 1, false, now)
    }
    if (this.easy >= EASY && k < this.ceiling && now - this.since > REST) return this.change(k + 1, true, now)
    return null
  }
  private change(k: number, up: boolean, now: number): QualityName {
    this.slow = this.easy = 0
    this.since = now
    this.raised = up
    return LEVELS[k]!
  }
}
