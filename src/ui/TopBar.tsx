import { motion } from 'framer-motion'
import { CircleHelp, Maximize, Minimize, Settings, Share2, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { setAudio, sfx } from '@/audio/audio'
import { changeScale } from '@/engine/actions'
import type { ScaleMode } from '@/engine/scale'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { arrowNav, IconButton } from './common'
import { Logo } from './Intro'
import { isBeyond, ScaleRuler } from './Scales'
import { SHARE } from './Share'

const SCALES: [ScaleMode, Key, Key][] = [['visual', 'scaleVisual', 'noteVisual'], ['real', 'scaleReal', 'noteReal'], ['compare', 'scaleCompare', 'noteCompare']]

export function Brand() {
  const { t } = useT()
  return (
    <div data-cover className="flex items-center gap-3">
      <Logo size={34} />
      <div className="leading-tight">
        <div className="font-display text-lg font-medium tracking-[.22em] max-[379px]:text-base max-[379px]:tracking-[.12em]">ORBITA</div>
        <div className="hidden text-xs text-mist sm:block">{t('tagline')}</div>
      </div>
    </div>
  )
}

/** Selector de escala con aviso permanente de qué está simplificado. */
export function ScaleSwitch() {
  const { t } = useT()
  const scale = useApp((s) => s.scale)
  return (
      <div className="glass pointer-events-auto flex h-11 shrink-0 items-stretch rounded-xl p-1" role="radiogroup" aria-label={t('scale')} onKeyDown={arrowNav}>
        {SCALES.map(([m, k]) => (
          <button key={m} type="button" role="radio" aria-checked={scale === m} tabIndex={scale === m ? 0 : -1} onClick={() => changeScale(m)} className={`relative flex-1 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${scale === m ? 'text-snow' : 'text-mist hover:text-snow'}`}>
            {scale === m && <motion.span layoutId="scale" className="absolute inset-0 rounded-lg bg-electric/35" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <span className="relative">{t(k)}</span>
          </button>
        ))}
      </div>
  )
}

/** Aviso permanente de qué está simplificado en la vista actual. */
export function ScaleNote() {
  const { t } = useT()
  const scale = useApp((s) => s.scale)
  const limited = useApp((s) => s.limited)
  const beyond = useApp((s) => isBeyond(s.level))
  const ruler = scale !== 'compare' && <ScaleRuler />
  // Fuera del sistema solar todo está a escala real entre sí.
  if (beyond && scale !== 'compare') return ruler
  return (
    <>
    <p data-cover className="short:hidden mx-auto mt-2 w-fit min-[900px]:mt-1 px-1 text-center text-xs leading-snug text-balance text-[#c3cede] [text-shadow:0_0_6px_#000,0_1px_3px_#000]">
      {t(SCALES.find((s) => s[0] === scale)![2])}{limited && scale !== 'compare' && <span className="block text-[#fcd9a0]">{t('limited')}</span>}
    </p>
    <div className="short:hidden">{ruler}</div>
    </>
  )
}

export function TopActions() {
  const { t, l, lang } = useT()
  const audio = useApp((s) => s.audio)
  const set = useApp((s) => s.set)
  const [full, setFull] = useState(false)
  useEffect(() => {
    const f = (): void => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  const toggleFull = (): void => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen?.().catch(() => undefined)
  }
  return (
    <div className="glass pointer-events-auto flex rounded-xl p-0.5 max-[379px]:[&_.icon-btn]:w-9">
      <button type="button" className="icon-btn font-display text-xs font-medium" aria-label={`${lang.toUpperCase()}. ${t('language')}`} title={t('language')} onClick={() => { const n = lang === 'es' ? 'en' : 'es'; set({ lang: n }); document.documentElement.lang = n }}>{lang.toUpperCase()}</button>
      <IconButton icon={audio ? Volume2 : VolumeX} label={audio ? t('soundOff') : t('soundOn')} on={audio} onClick={() => setAudio(!audio)} />
      <IconButton icon={Share2} label={l(SHARE.title)} onClick={() => { sfx('open'); set({ modal: 'share' }) }} />
      {document.fullscreenEnabled && <IconButton className="max-sm:hidden" icon={full ? Minimize : Maximize} label={t('fullscreen')} onClick={toggleFull} />}
      <IconButton className="max-sm:hidden" icon={CircleHelp} label={t('help')} onClick={() => { sfx('open'); set({ modal: 'help' }) }} />
      <IconButton icon={Settings} label={t('settings')} onClick={() => { sfx('open'); set({ modal: 'settings' }) }} />
    </div>
  )
}
