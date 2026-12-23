/** Detección de capacidades y ajustes gráficos. */
export type QualityName = 'low' | 'medium' | 'high' | 'ultra'
export type QualitySetting = QualityName | 'auto'

export interface QualityConfig {
  dpr: number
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
  msaa: number
  atmosphereSteps: number
  ringRocks: number
  noiseOctaves: number
}

export const QUALITY: Record<QualityName, QualityConfig> = {
  low: { dpr: 1, segments: 48, maxTexture: 1024, asteroids: 900, kuiper: 1500, stars: 9000, dust: 200, bloom: false, flare: false, dof: false, msaa: 0, atmosphereSteps: 5, ringRocks: 1200, noiseOctaves: 3 },
  medium: { dpr: 1.25, segments: 72, maxTexture: 2048, asteroids: 2500, kuiper: 4000, stars: 16000, dust: 400, bloom: true, flare: true, dof: false, msaa: 0, atmosphereSteps: 8, ringRocks: 3000, noiseOctaves: 4 },
  high: { dpr: 1.75, segments: 112, maxTexture: 4096, asteroids: 5000, kuiper: 8000, stars: 42000, dust: 700, bloom: true, flare: true, dof: true, msaa: 4, atmosphereSteps: 12, ringRocks: 6000, noiseOctaves: 5 },
  ultra: { dpr: 2, segments: 180, maxTexture: 8192, asteroids: 9000, kuiper: 14000, stars: 42000, dust: 1000, bloom: true, flare: true, dof: true, msaa: 8, atmosphereSteps: 16, ringRocks: 10000, noiseOctaves: 6 },
}

export const lowerQuality = (q: QualityName): QualityName => (q === 'ultra' ? 'high' : q === 'high' ? 'medium' : 'low')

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

/**
 * Resolución dinámica: baja o sube la escala de píxeles según el tiempo medio
 * de fotograma, con histéresis para no oscilar.
 */
export class DynamicResolution {
  scale = 1
  private acc = 0
  private frames = 0
  private cooldown = 2
  private stalls = 0
  private slow = 0
  /** Ni la resolución mínima basta: conviene bajar un nivel de calidad. */
  get struggling(): boolean { return this.slow >= 8 }
  /** Devuelve la nueva escala si cambió. */
  sample(dt: number): number | null {
    // Un salto suelto es una pestaña inactiva o una carga; varios seguidos, un equipo lento.
    if (dt > 0.25 && ++this.stalls < 4) return null
    if (dt <= 0.25) this.stalls = 0
    this.acc += dt
    this.frames++
    if (this.acc < 1.2) return null
    const fps = this.frames / this.acc
    this.acc = 0
    this.frames = 0
    if (this.cooldown-- > 0) return null
    this.slow = this.scale <= 0.5 && fps < 28 ? this.slow + 1 : 0
    const prev = this.scale
    if (fps < 45) this.scale = Math.max(0.5, this.scale - (fps < 28 ? 0.2 : 0.1))
    else if (fps > 57 && this.scale < 1) this.scale = Math.min(1, this.scale + 0.05)
    if (this.scale === prev) return null
    this.cooldown = this.scale > prev ? 4 : 1
    return this.scale
  }
}
