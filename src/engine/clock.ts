import { clampJd, nowJd } from '@/astronomy/time'

/** Segundos simulados por segundo real. */
export const RATES = [1, 60, 600, 3600, 86400, 604800, 2629800, 31557600, 315576000] as const

/** Reloj de la simulación: integra tiempo real, no fotogramas. */
export const clock = {
  jd: nowJd(),
  rate: 1,
  paused: false,
  /** Segundos reales de animación (no se detienen con la pausa del tiempo simulado). */
  elapsed: 0,
  /** Se incrementa con cada salto de fecha para que las animaciones no interpolen. */
  jumps: 0,
  live: true,

  tick(dt: number): void {
    this.elapsed += dt
    if (this.paused) return
    if (this.live && this.rate === 1) {
      this.jd = nowJd()
      return
    }
    this.jd = clampJd(this.jd + (this.rate * dt) / 86400)
  },
  set(jd: number): void {
    this.jd = clampJd(jd)
    this.live = false
    this.jumps++
  },
  goLive(): void {
    this.jd = nowJd()
    this.live = true
    this.jumps++
  },
}
