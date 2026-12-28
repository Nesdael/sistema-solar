import { useThree } from '@react-three/fiber'
import { Effect, type EffectComposer, Pass } from 'postprocessing'
import { useEffect, type RefObject } from 'react'
import * as THREE from 'three'
import { deferred } from '@/engine/deferred'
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

type Late = THREE.Mesh<THREE.BufferGeometry, THREE.Material>
/** Aplaza la compilación de una malla que no se ve al arrancar. No se dibuja hasta que está lista. `want`: hace falta ya, así que pasa delante. */
export function defer<T extends THREE.Mesh | THREE.Points>(m: T, want?: () => boolean): T {
  m.userData.deferred = true
  m.userData.want = want
  ;(m.material as THREE.Material).visible = false
  return m
}
/** Mallas aplazadas que siguen sin compilar. */
function pending(root: THREE.Object3D): Late[] {
  const out: Late[] = []
  root.traverse((o) => { if (o.userData.deferred && !(o as Late).material.visible) out.push(o as Late) })
  return out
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
    const loop = (): void => setFrameloop(ready && !document.hidden && !useApp.getState().whatIf && !useApp.getState().observatory && !useApp.getState().walk && !useApp.getState().life && !useApp.getState().history && !useApp.getState().beyond && !useApp.getState().versus && useApp.getState().academy === null ? 'always' : 'never')

    const compile = async (): Promise<void> => {
      const t0 = performance.now()
      // Los efectos se añaden a la cadena justo después de montarse.
      while (live && !(composer.current && composer.current.passes.length > 1) && performance.now() - t0 < 1000) await wait()
      if (!live) return
      const chain = composer.current
      // El programa depende del destino: los cuerpos se dibujan en el búfer de la cadena, no en pantalla.
      const before = gl.getRenderTarget()
      gl.setRenderTarget(chain?.inputBuffer ?? null)
      // Lo aplazado se aparta mientras tanto: `compile` recorre la escena entera.
      const late = pending(scene).map((m) => [m, m.parent!] as const)
      for (const [m] of late) m.removeFromParent()
      gl.compile(scene, camera)
      for (const [m, parent] of late) parent.add(m)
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

    const compileLate = async (): Promise<void> => {
      const busy = new Set<Late>()
      const run = async (m: Late): Promise<void> => {
        busy.add(m)
        const known = new Set(gl.info.programs), before = gl.getRenderTarget()
        gl.setRenderTarget(composer.current?.inputBuffer ?? null)
        gl.compile(m, camera, scene)
        gl.setRenderTarget(before)
        const added = (gl.info.programs ?? []).filter((p) => !known.has(p)) as unknown as { isReady(): boolean }[]
        const t0 = performance.now()
        while (live && added.some((p) => !p.isReady()) && performance.now() - t0 < LIMIT) await wait(40)
        busy.delete(m)
        if (!live) return
        m.material.visible = true
        if (m.name) deferred.done.add(m.name)
      }
      // De uno en uno, para no quitarle fluidez a lo que ya se ve. Lo que hace falta ya no espera a que acabe otro.
      for (;;) {
        if (!live) return
        const queue = pending(scene).filter((m) => !busy.has(m))
        if (!queue.length && !busy.size) break
        const urgent = queue.filter((m) => deferred.wanted.has(m.name) || (m.userData.want as (() => boolean) | undefined)?.())
        for (const m of urgent) void run(m)
        if (!busy.size) void run(queue[0]!)
        await wait(40)
      }
      deferred.ready = true
    }

    deferred.warm = async (o) => {
      const known = new Set(gl.info.programs), before = gl.getRenderTarget()
      gl.setRenderTarget(composer.current?.inputBuffer ?? null)
      gl.compile(o, camera, scene)
      gl.setRenderTarget(before)
      const added = (gl.info.programs ?? []).filter((p) => !known.has(p)) as unknown as { isReady(): boolean }[], t0 = performance.now()
      while (live && added.some((p) => !p.isReady()) && performance.now() - t0 < LIMIT) await wait(30)
      const maps = new Set<THREE.Texture>()
      o.traverse((m) => { if (m instanceof THREE.Mesh) for (const x of [m.material].flat()) for (const v of Object.values(x as object)) if (v instanceof THREE.Texture && v.image) maps.add(v) })
      for (const t of maps) { if (!live) return; gl.initTexture(t); await wait(16) }
    }
    deferred.ready = false
    deferred.done.clear()
    loop()
    compile().catch(() => undefined).then(() => {
      if (!live) return
      ready = true
      loop()
      useApp.setState({ compiled: 1 })
      return compileLate()
    })
    document.addEventListener('visibilitychange', loop)
    // En el laboratorio la escena principal se detiene.
    const stop = useApp.subscribe((s, p) => { if (s.whatIf !== p.whatIf || s.observatory !== p.observatory || s.walk !== p.walk || s.life !== p.life || s.history !== p.history || s.beyond !== p.beyond || s.versus !== p.versus || (s.academy === null) !== (p.academy === null)) loop() })
    return () => {
      live = false
      deferred.warm = null
      document.removeEventListener('visibilitychange', loop)
      stop()
    }
  }, [get, q, composer])
  return null
}
