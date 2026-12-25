/** Piezas comunes de los paneles del laboratorio. */
import { useState } from 'react'
import { useT } from '@/i18n'

export const Row = ({ label, value, hot }: { label: string; value: string; hot?: boolean | undefined }) => <div className="flex items-baseline justify-between gap-3"><dt className="text-mist">{label}</dt><dd className={`tnum shrink-0 text-right ${hot ? 'text-[#ffb84d]' : ''}`}>{value}</dd></div>
export const Part = ({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) => <details open={open} className="mt-3 border-t border-white/8 pt-3"><summary className="cursor-pointer text-snow/90">{title}</summary><div className="mt-2">{children}</div></details>

/** Campo numérico: se aplica al salir o con Intro, para poder escribir con calma. */
export function Num({ label, value, suffix, onSet, min, max }: { label: string; value: number; suffix: string; onSet: (v: number) => void; min?: number; max?: number }) {
  const { lang } = useT()
  const show = String(+value.toPrecision(5)), [text, setText] = useState<string | null>(null)
  const apply = (): void => { if (text === null) return; const v = Number(text.replace(',', '.')); setText(null); if (text.trim() && Number.isFinite(v)) { const x = Math.max(min ?? -Infinity, Math.min(max ?? Infinity, v)); if (x !== +show) onSet(x) } }
  return (
    <label className="flex items-center justify-between gap-2"><span className="min-w-0 text-mist">{label}</span>
      <span className="flex shrink-0 items-center gap-1.5"><input inputMode="decimal" value={text ?? (lang === 'es' ? show.replace('.', ',') : show)} onFocus={(e) => { setText(e.target.value); e.target.select() }} onChange={(e) => setText(e.target.value)} onBlur={apply} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { e.stopPropagation(); setText(null) } }} className="tnum w-24 rounded-lg border border-white/15 bg-black/25 px-2 py-1 text-right" /><span className="w-14 text-xs text-mist">{suffix}</span></span>
    </label>
  )
}
/** Texto que se aplica al salir o con Intro. */
export function Word({ label, value, holder, onSet }: { label: string; value: string; holder?: string; onSet: (v: string) => void }) {
  const [text, setText] = useState<string | null>(null)
  return <input aria-label={label} placeholder={holder} maxLength={40} value={text ?? value} onFocus={() => setText(value)} onChange={(e) => setText(e.target.value)} onBlur={() => { const v = text?.trim(); setText(null); if (v !== undefined && v !== value) onSet(v) }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { e.stopPropagation(); setText(null) } }} className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/25 px-2.5 py-1.5" />
}
