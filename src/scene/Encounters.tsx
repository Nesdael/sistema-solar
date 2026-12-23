import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { AU_KM } from '@/astronomy/constants'
import { DART_IMPACT, DART_SPEED, DART_VELOCITY, dartDistance } from '@/astronomy/dart'
import { relativePosition } from '@/astronomy/ephemeris'
import { apophisFromEarth } from '@/astronomy/flyby'
import { getBody } from '@/data'
import { APOPHIS_CLOSEST, GEO_KM } from '@/data/encounters'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { nearEarthToScene, satelliteToScene, toScene } from '@/engine/scale'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { CORONA_VERT } from './shaders/space'
import { EJECTA_FRAG, EJECTA_VERT } from './shaders/rock'

/** Tramo dibujado de la trayectoria, en días a cada lado del máximo acercamiento. */
const SPAN = 0.55
const line = (color: string, width: number, opacity: number): Line2 => {
  const l = new Line2(new LineGeometry(), new LineMaterial({ color, linewidth: width, transparent: true, opacity, depthWrite: false }))
  l.frustumCulled = false
  l.visible = false
  return l
}

/** Paso de Apofis: su trayectoria respecto a la Tierra y el anillo de los satélites geoestacionarios. */
function Flyby() {
  const v = useMemo(() => ({ root: new THREE.Group(), path: line('#ffb86b', 2, 0.85), ring: line('#22d3ee', 1.5, 0.6), mode: '' }), [])
  useMemo(() => v.root.add(v.path, v.ring), [v])
  useEffect(() => () => { for (const l of [v.path, v.ring]) { l.geometry.dispose(); l.material.dispose() } }, [v])
  useFrame(() => {
    const on = useApp.getState().event === 'apophis' && world.mode !== 'compare'
    v.path.visible = v.ring.visible = on
    if (!on) return
    const e = world.get('earth')
    world.relative(e.pos, v.root.position)
    if (v.mode !== world.mode) {
      v.mode = world.mode
      const path: number[] = [], ring: number[] = []
      for (let i = 0; i <= 240; i++) {
        // Más puntos cerca de la Tierra, donde la curva es más cerrada.
        const x = i / 120 - 1, jd = APOPHIS_CLOSEST + SPAN * x * Math.abs(x)
        path.push(...nearEarthToScene(apophisFromEarth(jd)!, relativePosition('earth', jd)!, world.mode))
      }
      const r = Math.hypot(...satelliteToScene([GEO_KM / AU_KM, 0, 0], getBody('moon'), world.mode))
      for (let i = 0; i <= 160; i++) ring.push(r * Math.cos((i / 160) * Math.PI * 2), 0, r * Math.sin((i / 160) * Math.PI * 2))
      v.path.geometry.setPositions(path)
      v.ring.geometry.setPositions(ring)
    }
    // El anillo está en el plano del ecuador terrestre.
    v.ring.quaternion.copy(e.quat)
    for (const l of [v.path, v.ring]) l.material.resolution.set(rig.width, rig.height)
  })
  return <primitive object={v.root} />
}

const GRAINS = 12000
/** La nave se amplía para que se distinga: mide 19 m con los paneles y Dimorphos, 151. */
const SHIP_SCALE = 10
const aim = new THREE.Matrix4(), up = new THREE.Vector3(), across = new THREE.Vector3(), ahead = new THREE.Vector3()
const from = new THREE.Vector3(...toScene(DART_VELOCITY)).negate().normalize()
const FLASH_FRAG = /* glsl */ `
precision highp float;uniform float uGlow;varying vec2 vQ;
void main(){float r=length(vQ);gl_FragColor=vec4(vec3(1.,.86,.66)*uGlow*(exp(-r*9.)*3.+exp(-r*3.5)*.35)*smoothstep(1.,.6,r),1.);}`

/** Restos en kilómetros: los lentos quedan como un penacho y los finos acaban en una cola empujada por el Sol. */
function ejecta(): THREE.BufferGeometry {
  let seed = 7
  const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const base = new Float32Array(GRAINS * 3), dir = new Float32Array(GRAINS * 3), par = new Float32Array(GRAINS * 4)
  const a = new THREE.Vector3(0, 1, 0).cross(from).normalize(), b = from.clone().cross(a), p = new THREE.Vector3(), d = new THREE.Vector3()
  for (let i = 0; i < GRAINS; i++) {
    const slow = rnd() < 0.68, an = rnd() * Math.PI * 2, open = 0.25 + 0.75 * Math.sqrt(rnd()), ray = 0.75 + 0.25 * Math.sin(an * 7 + 1)
    d.copy(from).multiplyScalar(Math.cos(open)).addScaledVector(a, Math.sin(open) * Math.cos(an)).addScaledVector(b, Math.sin(open) * Math.sin(an))
    p.copy(from).multiplyScalar(0.055).addScaledVector(a, 0.02 * Math.cos(an) * rnd()).addScaledVector(b, 0.02 * Math.sin(an) * rnd())
    base.set(p.toArray(), i * 3)
    dir.set(d.toArray(), i * 3)
    par.set([(slow ? 0.05 * 600 ** rnd() : 30 * 33 ** rnd()) * ray, 10 ** (-7.5 + 4.6 * rnd()), rnd(), rnd()], i * 4)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(base, 3))
  g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3))
  g.setAttribute('aRnd', new THREE.BufferAttribute(par, 4))
  return g
}

/** DART: una caja de poco más de un metro y dos paneles que se desenrollaron en el espacio. Medidas en km. */
function ship(): THREE.Group {
  const g = new THREE.Group(), m = 0.001
  const gold = new THREE.MeshStandardMaterial({ color: '#b98d4a', metalness: 0.35, roughness: 0.5 }), cell = new THREE.MeshStandardMaterial({ color: '#27457c', metalness: 0.2, roughness: 0.4, side: THREE.DoubleSide }), white = new THREE.MeshStandardMaterial({ color: '#d9dde3', roughness: 0.6 })
  const box = (w: number, h: number, d: number, x: number, z: number, mat: THREE.Material): void => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w * m, h * m, d * m), mat)
    o.position.set(x * m, 0, z * m)
    g.add(o)
  }
  box(1.8, 1.9, 1.8, 0, 0, gold)
  box(0.7, 0.7, 0.5, 0, 1.1, white)
  for (const s of [-1, 1]) {
    box(8.5, 0.05, 2.2, s * 5.4, 0, cell)
    for (let i = 0; i <= 5; i++) box(0.07, 0.09, 2.3, s * (1.2 + i * 1.7), 0, white)
  }
  g.scale.setScalar(SHIP_SCALE)
  g.traverse((o) => { o.frustumCulled = false })
  return g
}

/** Choque de DART contra Dimorphos. Todo depende de la fecha, así que se puede ir atrás y adelante. */
function Dart() {
  const dpr = useThree((s) => s.viewport.dpr)
  const v = useMemo(() => {
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const
    const u = { uT: { value: 0 }, uPx: { value: 1 }, uAnti: { value: new THREE.Vector3() }, uKm: { value: 1 }, uColor: { value: new THREE.Color('#d8c8b0') }, uGain: { value: 0.9 } }, glow = { value: 0 }
    const dust = new THREE.Points(ejecta(), new THREE.ShaderMaterial({ vertexShader: EJECTA_VERT, fragmentShader: EJECTA_FRAG, uniforms: u, ...add }))
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: CORONA_VERT, fragmentShader: FLASH_FRAG, uniforms: { uGlow: glow, uSize: { value: 1 } }, ...add }))
    flash.position.copy(from).multiplyScalar(0.075)
    flash.scale.setScalar(0.3)
    const craft = ship(), root = new THREE.Group()
    root.add(dust, flash, craft)
    dust.frustumCulled = flash.frustumCulled = false
    return { root, dust, flash, craft, u, glow }
  }, [])
  useEffect(() => () => v.root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose() }
  }), [v])
  useFrame(() => {
    const s = world.get('dimorphos'), t = (clock.jd - DART_IMPACT) * 86400
    v.root.visible = s.visible && world.mode !== 'compare' && t > -60 && t < 2e6 && (s.px > 3 || useApp.getState().event === 'dart')
    if (!v.root.visible) return
    world.relative(s.pos, v.root.position)
    v.root.scale.setScalar(s.radius / s.data.radiusKm)
    v.craft.visible = t < 0
    // Acercamiento acortado: a 6 km/s, la nave solo se vería el último instante.
    if (t < 0) {
      // El morro hacia Dimorphos y los paneles hacia el Sol.
      ahead.copy(from).negate()
      up.copy(s.sunDir).addScaledVector(ahead, -s.sunDir.dot(ahead)).normalize()
      v.craft.quaternion.setFromRotationMatrix(aim.makeBasis(across.crossVectors(up, ahead), up, ahead))
      v.craft.position.copy(from).multiplyScalar(s.data.radiusKm * (1.1 + 6.5 * Math.sqrt(dartDistance(clock.jd) / (30 * DART_SPEED))))
    }
    v.dust.visible = t >= 0
    v.u.uT.value = Math.max(0, t)
    v.u.uPx.value = dpr * 2.2
    v.u.uAnti.value.copy(s.sunDir).negate()
    v.flash.visible = t >= 0 && t < 12
    v.glow.value = Math.exp(-Math.max(0, t) / 1.6)
  })
  return <primitive object={v.root} />
}

export function Encounters() {
  return <><Flyby /><Dart /></>
}
