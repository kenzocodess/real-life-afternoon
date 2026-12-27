import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { sample } from '../src/cinematic/timeline.js'
import { move, project, updateDoor, ground } from '../src/systems/physics.js'
import { Group, Vector3 } from 'three'
const { obstacles, door } = JSON.parse(await readFile('tests/colliders.json', 'utf8'))
for (const b of obstacles) b.active = () => true
const w = {
  obstacles,
  door: { collider: obstacles[door], pivot: new Group(), levers: [], t: 0, handle: { pos: new Vector3() } },
}
const p = { x: 0, z: 1.39, eye: 1.64, floor: 0 }
updateDoor(w, p, 0)
move(w, p, 0, -2)
assert.ok(p.z > 0.21, 'closed door must block')
p.z = 1.43
updateDoor(w, p, 1)
move(w, p, 0, -2)
assert.ok(p.z < 0, 'open door must allow passage')
p.x = -0.09
p.z = 0.79
assert.equal(updateDoor(w, p, 0.556), false, 'swing should stop at the player')
const hits = new Map()
let previous = null,
  peak = 0
for (let frame = 0; frame <= 3600; frame++) {
  const t = frame / 60
  const point = sample(t)
  if (previous) peak = Math.max(peak, 60 * Math.hypot(point.x - previous.x, point.z - previous.z))
  previous = point
  point.floor = ground(point.x, point.z)
  updateDoor(w, point, point.door, false)
  if (t < 4.4) continue
  for (const [i, b] of obstacles.entries())
    if (project(point, b, false)) {
      if (!hits.has(i)) hits.set(i, [t, t, b])
      hits.get(i)[1] = t
    }
}
console.log({ peakSpeed: peak, collisions: [...hits].map(([i, [a, b, o]]) => [i, a, b, o.x, o.z]) })
assert.equal(hits.size, 0)
assert.ok(peak < 2.5)
