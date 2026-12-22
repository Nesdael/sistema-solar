import { AnimatePresence } from 'framer-motion'
import { lazy, Suspense, useEffect, useState } from 'react'
import { rig } from '@/engine/camera'
import { detectQuality, hasWebGL } from '@/engine/quality'
import { onTextureError, preload } from '@/engine/textures'
import { t } from '@/i18n'
import { useApp } from '@/store/useApp'
import { Explore } from '@/ui/Explore'
import { Loading, Welcome } from '@/ui/Intro'
import { Toast } from '@/ui/Modes'

const loadUniverse = () => import('@/scene/Universe')
const Universe = lazy(loadUniverse)

/** La precarga se inicia una sola vez aunque React vuelva a montar la aplicación. */
let booted: Promise<void> | null = null
function boot(): Promise<void> {
  return (booted ??= (async () => {
    let warned = false
    onTextureError(() => {
      if (warned) return
      warned = true
      useApp.getState().notify(t('textureError'))
    })
    await Promise.all([preload((f) => useApp.setState({ progress: f })), loadUniverse()])
  })())
}

export function App() {
  const phase = useApp((s) => s.phase)
  const quality = useApp((s) => s.quality)
  const reduced = useApp((s) => s.reducedMotion)
  const lang = useApp((s) => s.lang)
  const veil = useApp((s) => s.veil)
  const [webgl] = useState(hasWebGL)

  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => { rig.reduced = reduced }, [reduced])
  useEffect(() => { if (webgl) useApp.setState({ resolved: quality === 'auto' ? detectQuality() : quality }) }, [quality, webgl])
  useEffect(() => {
    if (webgl) void boot().then(() => useApp.setState((s) => (s.phase === 'loading' ? { phase: 'welcome', progress: 1 } : {})))
  }, [webgl])

  if (!webgl) return <main className="grid h-full place-items-center p-6 text-center"><div><h1 className="font-display text-2xl">{t('noWebgl')}</h1><p className="mt-3 text-mist">{t('noWebglText')}</p></div></main>
  return (
    <>
      {phase !== 'loading' && <div className="fixed inset-0"><Suspense fallback={null}><Universe /></Suspense></div>}
      {phase === 'explore' && <Explore />}
      <Toast />
      <div aria-hidden className={`pointer-events-none fixed inset-0 z-40 bg-void transition-opacity duration-300 ${veil ? 'opacity-100' : 'opacity-0'}`} />
      <AnimatePresence>
        {phase === 'loading' && <Loading key="loading" />}
        {phase === 'welcome' && <Welcome key="welcome" />}
      </AnimatePresence>
    </>
  )
}
