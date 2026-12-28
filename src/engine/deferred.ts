import type { Object3D } from 'three'

/** Sombreadores que no hacen falta al arrancar: `Warmup` los compila después, en segundo plano. */
export const deferred = {
  ready: false,
  /** Los que ya están, por nombre, y los que alguien espera: esos pasan delante. */
  done: new Set<string>(),
  wanted: new Set<string>(),
  /** Prepara un modelo recién descargado (programas y mapas) sin congelar la imagen. Lo pone `Warmup`. */
  warm: null as ((o: Object3D) => Promise<void>) | null,
  /** Espera a uno solo. Falso si se agota el tiempo o `stop` dice que ya no hace falta. */
  async wait(name: string, stop: () => boolean = () => false, limit = 40000): Promise<boolean> {
    const t0 = performance.now()
    this.wanted.add(name)
    while (!this.done.has(name) && !stop() && performance.now() - t0 < limit) await new Promise((r) => setTimeout(r, 50))
    this.wanted.delete(name)
    return this.done.has(name) && !stop()
  },
}
