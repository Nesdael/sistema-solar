/** Aviso de versión nueva. Nunca recarga sin permiso. */
import { RefreshCw, X } from 'lucide-react'
import { useState } from 'react'
import { useT } from '@/i18n'
import { applyUpdate, usePwa } from '@/pwa/install'
import { useApp } from '@/store/useApp'

export function UpdateNote() {
  const { l } = useT(), update = usePwa((s) => s.update), [later, setLater] = useState(false), busy = useApp((s) => !!(s.travel || s.photo || s.clean || s.cine || s.tour))
  if (!update || later || busy) return null
  return (
    <div role="status" className="glass fixed top-32 left-1/2 z-45 flex w-max max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2 rounded-2xl py-1.5 pr-1.5 pl-4">
      <span>{l(['Hay una versión nueva', 'A new version is ready'])}</span>
      <button type="button" className="chip" onClick={applyUpdate}><RefreshCw size={14} />{l(['Actualizar', 'Update'])}</button>
      <button type="button" className="icon-btn" aria-label={l(['Más tarde', 'Later'])} onClick={() => setLater(true)}><X size={16} /></button>
    </div>
  )
}
