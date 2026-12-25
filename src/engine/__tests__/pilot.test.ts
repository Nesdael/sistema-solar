import * as THREE from 'three'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Vec3 } from '@/astronomy/constants'
import { boardShip, enterShip, kmTo, leaveShip, pilot, setAuto, stepPilot, turn, usePilot } from '../pilot'
import { MOVE_KEYS } from '../camera'
import { world } from '../world'

const DT = 1 / 60
/** Lo que mide la cámara en cada fotograma: la holgura con la superficie más cercana. */
const clearance = (): number => Math.min(...world.bodies.filter((b) => b.visible).map((b) => Math.max(Math.hypot(b.pos[0] - pilot.pos[0], b.pos[1] - pilot.pos[1], b.pos[2] - pilot.pos[2]) - b.radius * b.reach, b.radius * 0.02)))
const run = (seconds: number, each?: () => boolean): number => { let t = 0; while (t < seconds) { stepPilot(DT, clearance()); t += DT; if (each?.()) break } return t }
const start = (): void => { const e = world.get('earth'), at: Vec3 = [e.pos[0], e.pos[1] + e.radius * 0.6, e.pos[2] + e.radius * 3]; boardShip('ship', at, new THREE.Quaternion()); usePilot.setState({ assist: true, power: 0.6 }) }

describe('nave', () => {
  beforeEach(start)
  it.each(['mars', 'neptune', 'moon', 'mercury', 'venus', 'titan', 'sun', 'pluto'])('el piloto automático llega a %s sin atravesar nada y se queda en órbita', (id) => {
    let hit = Infinity
    usePilot.setState({ dest: id })
    setAuto('go')
    const t = run(150, () => { for (const b of world.bodies) if (b.visible && ['star', 'planet', 'moon'].includes(b.data.kind)) hit = Math.min(hit, Math.hypot(b.pos[0] - pilot.pos[0], b.pos[1] - pilot.pos[1], b.pos[2] - pilot.pos[2]) / b.radius); return usePilot.getState().auto === 'orbit' })
    expect(t).toBeLessThan(120)
    expect(hit).toBeGreaterThan(1.05)
    run(5)
    const b = world.get(id), d = Math.hypot(b.pos[0] - pilot.pos[0], b.pos[1] - pilot.pos[1], b.pos[2] - pilot.pos[2])
    expect(d / (b.radius * b.reach)).toBeGreaterThan(1.3)
    expect(d / (b.radius * b.reach)).toBeLessThan(6.5)
  })
  it('asistida se detiene sola; con inercia sigue', () => {
    for (const assist of [true, false]) {
      start(); usePilot.setState({ assist })
      MOVE_KEYS.back = true; run(1); MOVE_KEYS.back = false
      const v = pilot.vel.length()
      expect(v).toBeGreaterThan(0)
      run(4)
      if (assist) expect(pilot.vel.length()).toBeLessThan(v * 0.01); else expect(pilot.vel.length()).toBeCloseTo(v, 6)
    }
  })
  it('las distancias cuadran con las reales', () => {
    expect(kmTo('earth', pilot.pos) / 6371).toBeCloseTo(Math.hypot(3, 0.6) - 1, 1)
    const e = world.get('earth').au, m = world.get('mars').au
    expect(kmTo('mars', pilot.pos) / (Math.hypot(e[0] - m[0], e[1] - m[1], e[2] - m[2]) * 149597870.7)).toBeCloseTo(1, 0)
  })
})

describe('paseo espacial', () => {
  beforeEach(() => { start(); leaveShip() })
  it('gasta propelente al impulsarse y vuelve solo a la nave', () => {
    usePilot.setState({ assist: false })
    MOVE_KEYS.back = true; run(20); MOVE_KEYS.back = false
    expect(usePilot.getState().fuel).toBeLessThan(0.8)
    expect(pilot.suit.p.length()).toBeGreaterThan(150)
    setAuto('home')
    expect(run(120, () => usePilot.getState().craft === 'ship')).toBeLessThan(90)
    expect(usePilot.getState().inside).toBe(true)
  })
  it('sin ayuda, el giro se conserva; con ella, se frena', () => {
    for (const assist of [false, true]) {
      enterShip(); leaveShip(); usePilot.setState({ assist })
      turn(0.3, 0); const w = pilot.suit.w.length()
      run(2)
      if (assist) expect(pilot.suit.w.length()).toBeLessThan(w * 0.01); else expect(pilot.suit.w.length()).toBeCloseTo(w, 6)
    }
  })
  it('no se atraviesa el casco', () => {
    MOVE_KEYS.forward = true; let near = Infinity
    run(25, () => { const p = pilot.suit.p.clone().applyQuaternion(pilot.q.clone().invert()); near = Math.min(near, Math.hypot(p.x, p.y, Math.max(0, Math.abs(p.z) - 6))); return false })
    MOVE_KEYS.forward = false
    expect(near).toBeGreaterThan(2.3)
  })
})
