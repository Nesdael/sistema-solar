import { Check, Copy, Share2 } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { sfx } from '@/audio/audio'
import type { L } from '@/data/types'
import { LINKS, shareLink } from '@/engine/link'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { Toggle } from './common'

export const SHARE = {
  title: ['Compartir esta vista', 'Share this view'], intro: ['Quien abra el enlace verá lo mismo que tú.', 'Anyone who opens the link will see what you see.'],
  date: ['Fecha de la simulación', 'Simulation date'], dateNote: ['Sin ella, se abrirá en la fecha actual.', 'Without it, it opens on the current date.'], camera: ['Posición de la cámara', 'Camera position'],
  display: ['Órbitas y nombres, como los tienes ahora', 'Orbits and names, as you have them now'], link: ['Enlace', 'Link'], copy: ['Copiar enlace', 'Copy link'], copied: ['Copiado', 'Copied'], send: ['Enviar…', 'Send…'],
  manual: ['Copia el enlace a mano: el navegador no ha dado permiso.', 'Copy the link by hand: the browser did not allow it.'],
} as const satisfies Record<string, L>

export function Share() {
  const { l } = useT()
  const live = useApp((s) => s.live), scale = useApp((s) => s.scale)
  const [date, setDate] = useState(!live), [camera, setCamera] = useState(true), [display, setDisplay] = useState(false)
  const [done, setDone] = useState<'copied' | 'manual' | null>(null)
  const field = useRef<HTMLInputElement>(null)
  // Se calcula al abrir y al cambiar una opción: la cámara no se mueve con el diálogo abierto.
  const url = useMemo(() => shareLink({ date, camera, display }), [date, camera, display])
  const change = (f: (v: boolean) => void) => (v: boolean): void => { f(v); setDone(null) }
  const copy = async (): Promise<void> => {
    try { await navigator.clipboard.writeText(url); setDone('copied'); sfx('select') } catch { field.current?.select(); setDone('manual') }
  }
  if (!LINKS) return null
  return (
    <>
      <p className="mb-2 text-mist">{l(SHARE.intro)}</p>
      <Toggle label={l(SHARE.date)} note={l(SHARE.dateNote)} on={date} onChange={change(setDate)} />
      {scale !== 'compare' && <Toggle label={l(SHARE.camera)} on={camera} onChange={change(setCamera)} />}
      <Toggle label={l(SHARE.display)} on={display} onChange={change(setDisplay)} />
      <input ref={field} readOnly value={url} aria-label={l(SHARE.link)} onFocus={(e) => e.target.select()} className="mt-3 h-10 w-full rounded-lg border border-white/15 bg-deep px-3 text-xs text-snow select-text" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="chip chip-primary" onClick={() => void copy()}>{done === 'copied' ? <Check size={15} /> : <Copy size={15} />}{l(done === 'copied' ? SHARE.copied : SHARE.copy)}</button>
        {'share' in navigator && <button type="button" className="chip" onClick={() => void navigator.share({ title: document.title, url }).catch(() => undefined)}><Share2 size={15} />{l(SHARE.send)}</button>}
      </div>
      <p role="status" className="mt-2 text-xs text-mist">{done === 'manual' ? l(SHARE.manual) : done === 'copied' ? <span className="sr-only">{l(SHARE.copied)}</span> : null}</p>
    </>
  )
}
