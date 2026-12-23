import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { getBody } from '@/data'
import { metrics, type SceneProbe } from '@/engine/metrics'
import { LEVELS } from '@/engine/quality'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'

interface Sample { fps: number; mean: number; p95: number; probe: SceneProbe | null }
const W = 232, H = 40
/** Tope de la gráfica en ms: dos fotogramas a 60 fps y algo más. */
const TOP = 40

/** Medidas reales del motor. Se abre con F3 o desde Configuración. */
export default function Diagnostics() {
  const { t, l, lang } = useT()
  const graph = useRef<HTMLCanvasElement>(null)
  const [s, setS] = useState<Sample>(() => ({ ...metrics.frames(), probe: null }))
  const quality = useApp((x) => x.quality)
  const resolved = useApp((x) => x.resolved)

  useEffect(() => {
    const read = (): void => {
      if (document.hidden) return
      setS({ ...metrics.frames(), probe: metrics.probe?.() ?? null })
      const c = graph.current, g = c?.getContext('2d')
      if (!c || !g) return
      const r = Math.min(2, devicePixelRatio)
      c.width = W * r
      c.height = H * r
      g.scale(r, r)
      g.fillStyle = 'rgba(148,163,184,.35)'
      g.fillRect(0, H - (16.7 / TOP) * H, W, 1)
      const n = metrics.times.length, bar = W / n
      for (let i = 0; i < metrics.count; i++) {
        const ms = metrics.times[(metrics.head - metrics.count + i + n) % n]!
        const h = Math.min(1, ms / TOP) * H
        g.fillStyle = ms > 34 ? '#fca5a5' : ms > 20 ? '#fcd34d' : '#22d3ee'
        g.fillRect((n - metrics.count + i) * bar, H - h, bar, h)
      }
    }
    read()
    const id = setInterval(read, 500)
    return () => clearInterval(id)
  }, [])

  const num = (x: number, d = 0): string => new Intl.NumberFormat(lang, { minimumFractionDigits: d, maximumFractionDigits: d }).format(x)
  const ms = (x: number): string => `${num(x, 1)} ms`
  const mb = (x: number): string => `${num(x / 1048576)} MB`
  const p = s.probe
  const rows: [string, string][] = [
    [t('dFrame'), `${ms(s.mean)} · p95 ${ms(s.p95)}`],
    [t('dSim'), ms(metrics.sim)],
    [t('dCpu'), ms(metrics.cpu)],
    [t('dGpu'), metrics.gpu === null ? t(metrics.gpuSupported ? 'dMeasuring' : 'dUnavailable') : ms(metrics.gpu)],
    [t('dCalls'), num(metrics.calls)],
    [t('dTriangles'), num(metrics.triangles)],
    ...(p ? [
      [t('dGeometries'), num(p.geometries)],
      [t('dTextures'), num(p.textures)],
      [t('dObjects'), `${num(p.active)} / ${num(p.objects)}`],
      [t('dGpuMem'), `≈ ${mb(p.gpuBytes)}`],
      [t('dHeap'), p.heap === null ? t('dUnavailable') : mb(p.heap)],
      [t('dResolution'), `${p.width} × ${p.height}`],
      ['DPR', `${num(p.dpr, 2)} (${num(metrics.scale * 100)} %)`],
      [t('dLod'), `${l(getBody(p.detail.id).name)} · ${p.detail.map ? `${num(p.detail.map / 1024)}K · ` : ''}${p.detail.segments} seg.`],
    ] as [string, string][] : []),
    [t('quality'), `${quality === 'auto' ? 'Auto · ' : ''}${t(resolved)} (${LEVELS.indexOf(resolved) + 1}/${LEVELS.length})`],
  ]
  return (
    <section aria-label={t('diagnostics')} className="glass pointer-events-auto w-[264px] rounded-2xl px-4 pt-3 pb-3.5 text-xs">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-medium">{t('diagnostics')}</h2>
        <button type="button" className="icon-btn -mr-2 h-7 w-7" aria-label={t('close')} onClick={() => useApp.setState({ diagnostics: false })}><X size={15} /></button>
      </div>
      <p className="tnum font-display text-2xl leading-none font-medium">{num(s.fps)} <span className="text-xs font-normal text-mist">FPS</span></p>
      <canvas ref={graph} aria-hidden className="mt-2 block" style={{ width: W, height: H }} />
      <dl className="mt-2">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-[2.5px]"><dt className="text-mist">{k}</dt><dd className="tnum text-right">{v}</dd></div>)}
      </dl>
    </section>
  )
}
