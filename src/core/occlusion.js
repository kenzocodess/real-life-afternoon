import * as T from 'three/webgpu'
import { texture3D, vec3, abs, max, smoothstep, mix } from 'three/tsl'

// An indoor occupancy field carries broad contact shade from fixtures and
// furniture outside the frame. Only static, opaque solids contribute. Small
// details and moving hands are left to the depth-aware screen-space pass.
const size = [184, 56, 168]
const origin = [-5.6, -0.38, -0.66]
const step = 0.063
const [X, Y, Z] = size
const stride = [1, X, X * Y]
function soften(data, work, r) {
  for (let k = 0; k < 3; k++) {
    const length = size[k],
      s = stride[k],
      span = length * s
    const inv = 1 / (2 * r + 1)
    for (let base = 0; base < data.length; base += span)
      for (let offset = 0; offset < s; offset++) {
        const start = base + offset
        let sum = r * data[start]
        for (let i = 0; i <= r; i++) sum += data[start + i * s]
        for (let i = 0; i < length; i++) {
          work[start + i * s] = sum * inv
          sum += data[start + Math.min(length - 1, i + r + 1) * s] - data[start + Math.max(0, i - r) * s]
        }
      }
    data.set(work)
  }
}

export function roomField(w) {
  const grid = new Float32Array(X * Y * Z)
  const work = new Float32Array(grid.length)
  const box = new T.Box3(),
    d = new T.Vector3()
  w.scene.updateMatrixWorld(true)
  function add(o) {
    if (o.isInstancedMesh || (o.userData.live && o !== w.floor)) return
    if (
      o.isMesh &&
      !o.material.transparent &&
      !['sash', 'frame', 'glazingBead', 'panelMould', 'tap'].includes(o.name)
    ) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
      box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
      box.getSize(d)
      if (
        box.min.z < 9.55 &&
        box.max.z > -0.23 &&
        box.max.y > -0.1 &&
        box.min.y < 2.82 &&
        box.min.x < 5.33 &&
        box.max.x > -5.1 &&
        d.x * d.y * d.z > 0.00024 &&
        d.y < 3 &&
        d.x < 10.5 &&
        d.z < 10.3
      ) {
        const lo = box.min.toArray().map((n, i) => Math.max(0, Math.floor((n - origin[i]) / step)))
        const hi = box.max.toArray().map((n, i) => Math.min(size[i], Math.ceil((n - origin[i]) / step)))
        const density = Math.min(1, Math.min(d.x, d.y, d.z) / 0.087)
        for (let z = lo[2]; z < hi[2]; z++)
          for (let y = lo[1]; y < hi[1]; y++) {
            let j = (z * Y + y) * X + lo[0]
            for (let x = lo[0]; x < hi[0]; x++, j++) grid[j] = Math.max(grid[j], density)
          }
      }
    }
    o.children.forEach(add)
  }
  add(w.scene)
  // Two different radii preserve narrow gaps and the soft shadows cast by
  // large furnishings. The volume is generated once, with no per-frame work.
  soften(grid, work, 2)
  soften(grid, work, 2)
  const result = new Uint8Array(grid.length)
  for (let i = 0; i < result.length; i++) result[i] = Math.round(grid[i] * 115)
  soften(grid, work, 5)
  soften(grid, work, 6)
  for (let i = 0; i < result.length; i++) result[i] += Math.round(grid[i] * 140)
  const map = new T.Data3DTexture(result, X, Y, Z)
  map.format = T.RedFormat
  map.minFilter = map.magFilter = T.LinearFilter
  map.unpackAlignment = 1
  map.needsUpdate = true
  w.roomField = map
}

export function roomContact(map, world, eye) {
  const extent = vec3(...size.map((n) => n * step))
  const q = world.sub(vec3(...origin)).div(extent)
  const towardViewer = eye.sub(world).normalize().mul(0.052).div(extent)
  const density = texture3D(map, q.add(towardViewer)).r
  const edge = abs(q.sub(0.5))
  const fade = smoothstep(0.45, 0.5, max(edge.x, max(edge.y, edge.z))).oneMinus()
  return mix(1, 0.36, smoothstep(0.21, 0.88, density).mul(fade))
}
