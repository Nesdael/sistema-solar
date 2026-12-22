import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { sfx } from '@/audio/audio'
import { getBody } from '@/data'
import { toggleXray } from '@/engine/actions'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'

export function XrayPanel() {
  const { t, l, lang } = useT()
  const x = useApp((s) => s.xray)
  const set = useApp((s) => s.set)
  if (!x) return null
  const b = getBody(x.body)
  const layers = b.layers ?? []
  return (
    <>
      <header className="flex items-start justify-between px-5 pt-5 pb-3 max-[899px]:pt-0">
        <div><h2 className="font-display text-2xl font-medium">{l(b.name)}</h2><p className="text-mist">{t('xray')}</p></div>
        <button type="button" className="icon-btn -mr-1.5" aria-label={t('close')} onClick={() => toggleXray(x.body)}><X size={18} /></button>
      </header>
      <div className="flex-1 overflow-y-auto px-5 pb-5">
        <label className="mb-3 flex items-center gap-3 text-mist">{t('opening')}<input type="range" min={0.4} max={3.1} step={0.01} value={x.angle} onChange={(e) => set({ xray: { ...x, angle: +e.target.value } })} className="flex-1" /></label>
        <p className="mb-2 text-xs text-mist">{t('pickLayer')}</p>
        <ul className="space-y-1">
          {[...layers.keys()].reverse().map((i) => {
            const y = layers[i]!
            const on = x.layer === i
            const inner = i ? layers[i - 1]!.r : 0
            return (
              <li key={i} className={`rounded-xl transition-colors ${on ? 'bg-white/8' : 'hover:bg-white/5'}`}>
                <button type="button" aria-expanded={on} className="flex w-full items-center gap-3 px-3 py-2.5 text-left" onClick={() => { sfx('click'); set({ xray: { ...x, layer: on ? null : i } }) }}>
                  <span className="h-5 w-5 shrink-0 rounded-full" style={{ background: y.color, boxShadow: y.glow > 0.3 ? `0 0 12px ${y.color}88` : undefined }} />
                  <span className="flex-1">{l(y.name)}</span>
                  <span className="tnum text-xs text-mist">{Math.round(inner * 100)}–{Math.round(y.r * 100)} %</span>
                </button>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div className="overflow-hidden" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}>
                      <dl className="space-y-1.5 px-3 pb-3 pl-11"><div><dt className="text-xs text-mist">{t('composition')}</dt><dd>{l(y.comp)}</dd></div><div><dt className="text-xs text-mist">{t('temperature')}</dt><dd>{l(y.temp)}</dd></div><dd className="text-snow/85">{l(y.note)}</dd></dl>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-mist">{t('layerNote')} {lang === 'es' ? 'Los porcentajes indican el radio desde el centro.' : 'Percentages indicate radius from the center.'}</p>
      </div>
    </>
  )
}
