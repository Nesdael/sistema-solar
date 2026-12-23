import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { world } from '../world'

describe('orientación de las lunas', () => {
  it('su norte coincide con el de su planeta, aunque giren al revés', () => {
    world.update(0)
    const north = (id: string): THREE.Vector3 => new THREE.Vector3(0, 1, 0).applyQuaternion(world.get(id).quat)
    for (const [moon, planet] of [['triton', 'neptune'], ['miranda', 'uranus'], ['titania', 'uranus'], ['io', 'jupiter'], ['titan', 'saturn']] as const) expect(north(moon).dot(north(planet)), moon).toBeGreaterThan(0.85)
  })
})
