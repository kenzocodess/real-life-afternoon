import { MathUtils } from 'three/webgpu'
const radius = 0.208
export function ground(x, z) {
  if (z > -0.12) return 0
  return Math.abs(x) < 3.396 && z > -4 ? -0.079 + z * 0.003 : -0.109
}
// Project a vertical capsule footprint out of an oriented box, retaining
// the tangential component for sliding. Small substeps avoid tunnelling.
export function project(p, b, apply = true) {
  if (!b.active() || b.high < p.floor + 0.15 || b.low > p.floor + p.eye + 0.094) return false
  const c = Math.cos(b.yaw),
    s = Math.sin(b.yaw),
    x = p.x - b.x,
    z = p.z - b.z
  const u = c * x - s * z,
    v = s * x + c * z
  let a = u - MathUtils.clamp(u, -b.w / 2, b.w / 2),
    d = v - MathUtils.clamp(v, -b.d / 2, b.d / 2)
  const length = Math.hypot(a, d)
  if (length >= radius - 0.00001) return false
  if (!apply) return true
  if (length < 0.00001) {
    if (b.w / 2 - Math.abs(u) < b.d / 2 - Math.abs(v)) a = (u < 0 ? -1 : 1) * (b.w / 2 + radius) - u
    else d = (v < 0 ? -1 : 1) * (b.d / 2 + radius) - v
  } else {
    const factor = (radius - length) / length
    a *= factor
    d *= factor
  }
  p.x += a * c + d * s
  p.z += d * c - a * s
  return true
}
export function move(w, p, dx, dz) {
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.077))
  for (let i = 0; i < count; i++) {
    p.x += dx / count
    p.z += dz / count
    for (let j = 0; j < 2; j++) for (const b of w.obstacles) project(p, b)
  }
}
export function updateDoor(w, p, value, check = true) {
  const { pivot, collider: b, levers, handle } = w.door
  function place(t) {
    const f = MathUtils.smootherstep(t, 0.11, 1)
    const a = 1.695 * f + 0.035 * Math.sin(f * Math.PI * 2)
    pivot.rotation.y = a
    b.yaw = a
    b.x = 0.482 - 0.482 * Math.cos(a)
    b.z = 0.022 + 0.482 * Math.sin(a)
    for (const lever of levers) lever.rotation.z = -0.468 * Math.sin(Math.PI * Math.min(1, t * 2.36))
    handle.pos.set(-0.848, 1, 0.025)
    pivot.localToWorld(handle.pos)
  }
  const before = w.door.t
  place(value)
  if (check && project(p, b, false)) {
    place(before)
    return false
  }
  w.door.t = value
  return true
}
