import { AnimatePresence, motion } from 'framer-motion'
import { Crosshair, Orbit, Rocket, Satellite, Sparkles, Star, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { getBody, isWorld, thumbOf, type BodyKind } from '@/data'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'

const KIND_ICON: Record<BodyKind, LucideIcon> = { star: Star, planet: Orbit, dwarf: Orbit, tno: Orbit, moon: Orbit, asteroid: Crosshair, comet: Sparkles, interstellar: Sparkles, probe: Rocket, station: Satellite }

/** Miniatura del cuerpo o icono de su categoría. */
export function BodyIcon({ id, size = 28 }: { id: string; size?: number }) {
  const src = thumbOf(id)
  const b = getBody(id)
  if (src) return <img src={src} alt="" width={size} height={size} draggable={false} className="shrink-0" style={{ width: size, height: size }} />
  // Sin mapa real no hay miniatura: una esfera de su color, achatada si el cuerpo lo es.
  if (isWorld(b)) {
    const flat = b.axesKm ? Math.max(0.55, b.axesKm[1] / b.axesKm[0]) : 1
    return <span className="grid shrink-0 place-items-center" style={{ width: size, height: size }}><span className="rounded-full" style={{ width: size * 0.9, height: size * 0.9 * flat, background: `radial-gradient(circle at 34% 34%, ${b.color}, color-mix(in srgb, ${b.color} 45%, #05070d) 62%, #05070d 100%)` }} /></span>
  }
  const I = KIND_ICON[b.kind]
  return <span className="grid shrink-0 place-items-center" style={{ width: size, height: size, color: b.color }}><I size={size * 0.6} strokeWidth={1.6} /></span>
}

export function IconButton({ icon: I, label, on, expanded, onClick, disabled, side = 'bottom', className = '' }: { icon: LucideIcon; label: string; on?: boolean; expanded?: boolean; disabled?: boolean; onClick: () => void; side?: 'bottom' | 'right' | 'top'; className?: string }) {
  const pos = side === 'right' ? 'left-full top-1/2 ml-3 -translate-y-1/2' : side === 'top' ? 'bottom-full left-1/2 mb-2 -translate-x-1/2' : 'top-full left-1/2 mt-2 -translate-x-1/2'
  return (
    <button type="button" className={`icon-btn group relative ${className}`} aria-label={label} aria-pressed={on} aria-expanded={expanded} disabled={disabled} onClick={onClick}>
      <I size={18} strokeWidth={1.7} />
      <span aria-hidden className={`pointer-events-none absolute z-50 hidden rounded-lg bg-deep/95 px-2 py-1 text-xs whitespace-nowrap text-snow opacity-0 transition-opacity delay-200 group-hover:opacity-100 [@media(hover:hover)]:block ${pos}`}>{label}</span>
    </button>
  )
}

/** Flechas, Inicio y Fin para grupos de pestañas u opciones: mueven el foco y activan. */
export function arrowNav(e: ReactKeyboardEvent<HTMLElement>): void {
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=tab],[role=radio]')]
  const i = items.indexOf(e.target as HTMLElement)
  const to = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : null
  if (i < 0 || to === null) return
  e.preventDefault()
  e.stopPropagation()
  const next = items[(to + items.length) % items.length]!
  next.focus()
  next.click()
}

/** Número que cuenta hasta su valor al aparecer. */
export function Counter({ value, format }: { value: number; format: (v: number) => string }) {
  const [v, setV] = useState(value * 0.2)
  const from = useRef(value * 0.2)
  useEffect(() => {
    if (useApp.getState().reducedMotion) { from.current = value; setV(value); return }
    let raf = 0
    const t0 = performance.now()
    const a = from.current
    const step = (t: number): void => {
      const k = Math.min(1, (t - t0) / 700)
      const x = a + (value - a) * (1 - (1 - k) ** 3)
      from.current = x
      setV(k === 1 ? value : x)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <span className="tnum">{format(v)}</span>
}

export function Bar({ value, color = 'var(--color-electric)', delay = 0 }: { value: number; color?: string; delay?: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0.6, Math.min(100, value * 100))}%` }} transition={{ duration: 0.8, delay, ease: [0.2, 0.8, 0.2, 1] }} />
    </div>
  )
}

export function Dialog({ open, title, onClose, children, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const { t } = useT()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('[data-autofocus],input,button')?.focus()
    const trap = (e: KeyboardEvent): void => {
      if (e.key !== 'Tab' || !ref.current) return
      const f = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,a[href]')]
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
    }
    addEventListener('keydown', trap)
    return () => { removeEventListener('keydown', trap); prev?.focus?.() }
  }, [open])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="pointer-events-auto fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] place-items-center bg-void/55 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`glass flex max-h-[86dvh] w-full flex-col rounded-2xl ${wide ? 'max-w-3xl' : 'max-w-md'}`} initial={{ y: 18, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 10, scale: 0.99 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }}>
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <h2 className="font-display text-lg font-medium">{title}</h2>
              <button type="button" className="icon-btn -mr-2" aria-label={t('close')} onClick={onClose}><X size={18} /></button>
            </div>
            <div className="overflow-y-auto px-6 pb-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Toggle({ label, note, on, onChange }: { label: string; note?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 py-2 text-left">
      <span><span className="block">{label}</span>{note && <span className="block text-xs text-mist">{note}</span>}</span>
      <span className={`relative h-5.5 w-10 shrink-0 rounded-full transition-colors ${on ? 'bg-electric' : 'bg-white/15'}`}>
        <span className={`absolute top-0.75 h-4 w-4 rounded-full bg-white transition-[left] ${on ? 'left-5.25' : 'left-0.75'}`} />
      </span>
    </button>
  )
}

export function useMedia(query: string): boolean {
  const [m, setM] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const q = matchMedia(query)
    const f = (): void => setM(q.matches)
    f()
    q.addEventListener('change', f)
    return () => q.removeEventListener('change', f)
  }, [query])
  return m
}
/** Cierra menús al pulsar fuera de ellos. */
export function useOutside(ref: RefObject<HTMLElement | null>, active: boolean, close: () => void): void {
  const cb = useRef(close)
  cb.current = close
  useEffect(() => {
    if (!active) return
    const f = (e: PointerEvent): void => { if (!ref.current?.contains(e.target as Node)) cb.current() }
    addEventListener('pointerdown', f, true)
    return () => removeEventListener('pointerdown', f, true)
  }, [active, ref])
}
/** Móvil apaisado: no hay alto para una ficha inferior y se abre al lado. */
export const useShort = (): boolean => useMedia('(max-width: 899px) and (max-height: 500px)')
export const useCompact = (): boolean => useMedia('(max-width: 899px)')
