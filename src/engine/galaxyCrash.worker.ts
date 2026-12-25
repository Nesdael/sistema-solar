/** Calcula el choque en otro hilo: son segundos de cuentas que pararían la animación. */
import { crash } from './galaxyCrash'

self.onmessage = (e: MessageEvent<number>) => {
  const c = crash(e.data)
  self.postMessage(c, { transfer: [...c.frames.map((f) => f.buffer), c.cores.buffer, c.info.buffer] })
}
