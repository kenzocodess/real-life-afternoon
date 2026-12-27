import { windowGarden } from './flowers.js'
import * as T from 'three/webgpu'
import { pi, V, rnd, pick } from './kit.js'
import { vegetation } from './vegetation.js'

export function yard(w) {
  const { box, group, mesh, part, cyl, rod, tube, ball, prop, block, mat } = w
  box('turf', 0, -0.209, -14, 76, 0.2, 28)
  for (const x of [-9, 9]) box('turf', x, -0.21, 4, 7, 0.2, 8)
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const slab = box('stone', (i - 3) * 0.97, -0.139 - j * 0.003, -j - 0.5, 0.964, 0.12, 0.994, 0.004)
      const uv = slab.geometry.attributes.uv
      for (let k = 0; k < uv.count; k++)
        uv.setXY(
          k,
          uv.getX(k) + 0.357 * i + 0.081 * Math.sin(j * 43),
          uv.getY(k) - 0.37 * j + 0.107 * Math.cos(i * 72),
        )
    }
  for (const s of [-1, 1]) {
    let x = s * 0.94,
      z = -2.96
    const line = []
    for (let i = 0; i < 20; i++) {
      line.push([x, -0.083, z])
      x += s * rnd() * 0.074
      z -= rnd() * 0.066
    }
    tube(0x4d4637, line, 0.002)
  }
  prop('outdoor_table_chair_set_01', 2.177, -0.085, -2.217, 0.961, 0.26)
  block(2.18, -2.217, 2.06, 1.927, 0, 1)
  prop('painted_wooden_chair_01', 6.4, -0.106, -4.65, 0.866, -1.648)
  block(6.4, -4.65, 0.54, 0.53)
  prop('plastic_monobloc_chair_01', 4.183, -0.102, -5.376, 0.877, -1.485)
  block(4.183, -5.376, 0.6, 0.649)
  prop('plastic_monobloc_chair_01', -2.821, -0.086, -3.249, 0.881, 2.173)
  block(-2.821, -3.249, 0.683, 0.65)
  prop('rubber_boots', -1.076, -0.08, -0.61, 0.374, 0.47)
  prop('garden_hose_wall_mounted_01', 1.838, 0.438, -0.268, 0.631, pi)
  const hose = 0x355036
  for (let i = 0; i < 6; i++) {
    const pts = []
    for (let j = 0; j < 30; j++) {
      const a = (pi * j) / 15
      pts.push([
        1.59 + Math.cos(a) * (0.416 + 0.025 * i),
        -0.059 + i * 0.022,
        -0.628 + Math.sin(a) * (0.275 + 0.019 * i),
      ])
    }
    tube(hose, pts, 0.015, undefined, true)
  }
  tube(
    hose,
    [
      [1.92, 0.038, -0.53],
      [2.125, -0.062, -1.236],
      [1.675, -0.057, -1.678],
      [1.062, -0.058, -1.279],
      [1.311, 0.028, -0.501],
      [1.432, 0.67, -0.242],
    ],
    0.017,
  )
  part('tap', 'brass', 1.432, 0.736, -0.202, 0.064, 0.18, 0.14).rotation.x = pi
  windowGarden(w)
  understory(w)
  // Continuous fence, individual slightly uneven pickets
  for (const [x, z, a, len] of [
    [0, -20, 0, 22],
    [-11, -10, pi / 2, 20],
    [11, -10, pi / 2, 20],
    [-8, 0, 0, 6],
    [8, 0, 0, 6],
  ]) {
    const g = group(x, 0, z)
    g.rotation.y = a
    for (let j = 0; j < len / 0.158; j++) {
      const bx = -len / 2 + 0.079 + j * 0.158
      const h = 1.74 + rnd() * 0.101
      part('fenceBoard', 'boards', bx, h * 0.5 - 0.119, 0, 0.155, h, 0.024, g).rotation.z =
        (rnd() - 0.5) * 0.006
      if (j % 12 === 0) box('boards', bx, 0.793, 0.033, 0.116, 1.899, 0.129, 0.004, g)
    }
    for (const y of [0.304, 1.317]) box('boards', 0, y, 0.044, len, 0.118, 0.056, 0, g)
    block(x, z, len, 0.19, 0, 1.9, a)
  }
  // Shed, water butt, garden tools
  const shed = group(5.29, -0.121, -15.82)
  shed.rotation.y = -0.413
  box('blue', 0, 1.069, 0, 2.98, 2.158, 2.58, 0, shed)
  block(5.29, -15.82, 3, 2.6, 0, 3, -0.413)
  for (const sign of [-1, 1]) {
    box('roof', sign * 0.804, 2.41, 0, 1.83, 0.103, 2.997, 0, shed).rotation.z = -sign * 0.349
    box('boards', sign * 0.797, 2.369, 1.497, 1.77, 0.147, 0.069, 0, shed).rotation.z = -sign * 0.349
    box('blue', sign * 0.432, 1.004, 1.33, 0.84, 1.96, 0.046, 0.004, shed)
    for (const y of [0.433, 1.632]) box('black', sign * 0.72, y, 1.374, 0.384, 0.044, 0.031, 0.006, shed)
    part('pull', 'metal', sign * 0.091, 1.064, 1.376, 0, 0, 0, shed).rotation.z = pi / 2
    box('boards', sign * 1.47, 1.077, 1.301, 0.081, 2.174, 0.074, 0, shed)
  }
  for (let i = 0; i < 17; i++) box('blue', 0, 2.138 + i * 0.031, 0, 2.945 - 0.164 * i, 0.038, 2.559, 0, shed)
  part('sash', 'paint', -1.498, 1.31, 0.133, 0.85, 0.677, 0.054, shed).rotation.y = pi / 2
  box('screen', -1.495, 1.31, 0.133, 0.019, 0.578, 0.76, 0, shed)
  cyl(0x34678f, -1.542, 0.556, 1.821, 0.385, 1.107, 0.337, shed)
  for (const y of [0.139, 0.811, 1.102]) cyl(0x254e72, -1.542, y, 1.821, 0.391, 0.035, 0.391, shed)
  for (let i = 0; i < 19; i++)
    rod(
      'boards',
      [1.747 + (i % 4) * 0.188, 0.108 + 0.193 * Math.floor(i / 4), 0.829],
      [1.747 + (i % 4) * 0.188, 0.108 + 0.193 * Math.floor(i / 4), 1.645 + rnd() * 0.121],
      0.098,
      0.092,
      shed,
    )
  rod('wood', [1.19, 0, 1.78], [1.28, 1.694, 1.29], 0.021, 0.018, shed)
  box('metal', 1.19, 0.153, 1.795, 0.29, 0.362, 0.052, 0.021, shed)
  // Birdbath, raised bed, clothesline
  const bath = [
    [0.01, 0],
    [0.34, 0],
    [0.32, 0.074],
    [0.186, 0.127],
    [0.104, 0.244],
    [0.085, 0.61],
    [0.183, 0.762],
    [0.406, 0.83],
    [0.482, 0.92],
    [0.478, 0.959],
    [0.42, 0.959],
    [0.386, 0.914],
    [0.245, 0.888],
    [0, 0.877],
  ]
  mesh(
    new T.LatheGeometry(
      bath.map((p) => new T.Vector2(...p)),
      44,
    ),
    'stone',
    4.36,
    -0.106,
    -10.34,
  )
  cyl('glass', 4.36, 0.821, -10.34, 0.393, 0.012)
  block(4.36, -10.34, 0.85, 0.85)
  box('boards', -6.99, 0.09, -10.58, 1.916, 0.406, 4.232, 0.019)
  box('bark', -6.99, 0.294, -10.58, 1.759, 0.034, 4.057)
  for (let i = 0; i < 6; i++)
    prop('shrub_03', -6.99, 0.302, -12.33 + i * 0.694, 0.45 + rnd() * 0.225, i, undefined, i % 4)
  block(-6.99, -10.58, 1.916, 4.232)
  for (const z of [-12, -6]) {
    rod('metal', [7.27, -0.118, z], [7.27, 2.077, z], 0.032)
    block(7.27, z, 0.091, 0.091)
  }
  tube(
    'grey',
    [
      [7.27, 2.06, -12],
      [7.27, 1.827, -9],
      [7.27, 2.06, -6],
    ],
    0.005,
  )
  for (let i = 0; i < 3; i++) {
    const sheet = box(['curtain', 'coat', 'curtain'][i], 7.27, 1.455, -10 + i * 0.865, 0.012, 0.856, 0.779)
    sheet.userData.live = true
    w.updates.push((t) => (sheet.rotation.z = 0.089 * Math.sin(t * 1.54 + i)))
  }
  ball(0xc7bea5, 3.217, 0.04, -8.501, 0.146)
  // Kettle grill with folded handles, two wheels, a chrome rim and vent.
  const barbecue = group(4.283, -0.109, -2.61)
  const enamel = new T.MeshPhysicalMaterial({
    color: 0x303735,
    clearcoat: 0.76,
    roughness: 0.295,
    metalness: 0.3,
  })
  const kettle = new T.LatheGeometry(
    [
      [0.001, 0.48],
      [0.112, 0.49],
      [0.19, 0.528],
      [0.243, 0.593],
      [0.277, 0.68],
      [0.284, 0.737],
      [0.28, 0.765],
      [0.267, 0.817],
      [0.229, 0.869],
      [0.158, 0.911],
      [0.096, 0.923],
      [0.001, 0.926],
    ].map((p) => new T.Vector2(...p)),
    56,
  )
  mesh(kettle, enamel, 0, 0, 0, barbecue)
  cyl('metal', 0, 0.737, 0, 0.289, 0.016, 0.289, barbecue, 56)
  for (const s of [-1, 1]) {
    rod('metal', [s * 0.198, 0.604, 0.084], [s * 0.242, 0.088, 0.152], 0.013, 0.013, barbecue)
    cyl('black', s * 0.251, 0.092, 0.156, 0.091, 0.044, 0.091, barbecue).rotation.z = pi / 2
    cyl('metal', s * 0.251, 0.092, 0.156, 0.054, 0.046, 0.054, barbecue).rotation.z = pi / 2
    rod('metal', [s * 0.063, 0.917, 0], [s * 0.063, 0.985, 0], 0.008, 0.008, barbecue)
  }
  rod('metal', [0, 0.611, -0.202], [0, 0.007, -0.258], 0.014, 0.014, barbecue)
  rod('black', [-0.086, 0.981, 0], [0.086, 0.981, 0], 0.019, 0.019, barbecue)
  block(4.283, -2.61, 0.644, 0.644, 0, 1)
  rod('metal', [3.195, -0.092, -3.291], [3.195, 2.633, -3.291], 0.022)
  cyl(0x924535, 3.195, 1.862, -3.291, 0.012, 1.427, 0.201)
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * pi) / 9
    rod(
      0xad5238,
      [3.195, 2.571, -3.291],
      [3.195 + 0.203 * Math.cos(a), 1.117, -3.291 + 0.204 * Math.sin(a)],
      0.012,
      0.037,
    )
  }
  // Neighbours across the garden
  for (const [x, z, a] of [
    [-8, -26, 0],
    [3, -27, 0],
    [16, -17, -pi / 2],
    [-16, -7, pi / 2],
    [17, -4, -pi / 2],
    [-15, -20, pi / 2],
  ]) {
    const g = group(x, -0.122, z)
    g.rotation.y = a
    const h = 3.333 + rnd() * 1.694
    box(pick([0xd4c9b1, 0xc8c5b7, 0xb29d8c, 0xcac7b7]), 0, h / 2, 0, 8.567, h, 6.6, 0, g)
    for (const sign of [-1, 1])
      box('roof', 0, h + 0.591, sign * 1.78, 9.139, 0.235, 3.857, 0, g).rotation.x = sign * 0.367
    for (const x of [-3.1, -1, 1, 3.1]) {
      part('sash', 'paint', x, h - 1.64, 3.338, 1.3, 1.41, 0.086, g)
      box(0x3b4441, x, h - 1.64, 3.319, 1.21, 1.32, 0.024, 0, g)
      box('paint', x, h - 1.64, 3.39, 1.23, 0.064, 0.024, 0, g)
    }
    for (let j = 0; j < 8; j++) box(0xb4ae99, 0, h + 0.068 + j * 0.145, 0, 8.55, 0.15, 6.36 - j * 0.785, 0, g)
    for (let j = 0; j < Math.floor(h / 0.188); j++) {
      const y = 0.186 * j
      if (Math.abs(y - h + 1.64) > 0.733) box(0xaba898, 0, y, 3.308, 8.52, 0.019, 0.026, 0, g)
    }
    for (const c of [-3.1, -1, 1, 3.1]) {
      box('paint', c, h - 2.362, 3.39, 1.443, 0.072, 0.185, 0, g)
      box('paint', c, h - 1.64, 3.376, 0.043, 1.406, 0.06, 0, g)
      for (const sign of [-1, 1]) box(0x53594f, c + sign * 0.798, h - 1.621, 3.336, 0.246, 1.43, 0.058, 0, g)
    }
    if (x > 0)
      for (let j = 0; j < 6; j++)
        box(0x243748, -2.71 + j * 1.062, h + 0.707, 1.83, 1.034, 0.055, 2.258, 0, g).rotation.x = 0.367
    rod('metal', [2, h + 0.525, 1.539], [2, h + 2.04, 1.539], 0.078, 0.08, g)
  }
  for (const x of [-13, 3, 18]) {
    rod('boards', [x, 0, -21.29], [x, 8.71, -21.29], 0.158, 0.108)
    for (let j = 0; j < 3; j++) {
      const y = 8.474 - j * 0.471
      rod('boards', [x - 0.807, y, -21.29], [x + 0.807, y, -21.29], 0.063)
      tube(
        'black',
        [
          [x, y, -21.29],
          [x + 7, y - 0.406, -21.29],
          [x + 15.5, y, -21.29],
        ],
        0.014,
      )
    }
  }
  vegetation(w)
}

// Place individual plants rather than rows of complete model collections.
function understory(w) {
  const { prop, box, rod, cyl, mat } = w
  let n = 224
  const rand = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
  const turn = () => 2 * pi * rand()
  box('boards', -2.352, -0.018, -0.317, 2.18, 0.147, 0.252, 0.008)
  box('soil', -2.352, 0.057, -0.317, 2.138, 0.014, 0.223)
  for (let i = 0; i < 13; i++) {
    prop(
      'periwinkle_plant',
      -1.325 - 0.168 * i,
      0.056,
      -0.263 - 0.108 * rand(),
      0.16 + rand() * 0.29,
      turn(),
      undefined,
      i % 6,
    )
  }
  for (let i = 0; i < 25; i++) {
    const x = -9.05 + 0.75 * i,
      z = -17.74 - rand() * 1.05
    prop('shrub_02', x, -0.182, z, 0.73 + rand() * 0.95, turn(), undefined, i % 4)
  }
  for (let i = 0; i < 16; i++) {
    const x = (i % 2 ? 1 : -1) * (8.33 + rand() * 0.64)
    prop('shrub_02', x, -0.144, -1 - i * 1.097, 0.81 + rand() * 0.96, turn(), undefined, i % 4)
  }
  // Small clusters concentrate near the trunk and seams in the lawn.
  for (let i = 0; i < 29; i++) {
    const a = turn(),
      r = 1 + rand() * 2.4
    const x = i < 19 ? -3.28 + r * Math.cos(a) : 3.56 + 0.21 * rand()
    const z = i < 19 ? -12.53 + r * Math.sin(a) : -4.37 - i * 0.043
    prop(
      'dandelion_01',
      x,
      -0.113,
      z,
      i % 9 === 0 ? 0.163 : 0.067 + rand() * 0.067,
      turn(),
      undefined,
      i % 9 === 0 ? 0 : 2 + (i % 3),
    )
  }
  // A few fine overhead wires and porcelain insulators.
  for (const x of [-13, 3, 18]) {
    for (let i = 0; i < 3; i++)
      for (const sign of [-1, 1]) {
        const y = 8.474 - i * 0.471
        cyl('ceramic', x + sign * 0.622, y + 0.107, -21.29, 0.041, 0.145, 0.067)
      }
  }
}
