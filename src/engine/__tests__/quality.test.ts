import { describe, expect, it } from 'vitest'
import { summarize } from '../metrics'
import { AutoQuality, DynamicResolution, LEVELS, QUALITY, type QualityName } from '../quality'

/** Repite una medida cada 1,2 s hasta que el nivel cambia o se agota el tiempo. */
function run(a: AutoQuality, level: QualityName, fps: number, scale: number, gpu: number | null, from: number, seconds: number): { level: QualityName; at: number } | null {
  for (let t = from; t < from + seconds; t += 1.2) {
    const next = a.sample(level, fps, scale, gpu, t)
    if (next) return { level: next, at: t }
  }
  return null
}

describe('calidad automática', () => {
  it('sube un nivel cuando la GPU va sobrada, y no más', () => {
    const a = new AutoQuality('medium')
    const up = run(a, 'medium', 60, 1, 4, 0, 60)
    expect(up?.level).toBe('high')
    expect(run(a, 'high', 60, 1, 2, up!.at, 300)).toBeNull()
  })
  it('no sube sin margen, con resolución reducida o sin poder medir la GPU', () => {
    expect(run(new AutoQuality('medium'), 'medium', 60, 1, 9, 0, 120)).toBeNull()
    expect(run(new AutoQuality('medium'), 'medium', 60, 0.8, 4, 0, 120)).toBeNull()
    expect(run(new AutoQuality('medium'), 'medium', 60, 1, null, 0, 120)).toBeNull()
  })
  it('baja si ni con menos resolución hay fluidez, pero no por un tirón suelto', () => {
    const a = new AutoQuality('high')
    expect(run(a, 'high', 30, 0.5, 30, 0, 4)).toBeNull()
    a.sample('high', 60, 0.5, 10, 5)
    expect(run(a, 'high', 30, 0.5, 30, 6, 30)?.level).toBe('medium')
    expect(run(new AutoQuality('minimal'), 'minimal', 10, 0.5, null, 0, 60)).toBeNull()
  })
  it('no repite un nivel que ya falló', () => {
    const a = new AutoQuality('medium')
    const up = run(a, 'medium', 60, 1, 4, 0, 60)!
    const down = run(a, up.level, 25, 0.5, 30, up.at, 60)!
    expect(down.level).toBe('medium')
    expect(run(a, 'medium', 60, 1, 4, down.at, 600)).toBeNull()
  })
  it('nunca elige el nivel cinematográfico', () => {
    expect(run(new AutoQuality('ultra'), 'ultra', 60, 1, 1, 0, 600)).toBeNull()
  })
})

describe('resolución dinámica', () => {
  const feed = (d: DynamicResolution, dt: number, seconds: number, gpu: number | null = null): void => { for (let t = 0; t < seconds; t += dt) d.sample(dt, gpu) }
  it('baja con pocos fps, sin pasar del mínimo, y se recupera', () => {
    const d = new DynamicResolution()
    feed(d, 1 / 25, 30)
    expect(d.scale).toBe(0.5)
    feed(d, 1 / 60, 120)
    expect(d.scale).toBe(1)
  })
  it('en una pantalla de 56 Hz se recupera solo si la GPU va sobrada', () => {
    const d = new DynamicResolution()
    feed(d, 1 / 25, 30)
    feed(d, 1 / 56, 120)
    expect(d.scale).toBe(0.5)
    feed(d, 1 / 56, 120, 15)
    expect(d.scale).toBe(0.5)
    feed(d, 1 / 56, 120, 7)
    expect(d.scale).toBe(1)
  })
  it('ignora el salto de volver a una pestaña inactiva', () => {
    const d = new DynamicResolution()
    feed(d, 1 / 60, 10)
    d.sample(30)
    feed(d, 1 / 60, 10)
    expect(d.scale).toBe(1)
  })
})

it('cada nivel exige al menos tanto como el anterior', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    const a = QUALITY[LEVELS[i - 1]!], b = QUALITY[LEVELS[i]!]
    for (const k of ['dpr', 'segments', 'maxTexture', 'asteroids', 'kuiper', 'stars', 'dust', 'msaa', 'atmosphereSteps', 'ringRocks', 'noiseOctaves'] as const) expect(b[k]).toBeGreaterThanOrEqual(a[k])
  }
})

it('resume los tiempos de fotograma', () => {
  const r = summarize(Float32Array.from([...Array<number>(19).fill(10), 60]))
  expect(r.mean).toBeCloseTo(12.5)
  expect(r.fps).toBeCloseTo(80)
  expect(r.p95).toBe(60)
  expect(summarize(new Float32Array(0)).fps).toBe(0)
})
