import { GPUTimer } from 'three/webgpu'

// Inspect the same device that submitted the draw calls. WebGPURenderer
// can fall back to WebGL 2 even when initialization succeeds.
export async function measureFrame(renderer, scene, camera) {
  const { backend } = renderer
  const device = backend.isWebGPUBackend ? backend.device : null
  const info = device?.adapterInfo
  const timer = new GPUTimer(renderer)
  device?.pushErrorScope('validation')
  renderer.info.reset()
  timer.begin()
  renderer.render(scene, camera)
  // Three resets these counters at the next frame, before readback can finish.
  const { drawCalls, triangles } = renderer.info.render
  const timing = timer.end()
  const validation = device?.popErrorScope()
  await device?.queue.onSubmittedWorkDone()
  const error = await validation
  if (error) throw new Error(error.message)
  return {
    backend: device ? 'WebGPU' : 'WebGL 2',
    vendor: info?.vendor,
    architecture: info?.architecture,
    description: info?.description,
    fallback: info?.isFallbackAdapter,
    queueCompleted: Boolean(device),
    gpuMs: (await timing)?.delta ?? null,
    drawCalls,
    triangles,
  }
}
