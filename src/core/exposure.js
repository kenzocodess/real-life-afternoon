import { MathUtils as M, DataUtils } from 'three/webgpu'

// Meter a small central patch asynchronously. Bound its influence so a
// coffee cup or a sun glint doesn't abruptly change the entire exposure.
export function meter(renderer, pass) {
  let previous = 0,
    pending = false,
    bias = 0
  return (t, dt, z, instant) => {
    const outdoor = 1 - M.smoothstep(z, -0.91, 0.54)
    const base = M.lerp(1.65, 0.956, outdoor)
    renderer.toneMappingExposure = instant
      ? base
      : M.damp(renderer.toneMappingExposure, base + bias, 2.64, dt)
    if (pending || t - previous < 0.43 || !renderer.backend.isWebGPUBackend) return
    const rt = pass.renderTarget
    previous = t
    pending = true
    renderer
      .readRenderTargetPixelsAsync(rt, rt.width >> 1, rt.height >> 1, 16, 1)
      .then((pixels) => {
        let l = 0
        const at = (i) => (pixels instanceof Uint16Array ? DataUtils.fromHalfFloat(pixels[i]) : pixels[i])
        for (let i = 0; i < 64; i += 4) l += 0.213 * at(i) + 0.715 * at(i + 1) + 0.072 * at(i + 2)
        if (Number.isFinite(l)) bias = M.clamp((0.27 - l / 16) * 0.38, -0.097, 0.088)
      })
      .catch(() => {
        previous = Infinity
      })
      .finally(() => {
        pending = false
      })
  }
}
