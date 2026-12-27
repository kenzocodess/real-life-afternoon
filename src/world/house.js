import * as T from 'three/webgpu'
import { V, pi, rnd } from './kit.js'

export function house(w) {
  const { part, box, block, group, cyl, ball, rod, tube, mat, target } = w
  const siding = w.pbr('siding', 'plaster', 0xc5d0cb, 0.91, 0.32, 1.35)
  const wall = (a, b, y, h) => {
    part('outerWall', 'wall', (a + b) / 2, y, 0, b - a, h, 0.181)
    for (let j = 0; j < h - 0.001; j += 0.142) {
      const size = Math.min(h - j, 0.142)
      box(siding, (a + b) / 2, y - h / 2 + j + size / 2, -0.105, b - a, size + 0.003, 0.029).rotation.x =
        -0.095
    }
    if (y - h / 2 < 0.01) {
      part('baseboard', 'paint', (a + b) / 2, 0.052, 0.101, b - a)
      block((a + b) / 2, 0, b - a, 0.21)
    }
  }
  function window(x, size, bottom, top, count) {
    wall(x - size / 2, x + size / 2, bottom / 2, bottom)
    wall(x - size / 2, x + size / 2, (2.7 + top) / 2, 2.7 - top)
    for (let i = 0; i < count; i++) {
      const cx = x - size / 2 + ((i + 0.5) * size) / count
      part('sash', 'paint', cx, (top + bottom) / 2, 0, size / count, top - bottom)
      box('glass', cx, (top + bottom) / 2, 0, size / count - 0.072, top - bottom - 0.073, 0.004)
      box('paint', cx, (top + bottom) / 2, 0.013, size / count, 0.046, 0.075, 0.002)
    }
    for (const side of [-1, 1]) {
      for (const sign of [-1, 1])
        box(
          'paint',
          x + sign * (size / 2 + 0.032),
          (top + bottom) / 2,
          side * 0.119,
          0.078,
          top - bottom + 0.13,
          0.06,
          0.004,
        )
      box('paint', x, top + 0.036, side * 0.119, size + 0.233, 0.083, 0.063, 0.005)
    }
    // The two sash rails overlap. The catch sits on the inside meeting rail.
    for (let i = 0; i < count; i++) {
      const center = x + size * ((i + 0.5) / count - 0.5)
      const y = (top + bottom) / 2
      for (const side of [-1, 1]) {
        for (const edge of [-1, 1]) {
          box(
            'paint',
            center + edge * (size / count / 2 - 0.05),
            y,
            side * 0.028,
            0.014,
            top - bottom - 0.078,
            0.031,
            0.003,
          )
        }
        box('paint', center, y + 0.019, side * 0.049, size / count - 0.074, 0.016, 0.031, 0.004)
      }
      box('metal', center, y + 0.033, 0.056, 0.073, 0.012, 0.037, 0.004)
      cyl('brass', center, y + 0.047, 0.059, 0.014, 0.021)
      box('metal', center + 0.021, y + 0.058, 0.057, 0.052, 0.008, 0.013, 0.003)
    }
    box('paint', x, bottom - 0.07, 0.119, size + 0.05, 0.08, 0.038, 0.003)
    box('paint', x, bottom - 0.015, -0.158, size + 0.207, 0.053, 0.124, 0.006)
    part('sill', 'paint', x, bottom - 0.016, 0.025, size + 0.245)
  }
  // Garden elevation, only a single opening for each pane.
  wall(-4.9, -3.86, 1.35, 2.7)
  window(-2.66, 2.4, 0.73, 2.2, 2)
  wall(-1.46, -0.51, 1.35, 2.7)
  wall(-0.51, 0.51, 2.42, 0.56)
  wall(0.51, 2.22, 1.35, 2.7)
  window(2.98, 1.52, 1.042, 2.17, 2)
  wall(3.74, 5.2, 1.35, 2.7)
  part('crown', 'paint', 0.15, 2.665, 0.118, 10.1).rotation.y = pi
  for (const x of [-4.9, 5.2]) {
    part('outerWall', 'wall', x, 1.35, 4.65, 0.18, 2.7, 9.5)
    block(x, 4.65, 0.18, 9.5)
    for (const [id, y] of [
      ['crown', 2.665],
      ['baseboard', 0.0525],
    ]) {
      part(id, 'paint', x - Math.sign(x) * 0.11, y, 4.65, 9.3).rotation.y = pi / 2
    }
  }
  w.floor = box('floor', 0.15, -0.046, 4.68, 10.1, 0.092, 9.4)
  w.floor.userData.live = true
  box('paint', 0.15, 2.77, 4.65, 10.1, 0.14, 9.5)
  function partition(x, z, width, depth) {
    part('insideWall', 'wall', x, 1.35, z, width, 2.7, depth)
    block(x, z, width, depth)
    if (width > depth) part('baseboard', 'paint', x, 0.052, z - 0.066, width)
    else
      for (const sign of [-1, 1])
        part('baseboard', 'paint', x + sign * 0.066, 0.052, z, depth).rotation.y = pi / 2
  }
  partition(-3.12, 5.63, 3.56, 0.115)
  partition(2.56, 5.63, 5.28, 0.115)
  partition(-1.34, 7.44, 0.115, 3.6)
  partition(-0.08, 7.44, 0.115, 3.6)
  partition(0.15, 9.25, 10.1, 0.12)
  for (const [cx, width] of [
    [-3.092, 3.532],
    [2.53, 5.19],
  ]) {
    part('crown', 'paint', cx, 2.663, 5.545, width)
    box('paint', cx, 2.625, 5.554, width, 0.024, 0.043, 0.005)
  }
  for (const x of [-4.787, 5.087]) box('wall', x, 1.36, 5.546, 0.061, 2.71, 0.061, 0.006)
  for (const [x, z, a] of [
    [-0.71, 9.16, pi],
    [-1.264, 7.33, pi / 2],
    [-0.158, 6.66, -pi / 2],
  ]) {
    const g = group(x, 0, z)
    g.rotation.y = a
    part('doorPanel', 'paint', 0, 1.028, 0, 0, 0, 0, g)
    for (const y of [0.52, 1.47]) part('panelMould', 'paint', 0, y, 0.027, 0, 0, 0, g)
    for (const x of [-0.47, 0.47]) box('paint', x, 1.055, 0.013, 0.074, 2.11, 0.082, 0.005, g)
    box('paint', 0, 2.083, 0.013, 0.975, 0.08, 0.082, 0, g)
    ball('brass', 0.344, 0.94, 0.066, 0.037, 0.037, 0.04, g)
  }
  for (const x of [-0.49, 0.49]) {
    part('doorStop', 'paint', x, 1.065, -0.022)
    for (const z of [-0.122, 0.106])
      box('paint', x + Math.sign(x) * 0.044, 1.111, z, 0.085, 2.22, 0.06, 0.004)
  }
  for (const z of [-0.122, 0.106]) box('paint', 0, 2.172, z, 1.17, 0.089, 0.064, 0.005)
  box('metal', 0, 0.009, 0, 0.995, 0.018, 0.24, 0.004)
  box('mat', 0, 0.008, 0.408, 0.91, 0.016, 0.535, 0.007)
  box('mat', 0, -0.07, -0.505, 0.84, 0.019, 0.51, 0.008)
  // Each leaf skin has a different paint colour. The latch is on the left.
  const pivot = group(0.482, 0, 0.022, undefined, true)
  part('glassFrame', 'paint', -0.482, 1.07, 0, 0.964, 2.124, 0.056, pivot)
  part('glassFrame', 0x527d76, -0.482, 1.07, -0.029, 0.964, 2.124, 0.005, pivot)

  for (const x of [-0.835, -0.128]) box(0x706e66, x, 1.07, 0, 0.009, 1.87, 0.024, 0, pivot)
  box('glass', -0.482, 1.073, 0, 0.706, 1.88, 0.007, 0, pivot)
  for (const sign of [-1, 1]) {
    part('glazingBead', sign > 0 ? 'paint' : 0x547a74, -0.482, 1.07, sign * 0.032, 0, 0, 0, pivot)
    for (const side of [-1, 1]) {
      box(0x635e53, -0.482 + side * 0.353, 1.07, sign * 0.021, 0.004, 1.87, 0.009, 0.001, pivot)
      for (const height of [0.195, 0.598, 1.07, 1.53, 1.961]) {
        const x = -0.482 + side * 0.365
        rod(0x948c77, [x, height, sign * 0.037], [x, height, sign * 0.0385], 0.0028, 0.0028, pivot, 12)
      }
    }
  }
  const levers = []
  for (const y of [0.21, 1.08, 1.945]) part('hinge', 'brass', -0.005, y, 0.042, 0, 0, 0, pivot)
  for (const sign of [-1, 1]) {
    for (const y of [0.994, 1.152]) part('lock', 'metal', -0.903, y, sign * 0.036, 0, 0, 0, pivot)
    for (const height of [0.994, 1.152]) {
      part('rose', 'metal', -0.903, height, sign * 0.036, 0, 0, 0, pivot)
      for (const side of [-1, 1]) {
        const x = -0.903 + side * 0.024
        rod('metal', [x, height, 0.044 * sign], [x, height, 0.047 * sign], 0.0038, 0.0036, pivot, 16)
        box(0x64594b, x, height, 0.0471 * sign, 0.005, 0.0009, 0.0005, 0, pivot).rotation.z = side * 0.753
      }
    }
    rod('metal', [-0.903, 0.994, 0.042 * sign], [-0.903, 0.994, 0.063 * sign], 0.0175, 0.015, pivot, 32)
    const grip = group(-0.903, 0.994, sign * 0.04, pivot)
    const lever = part('lever', 'metal', 0.054, 0, sign * 0.037, 0, 0, 0, grip)
    lever.scale.z = sign
    ball('metal', 0.111, 0, 0.064 * sign, 0.011, 0.011, 0.011, grip, 24)
    levers.push(grip)
    box('brass', -0.903, 1.152, 0.053 * sign, 0.043, 0.013, 0.02, 0.004, pivot)
  }
  const door = (w.door = { pivot, levers, t: 0, goal: 0, angle: 0 })
  door.collider = block(0, 0.022, 0.964, 0.068, 0, 2.14)
  door.handle = target(
    () => (door.goal ? 'Close door' : 'Open door'),
    -0.37,
    1,
    0.1,
    () => w.toggleDoor(),
    1.85,
    0.66,
  )
  part('switchPlate', 'paint', -0.658, 1.14, 0.099)
  for (const y of [1.105, 1.175]) {
    rod(0xcec7b6, [-0.658, y, 0.104], [-0.658, y, 0.106], 0.003, 0.0027, undefined, 16)
    box(0x817969, -0.658, y, 0.1062, 0.004, 0.00064, 0.0006).rotation.z = 0.286
  }
  box(0x8b8676, -0.658, 1.14, 0.104, 0.021, 0.048, 0.003, 0.001)
  const toggle = box('paint', -0.658, 1.14, 0.114, 0.016, 0.04, 0.024, 0.003)
  toggle.userData.live = true
  target(
    'Toggle lights',
    -0.658,
    1.14,
    0.124,
    () => {
      w.lightsOn = !w.lightsOn
      toggle.rotation.x = w.lightsOn ? 0.5 : -0.5
    },
    1.26,
    0.09,
  )
  for (const [x, z] of [
    [1.04, 0.104],
    [-2.24, 5.56],
    [3.86, 5.56],
  ]) {
    part('switchPlate', 'paint', x, 0.312, z)
    part('outlet', 0xc3bdb0, x, 0.312, z + (z > 1 ? -0.008 : 0.008))
  }
  for (const [x, z] of [
    [-2.5, 2.6],
    [-0.72, 7.2],
    [3.4, 1.7],
  ]) {
    cyl('brass', x, 2.674, z, 0.172, 0.043)
    ball('white', x, 2.65, z, 0.15, 0.066, 0.15)
  }
  // Fascias, pitched roof and continuous stormwater run
  box(0x9c9485, 0.15, -0.225, 4.55, 10.15, 0.38, 9.5)
  for (const s of [-1, 1]) {
    box('roof', 0.15, 3.628, 4.6 + s * 2.63, 11.22, 0.168, 5.61).rotation.x = s * 0.345
    part('fascia', 'paint', 0.15, 2.65, 4.6 + s * 5.25, 11.22)
  }
  box('paint', 0.15, 2.621, -0.328, 11.2, 0.043, 0.62, 0.004)
  for (let i = 0; i < 54; i++) {
    box(0x84877d, -5.33 + i * 0.207, 2.596, -0.35, 0.004, 0.009, 0.49)
    if (i % 4 === 0) part('bracket', 'paint', -5.33 + i * 0.207, 2.598, -0.682, 0.02, 0.082, 0.124)
  }
  for (const x of [-4.863, 5.152]) box('paint', x, 1.29, -0.138, 0.108, 2.76, 0.044, 0.005)
  rod('paint', [-5.45, 2.58, -0.71], [5.75, 2.58, -0.71], 0.055)
  for (const x of [-4.65, 4.98]) {
    part('drain', 'paint', x, 1.23, -0.215)
    tube(
      'paint',
      [
        [x, 2.36, -0.215],
        [x, 2.49, -0.24],
        [x, 2.53, -0.65],
      ],
      0.048,
    )
    part('bracket', 'metal', x, 1.85, -0.169)
    cyl('metal', x, 3.86, 1.56, 0.075, 0.96)
  }
  for (let i = 0; i < 4; i++) {
    const x = -4.8 + 2.5 * i
    tube(
      'black',
      [
        [x, 2.56, -0.59],
        [x + 1.25, 2.407, -0.585],
        [x + 2.5, 2.56, -0.59],
      ],
      0.004,
    )
    for (let j = 0; j < 8; j++)
      ball('ceramic', x + j * 0.3125, 2.523 - 0.15 * Math.sin((pi * j) / 8), -0.59, 0.019, 0.034, 0.019)
  }
  part('acCase', 0x909690, -4.05, 0.31, -0.75)
  part('louvres', 0x393c3b, -4.05, 0.33, -1.155)
  cyl(0x383837, -4.05, 0.733, -0.75, 0.305, 0.023)
  for (let j = 0; j < 15; j++)
    rod('metal', [-4.33 + j * 0.04, 0.75, -1.018], [-4.33 + j * 0.04, 0.75, -0.48], 0.005)
  block(-4.05, -0.75, 0.85, 0.85)
  box('black', 0.862, 1.73, -0.2, 0.094, 0.22, 0.16, 0.016)
  cyl('metal', 0.862, 1.834, -0.295, 0.055, 0.079, 0.12)
  cyl('ceramic', 0.862, 1.726, -0.295, 0.065, 0.158)
}
