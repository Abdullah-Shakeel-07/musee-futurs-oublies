import * as THREE from 'three'

/** Colour brighter than 1 so that the bloom picks it up. */
export const glow = (hex: string, k = 2) => new THREE.Color(hex).multiplyScalar(k)

export const setFov = (cam: THREE.Camera, fov: number) => {
  const c = cam as THREE.PerspectiveCamera
  if (Math.abs(c.fov - fov) > 0.01) {
    c.fov = fov
    c.updateProjectionMatrix()
  }
}
