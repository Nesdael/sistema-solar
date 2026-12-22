import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getBody } from '@/data'
import { clock } from '@/engine/clock'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { cutFrame } from './cut'
import { LAYER_FRAG, LAYER_VERT } from './shaders/space'

/** Caras internas del corte: dos semidiscos con las capas a escala. */
export function XRay() {
  const body = useApp((s) => s.xray?.body)
  return body ? <Faces key={body} id={body} /> : null
}

function Faces({ id }: { id: string }) {
  const layers = getBody(id).layers ?? []
  const root = useRef<THREE.Group>(null)
  const a = useRef<THREE.Mesh>(null)
  const b = useRef<THREE.Mesh>(null)
  const mat = useMemo(() => {
    const pad = <T,>(f: (i: number) => T, z: T): T[] => Array.from({ length: 6 }, (_, i) => (i < layers.length ? f(i) : z))
    return new THREE.ShaderMaterial({
      vertexShader: LAYER_VERT, fragmentShader: LAYER_FRAG, side: THREE.DoubleSide,
      uniforms: {
        uR: { value: pad((i) => layers[i]!.r, 2) }, uC: { value: pad((i) => new THREE.Color(layers[i]!.color), new THREE.Color(0)) }, uG: { value: pad((i) => layers[i]!.glow, 0) },
        uN: { value: layers.length }, uSel: { value: -1 }, uTime: { value: 0 }, uOpen: { value: 0 },
      },
    })
  }, [layers])
  const geo = useMemo(() => new THREE.CircleGeometry(0.998, 128, -Math.PI / 2, Math.PI), [])
  useEffect(() => () => { mat.dispose(); geo.dispose() }, [mat, geo])

  useFrame(() => {
    const g = root.current
    if (!g || !a.current || !b.current) return
    const s = world.get(id)
    world.relative(s.pos, g.position)
    g.scale.setScalar(s.radius)
    mat.uniforms.uTime!.value = clock.elapsed
    mat.uniforms.uSel!.value = useApp.getState().xray?.layer ?? -1
    mat.uniforms.uOpen!.value = Math.min(1, cutFrame.open * 1.2)
    // Cada cara contiene la bisagra (Y) y apunta al borde de la cuña.
    for (const [m, sign] of [[a.current, 1], [b.current, -1]] as const) {
      const h = (cutFrame.open / 2) * sign
      const x = cutFrame.x.clone().multiplyScalar(Math.cos(h)).addScaledVector(cutFrame.z, Math.sin(h))
      const n = new THREE.Vector3().crossVectors(x, cutFrame.y)
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, cutFrame.y, n))
    }
  })

  const click = (e: ThreeEvent<MouseEvent>): void => {
    if (e.delta > 5) return
    e.stopPropagation()
    const s = world.get(id)
    const r = e.point.distanceTo(world.relative(s.pos, new THREE.Vector3())) / s.radius
    const k = layers.findIndex((l) => r <= l.r)
    const x = useApp.getState().xray
    if (k >= 0 && x) useApp.setState({ xray: { ...x, layer: x.layer === k ? null : k } })
  }
  return (
    <group ref={root}>
      <mesh ref={a} geometry={geo} material={mat} onClick={click} frustumCulled={false} />
      <mesh ref={b} geometry={geo} material={mat} onClick={click} frustumCulled={false} />
    </group>
  )
}
