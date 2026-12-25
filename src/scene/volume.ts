import * as THREE from 'three'

/** Textura 3D a partir de los datos de un cubo. */
export function volume(data: Uint8Array<ArrayBuffer>, [x, y, z]: readonly [number, number, number], format: THREE.PixelFormat, repeat = false): THREE.Data3DTexture {
  const m = new THREE.Data3DTexture(data, x, y, z), wrap = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  Object.assign(m, { format, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: wrap, wrapT: wrap, wrapR: wrap, unpackAlignment: 1, needsUpdate: true })
  return m
}
