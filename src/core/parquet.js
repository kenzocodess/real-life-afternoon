import * as T from 'three/webgpu'
import {
  reflector,
  texture,
  normalView,
  positionViewDirection,
  abs,
  pow,
  mix,
  float,
  uniform,
} from 'three/tsl'

// The floor plane follows Y=0. The finish takes its local roughness from
// the scanned boards and resolves the reflected scene at a matching mip.
export function parquet(w, renderer) {
  if (!renderer.backend.isWebGPUBackend) return
  const original = w.floor.material
  original.roughness = 0.93
  const material = new T.MeshStandardNodeMaterial({
    color: original.color,
    map: original.map,
    normalMap: original.normalMap,
    normalScale: original.normalScale,
    roughnessMap: original.roughnessMap,
    roughness: original.roughness,
    aoMap: original.aoMap,
    aoMapIntensity: original.aoMapIntensity,
  })
  const image = reflector({ resolutionScale: 0.37, generateMipmaps: true, bounces: false })
  image.target.rotation.x = -Math.PI / 2
  image.target.position.y = 0.001
  w.scene.add(image.target)
  const rough = texture(original.roughnessMap).g
  const angle = abs(normalView.dot(positionViewDirection)).saturate()
  const weight = pow(angle.oneMinus(), 3).mul(0.24).add(0.046)
  const variation = mix(1.34, 0.36, rough)
  let active = true
  const visibility = uniform(1)
  material.emissiveNode = image
    .level(float(1.75).add(rough.mul(3.1)))
    .rgb.clamp(0, 4)
    .mul(variation)
    .mul(weight)
    .mul(visibility)
  // Beyond the patio step only a sliver of the boards is visible through
  // the doorway. Fade out before skipping the second scene render entirely.
  w.updates.push((time, dt, camera) => {
    visibility.value = T.MathUtils.smoothstep(camera.position.z, -2.1, -0.35)
    w.floor.material = active && visibility.value > 0 ? material : original
  })
  w.floor.material = material
  return {
    setQuality(mode) {
      active = mode === 'High' || mode === 'Ultra'
      image.reflector.resolutionScale = mode === 'Ultra' ? 0.52 : 0.37
    },
    dispose() {
      image.dispose()
      original.dispose()
      material.dispose()
    },
  }
}
