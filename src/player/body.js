import { makeArm } from './arms.js'
import * as T from 'three/webgpu'
import { V, pi } from '../world/kit.js'

const lerp = T.MathUtils.lerp
// Tapered rings define the limb cross sections. The anchor and tip follow
// IK joints, and the cuff, knee folds and shoe stay attached as they bend.
function segment(w, parent, m, profile) {
  const controls = profile.map(([y, r]) => V(r, y, 0))
  const isJeans = m === 'denim'
  const points = new T.CatmullRomCurve3(controls)
    .getPoints(isJeans ? 94 : 28)
    .map((p) => new T.Vector2(Math.max(0, p.x), p.y))
  const geo = new T.LatheGeometry(points, 48)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      a = Math.atan2(p.getX(i), p.getZ(i))
    const pinch = Math.exp(-Math.pow((y - 0.8) / 0.16, 2)) + 0.8 * Math.exp(-Math.pow((y - 0.18) / 0.14, 2))
    const wrinkle = Math.sin(y * 96 + 3 * Math.sin(a * 2.0) + 0.6 * Math.cos(a * 4 - y * 17))
    const s = isJeans
      ? 1 + 0.013 * Math.sin(7 * a + y * 4) + 0.024 * pinch * wrinkle + 0.015 * Math.sin(a * 3 + y * 43)
      : 1
    p.setXYZ(i, p.getX(i) * s, y, p.getZ(i) * s * 1.064)
  }
  geo.computeVertexNormals()
  const o = w.mesh(geo, m, 0, 0, 0, parent)
  if (isJeans) {
    for (const col of [12, 36]) {
      const path = []
      for (let i = 4; i < points.length - 4; i += 2) {
        const k = col * points.length + i
        path.push([p.getX(k) * 1.008, p.getY(k), p.getZ(k) * 1.008])
      }
      w.tube(0x495c70, path, 0.0018, o, false, 5)
    }
  }
  return (a, b) => {
    o.position.copy(a)
    o.scale.y = a.distanceTo(b)
    o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
  }
}
function joint(a, b, bend, length) {
  const straight = b.clone().sub(a)
  const half = straight.length() / 2
  straight.normalize()
  bend.addScaledVector(straight, -bend.dot(straight)).normalize()
  return a
    .clone()
    .lerp(b, 0.5)
    .addScaledVector(bend, Math.sqrt(Math.max(0.0001, length * length - half * half)))
}
export function createBody(w) {
  const { group, ball, box, tube } = w
  const root = group(0, 0, 0, undefined, true)
  const pelvis = ball('denim', 0, 0.9, 0, 0.184, 0.148, 0.129, root, 24)
  const trunk = ball('shirt', 0, 1.24, 0.037, 0.211, 0.363, 0.127, root, 30)
  const invisible = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const head = ball(invisible, 0, 1.638, 0, 0.098, 0.137, 0.115, root)
  const limbs = [-1, 1].map((s) => {
    const upper = segment(w, root, 'denim', [
      [-0.145, 0],
      [-0.09, 0.094],
      [0.22, 0.113],
      [0.57, 0.094],
      [0.76, 0.087],
      [0.81, 0.091],
      [0.84, 0.086],
      [0.98, 0.087],
      [1.095, 0.071],
      [1.185, 0],
    ])
    const lower = segment(w, root, 'denim', [
      [-0.16, 0],
      [-0.09, 0.062],
      [0.02, 0.084],
      [0.12, 0.081],
      [0.16, 0.086],
      [0.2, 0.077],
      [0.35, 0.083],
      [0.61, 0.069],
      [0.76, 0.062],
      [0.82, 0.068],
      [0.9, 0.057],
      [0.97, 0.064],
      [1, 0.06],
      [1.015, 0],
    ])
    const shoe = group(0, 0, 0, root)
    box(0xb8b3a9, 0, 0.023, -0.059, 0.119, 0.043, 0.294, 0.021, shoe)
    ball('grey', 0, 0.067, -0.074, 0.06, 0.052, 0.146, shoe, 22)
    ball('grey', 0, 0.092, 0.006, 0.062, 0.069, 0.085, shoe)
    for (let i = 0; i < 5; i++)
      tube(
        0xa6a29b,
        [
          [-0.038, 0.103 - i * 0.004, -0.04 - i * 0.019],
          [0.004, 0.136 - i * 0.006, -0.043 - i * 0.019],
          [0.038, 0.103 - i * 0.004, -0.044 - i * 0.019],
        ],
        0.0028,
        shoe,
      )
    const sleeve = segment(w, root, 'shirt', [
      [-0.28, 0],
      [-0.14, 0.075],
      [0, 0.086],
      [0.61, 0.083],
      [0.7, 0.082],
      [0.71, 0],
    ])
    const arm = makeArm(w, root, s)
    return { s, upper, lower, shoe, sleeve, arm }
  })
  return function pose(p) {
    const { x, z, yaw, floor, sit, crouch, stride, moving, reach } = p
    root.position.set(x, floor, z)
    root.rotation.y = -(p.seatYaw ?? yaw)
    const chair = p.armchair !== false
    root.updateMatrixWorld()
    const hipH = lerp(0.932 - 0.39 * crouch, 0.558, sit)
    pelvis.position.y = hipH
    trunk.position.set(0, hipH + 0.281 - 0.2 * crouch, 0.063 - p.lean * 0.6)
    trunk.rotation.x = -p.lean * 1.42
    head.position.set(0, p.eye - 0.018, -0.045 - p.lean)
    for (const { s, shoe, lower, upper, arm, sleeve } of limbs) {
      const step = stride + (s > 0 ? 0 : pi),
        swing = Math.cos(step) * moving
      const lift = Math.max(0, Math.sin(step)) * moving
      const hip = V(s * 0.098, hipH, 0.012)
      const foot = V(s * (0.105 + 0.044 * sit), 0.008 + lift * 0.11, lerp(0.294 * swing - 0.042, -0.535, sit))
      const ankle = foot.clone().add(V(0, 0.128, 0))
      const knee = joint(hip, ankle, V(s * (0.087 + sit * 0.176), 0, -1), 0.415)
      upper(hip, knee)
      lower(knee, ankle)
      shoe.position.copy(foot)
      shoe.rotation.set(-0.15 * lift, -s * 0.078, 0)
      const shoulder = V(s * 0.192, p.eye - 0.236, 0.033 - p.lean)
      const wrist = V(
        s * (0.257 + 0.04 * crouch),
        hipH - 0.088 + 0.044 * swing * swing,
        -0.019 - 0.159 * swing - crouch * 0.173,
      )
      const rest = chair ? V(s * 0.382, 0.709, -0.265 + s * 0.009) : V(s * 0.175, 0.685, -0.206 - s * 0.017)
      wrist.lerp(rest, sit)
      const weight = s === 1 ? reach : 0
      const leverForward = V(0, -0.22, -1),
        leverUp = V(0, 1, 0)
      if (weight > 0) {
        const inside = p.z >= 0,
          sign = inside ? 1 : -1
        const lever = w.door.levers[inside ? 1 : 0]
        const local = (x, y, z) => root.worldToLocal(lever.localToWorld(V(x, y, z * sign)))
        const origin = local(0, 0, 0)
        leverForward.copy(local(-0.182 * sign, -0.17, -1)).sub(origin)
        leverUp.copy(local(0, 1, 0)).sub(origin)
        const grip = local(0.077 + 0.022 * sign, 0.045, 0.163)
        wrist.lerp(grip, weight)
        shoulder.lerp(wrist, weight * 0.167)
      }
      const elbow = joint(shoulder, wrist, V(0.46 * s, -1, 0.64), 0.305)
      elbow.lerp(chair ? V(s * 0.345, 0.724, -0.004) : V(s * 0.263, 0.614, 0.002), sit)
      arm(shoulder, elbow, wrist, sit, chair, weight, leverForward, leverUp, swing)
      sleeve(shoulder, elbow)
    }
  }
}
