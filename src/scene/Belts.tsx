import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { J2000 } from '@/astronomy/constants'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import type { QualityConfig } from '@/engine/quality'
import { BELT_SCALE } from '@/engine/scale'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { rockGeometry } from './geometry'
import { BELT_FRAG, BELT_POINT_FRAG, BELT_POINT_VERT, BELT_VERT } from './shaders/space'

const gauss = (): number => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5
/** Resonancias con Júpiter que vacían el cinturón (huecos de Kirkwood), en UA. */
const KIRKWOOD = [2.065, 2.502, 2.825, 2.958, 3.279]

function mainBelt(): [number, number, number, number] {
  let a = 0
  do a = 2.08 + Math.random() * 1.24
  while (KIRKWOOD.some((k) => Math.abs(a - k) < 0.022))
  return [a, Math.abs(gauss()) * 0.2, Math.abs(gauss()) * 0.28, Math.random() * Math.PI * 2]
}
/** Cinturón clásico (42–48 UA) y plutinos en resonancia 3:2 (39,4 UA). */
function kuiper(): [number, number, number, number] {
  const p = Math.random() < 0.22
  return [p ? 39.4 + gauss() * 0.25 : 42 + Math.random() * 6, p ? 0.1 + Math.random() * 0.2 : Math.abs(gauss()) * 0.1, Math.abs(gauss()) * (p ? 0.4 : 0.26), Math.random() * Math.PI * 2]
}
function attributes(g: THREE.BufferGeometry, n: number, make: () => [number, number, number, number], instanced: boolean): void {
  const el = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) el.set(make(), i * 4)
  const rnd = new Float32Array(n * 4).map(() => Math.random())
  const A = instanced ? THREE.InstancedBufferAttribute : THREE.BufferAttribute
  g.setAttribute('aEl', new A(el, 4))
  g.setAttribute('aRnd', new A(rnd, 4))
}

/**
 * Cinturón principal y de Kuiper. Las partículas son una muestra estadística:
 * respetan la distribución orbital, no representan objetos concretos.
 */
export function Belts({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const root = new THREE.Group()
    const orbit = { uDays: { value: 0 }, uScale: { value: new THREE.Vector2(60, 0.55) }, uSunRel: { value: new THREE.Vector3() } }
    const time = { value: 0 }, rock = { value: 0.07 }, fade = { value: 1 }
    const rockMat = new THREE.ShaderMaterial({ vertexShader: BELT_VERT, fragmentShader: BELT_FRAG, uniforms: { ...orbit, uTime: time, uRock: rock, uFade: fade } })
    const KINDS = 4, rocks = new THREE.Group()
    root.add(rocks)
    for (let k = 0; k < KINDS; k++) {
      const n = Math.floor(q.asteroids / KINDS)
      const g = rockGeometry(k + 3, q.asteroids > 3000 ? 2 : 1, 0.42)
      attributes(g, n, mainBelt, true)
      rocks.add(new THREE.InstancedMesh(g, rockMat, n))
    }
    const points = (n: number, make: () => [number, number, number, number], a: number, colA: string, colB: string): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
      attributes(g, n, make, false)
      return new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: BELT_POINT_VERT, fragmentShader: BELT_POINT_FRAG, uniforms: { ...orbit, uPx: { value: 1.2 }, uAlpha: { value: a }, uColA: { value: new THREE.Color(colA) }, uColB: { value: new THREE.Color(colB) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    }
    const dust = points(q.asteroids * 2, mainBelt, 0.5, '#6b5a4c', '#8d8072')
    const ice = points(q.kuiper, kuiper, 0.42, '#5d7690', '#8d7f86')
    root.add(dust, ice)
    root.traverse((o) => { o.frustumCulled = false })
    return { root, rocks, orbit, time, rock, dust, ice }
  }, [q])

  useEffect(() => () => v.root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
      o.geometry.dispose()
      ;(o.material as THREE.Material).dispose()
      if (o instanceof THREE.InstancedMesh) o.dispose()
    }
  }), [v])

  useFrame((st) => {
    v.root.visible = world.mode !== 'compare'
    if (!v.root.visible) return
    const { region, regionView } = useApp.getState()
    v.rocks.visible = v.dust.visible = region === 'mainbelt' || regionView.includes('mainbelt')
    v.ice.visible = region === 'kuiper' || regionView.includes('kuiper')
    v.time.value = clock.elapsed
    v.orbit.uDays.value = clock.jd - J2000
    const real = world.mode === 'real'
    const belt = BELT_SCALE[real ? 'real' : 'visual']
    v.orbit.uScale.value.set(belt[0], belt[1])
    world.relative([0, 0, 0], v.orbit.uSunRel.value)
    v.rock.value = real ? 0.6 : 0.04
    const dpr = st.viewport.dpr
    // Al enfocar un mundo pequeño dentro del cinturón, el polvo se atenúa.
    const far = THREE.MathUtils.smoothstep(rig.cur.dist, real ? 200 : 2, real ? 20000 : 60)
    // Visto muy pequeño, los puntos se amontonan: se atenúan para que no tapen los planetas interiores.
    const sun = world.get('sun').camDist
    const wide = (belt[0] * 2.7 ** belt[1] * rig.height) / (0.83 * Math.max(sun, 1e-6))
    const thin = Math.min(1, Math.max(0.06, (wide / 125) ** 1.6))
    v.dust.material.uniforms.uPx!.value = 1.15 * dpr
    v.dust.material.uniforms.uAlpha!.value = (0.12 + 0.4 * far) * thin
    v.ice.material.uniforms.uPx!.value = 1.3 * dpr
    v.ice.material.uniforms.uAlpha!.value = 0.12 + 0.36 * far
  })
  return <primitive object={v.root} />
}
