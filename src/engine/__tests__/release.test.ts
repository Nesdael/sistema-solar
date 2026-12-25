import { describe, expect, it } from 'vitest'
import { J2000 } from '@/astronomy/constants'
import { rig } from '../camera'
import { clock } from '../clock'
import { world } from '../world'

const go = (jd: number): void => { clock.set(jd); world.update(0) }

describe('soltar un cuerpo', () => {
  it('la cámara se queda en su sitio y el cuerpo sigue su órbita', () => {
    go(J2000); rig.resize(1200, 800); rig.jumpTo('mars'); rig.update(0.016)
    const at = [...world.origin]
    rig.release(); go(J2000 + 60); rig.update(0.016)
    expect(world.origin).toEqual(at)
    expect(Math.hypot(...world.get('mars').pos.map((v, k) => v - at[k]!))).toBeGreaterThan(world.get('mars').radius)
  })
  it('al volver a elegir un cuerpo se le sigue de nuevo', () => {
    rig.jumpTo('mars'); expect(rig.loose).toBeNull()
    go(J2000 + 90); rig.update(0.016)
    expect(world.origin).toEqual(world.get('mars').pos)
  })
})
