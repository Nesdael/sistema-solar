/** Mediciones reales por fotograma, para el panel de diagnóstico y la calidad automática. */
const SIZE = 180

/** Constantes de EXT_disjoint_timer_query_webgl2. */
const TIME_ELAPSED = 0x88bf, GPU_DISJOINT = 0x8fbb

export interface SceneProbe {
  width: number; height: number; dpr: number
  geometries: number; textures: number; programs: number
  /** Mallas y nubes de puntos visibles, y total montado. */
  active: number; objects: number
  /** Bytes calculados a partir de tamaños y formatos: WebGL no permite medirlos. */
  gpuBytes: number
  /** Montón de JavaScript; solo lo ofrecen los navegadores Chromium. */
  heap: number | null
  detail: { id: string; map: number | null; segments: number }
}

/** Tiempo real de GPU con consultas asíncronas. No existe en todos los navegadores. */
class GpuTimer {
  private readonly ext: unknown
  private readonly pending: WebGLQuery[] = []
  private readonly free: WebGLQuery[] = []
  private active = false
  constructor(private readonly gl: WebGL2RenderingContext) { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') }
  get available(): boolean { return !!this.ext }
  begin(): void {
    // Con varias consultas sin resolver, la GPU va retrasada: se espera en lugar de acumular más.
    if (!this.ext || this.pending.length > 5) return
    const q = this.free.pop() ?? this.gl.createQuery()
    if (!q) return
    this.gl.beginQuery(TIME_ELAPSED, q)
    this.pending.push(q)
    this.active = true
  }
  end(): void {
    if (!this.active) return
    this.active = false
    this.gl.endQuery(TIME_ELAPSED)
  }
  /** Milisegundos de la consulta más antigua ya resuelta, o nada. */
  poll(): number | null {
    const q = this.pending[0]
    if (!q || !this.gl.getQueryParameter(q, this.gl.QUERY_RESULT_AVAILABLE)) return null
    this.pending.shift()
    this.free.push(q)
    // Un cambio de frecuencia o de contexto invalida la medida.
    if (this.gl.getParameter(GPU_DISJOINT)) return null
    return (this.gl.getQueryParameter(q, this.gl.QUERY_RESULT) as number) / 1e6
  }
}

const smooth = (prev: number, x: number): number => (prev ? prev + (x - prev) * 0.08 : x)

export const metrics = {
  /** Últimos intervalos entre fotogramas, en ms (búfer circular). */
  times: new Float32Array(SIZE),
  head: 0,
  count: 0,
  /** JavaScript de simulación y cámara, y de todo el fotograma. */
  sim: 0,
  cpu: 0,
  gpu: null as number | null,
  gpuSupported: false,
  calls: 0,
  triangles: 0,
  /** Factor de la resolución dinámica. */
  scale: 1,
  /** Densidad de píxeles aplicada; el lienzo la conserva si React lo vuelve a pintar. */
  dpr: 0,
  /** Durante una fotografía o un vídeo no se cambia la resolución. */
  frozen: false,
  probe: null as (() => SceneProbe) | null,
  timer: null as GpuTimer | null,
  t0: 0,

  attach(gl: WebGL2RenderingContext): void {
    this.timer = new GpuTimer(gl)
    this.gpuSupported = this.timer.available
    this.reset()
  },
  /** Al cambiar de calidad las medidas anteriores dejan de valer. */
  reset(): void { this.head = this.count = this.sim = this.cpu = 0; this.gpu = null },
  begin(interval: number, gpu: boolean): void {
    this.times[this.head] = interval * 1000
    this.head = (this.head + 1) % SIZE
    this.count = Math.min(SIZE, this.count + 1)
    this.t0 = performance.now()
    const ms = this.timer?.poll()
    if (ms != null) this.gpu = smooth(this.gpu ?? 0, ms)
    if (gpu) this.timer?.begin()
  },
  simulated(): void { this.sim = smooth(this.sim, performance.now() - this.t0) },
  end(calls: number, triangles: number): void {
    this.timer?.end()
    this.cpu = smooth(this.cpu, performance.now() - this.t0)
    this.calls = calls
    this.triangles = triangles
  },
  frames(): { fps: number; mean: number; p95: number } {
    return summarize(this.times.subarray(0, this.count))
  },
}

export function summarize(times: Float32Array): { fps: number; mean: number; p95: number } {
  if (!times.length) return { fps: 0, mean: 0, p95: 0 }
  const s = times.slice().sort()
  const mean = s.reduce((a, b) => a + b, 0) / s.length
  return { fps: 1000 / mean, mean, p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]! }
}
