import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { CMB_MPC, equatorialDir, galacticDir } from '@/astronomy/cosmos'
import { BOOTES, deepPlace, LOCAL } from '@/data/cosmos'
import { rig } from '@/engine/camera'
import { loadCatalogue, loadGalaxy, loadWeb } from '@/engine/cosmosData'
import { BAR_AXIS, clusterMembers, STAR_UNIT, WEB_L } from '@/engine/cosmosGen'
import { deep, GAL_TO_SCENE, SCENE_TO_GAL } from '@/engine/deep'
import type { QualityConfig } from '@/engine/quality'
import { loadTexture } from '@/engine/textures'
import { t } from '@/i18n'
import { useApp } from '@/store/useApp'
import { CMB_FRAG, CMB_VERT, DISC_STAR_VERT, DOT_FRAG, GALAXIES_FRAG, GALAXIES_VERT, GALAXY_FRAG, GALAXY_VERT, QUASAR_VERT, SHELL_FRAG, SHELL_VERT, SPIRAL_FRAG, SPIRAL_VERT, WEB_VERT } from './shaders/cosmos'
import { defer } from './Warmup'

const smooth = (a: number, b: number, x: number): number => THREE.MathUtils.smoothstep(x, a, b)
const float = (n: number): string => (Number.isInteger(n) ? `${n}.` : String(n))
const BLEND = { depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const

/** Ejes del disco de una galaxia (columnas: eje mayor, eje menor y polo), a partir de cómo se ve desde aquí. */
function discAxes(pos: Vec3, pa: number, e: number, radius: number): THREE.Matrix3 {
  const n = new THREE.Vector3(...pos).normalize(), pole = new THREE.Vector3(...equatorialDir(0, 90)), east = new THREE.Vector3().crossVectors(pole, n).normalize(), north = new THREE.Vector3().crossVectors(n, east)
  const a = THREE.MathUtils.degToRad(pa), major = north.clone().multiplyScalar(Math.cos(a)).addScaledVector(east, Math.sin(a)), minor = north.multiplyScalar(Math.sin(a)).addScaledVector(east, -Math.cos(a))
  const cos = 1 - e, v = minor.multiplyScalar(cos).addScaledVector(n, -Math.sqrt(1 - cos * cos)), up = new THREE.Vector3().crossVectors(major, v)
  return new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeBasis(major, v, up)).multiplyScalar(radius)
}

/** Todo lo que hay más allá de las estrellas vecinas. Los datos se piden la primera vez que se sale del sistema solar. */
export function Cosmos({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const root = new THREE.Group(), rich = q.stars > 20000, fine = q.stars > 12000
    const px = { value: 1 }, focal = { value: 1000 }, toScene = { value: GAL_TO_SCENE }, camGal = { value: new THREE.Vector3() }, camUni = { value: new THREE.Vector3() }, camCmb = { value: new THREE.Vector3() }
    const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1)
    blank.needsUpdate = true
    const galaxyMap = { value: blank as THREE.Texture }, cmbMap = { value: blank as THREE.Texture }, distGal = { value: 1 }, distUni = { value: 1 }, hide = { value: new THREE.Vector4() }, hole = { value: new THREE.Vector4(...BOOTES.at, BOOTES.radius) }, clear = { value: 0 }
    const material = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, defines: Record<string, string | number> = {}, side: THREE.Side = THREE.FrontSide): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader, fragmentShader, defines, side, uniforms: { uToScene: toScene, uPx: px, uFocal: focal, uFade: { value: 0 }, ...uniforms }, ...BLEND })
    const add = <T extends THREE.Mesh | THREE.Points>(m: T, order: number): T & { material: THREE.ShaderMaterial } => { m.renderOrder = order; m.frustumCulled = false; m.visible = false; root.add(defer(m)); return m as T & { material: THREE.ShaderMaterial } }
    const points = (): THREE.BufferGeometry => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3))

    const cmb = add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), material(CMB_VERT, CMB_FRAG, { uCam: camCmb, uCmb: cmbMap }, {}, THREE.DoubleSide)), -98)
    const quasars = add(new THREE.Points(points(), material(QUASAR_VERT, DOT_FRAG, { uCam: camUni }, { SCALE: '10000.' })), -97)
    const cells: number[] = []
    for (const x of [-1, 0]) for (const y of [-1, 0]) for (const z of [-1, 0]) cells.push(x, y, z)
    const webGeo = new THREE.InstancedBufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)).setAttribute('aPt', new THREE.BufferAttribute(new Float32Array(4), 4)).setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(cells), 3)) as THREE.InstancedBufferGeometry
    webGeo.instanceCount = 8
    const web = add(new THREE.Points(webGeo, material(WEB_VERT, DOT_FRAG, { uCam: camUni, uDist: distUni, uInner: { value: 170 }, uVoid: hole, uClear: clear }, { SIDE: float(WEB_L) })), -96)
    const galaxies = add(new THREE.Points(points(), material(GALAXIES_VERT, GALAXIES_FRAG, { uCam: camUni, uDist: distUni, uHide: hide, uVoid: hole, uClear: clear }, { SCALE: '1.' })), -95)
    const c = galacticDir(307, 9)
    const shell = add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), material(SHELL_VERT, SHELL_FRAG, { uCam: camUni, uAt: { value: new THREE.Vector3(c[0] * 62, c[1] * 62, c[2] * 62) }, uSize: { value: new THREE.Vector3(82, 78, 62) } }, {}, THREE.DoubleSide)), -94)

    const hollow = add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), material(SHELL_VERT, SHELL_FRAG, { uCam: camUni, uAt: { value: new THREE.Vector3(...BOOTES.at) }, uSize: { value: new THREE.Vector3(BOOTES.radius, BOOTES.radius, BOOTES.radius) } }, {}, THREE.DoubleSide)), -94)

    // Grupo Local: las enanas, como puntos; Andrómeda y el Triángulo, con su disco orientado como en el cielo.
    const big = new Set(['gal-andromeda', 'gal-triangulum']), local = (list: { pos: Vec3; mv: number; type: string }[]): THREE.BufferGeometry => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.flatMap((x) => x.pos.map((p) => p / 1e6))), 3))
      // Luminosidad y tipo con la misma codificación que el catálogo.
      return g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(list.flatMap((x) => [((4.83 - x.mv) / 2.5 - 7) / 6, /Irr|Im|S[bc]/.test(x.type) ? 0.6 : -0.3])), 2))
    }
    const dwarfs = add(new THREE.Points(local(LOCAL.filter((g) => !big.has(g.id))), material(GALAXIES_VERT, GALAXIES_FRAG, { uCam: camUni, uDist: distUni, uHide: hide, uVoid: hole, uClear: clear }, { SCALE: '1.' })), -93)
    const majors = add(new THREE.Points(local([{ pos: [8178, 0, 0], mv: -21, type: 'Sb' }, ...LOCAL.filter((g) => big.has(g.id))]), material(GALAXIES_VERT, GALAXIES_FRAG, { uCam: camUni, uDist: distUni, uHide: hide, uVoid: hole, uClear: clear }, { SCALE: '1.' })), -93)
    // Galaxias del cúmulo que se visita, ampliadas para que se distingan.
    const members = add(new THREE.Points(points(), material(GALAXIES_VERT, GALAXIES_FRAG, { uCam: camUni, uDist: distUni, uHide: { value: new THREE.Vector4() }, uVoid: hole, uClear: { value: 0 }, uGrow: { value: 1 } }, { SCALE: '1.', GROW: '' })), -92)
    const plane = new THREE.PlaneGeometry(2, 2)
    const spirals = LOCAL.filter((g) => big.has(g.id)).map((g) => {
      const m31 = g.id === 'gal-andromeda', radius = m31 ? 0.024 : 0.0095, rel = { value: new THREE.Vector3() }
      return { id: g.id, pos: g.pos, radius, rel, mesh: add(new THREE.Mesh(plane, material(SPIRAL_VERT, SPIRAL_FRAG, { uRel: rel, uAxes: { value: discAxes(g.pos, g.pa, g.e, radius) }, uGalaxy: galaxyMap, uYoung: { value: m31 ? 0.45 : 1 } }, {}, THREE.DoubleSide)), -92) }
    })

    const invProj = { value: new THREE.Matrix4() }
    const galaxy = add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material(GALAXY_VERT, GALAXY_FRAG, { uToGal: { value: SCENE_TO_GAL }, uInvProj: invProj, uCam: camGal, uGalaxy: galaxyMap, uBar: { value: new THREE.Vector2(...BAR_AXIS) } }, { STEPS: q.stars < 6000 ? 18 : fine ? (rich ? 56 : 40) : 26 })), -91)
    const disc = add(new THREE.Points(points(), material(DISC_STAR_VERT, DOT_FRAG, { uCam: camGal, uDist: distGal }, { UNIT: STAR_UNIT })), -90)
    return { root, rich, fine, px, focal, camGal, camUni, camCmb, galaxyMap, cmbMap, distGal, distUni, hide, clear, invProj, cmb, quasars, web, galaxies, shell, hollow, dwarfs, majors, members, cluster: { id: '', at: new THREE.Vector3(), radius: 1, k: 0 }, spirals, galaxy, disc, blank, webLoaded: false, asked: false, askedWeb: false, live: true }
  }, [q])

  useEffect(() => {
    v.live = true
    return () => {
      v.live = false
      deep.ready = false
      v.root.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })
      v.galaxyMap.value.dispose()
      v.cmbMap.value.dispose()
      v.blank.dispose()
    }
  }, [v])

  const failed = (): void => useApp.getState().notify(t('textureError'))
  const load = (): void => {
    v.asked = true
    const size = v.rich ? 1024 : v.fine ? 768 : 512
    loadGalaxy(size, v.rich ? 90000 : v.fine ? 45000 : 20000).then((d) => {
      if (!v.live) return
      const m = new THREE.DataTexture(d.map, size, size)
      Object.assign(m, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true })
      v.galaxyMap.value = m
      v.disc.geometry.dispose()
      v.disc.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(d.pos, 3)).setAttribute('aCol', new THREE.BufferAttribute(d.col, 4, true))
      deep.ready = true
    }).catch(failed)
    loadCatalogue().then((d) => {
      if (!v.live) return
      v.galaxies.geometry.dispose()
      v.galaxies.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(d.pos, 3)).setAttribute('aKind', new THREE.BufferAttribute(d.kind, 2))
      v.quasars.geometry.dispose()
      v.quasars.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(d.quasars, 3, true))
    }).catch(failed)
  }
  const loadFar = (): void => {
    v.askedWeb = true
    loadWeb(64).then((w) => {
      if (!v.live) return
      const pt = new THREE.BufferAttribute(w, 4, true)
      // `position` solo dice cuántos puntos hay.
      v.web.geometry.setAttribute('position', pt).setAttribute('aPt', pt)
      // Los puntos están barajados: basta dibujar una parte.
      v.web.geometry.setDrawRange(0, Math.floor((w.length / 4) * (v.rich ? 0.36 : v.fine ? 0.2 : 0.09)))
      v.webLoaded = true
    }).catch(failed)
    loadTexture(`${import.meta.env.BASE_URL}textures/cmb.webp`, true, undefined, THREE.RedFormat).then((m) => {
      if (!v.live) { m.dispose(); return }
      m.wrapS = THREE.RepeatWrapping
      v.cmbMap.value = m
    }).catch(failed)
  }

  useFrame((st) => {
    const out = rig.mode === 'deep', far = Math.hypot(...deep.cam)
    v.root.visible = out && far > 100 && deep.hole < 0.995
    if (out && !v.asked) load()
    if (out && !v.askedWeb && deep.pc > 2e7) loadFar()
    if (!v.root.visible) return
    v.px.value = st.viewport.dpr
    v.focal.value = rig.height / 2 / Math.tan(THREE.MathUtils.degToRad(rig.camera.fov) / 2)
    v.camGal.value.set(...deep.camGal)
    v.camUni.value.set(...deep.camUni)
    v.camCmb.value.copy(v.camUni.value).divideScalar(CMB_MPC)
    v.clear.value += ((rig.deepTarget?.id === 'void-bootes' ? 1 : 0) - v.clear.value) * 0.05
    v.hide.value.set(deep.galaxyAt[0] / 1e6, deep.galaxyAt[1] / 1e6, deep.galaxyAt[2] / 1e6, deep.galaxyFade)
    v.distGal.value = deep.pc / 1000
    v.distUni.value = deep.pc / 1e6
    v.invProj.value.copy(rig.camera.projectionMatrixInverse)
    const x = Math.log10(far), show = (m: { visible: boolean; material: THREE.ShaderMaterial }, k: number): void => { m.visible = k > 0.002; m.material.uniforms.uFade!.value = k }
    const gone = 1 - smooth(6.3, 6.9, x)
    show(v.galaxy, deep.ready ? (1 - 0.72 * deep.veil) * smooth(2.5, 3.3, x) * gone * (0.3 + 0.25 * smooth(3.8, 4.4, x) + 0.5 * smooth(5.4, 6.2, x)) : 0)
    // Dentro del plano, un disco plano se vería como una raya recta.
    show(v.disc, deep.ready ? smooth(80, 900, Math.abs(deep.camGal[2])) * smooth(3, 3.8, x) * (1 - smooth(5.4, 6.1, x)) * 0.7 : 0)
    show(v.dwarfs, 4 * smooth(4.6, 5.5, x) * (1 - smooth(7.4, 8, x)))
    show(v.majors, smooth(6.3, 6.9, x) * (1 - smooth(8, 8.6, x)))
    for (const s of v.spirals) {
      s.rel.value.set(s.pos[0] / 1e6 - deep.camUni[0], s.pos[1] / 1e6 - deep.camUni[1], s.pos[2] / 1e6 - deep.camUni[2])
      show(s.mesh, deep.ready ? smooth(4.3, 5.2, x) * gone * (0.8 + 2.6 * smooth(5.8, 6.4, x)) * (s.id === deep.galaxy ? 1 - deep.galaxyFade : 1) : 0)
    }
    show(v.galaxies, smooth(4.8, 6, x) * (1 + 1.1 * smooth(6.4, 7.3, x) * (1 - smooth(7.7, 8.3, x))) * (1 - 0.72 * smooth(8.2, 8.9, x)) * (1 - smooth(9.2, 9.8, x)))
    const place = deepPlace(rig.deepHeading?.id ?? '')
    if (place?.kind === 'cluster' && place.id !== 'great-attractor' && v.cluster.id !== place.id) {
      const group = place.radius < 1e6, m = clusterMembers(place.radius / 1e6, group ? 26 : 420, Math.round(Math.abs(place.pos[0]) / 1e4)), c = place.pos.map((p) => p / 1e6)
      for (let i = 0; i < m.pos.length; i++) m.pos[i]! += c[i % 3]!
      v.members.geometry.dispose()
      v.members.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(m.pos, 3)).setAttribute('aKind', new THREE.BufferAttribute(m.kind, 2))
      v.members.material.uniforms.uGrow!.value = Math.min(14, (group ? 5 : 1.9) * (place.radius / 1e6))
      v.cluster = { id: place.id, at: new THREE.Vector3(c[0], c[1], c[2]), radius: place.radius / 1e6, k: 0 }
    }
    v.cluster.k += ((v.cluster.id !== '' && v.cluster.id === place?.id ? 1 : 0) - v.cluster.k) * 0.04
    show(v.members, v.cluster.id ? 2.4 * v.cluster.k * (1 - smooth(6, 16, v.cluster.at.distanceTo(v.camUni.value) / v.cluster.radius)) : 0)
    show(v.shell, (rig.deepTarget?.id === 'void-bootes' ? 0.1 : 0.45) * smooth(7.7, 8.1, x) * (1 - smooth(8.7, 9.1, x)))
    show(v.hollow, 0.8 * smooth(8, 8.3, x) * (1 - smooth(9, 9.4, x)) * (rig.deepTarget?.id === 'void-bootes' ? 0.55 : 0.2))
    show(v.web, v.webLoaded ? (v.rich ? 4.6 : 6.5) * smooth(8, 8.7, x) * (1 - smooth(9.9, 10.4, x)) : 0)
    show(v.quasars, 0.9 * smooth(8.9, 9.8, x))
    show(v.cmb, 0.6 * smooth(9.75, 10.3, x))
  }, -5)
  return <primitive object={v.root} />
}
