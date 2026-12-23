import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { rig } from '@/engine/camera'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { BEACON_FRAG, BEACON_VERT } from './shaders/space'

/**
 * Los planetas que ocupan muy pocos píxeles se marcan con un punto de su color, para que se
 * distingan de las estrellas. Los gigantes llevan uno mayor. Desaparece en cuanto se ve el disco.
 */
export function Beacons() {
  const v = useMemo(() => {
    const list = world.bodies.filter((b) => b.data.kind === 'planet' || b.data.kind === 'dwarf' || b.data.kind === 'tno')
    const g = new THREE.BufferGeometry()
    const attr = (name: string, n: number, make?: (i: number) => number[]): THREE.BufferAttribute => {
      const a = new THREE.BufferAttribute(new Float32Array(list.length * n), n)
      if (make) list.forEach((_, i) => a.set(make(i), i * n))
      g.setAttribute(name, a)
      return a
    }
    const pos = attr('position', 3), alpha = attr('aA', 1)
    attr('aColor', 3, (i) => new THREE.Color(list[i]!.data.color).lerp(new THREE.Color('#ffffff'), 0.25).toArray())
    // De 5 px (Mercurio) a 8 px (Júpiter): el orden de tamaños es real, la proporción no.
    attr('aSize', 1, (i) => [4.4 + 1.5 * Math.log10(list[i]!.data.radiusKm / 1000)])
    pos.setUsage(THREE.DynamicDrawUsage)
    alpha.setUsage(THREE.DynamicDrawUsage)
    const points = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: BEACON_VERT, fragmentShader: BEACON_FRAG, uniforms: { uPx: { value: 1 } }, transparent: true, depthWrite: false }))
    points.frustumCulled = false
    points.renderOrder = 5
    return { list, points, pos, alpha, p: new THREE.Vector3() }
  }, [])
  useEffect(() => () => {
    v.points.geometry.dispose()
    v.points.material.dispose()
  }, [v])
  useFrame(({ gl }) => {
    const s = useApp.getState()
    v.points.visible = world.mode !== 'compare' && s.phase === 'explore' && !s.xray
    if (!v.points.visible) return
    v.points.material.uniforms.uPx!.value = gl.getPixelRatio()
    v.list.forEach((b, i) => {
      world.relative(b.pos, v.p)
      v.pos.setXYZ(i, v.p.x, v.p.y, v.p.z)
      const small = 1 - THREE.MathUtils.smoothstep(b.px, 4, 9)
      v.alpha.setX(i, b.visible ? small * (b.data.kind === 'planet' ? 1 : 0.6) * (1 - rig.warp) : 0)
    })
    v.pos.needsUpdate = v.alpha.needsUpdate = true
  })
  return <primitive object={v.points} />
}
