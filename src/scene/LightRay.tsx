import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { heliocentricToScene } from '@/engine/scale'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'

const VERT = 'attribute float aT;varying float vT;void main(){vT=aT;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const FRAG = 'precision highp float;varying float vT;uniform float uP;void main(){float d=uP-vT;float a=d<0.?.07:.22+.9*exp(-d*14.);gl_FragColor=vec4(vec3(1.,.86,.5)*a,1.);}'
const PV = 'uniform float uPx;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=uPx;}'
const PF = 'precision highp float;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.93,.7)*(exp(-r*r*9.)*3.+exp(-r*3.)*.35)*smoothstep(1.,.6,r),1.);}'
const N = 128

/** Rayo de luz de un cuerpo a otro: el avance es proporcional a la distancia REAL. */
export function LightRay() {
  const v = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 3), 3))
    g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(N + 1).map((_, i) => i / N), 1))
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const
    const line = new THREE.Line(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uP: { value: 0 } }, ...add }))
    const pg = new THREE.BufferGeometry()
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3))
    const photon = new THREE.Points(pg, new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, uniforms: { uPx: { value: 48 } }, ...add }))
    const root = new THREE.Group()
    root.add(line, photon)
    line.frustumCulled = photon.frustumCulled = false
    root.visible = false
    return { root, line, photon }
  }, [])
  useEffect(() => () => { for (const o of [v.line, v.photon]) { o.geometry.dispose(); o.material.dispose() } }, [v])

  useFrame((st) => {
    const run = useApp.getState().light
    v.root.visible = run !== null && world.mode !== 'compare'
    if (!run || !v.root.visible) return
    const p = Math.min(1, ((clock.elapsed - run.startedAt) * run.speed) / run.total)
    const from = world.get(run.from), to = world.get(run.target), a = from.au, b = to.au, near = run.from === 'moon' || run.target === 'moon'
    // Las lunas se dibujan más separadas de su planeta de lo que están: con ellas, la línea une los dibujos.
    const mix = (p: Vec3, q: Vec3, f: number): Vec3 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]
    const at = (f: number): Vec3 => (near ? mix(from.pos, to.pos, f) : heliocentricToScene(mix(a, b, f), world.mode))
    const pos = v.line.geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i <= N; i++) {
      const q = at(Math.max(i / N, 1e-7))
      pos.setXYZ(i, q[0], q[1], q[2])
    }
    pos.needsUpdate = true
    v.line.material.uniforms.uP!.value = p
    world.relative([0, 0, 0], v.root.position)
    const q = at(Math.max(p, 1e-7))
    v.photon.position.set(q[0], q[1], q[2])
    v.photon.material.uniforms.uPx!.value = 44 * st.viewport.dpr * (rig.mode === 'intro' ? 0 : 1)
  })
  return <primitive object={v.root} />
}
