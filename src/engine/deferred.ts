/** Sombreadores que no hacen falta al arrancar: `Warmup` los compila después, en segundo plano. */
export const deferred = {
  ready: false,
  /** Espera a que estén todos, con un tope por si el equipo no puede con ellos. */
  async wait(limit = 12000): Promise<void> {
    const t0 = performance.now()
    while (!this.ready && performance.now() - t0 < limit) await new Promise((r) => setTimeout(r, 50))
  },
}
