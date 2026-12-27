import * as T from 'three/webgpu'
import { V } from '../world/kit.js'

// -Z points along the fingers, +Y out of the back of the hand. The same
// basis transports the forearm roll into the wrist without a hard join.
function frame(direction, dorsal) {
  const z = direction.clone().normalize().negate()
  const x = dorsal.clone().cross(z).normalize()
  const y = z.clone().cross(x).normalize()
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
}

export function makeArm(w, root, side) {
  const original = w.assets.arm.getObjectByName('hand')
  const anchors = original.userData.bind.map((p) => V(...p))
  const [shoulder, elbow, wrist] = anchors
  const out = anchors[15].clone().sub(anchors[6])
  const dir = anchors[9].clone().lerp(anchors[12], 0.35).sub(wrist)
  const dorsal = out.cross(dir).normalize()
  const rest = frame(dir, dorsal)
  const skin = new T.MeshStandardMaterial({
    map: w.assets.skin,
    color: 0xf6ebdf,
    roughness: 0.54,
    bumpMap: w.assets.skin,
    bumpScale: 0.00019,
    emissiveMap: w.assets.skin,
    emissive: 0x311b15,
  })
  const carrier = w.group(0, 0, 0, root)
  carrier.scale.x = side
  const mesh = new T.SkinnedMesh(original.geometry, skin)
  carrier.add(mesh)
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  const bones = anchors.map(() => new T.Bone())
  for (let i = 0; i < 3; i++) {
    mesh.add(bones[i])
    bones[i].position.copy(anchors[i])
    bones[i].quaternion.copy(i === 2 ? rest : frame(anchors[i + 1].clone().sub(anchors[i]), dorsal))
  }
  const localDir = rest.clone().invert()
  for (let i = 3; i < bones.length; i++) {
    const parent = i % 3 === 0 ? 2 : i - 1
    bones[parent].add(bones[i])
    bones[i].position.copy(anchors[i]).sub(anchors[parent]).applyQuaternion(localDir)
  }
  // Bind in actor space, before the mirror carrier is included.
  mesh.removeFromParent()
  mesh.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  carrier.add(mesh)
  const mirror = (p) => V(p.x * side, p.y, p.z)
  const lengths = [shoulder.distanceTo(elbow), elbow.distanceTo(wrist)]

  return (a, b, c, sit, chair, reach, leverForward, leverUp, swing) => {
    const points = [a, b, c].map(mirror)
    // Keep the hand tangent to the forearm as the elbow swings past the hip.
    const direction = points[2].clone().sub(points[1]).normalize()
    direction.x = T.MathUtils.clamp(direction.x, -0.085, 0.108)
    const restPose = frame(direction.lerp(V(0.071, -1, -0.19), 0.38), V(1, 0.02, 0.135))
    const seatPose = chair
      ? frame(V(0.064, -0.068, -1), V(0.29, 1, 0))
      : frame(V(-0.195, -0.039, -1), V(0.24, 1, 0))
    const gripPose = frame(leverForward, leverUp)
    const hand = bones[2]
    hand.position.copy(points[2])
    hand.quaternion.copy(restPose).slerp(seatPose, sit).slerp(gripPose, reach)
    hand.scale.setScalar(1.1)
    const up = V(0, 1, 0).applyQuaternion(hand.quaternion)
    for (let i = 0; i < 2; i++) {
      const bone = bones[i],
        axis = points[i + 1].clone().sub(points[i])
      bone.position.copy(points[i])
      const normal = i === 1 ? up : V(1, 0, 0.18).lerp(up, 0.31)
      bone.quaternion.copy(frame(axis, normal))
      bone.scale.set(i ? 1.1 : 1.06, 1.09, axis.length() / lengths[i])
    }
    for (let digit = 0; digit < 5; digit++) {
      const mcp = bones[3 + digit * 3],
        pip = bones[4 + digit * 3],
        tip = bones[5 + digit * 3]
      const relax = 0.071 + digit * 0.038 + swing * 0.027
      const curve = T.MathUtils.lerp(relax, chair ? 0.11 : 0.063, sit) + side * 0.012 * sit
      if (digit === 0) {
        mcp.rotation.set(-0.06 + 0.09 * sit, -0.12 - 0.22 * sit - reach * 0.31, 0.135 + 0.15 * reach)
        pip.rotation.set(-0.071, -0.19 - 0.09 * sit - reach * 0.34, 0)
        tip.rotation.set(-0.046, -0.12 - reach * 0.24, 0)
      } else {
        mcp.rotation.set(-curve + 0.104 * sit - reach * 0.38, (digit - 2.5) * (0.114 - 0.006 * sit) - 0.02, 0)
        pip.rotation.x = -curve * 1.4 - 1.07 * reach + 0.131 * sit
        tip.rotation.x = -curve * 0.65 - 0.61 * reach + 0.031 * sit
      }
    }
  }
}
