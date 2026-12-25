import { AnimatePresence, MotionConfig } from 'framer-motion'
import { lazy, Suspense, useEffect, useState } from 'react'
import { rig } from '@/engine/camera'
import { detectQuality, hasWebGL, isLite } from '@/engine/quality'
import { watchAcademy } from '@/engine/academyWatch'
import { initialView, openView, syncLinks } from '@/engine/link'
import { watchPads } from '@/engine/gamepad'
import { onTextureError, preload } from '@/engine/textures'
import { t } from '@/i18n'
import { startWorker } from '@/pwa/install'
import { useApp } from '@/store/useApp'
import { AcademyHud } from '@/ui/AcademyHud'
import { Explore } from '@/ui/Explore'
import { Loading, Welcome } from '@/ui/Intro'
import { Toast } from '@/ui/Modes'
import { UpdateNote } from '@/ui/PwaNotes'

const loadUniverse = () => import('@/scene/Universe')
const Universe = lazy(loadUniverse)
/** El laboratorio tiene su propia escena: se descarga al abrirlo. */
const LabView = lazy(() => import('@/ui/LabView'))
const Walk = lazy(() => import('@/ui/Walk'))
const UniverseHistory = lazy(() => import('@/ui/UniverseHistory'))
const Beyond = lazy(() => import('@/ui/Beyond'))
const Versus = lazy(() => import('@/ui/Versus'))
const Academy = lazy(() => import('@/ui/Academy'))
const StarLife = lazy(() => import('@/ui/StarLife'))
const Observatory = lazy(() => import('@/ui/Observatory'))
const InfoView = lazy(() => import('@/ui/InfoView'))
/** `?info` abre la versión en texto aunque haya WebGL. */
const wantsInfo = new URLSearchParams(location.search).has('info')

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
    const maps = preload((f) => useApp.setState({ progress: f }))
    // La escena se monta oculta cuanto antes: compila mientras llegan los mapas.
    void Promise.all([maps.base, loadUniverse()]).then(() => useApp.setState({ stage: true }))
    await maps.all
    await new Promise<void>((done) => {
      const check = (): void => { if (useApp.getState().compiled >= 1) { stop(); done() } }
      const stop = useApp.subscribe(check)
      check()
    })
  })())
}

export function App() {
  const phase = useApp((s) => s.phase)
  const quality = useApp((s) => s.quality)
  const reduced = useApp((s) => s.reducedMotion)
  const lang = useApp((s) => s.lang)
  const veil = useApp((s) => s.veil)
  const stage = useApp((s) => s.stage)
  const inSky = useApp((s) => s.observatory), walking = useApp((s) => s.walk !== null), living = useApp((s) => s.life), telling = useApp((s) => s.history), beyond = useApp((s) => s.beyond !== null), versus = useApp((s) => s.versus), academy = useApp((s) => s.academy !== null)
  const inLab = useApp((s) => s.whatIf !== null) || inSky || walking || living || telling || beyond || versus || academy
  const [webgl] = useState(hasWebGL)
  const use3d = webgl && !wantsInfo

  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => { rig.reduced = reduced; document.documentElement.classList.toggle('reduced', reduced) }, [reduced])
  const textSize = useApp((s) => s.textSize)
  // Toda la interfaz se mide en rem: basta con cambiar la base.
  useEffect(() => { document.documentElement.style.fontSize = textSize === 1 ? '' : `${textSize * 100}%` }, [textSize])
  const lite = useApp((s) => isLite(s.resolved))
  useEffect(() => { document.documentElement.classList.toggle('lite', use3d && lite) }, [use3d, lite])
  useEffect(() => { if (use3d) useApp.setState({ resolved: quality === 'auto' ? detectQuality() : quality }) }, [quality, use3d])
  useEffect(() => {
    if (use3d) void boot().then(() => {
      if (useApp.getState().phase !== 'loading') return
      useApp.setState({ progress: 1 })
      const v = initialView()
      // Con una dirección concreta se va directamente a ella, sin bienvenida.
      if (v && (v.route.kind !== 'home' || v.cam)) void openView(v)
      else useApp.setState({ phase: 'welcome' })
    })
  }, [use3d])

  useEffect(() => (use3d && phase === 'explore' ? syncLinks() : undefined), [use3d, phase])

  useEffect(() => (use3d ? watchAcademy() : undefined), [use3d])
  useEffect(() => (use3d ? watchPads((n) => useApp.getState().notify(`${useApp.getState().lang === 'es' ? 'Mando conectado' : 'Gamepad connected'}: ${n}`), () => useApp.getState().notify(useApp.getState().lang === 'es' ? 'Mando desconectado' : 'Gamepad disconnected')) : undefined), [use3d])
  // Con todo cargado ya no compite por la red.
  const loaded = !use3d || phase !== 'loading'
  useEffect(() => { if (loaded) void startWorker() }, [loaded])

  if (!use3d) return <Suspense fallback={null}><InfoView webgl={webgl} /></Suspense>
  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      {stage && <div role={phase === 'explore' && !inLab ? 'main' : 'region'} inert={inLab} aria-label="ORBITA 3D" className="fixed inset-0"><Suspense fallback={null}><Universe /></Suspense></div>}
      {phase === 'explore' && !inLab && <Explore />}
      {phase === 'explore' && inLab && <Suspense fallback={<div className="fixed inset-0 z-30 bg-void" />}>{academy ? <Academy /> : versus ? <Versus /> : beyond ? <Beyond /> : telling ? <UniverseHistory /> : living ? <StarLife /> : walking ? <Walk /> : inSky ? <Observatory /> : <LabView />}</Suspense>}
      <Toast />
      {phase !== 'loading' && <UpdateNote />}
      {phase === 'explore' && <AcademyHud />}
      <div aria-hidden className={`pointer-events-none fixed inset-0 z-40 bg-void transition-opacity duration-300 ${veil ? 'opacity-100' : 'opacity-0'}`} />
      <AnimatePresence>
        {phase === 'loading' && <Loading key="loading" />}
        {phase === 'welcome' && <Welcome key="welcome" />}
      </AnimatePresence>
    </MotionConfig>
  )
}
