import { Canvas } from '@react-three/fiber'
import { useFrame } from '@react-three/fiber'
import type { EffectComposer } from 'postprocessing'
import { useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { rig } from '@/engine/camera'
import { deep } from '@/engine/deep'
import { metrics } from '@/engine/metrics'
import { pixelRatio, QUALITY } from '@/engine/quality'
import { useApp } from '@/store/useApp'
import { t } from '@/i18n'
import { Asteroids } from './Asteroids'
import { Beacons } from './Beacons'
import { Belts } from './Belts'
import { BlackHoles } from './BlackHoles'
import { Bodies } from './Bodies'
import { EarthLayers } from './EarthLayers'
import { Effects } from './Effects'
import { Capture } from './Capture'
import { Comets } from './Comets'
import { CosmicEvents } from './CosmicEvents'
import { Cosmos } from './Cosmos'
import { Encounters } from './Encounters'
import { Engine } from './Engine'
import { IceWorlds } from './IceWorlds'
import { LightRay } from './LightRay'
import { MarsSky } from './MarsSky'
import { Missions } from './Missions'
import { Orbits } from './Orbits'
import { Plumes } from './Plumes'
import { Pointer } from './Pointer'
import { Regions } from './Regions'
import { Sky } from './Sky'
import { SmallBodies } from './SmallBodies'
import { Sun } from './Sun'
import { Galaxies } from './Galaxies'
import { StarClusters } from './StarClusters'
import { Nebulae } from './Nebulae'
import { Systems } from './Systems'
import { Warmup } from './Warmup'
import { WorldLayers } from './WorldLayers'
import { XRay } from './XRay'

/** El sistema solar deja de dibujarse cuando ya no es más que un punto. */
function Solar({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame(() => { if (g.current) g.current.visible = deep.solar }, -99)
  return <group ref={g}>{children}</group>
}

export default function Universe() {
  const q = QUALITY[useApp((s) => s.resolved)]
  const composer = useRef<EffectComposer>(null)
  useApp((s) => s.lang)
  return (
    <Canvas
      camera={rig.camera as THREE.PerspectiveCamera & { manual?: boolean }}
      dpr={metrics.dpr || pixelRatio(q)}
      // `Warmup` lo pone en marcha cuando los sombreadores están compilados.
      frameloop="never"
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping
        gl.setClearColor('#000000', 1)
      }}
      role="img"
      aria-label={t('canvasLabel')}
    >
      <Engine q={q} />
      <Pointer />
      <Sky q={q} />
      <Cosmos q={q} />
      <Galaxies q={q} />
      <StarClusters q={q} />
      <Nebulae q={q} />
      <Solar>
      <Sun q={q} />
      <Bodies q={q} />
      <IceWorlds q={q} />
      <EarthLayers />
      <WorldLayers />
      <MarsSky />
      <Plumes />
      <Beacons />
      <Belts q={q} />
      <Regions q={q} />
      <Asteroids />
      <Comets q={q} />
      <SmallBodies />
      <Encounters />
      <Orbits />
      <Missions />
      <LightRay />
      <XRay />
      </Solar>
      <Systems q={q} />
      <BlackHoles q={q} />
      <CosmicEvents q={q} />
      <Effects q={q} composer={composer} />
      <Capture q={q} />
      <Warmup q={q} composer={composer} />
    </Canvas>
  )
}
