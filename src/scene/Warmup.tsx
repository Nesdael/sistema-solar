import { useThree } from '@react-three/fiber'
import { Effect, type EffectComposer, Pass } from 'postprocessing'
import { useEffect, type RefObject } from 'react'
import * as THREE from 'three'
import type { QualityConfig } from '@/engine/quality'
import { loadedTextures } from '@/engine/textures'
import { useApp } from '@/store/useApp'

const wait = (ms = 0): Promise<void> => new Promise((r) => setTimeout(r, ms))
/** Pasado este tiempo se dibuja igualmente: el navegador terminará de compilar sobre la marcha. */
const LIMIT = 15000

/** Materiales de pantalla completa de la cadena de efectos, incluidos los pases internos de cada efecto. */
function passMaterials(root: object): THREE.Material[] {
  const out = new Set<THREE.Material>(), seen = new Set<object>()
  const visit = (o: object, depth: number): void => {
    if (seen.has(o) || depth > 3) return
    seen.add(o)
    // El material propio de un pase está tras un acceso, no entre sus campos.
    if (o instanceof Pass && o.fullscreenMaterial) out.add(o.fullscreenMaterial)
    for (const x of Object.values(o).flat() as unknown[]) {
      if (x instanceof THREE.ShaderMaterial) out.add(x)
      else if (x instanceof Pass || x instanceof Effect) visit(x, depth + 1)
    }
  }
  visit(root, 0)
  return [...out]
}

/**
 * Compila los sombreadores en segundo plano y sube los mapas de uno en uno antes de dibujar. Sin
 * esto, el primer fotograma bloqueaba la página unos dos segundos. También detiene el dibujo
 * mientras la pestaña no se ve.
 */
export function Warmup({ q, composer }: { q: QualityConfig; composer: RefObject<EffectComposer | null> }) {
  const get = useThree((s) => s.get)
  useEffect(() => {
    let live = true, ready = false
    const { gl, scene, camera, setFrameloop } = get()
    const loop = (): void => setFrameloop(ready && !document.hidden ? 'always' : 'never')

    const compile = async (): Promise<void> => {
      const t0 = performance.now()
      // Los efectos se añaden a la cadena justo después de montarse.
      while (live && !(composer.current && composer.current.passes.length > 1) && performance.now() - t0 < 1000) await wait()
      if (!live) return
      const chain = composer.current
      // El programa depende del destino: los cuerpos se dibujan en el búfer de la cadena, no en pantalla.
      const before = gl.getRenderTarget()
      gl.setRenderTarget(chain?.inputBuffer ?? null)
      gl.compile(scene, camera)
      if (chain) {
        // Con los mismos atributos que el triángulo de los pases: forman parte de la clave del programa.
        const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).deleteAttribute('normal'))
        const stage = new THREE.Scene().add(quad)
        const last = chain.passes.at(-1)
        for (const m of passMaterials(chain)) {
          gl.setRenderTarget(last?.fullscreenMaterial === m ? null : chain.inputBuffer)
          quad.material = m as THREE.MeshBasicMaterial
          gl.compile(stage, camera)
        }
        quad.geometry.dispose()
      }
      gl.setRenderTarget(before)
      const programs = (gl.info.programs ?? []) as unknown as { isReady(): boolean }[]
      while (live && performance.now() - t0 < LIMIT) {
        const done = programs.filter((p) => p.isReady()).length
        if (done >= programs.length) break
        useApp.setState((s) => (s.phase === 'loading' ? { compiled: Math.min(0.99, done / programs.length) } : {}))
        await wait(30)
      }
      // En el arranque hay que esperar además a los mapas, y subirlos sin acumularlos en un fotograma.
      if (useApp.getState().phase !== 'loading') return
      while (live && useApp.getState().progress < 1) await wait(30)
      for (const t of loadedTextures()) {
        if (!live) return
        gl.initTexture(t)
        await wait()
      }
    }

    loop()
    compile().catch(() => undefined).then(() => {
      if (!live) return
      ready = true
      loop()
      useApp.setState({ compiled: 1 })
    })
    document.addEventListener('visibilitychange', loop)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', loop)
    }
  }, [get, q, composer])
  return null
}
