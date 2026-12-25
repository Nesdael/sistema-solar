/** Ajustes de la aplicación instalada y de los mandos. */
import { Download, Gamepad2, RotateCcw, Trash2, X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import type { L } from '@/data/types'
import { resetPad, rumble, setPad, usePad } from '@/engine/gamepad'
import { buttonName, PAD_ACTIONS, PAD_IDS, PAD_SETS } from '@/engine/padMap'
import { useT } from '@/i18n'
import { clearSaved, countSaved, install, isApple, saveAll, stopSaving, supported, usePwa } from '@/pwa/install'
import { Toggle } from './common'

const Note = ({ children }: { children: ReactNode }) => <p className="text-xs leading-relaxed text-mist">{children}</p>

export function AppSettings() {
  const { l, lang } = useT(), s = usePwa(), mb = (n: number): string => `${Math.round(n / 1e6).toLocaleString(lang)} MB`
  useEffect(() => { if (s.ready) void countSaved().catch(() => undefined) }, [s.ready])
  if (!supported()) return <Note>{l(['Este navegador no permite instalar la aplicación ni usarla sin conexión.', 'This browser cannot install the app or use it offline.'])}</Note>
  return (
    <>
      {s.installed ? <Note>{l(['Ya la estás usando como aplicación.', 'You are already using it as an app.'])}</Note>
        : s.canInstall ? <button type="button" className="chip" onClick={() => void install()}><Download size={15} />{l(['Instalar ORBITA', 'Install ORBITA'])}</button>
          : <Note>{l(isApple() ? ['Para instalarla en este dispositivo, pulsa Compartir y luego «Añadir a pantalla de inicio».', 'To install it on this device, tap Share and then “Add to Home Screen”.'] : ['Para instalarla, busca la opción «Instalar» en el menú del navegador, si la ofrece.', 'To install it, look for “Install” in the browser menu, if it offers it.'])}</Note>}
      <h3 className="mt-5 mb-1 font-display font-medium">{l(['Sin conexión', 'Offline'])}</h3>
      {!s.ready ? <Note>{l(['Preparando…', 'Getting ready…'])}</Note> : <>
        <Note>{l(['Lo que ya has visto se guarda solo. Para tener todos los mapas, descárgalos.', 'What you have already seen is saved automatically. To have every map, download them.'])}</Note>
        {s.saved !== null && <p className="tnum mt-2 text-xs">{l([`Guardado: ${mb(s.saved)} de ${mb(s.total)}`, `Saved: ${mb(s.saved)} of ${mb(s.total)}`])}</p>}
        {s.saving !== null ? <div className="mt-2 flex items-center gap-3"><div role="progressbar" aria-label={l(['Descarga', 'Download'])} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.saving * 100)} className="h-1.5 flex-1 overflow-hidden rounded bg-white/12"><div className="h-full rounded bg-cyan" style={{ width: `${s.saving * 100}%` }} /></div><span className="tnum text-xs">{Math.round(s.saving * 100)} %</span><button type="button" className="icon-btn" aria-label={l(['Cancelar la descarga', 'Cancel the download'])} onClick={stopSaving}><X size={16} /></button></div>
          : <div className="mt-2 flex flex-wrap gap-1.5">
            {s.saved !== null && s.saved < s.total && <button type="button" className="chip" disabled={s.offline} onClick={() => void saveAll()}><Download size={15} />{l([`Descargar todo (${mb(s.total - s.saved)})`, `Download all (${mb(s.total - s.saved)})`])}</button>}
            {!!s.saved && <button type="button" className="chip" onClick={() => void clearSaved()}><Trash2 size={15} />{l(['Borrar lo guardado', 'Delete saved files'])}</button>}
          </div>}
        {s.failed && <p role="alert" className="mt-2 text-xs text-[#ffd08a]">{l(['La descarga se ha interrumpido. Puedes seguir donde se quedó.', 'The download stopped. You can carry on where it left off.'])}</p>}
      </>}
    </>
  )
}

const Slide = ({ name, value, min, max, step, on }: { name: string; value: number; min: number; max: number; step: number; on: (v: number) => void }) => (
  <label className="grid grid-cols-[9.5rem_minmax(0,1fr)_2.75rem] items-center gap-3 py-1 max-sm:grid-cols-[7.5rem_minmax(0,1fr)_2.75rem]">{name}<input type="range" className="w-full min-w-0" min={min} max={max} step={step} value={value} onChange={(e) => on(+e.target.value)} /><span className="tnum text-right text-xs text-mist">{Math.round(value * 100)} %</span></label>
)
export function PadSettings() {
  const { l } = useT(), s = usePad()
  useEffect(() => () => usePad.setState({ learning: null }), [])
  const move: L = ['Moverse', 'Move'], look: L = ['Mirar y girar', 'Look and turn']
  const sticks: [string, L][] = [[l(['Palanca izquierda', 'Left stick']), s.swap ? look : move], [l(['Palanca derecha', 'Right stick']), s.swap ? move : look], [`${buttonName(7, s.brand)} / ${buttonName(6, s.brand)}`, ['Acercarse y alejarse. Al volar o caminar, acelerar y frenar', 'Zoom in and out. When flying or walking, speed up and slow down']]]
  return (
    <>
      <p className="flex items-center gap-2"><Gamepad2 size={17} className={s.name ? 'text-cyan' : 'text-mist'} />{s.name ?? l(['Conecta un mando y pulsa cualquier botón.', 'Connect a gamepad and press any button.'])}</p>
      {s.name && !s.standard && <p className="mt-1 text-xs text-[#ffd08a]">{l(['El navegador no reconoce el reparto de este mando: los nombres pueden no coincidir.', 'The browser does not know this gamepad’s layout: names may not match.'])}</p>}
      <dl className="mt-3">{sticks.map(([a, b]) => <div key={a} className="flex justify-between gap-4 border-b border-white/7 py-1.5"><dt className="shrink-0">{a}</dt><dd className="text-right text-mist">{l(b)}</dd></div>)}</dl>
      <div className="mt-4">
        <Slide name={l(['Sensibilidad', 'Sensitivity'])} value={s.speed} min={0.3} max={2.5} step={0.1} on={(speed) => setPad({ speed })} />
        <Slide name={l(['Zona muerta', 'Dead zone'])} value={s.dead} min={0.05} max={0.4} step={0.01} on={(dead) => setPad({ dead })} />
        <Toggle label={l(['Invertir arriba y abajo', 'Invert up and down'])} on={s.invert} onChange={(invert) => setPad({ invert })} />
        <Toggle label={l(['Cambiar las palancas', 'Swap the sticks'])} on={s.swap} onChange={(swap) => setPad({ swap })} />
        <Toggle label={l(['Vibración', 'Vibration'])} {...(s.name && !s.canShake ? { note: l(['Este mando o navegador no la admite.', 'This gamepad or browser does not support it.']) } : {})} on={s.shake} onChange={(shake) => { setPad({ shake }); if (shake) rumble(0.5, 0.5, 200) }} />
      </div>
      <div className="mt-3 md:columns-2 md:gap-x-8">{PAD_SETS.map((g) => (
        <section key={g.id} className="break-inside-avoid pt-3"><h3 className="mb-1 font-display font-medium">{l(g.name)}</h3>
          {PAD_IDS.filter((a) => PAD_ACTIONS[a].set === g.id).map((a) => <div key={a} className="flex items-center justify-between gap-3 py-0.5"><span>{l(PAD_ACTIONS[a].name)}</span><button type="button" className="chip h-8 min-w-13 justify-center px-2.5" disabled={!s.name} aria-pressed={s.learning === a} aria-label={`${l(PAD_ACTIONS[a].name)}: ${buttonName(s.map[a], s.brand)}. ${l(['Cambiar', 'Change'])}`} onClick={() => usePad.setState({ learning: s.learning === a ? null : a })}>{s.learning === a ? l(['Pulsa…', 'Press…']) : buttonName(s.map[a], s.brand)}</button></div>)}
        </section>
      ))}</div>
      <button type="button" className="chip mt-5" onClick={resetPad}><RotateCcw size={14} />{l(['Valores iniciales', 'Default values'])}</button>
    </>
  )
}
