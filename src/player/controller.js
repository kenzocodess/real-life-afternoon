import { MathUtils as M } from 'three/webgpu'
import { sample } from '../cinematic/timeline.js'
import { V, pi } from '../world/kit.js'
import { createBody } from './body.js'
import { ground, project, move, updateDoor } from '../systems/physics.js'

export function player(w, camera, audio, settings) {
  const pose = createBody(w)
  const p = { ...sample(0), floor: 0, vy: 0, stride: 0, moving: 0 }
  const keys = new Set()
  let vx = 0,
    vz = 0,
    seat = null,
    sitting = false,
    standPath = 0,
    inspection = null,
    focus = null,
    lastTime = 0,
    doorElapsed = 0
  const damp = M.damp
  const smooth = M.smootherstep
  for (const s of w.chairs) {
    w.target(
      'Sit down',
      s.x,
      0.612,
      s.z,
      () => {
        seat = { ...s, exit: [p.x, p.z] }
        sitting = true
        standPath = 0
        audio.chair()
        vx = vz = 0
      },
      1.63,
      0.633,
    )
  }
  function inspect(group) {
    if (inspection) {
      inspection.group.position.copy(inspection.at)
      inspection.group.quaternion.copy(inspection.q)
      inspection = null
      return
    }
    inspection = { group, at: group.position.clone(), q: group.quaternion.clone() }
  }
  w.inspect = inspect
  w.toggleDoor = () => {
    const door = w.door
    door.goal = 1 - door.goal
    doorElapsed = 0
  }
  function reset() {
    if (inspection) inspect()
    keys.clear()
    seat = null
    sitting = false
    standPath = 0
    lastTime = 0
    vx = vz = 0
    doorElapsed = 0
    Object.assign(p, sample(0), { floor: 0, vy: 0, stride: 0, moving: 0 })
    w.door.goal = 0
    updateDoor(w, p, 0, false)
  }
  function interact() {
    if (inspection) {
      inspect()
      return
    }
    if (sitting) {
      sitting = false
      audio.chair()
      return
    }
    if (focus) {
      focus.action()
      if (focus !== w.door.handle) audio.click()
    }
  }
  function look(dx, dy) {
    if (inspection) return
    p.yaw += dx * settings.sensitivity * 0.002
    p.pitch = M.clamp(p.pitch - dy * settings.sensitivity * 0.002, -1.468, 1.464)
  }
  function free(dt) {
    const door = w.door
    if (Math.abs(door.t - door.goal) > 0.00001) {
      const before = doorElapsed
      doorElapsed += dt
      if (before < 0.287 && doorElapsed >= 0.287) audio.latch()
      if (doorElapsed > 0.287) {
        const next = door.t + M.clamp(door.goal - door.t, -dt * 0.745, dt * 0.745)
        if (!updateDoor(w, p, next)) {
          // The moving edge meets the capsule. Hold it there until the way is clear.
          if (door.goal === 0) door.goal = 1
        }
      }
      const distance = door.handle.pos.distanceTo(camera.position)
      p.reach = damp(p.reach, doorElapsed < 0.565 && distance < 1.28 ? 1 : 0, 12, dt)
    } else p.reach = damp(p.reach, 0, 9, dt)
    const oldX = p.x,
      oldZ = p.z
    if (seat) {
      standPath = M.clamp(standPath + (sitting ? dt : -dt) * 1.283, 0, 1)
      const a = smooth(standPath, 0, 1)
      p.x = M.lerp(seat.exit[0], seat.x, a)
      p.z = M.lerp(seat.exit[1], seat.z, a)
      if (sitting && standPath < 1)
        p.yaw += Math.atan2(Math.sin(seat.yaw - p.yaw), Math.cos(seat.yaw - p.yaw)) * Math.min(1, dt * 7)
      p.sit = smooth(standPath, 0.09, 1)
      if (standPath === 0) seat = null
    } else if (!inspection) {
      const squat =
        keys.has('KeyC') ||
        w.obstacles.some(
          (b) => b.low > 1.01 && b.low < p.floor + 1.75 && project({ ...p, eye: 1.65 }, b, false),
        )
      p.crouch = damp(p.crouch, squat ? 1 : 0, 9, dt)
      const speed = squat ? 0.82 : keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3.8 : 1.48
      const f = +keys.has('KeyW') - keys.has('KeyS'),
        r = +keys.has('KeyD') - keys.has('KeyA')
      const s = speed / Math.max(1, Math.hypot(f, r))
      vx = damp(vx, (Math.sin(p.yaw) * f + Math.cos(p.yaw) * r) * s, 13, dt)
      vz = damp(vz, (-Math.cos(p.yaw) * f + Math.sin(p.yaw) * r) * s, 13, dt)
      move(w, p, vx * dt, vz * dt)
      p.sit = damp(p.sit, 0, 6, dt)
    }
    p.lean = 0.126 * p.reach + 0.085 * Math.sin(p.sit * pi)
    p.eye = damp(p.eye, 1.644 - p.sit * 0.497 - p.crouch * 0.694 - 0.092 * p.reach, 9, dt)
    p.blink = 0
    return Math.hypot(p.x - oldX, p.z - oldZ)
  }
  function film(t, instant) {
    const prevX = p.x,
      prevZ = p.z
    Object.assign(p, sample(t))
    if (!instant) {
      if (lastTime < 3.05 && t >= 3.05) audio.chair()
      if (lastTime < 10.179 && t >= 10.179) audio.latch()
    }
    lastTime = t
    w.door.goal = +(t >= 9.96)
    updateDoor(w, p, p.door, false)
    return Math.hypot(p.x - prevX, p.z - prevZ)
  }
  function update(mode, t, dt, elapsed, instant = false) {
    const cinematic = mode === 'film'
    if (mode === 'menu') {
      p.x = -1.21
      p.z = 4.764
      p.eye = 1.46
      p.yaw = -0.409
      p.pitch = -0.228
      p.sit = 0
      p.lean = 0
      p.floor = 0
      p.blink = 0
      pose({ ...p, x: 0, z: 6, eye: 1.64 })
      camera.position.set(p.x, p.eye, p.z)
      camera.rotation.set(p.pitch, -p.yaw + 0.006 * Math.sin(elapsed * 0.28), 0, 'YXZ')
      return ''
    }
    const distance = cinematic ? film(t, instant) : free(dt)
    const groundY = ground(p.x, p.z)
    p.vy -= 9.81 * dt
    p.floor = instant ? groundY : Math.max(groundY, p.floor + dt * p.vy)
    if (p.floor <= groundY) p.vy = 0
    const speed = instant ? 0 : distance / Math.max(dt, 0.001)
    const prev = p.stride
    if (instant && cinematic) p.stride = (t * 2 * pi) / 1.086
    p.stride += instant ? 0 : (distance * pi) / (speed > 2 ? 0.897 : 0.623)
    p.moving =
      instant && cinematic && t > 18 && t < 22
        ? 1
        : damp(p.moving, M.clamp(speed / 1.3, 0, 1) * (1 - p.sit), 10, dt)
    if (Math.floor(prev / pi) !== Math.floor(p.stride / pi) && !instant && p.moving > 0.12) audio.step(p)
    const amount = settings.reduced ? 0 : settings.head
    const step = p.stride
    const bob =
      amount *
      (0.017 * Math.sin(2 * step + 0.135) * p.moving +
        0.0045 * Math.sin(elapsed * 1.744) +
        0.0016 * Math.cos(elapsed * 3.05))
    const offset = Math.min(0.154 + 0.012 * p.sit + p.lean, cinematic ? 0.38 : 0.192)
    const sway = amount * 0.018 * Math.sin(step) * p.moving
    camera.position.set(
      p.x + offset * Math.sin(p.yaw) + sway * Math.cos(p.yaw),
      p.floor + p.eye + bob,
      p.z - offset * Math.cos(p.yaw) + sway * Math.sin(p.yaw),
    )
    camera.rotation.set(
      p.pitch + amount * 0.0024 * Math.sin(elapsed * 1.32),
      -p.yaw,
      amount * 0.006 * Math.sin(step) * p.moving,
      'YXZ',
    )
    p.armchair = !seat || !!seat.arm
    if (!cinematic && seat) {
      const delta = seat.yaw - p.yaw
      p.seatYaw = p.yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * smooth(p.sit, 0.06, 0.96)
    } else p.seatYaw = undefined
    pose(p)
    if (inspection) {
      const o = inspection.group
      o.position.copy(camera.localToWorld(V(0, -0.025, -0.352)))
      o.quaternion.copy(camera.quaternion)
      o.rotateX(pi * 0.413)
      o.rotateY(Math.sin(elapsed) * 0.53)
      return 'Put down'
    }
    if (cinematic) return ''
    if (sitting) return 'Stand up'
    focus = null
    const direction = camera.getWorldDirection(V())
    let best = Infinity
    for (const o of w.targets) {
      const delta = o.pos.clone().sub(camera.position),
        d = delta.length()
      const along = delta.dot(direction)
      if (d > o.range || along < 0.02) continue
      const across = delta.addScaledVector(direction, -along).length()
      const score = across / o.r + d * 0.15
      if (across < o.r && score < best) {
        best = score
        focus = o
      }
    }
    return focus ? (typeof focus.label === 'function' ? focus.label() : focus.label) : ''
  }
  function takeOver() {
    if (p.sit > 0.32) {
      seat = w.chairs[0]
      sitting = true
      standPath = 1
    } else {
      seat = null
      sitting = false
      move(w, p, 0, 0)
    }
  }
  return { update, p, keys, reset, takeOver, look, interact }
}
