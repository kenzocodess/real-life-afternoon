import * as T from 'three/webgpu'
import { pi, rnd, pick, V, painting, surface } from './kit.js'
import { mug, paper } from './living.js'

export function kitchen(w) {
  const { box, group, part, cyl, block, ball, rod, tube, mesh, prop, target, updates } = w
  const marble = w.pbr('laminate', 'plaster', 0xd6cbbb, 0.58, 0.16, 0.67)
  const tiles = painting(256, 256, (c) => {
    c.fillStyle = '#b1a698'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = pick(['#ede5d5', '#e4e0d0', '#e4decf'])
        c.fillRect(i * 64 + 1, j * 64 + 1, 62, 62)
      }
  })
  tiles.wrapS = tiles.wrapT = T.RepeatWrapping
  const tile = surface(tiles, { roughness: 0.27 })
  tile.bumpMap = tiles
  tile.bumpScale = 0.0012
  tile.userData.tile = 0.508
  function motion(parent, x, y, z, label, apply) {
    let goal = 0,
      value = 0
    const pos = parent.localToWorld(V(x, y, z))
    const t = target(
      () => (goal ? 'Close ' : 'Open ') + label,
      ...pos.toArray(),
      () => (goal = 1 - goal),
      1.5,
      0.212,
    )
    const drawer = label === 'drawer',
      fridge = label === 'fridge'
    const collider = block(
      pos.x,
      pos.z,
      fridge ? 0.95 : 0.565,
      drawer ? 0.426 : 0.072,
      fridge ? 0 : pos.y - 0.15,
      fridge ? 1.48 : pos.y + 0.39,
      0,
      () => value > 0.02,
    )
    updates.push((_, dt) => {
      if (dt === undefined) return
      value = T.MathUtils.damp(value, goal, 7, dt)
      apply(value)
      t.pos.copy(parent.localToWorld(V(x, y, z)))
      const center = parent.localToWorld(fridge ? V(0, 0, -0.475) : drawer ? V(0, 0, -0.205) : V(0.28, 0, 0))
      collider.x = center.x
      collider.z = center.z
      collider.yaw = parent.parent.rotation.y + parent.rotation.y + (fridge ? pi / 2 : 0)
    })
  }
  // Consecutive cabinet bays use the same local coordinates on both walls.
  function bank(x, z, yaw, n, sink, range) {
    const g = group(x, 0, z)
    g.rotation.y = yaw
    const width = n * 0.575
    if (sink < 0) box(tile, width / 2, 1.317, 0, width, 0.865, 0.022, 0, g)
    else {
      box(tile, width / 2, 0.987, 0, width, 0.095, 0.022, 0, g)
      box(tile, 0.275, 1.33, 0, 0.55, 0.75, 0.022, 0, g)
      box(tile, width - 0.38, 1.33, 0, 0.76, 0.75, 0.022, 0, g)
    }
    box('wood', width / 2, 0.089, 0.223, width, 0.176, 0.436, 0, g)
    for (let j = 0; j < n; j++) {
      const center = 0.575 * (j + 0.5)
      const oven = j === range || j === range + 1
      if (oven && range >= 0) {
        if (j === range) stove(g, center + 0.2875)
        continue
      }
      if (sink >= 0 && j === sink) {
        part('sinktop', marble, center + 0.2875, 0.913, 0.334, 1.15, 0, 0, g)
        part('sink', 'metal', center + 0.2875, 0.844, 0.334, 0.852, 0.19, 0.492, g)
        fittings(w, center + 0.2875, g)
      } else if (j !== sink + 1 || sink < 0) part('counter', marble, center, 0.913, 0.334, 0.578, 0, 0, g)
      part(
        'cupboard',
        'oak',
        center,
        j === sink || j === sink + 1 ? 0.422 : 0.504,
        0.285,
        0.573,
        j === sink || j === sink + 1 ? 0.611 : 0.779,
        0.557,
        g,
      )
      const drawer = group(center, 0.799, 0.58, g, true)
      part('drawer', 'oak', 0, 0, 0, 0.566, 0.168, 0, drawer)
      part('pull', 'metal', 0, 0, 0.033, 0, 0, 0, drawer)
      if (sink < 0 || j < sink || j > sink + 1) {
        box('wood', 0, -0.06, -0.211, 0.515, 0.025, 0.43, 0, drawer)
        for (const sign of [-1, 1]) box('oak', sign * 0.25, -0.004, -0.211, 0.024, 0.125, 0.438, 0, drawer)
        box('oak', 0, 0, -0.421, 0.52, 0.126, 0.024, 0, drawer)
        motion(drawer, 0, 0, 0.032, 'drawer', (v) => (drawer.position.z = 0.58 + v * 0.36))
      }
      part('panel', 'oak', center, 0.412, 0.582, 0.564, 0.589, 0, g)
      part('panelMould', 'wood', center, 0.412, 0.594, 0.457, 0.487, 0.012, g)
      part('drawer', 'oak', center, 0.411, 0.596, 0.396, 0.422, 0.014, g)
      part('pull', 'brass', center + 0.192, 0.606, 0.616, 0, 0, 0, g).rotation.z = pi / 2
      if (sink >= 0 && j >= 1 && j <= 3) continue
      part('cupboard', 'oak', center, 1.971, 0.169, 0.575, 0.806, 0.331, g)
      part('shelf', 'wood', center, 1.976, 0.172, 0.519, 0.022, 0.29, g)
      const leaf = group(center - 0.28, 1.963, 0.352, g, true)
      part('panel', 'oak', 0.28, 0, 0, 0.563, 0.787, 0, leaf)
      part('panelMould', 'wood', 0.28, 0, 0.01, 0.466, 0.679, 0.015, leaf)
      part('drawer', 'oak', 0.28, 0, 0.012, 0.404, 0.597, 0.013, leaf)
      part('pull', 'brass', 0.498, -0.274, 0.034, 0, 0, 0, leaf).rotation.z = pi / 2
      motion(leaf, 0.476, -0.241, 0.041, 'cupboard', (v) => (leaf.rotation.y = -v * 1.52))
      for (let k = 0; k < 3; k++)
        cyl('ceramic', center - 0.132 + k * 0.13, 2.053, 0.198, 0.044, 0.133, 0.038, g)
    }
    return g
  }
  function stove(g, x) {
    box('white', x, 0.474, 0.317, 1.13, 0.892, 0.637, 0.026, g)
    box('black', x, 0.453, 0.646, 0.889, 0.471, 0.02, 0.01, g)
    box('screen', x, 0.443, 0.663, 0.789, 0.364, 0.012, 0, g)
    box('metal', x, 0.751, 0.712, 0.967, 0.043, 0.047, 0.015, g)
    teaTowel(w, g, x - 0.207)
    for (const sign of [-1, 1]) {
      box('metal', x + sign * 0.43, 0.751, 0.678, 0.043, 0.041, 0.072, 0.009, g)
      box('white', x + sign * 0.415, 0.164, 0.652, 0.139, 0.013, 0.006, 0.002, g)
    }
    for (let i = 0; i < 16; i++) box('grey', x - 0.31 + 0.041 * i, 0.845, 0.639, 0.027, 0.005, 0.004, 0, g)
    box('white', x, 1.028, 0.082, 1.123, 0.269, 0.077, 0.02, g)
    for (let i = 0; i < 5; i++) {
      const xx = x - 0.416 + i * 0.208
      if (i === 2) {
        box('black', x, 1.059, 0.131, 0.199, 0.076, 0.017, 0.006, g)
        const time = painting(200, 72, (c) => {
          c.fillStyle = '#161e1b'
          c.fillRect(0, 0, 200, 72)
          c.fillStyle = '#b1d699'
          c.font = '44px monospace'
          c.fillText('3:42', 48, 53)
        })
        mesh(
          new T.PlaneGeometry(0.176, 0.062),
          surface(time, { emissiveMap: time, emissive: 0x7a8e71 }),
          x,
          1.06,
          0.14,
          g,
        )
        continue
      }
      cyl('metal', xx, 1.058, 0.125, 0.046, 0.015, 0.046, g, 36).rotation.x = pi / 2
      cyl('black', xx, 1.058, 0.151, 0.032, 0.046, 0.037, g, 32).rotation.x = pi / 2
      box('grey', xx, 1.058, 0.176, 0.017, 0.061, 0.014, 0.006, g)
      box('white', xx, 1.079, 0.184, 0.002, 0.016, 0.001, 0, g)
      for (let j = -4; j <= 4; j++) {
        const a = j * 0.54
        box(
          0x64635e,
          xx + 0.054 * Math.sin(a),
          1.058 + 0.054 * Math.cos(a),
          0.121,
          0.002,
          0.007,
          0.002,
          0,
          g,
        ).rotation.z = -a
      }
    }
    for (const dx of [-0.257, 0.257])
      for (const dz of [0.24, 0.499]) {
        cyl('black', x + dx, 0.93, dz, 0.111, 0.02, 0.107, g)
        for (let k = 1; k <= 4; k++)
          mesh(new T.TorusGeometry(k * 0.024, 0.005, 5, 36), 'metal', x + dx, 0.942, dz, g).rotation.x =
            pi / 2
      }
    prop('pot_enamel_01', x - 0.217, 0.945, 0.44, 0.203, 0.55, g)
    for (const s of [-1, 1])
      part('pull', 'brass', x + s * 0.064, 2.032, 0.372, 0, 0, 0, g).rotation.z = pi / 2
    part('cupboard', 'oak', x, 2.145, 0.165, 1.135, 0.461, 0.323, g)
    for (const s of [-1, 1]) part('panel', 'oak', x + s * 0.283, 2.154, 0.334, 0.555, 0.437, 0, g)
    box('white', x, 1.85, 0.253, 1.155, 0.128, 0.514, 0.017, g)
    box('black', x, 1.844, 0.518, 0.235, 0.044, 0.009, 0, g)
  }
  const back = bank(1.652, 0.093, 0, 5, 1, -2)
  const side = bank(5.1, 0.109, -pi / 2, 6, -2, 2)
  finishing(w, back, side)
  block(3.058, 0.41, 2.91, 0.66, 0, 0.957)
  block(4.767, 1.808, 0.687, 3.441, 0, 0.95)
  box('grey', 2.98, 0.012, 1.085, 1.186, 0.024, 0.55, 0.005)
  dryingRack(w)
  cyl('white', 3.588, 1.057, 0.331, 0.078, 0.239)
  cyl(0x775640, 3.588, 1.183, 0.331, 0.024, 0.01)
  for (let i = 0; i < 6; i++) {
    const x = 4.54 + Math.cos(i * 2.4) * 0.094,
      z = 0.575 + Math.sin(i * 2.4) * 0.076
    cyl(['ceramic', 0x7e9760, 'white'][i % 3], x, 1.013, z, 0.033, 0.153, 0.037)
    cyl(i % 2 ? 'brass' : 'black', x, 1.094, z, 0.033, 0.018)
  }
  box('metal', 3.954, 1.048, 0.4, 0.329, 0.218, 0.215, 0.047)
  for (const i of [-1, 1]) box('black', 3.954, 1.159, 0.4 + i * 0.038, 0.255, 0.008, 0.027)
  box('black', -0.004 + 1, 1.164, 0.214, 0.381, 0.436, 0.309, 0.038, side)
  box('metal', 1, 1.304, 0.368, 0.39, 0.094, 0.036, 0.014, side)
  cyl('screen', 1, 1.072, 0.415, 0.106, 0.211, 0.117, side)
  box('black', 1.11, 1.069, 0.467, 0.073, 0.107, 0.035, 0.015, side)
  box('oak', 2.56, 1.116, 0.127, 0.238, 0.398, 0.031, 0.014, side).rotation.x = -0.17
  cyl(0x973827, 2.61, 1.037, 0.402, 0.078, 0.21, 0.064, side)
  for (let j = 0; j < 8; j++)
    rod(
      'wood',
      [2.61, 1, 0.402],
      [2.46 + rnd() * 0.25, 1.31 + rnd() * 0.123, 0.362 + rnd() * 0.14],
      0.008,
      0.018,
      side,
    )
  box('white', 3.126, 1.093, 0.297, 0.555, 0.304, 0.404, 0.023, side)
  box('screen', 3.081, 1.099, 0.504, 0.415, 0.235, 0.009, 0, side)
  for (const y of [1.023, 1.149]) cyl('metal', 3.339, y, 0.519, 0.034, 0.033, 0.034, side).rotation.x = pi / 2
  cyl('ceramic', 1.733, 0.042, 1.077, 0.126, 0.084, 0.147)
  cyl('walnut', 1.733, 0.08, 1.077, 0.113, 0.012)
  // Fridge pivots on its far edge.
  box('white', 4.745, 1.01, 4.056, 0.69, 2.014, 0.965, 0.047)
  block(4.713, 4.056, 0.825, 0.973, 0, 2.01)
  box('grey', 4.392, 0.71, 4.056, 0.024, 1.28, 0.864)
  for (let i = 0; i < 4; i++) box('white', 4.374, 0.26 + i * 0.3, 4.056, 0.048, 0.018, 0.864)
  const fridge = group(4.334, 0.744, 4.53, undefined, true)
  box('white', 0, 0, -0.475, 0.111, 1.382, 0.946, 0.04, fridge)
  box('metal', -0.084, 0.197, -0.84, 0.043, 0.681, 0.042, 0.013, fridge)
  motion(fridge, -0.074, 0.34, -0.807, 'fridge', (v) => (fridge.rotation.y = v * 1.55))
  box('white', 4.334, 1.737, 4.056, 0.111, 0.576, 0.945, 0.038)
  for (let i = 0; i < 7; i++) {
    const a = (i % 3) * 0.241 - 0.728 + 0.042 * Math.cos(i * 2.15),
      b = 0.39 - Math.floor(i / 3) * 0.228
    if (i % 2 === 0) {
      const note = painting(222, 279, (c) => {
        c.fillStyle = i === 6 ? '#ece3a0' : '#f3ecd7'
        c.fillRect(0, 0, 222, 279)
        if (i > 2) {
          c.fillStyle = '#375565'
          c.font = 'italic 27px Georgia'
          const lines =
            i === 6 ? ['milk', 'eggs', 'peaches', 'thyme'] : ['Saturday', '10 am', 'farmers', 'market']
          lines.forEach((line, n) => c.fillText(line, 18, 48 + n * 51))
        } else {
          c.drawImage(w.assets[i ? 'print11226' : 'print10501'].image, 9, 11, 204, 188)
          c.font = 'italic 18px Georgia'
          c.fillStyle = '#5d443a'
          c.fillText(i ? 'Late summer' : 'The Catskills', 22, 242)
        }
      })
      const page = mesh(new T.PlaneGeometry(0.164, 0.199), surface(note), -0.059, b, a, fridge)
      page.rotation.set(Math.sin(i + 1) * 0.152, -pi / 2, 0, 'XYZ')
    }
    ball(pick([0x923221, 0x385b75, 0xe7b733]), -0.071, b + 0.061, a, 0.013, 0.026, 0.031, fridge)
  }
  cyl('black', 4.771, 0.321, 4.95, 0.212, 0.648, 0.167)
  // Dining table and two usable chairs.
  const x = 2.35,
    z = 3.787
  part('tabletop', 'wood', x, 0.771, z, 1.027, 0.052, 1.696)
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      part('leg', 'wood', x + s * 0.425, 0.376, z + k * 0.754, 0.068, 0.752, 0.068)
      const cx = x + s * 0.838,
        cz = z + k * 0.47
      const yaw = (-s * pi) / 2
      const chair = group(cx, 0, cz)
      chair.rotation.y = yaw
      const m = k === 1 && s === 1 ? 0x879886 : 'walnut'
      box(m, 0, 0.461, 0, 0.464, 0.047, 0.455, 0.021, chair)
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          rod(m, [a * 0.206, 0.008, b * 0.201], [a * 0.188, 0.455, b * 0.178], 0.017, 0.026, chair)
      for (let j = -3; j <= 3; j++)
        rod(
          m,
          [j * 0.061, 0.474, -0.176],
          [j * 0.065, 0.961 - Math.abs(j) * 0.012, -0.241],
          0.012,
          0.015,
          chair,
        )
      box(m, 0, 0.925, -0.235, 0.465, 0.087, 0.037, 0.016, chair)
      block(cx, cz, 0.47, 0.48, 0, 0.967)
      if (k === 1) w.chairs.push({ x: cx, z: cz, yaw, exit: [cx, cz + 0.545] })
    }
  block(x, z, 1.034, 1.702, 0, 0.81)
  cyl('wood', x, 0.865, z - 0.115, 0.156, 0.129, 0.091)
  prop('bananas', x, 0.89, z - 0.115, 0.202, 1.34)
  prop('food_apple_01', x - 0.21, 0.797, z - 0.067, 0.078)
  mug(w, 2.017, 0.797, 3.241, -0.686)
  cyl('glass', 2.649, 0.878, 3.453, 0.04, 0.16, 0.035)
  paper(w, 2.172, 0.797, 4.211, 0.72)
  paper(w, 2.013, 0.805, 4.251, 0.46)
  rod(0x25354c, [2.028, 0.811, 4.297], [2.13, 0.811, 4.366], 0.005)
  box('metal', 2.514, 0.812, 4.145, 0.37, 0.026, 0.24, 0.01)
  box('grey', 2.514, 0.827, 4.163, 0.326, 0.004, 0.117, 0.002)
  for (let row = 0; row < 6; row++)
    for (let key = 0; key < 15; key++) {
      box('black', 2.363 + 0.0215 * key, 0.831, 4.117 + row * 0.0188, 0.0196, 0.005, 0.016, 0.001)
    }
  box(0x757b7e, 2.514, 0.825, 4.064, 0.117, 0.002, 0.056, 0.001)
  box('screen', 2.514, 0.934, 4.286, 0.37, 0.233, 0.012, 0.005).rotation.x = 0.235
  rod('black', [x, 2.7, z], [x, 2.09, z], 0.006)
  cyl('curtain', x, 1.966, z, 0.208, 0.281, 0.328)
  ball('white', x, 1.877, z, 0.08)
}

function fittings(w, x, parent) {
  const { group, part, cyl, box, mesh } = w
  const g = group(x, 0.937, 0.334, parent)
  const chrome = new T.MeshStandardMaterial({
    color: 0xf6f6f0,
    metalness: 0.91,
    roughness: 0.174,
    envMapIntensity: 1.54,
  })
  part('tapBase', chrome, 0, 0.008, -0.269, 0, 0, 0, g)
  part('tap', chrome, 0, 0.164, -0.187, 0, 0, 0, g)
  cyl(chrome, 0, 0.044, -0.269, 0.023, 0.069, 0.029, g, 44)
  for (const [y, r] of [
    [0.018, 0.031],
    [0.069, 0.024],
    [0.077, 0.019],
    [0.083, 0.018],
  ])
    cyl(chrome, 0, y, -0.269, r, 0.006, r, g, 44)
  cyl(chrome, 0, 0.19, -0.105, 0.017, 0.038, 0.018, g, 40)
  cyl('grey', 0, 0.171, -0.105, 0.014, 0.002, 0.014, g)
  for (const s of [-1, 1]) {
    const h = group(0.093 * s, 0, -0.269, g)
    cyl(chrome, 0, 0.039, 0, 0.017, 0.052, 0.026, h)
    cyl(chrome, 0, 0.073, 0, 0.021, 0.022, 0.02, h)
    box(chrome, s * 0.037, 0.075, 0, 0.089, 0.014, 0.018, 0.006, h)
    cyl(s > 0 ? 0x50719b : 0xa94e36, 0, 0.085, 0, 0.007, 0.002, 0.007, h)
  }
  const drain = group(0, -0.163, -0.036, g)
  part('strainer', chrome, 0, 0, 0, 0, 0, 0, drain)
  cyl(0x49423b, 0, -0.001, 0, 0.043, 0.004, 0.043, drain, 48)
  cyl('metal', 0, 0.0017, 0, 0.038, 0.003, 0.038, drain, 48)
  for (let j = 0; j < 12; j++) {
    const a = (2 * pi * j) / 12
    box(
      'black',
      0.027 * Math.sin(a),
      0.0035,
      0.027 * Math.cos(a),
      0.004,
      0.001,
      0.014,
      0.00045,
      drain,
    ).rotation.y = a
  }
  cyl(chrome, 0, 0.006, 0, 0.009, 0.009, 0.011, drain)
  // Foam pad and a cotton rag folded over the lip.
  box(0xc8c472, 0.491, 0.014, -0.067, 0.087, 0.025, 0.151, 0.011, g).rotation.y = 0.29
  box(0x345849, 0.491, 0.028, -0.067, 0.087, 0.007, 0.15, 0.003, g).rotation.y = 0.29
  const rag = new T.PlaneGeometry(0.216, 0.328, 38, 44)
  const { position: p } = rag.attributes
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i),
      b = 0.164 - p.getY(i),
      d = Math.max(0, b - 0.161)
    p.setXYZ(
      i,
      a,
      0.012 + Math.sin(a * 103 + 4 * b) * 0.006 + Math.sin(a * 42) * 0.004 - d,
      0.156 + Math.min(0.165, b) + 0.012 * (1 - Math.exp(-120 * d)) + 0.003 * Math.cos(a * 68 + b * 14),
    )
  }
  rag.computeVertexNormals()
  const cotton = w.pbr('rag', 'linen', 0x8c9e9f, 1, 0.56)
  cotton.side = T.DoubleSide
  mesh(rag, cotton, -0.463, 0, 0, g)
}
function dryingRack(w) {
  const { mesh, tube, box, rod, cyl } = w
  const porcelain = new T.MeshPhysicalMaterial({ color: 0xf4eee1, roughness: 0.214, clearcoat: 0.45 })
  const plate = new T.LatheGeometry(
    [
      [0.0001, -0.006],
      [0.062, -0.006],
      [0.065, -0.009],
      [0.068, -0.009],
      [0.07, -0.006],
      [0.092, -0.003],
      [0.102, 0.001],
      [0.118, 0.011],
      [0.132, 0.015],
      [0.133, 0.018],
      [0.131, 0.02],
      [0.118, 0.018],
      [0.099, 0.008],
      [0.088, 0.004],
      [0.0001, 0.003],
    ].map((p) => new T.Vector2(...p)),
    72,
  )
  const rack = w.group(1.949, 0.938, 0.436)
  box(0x899397, 0, 0.009, 0, 0.439, 0.017, 0.355, 0.008, rack)
  for (const n of [-1, 1]) {
    rod('metal', [-0.208, 0.036, 0.088 * n], [0.208, 0.036, 0.088 * n], 0.004, 0.004, rack)
    rod('metal', [-0.208, 0.094, 0.16 * n], [0.208, 0.094, 0.16 * n], 0.0035, 0.0035, rack)
  }
  for (let j = 0; j < 8; j++) {
    const x = -0.196 + 0.056 * j
    tube(
      'metal',
      [
        [x, 0.018, -0.163],
        [x, 0.099, -0.157],
        [x, 0.105, -0.137],
        [x, 0.066, -0.071],
        [x, 0.066, 0.071],
        [x, 0.105, 0.137],
        [x, 0.099, 0.157],
        [x, 0.018, 0.163],
      ],
      0.0036,
      rack,
    )
    if (j === 7 || j === 4) continue
    const g = w.group(x + 0.024, 0.164, 0, rack)
    g.rotation.z = -pi / 2 - 0.096 - j * 0.009
    if (j > 4) g.scale.setScalar(0.823)
    if (j > 4) g.position.y -= 0.021
    mesh(plate, porcelain, 0, 0, 0, g)
    for (const r of [0.114, 0.124, 0.129]) {
      mesh(
        new T.TorusGeometry(r, r === 0.124 ? 0.0018 : 0.00064, 6, 72),
        j % 3 ? 0x536a77 : 0x8f5747,
        0,
        r === 0.114 ? 0.017 : 0.019,
        0,
        g,
      ).rotation.x = pi / 2
    }
  }
  const bottle = mesh(
    new T.LatheGeometry(
      [
        [0.001, 0],
        [0.039, 0],
        [0.044, 0.012],
        [0.038, 0.098],
        [0.041, 0.136],
        [0.04, 0.152],
        [0.029, 0.166],
        [0.016, 0.174],
        [0.016, 0.184],
      ].map((p) => new T.Vector2(...p)),
      32,
    ),
    0x759546,
    3.324,
    0.938,
    0.201,
  )
  bottle.scale.z = 0.74
  cyl('white', 0, 0.189, 0, 0.019, 0.019, 0.019, bottle)
  cyl(0x426148, 0, 0.204, 0, 0.011, 0.013, 0.011, bottle)
  const label = painting(256, 256, (c) => {
    c.fillStyle = '#faf7dc'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#355740'
    c.font = 'bold italic 46px Georgia'
    c.fillText('Citrus', 58, 111)
    c.fillStyle = '#eab54b'
    c.beginPath()
    c.arc(128, 159, 29, 0, pi * 2)
    c.fill()
    c.fillStyle = '#716c5c'
    c.font = '16px Georgia'
    c.fillText('DISH SOAP', 84, 221)
  })
  mesh(
    new T.CylinderGeometry(0.042, 0.042, 0.093, 36, 1, true, -0.89, 1.78),
    surface(label),
    0,
    0.098,
    0,
    bottle,
  )
}

function teaTowel(w, g, x) {
  const map = painting(512, 512, (c) => {
    c.fillStyle = '#eae4d3'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 512; i += 3) {
      c.fillStyle = '#6f684416'
      c.fillRect(i, 0, 1, 512)
      c.fillRect(0, i, 512, 1)
    }
    for (const n of [28, 37, 45, 467, 475, 484]) {
      c.fillStyle = '#625f5b'
      c.fillRect(n, 0, 4, 512)
    }
    for (const n of [396, 418, 428]) {
      c.fillStyle = '#a04839'
      c.fillRect(0, n, 512, n === 396 ? 15 : 4)
    }
  })
  const cloth = surface(map, { normalMap: w.assets.linenNormal, side: T.DoubleSide })
  const geo = new T.PlaneGeometry(1, 1, 58, 48)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = 0.5 - p.getY(i)
    const height = 0.783 - 0.402 * v + 0.01 * Math.cos(u * 15) * v
    const fold = (0.012 * Math.sin(u * 36 + v * 1.8) + 0.009 * Math.cos(u * 18 - v * 2)) * (0.4 + v)
    p.setXYZ(i, 0.331 * u + 0.013 * Math.sin(v * 4), height, 0.755 + fold - 0.051 * Math.exp(-v * 50))
  }
  geo.computeVertexNormals()
  w.mesh(geo, cloth, x, 0, 0, g)
}
function finishing(w, back, side) {
  const { part, mesh, box, cyl, rod, ball } = w
  const shade = painting(128, 256, (c) => {
    const grad = c.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, '#2a190baa')
    grad.addColorStop(0.21, '#37251242')
    grad.addColorStop(0.77, '#30190600')
    grad.addColorStop(1, '#26140b30')
    c.fillStyle = grad
    c.fillRect(0, 0, 128, 256)
  })
  const contact = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })
  for (const [g, x, width] of [
    [side, 0.574, 1.147],
    [side, 2.873, 1.144],
    [back, 0.274, 0.545],
    [back, 2.565, 0.59],
  ]) {
    mesh(new T.PlaneGeometry(width, 0.634), contact, x, 1.252, 0.017, g)
    box('wood', x, 1.572, 0.313, width, 0.033, 0.037, 0.004, g)
    box('oak', x, 2.365, 0.322, width, 0.045, 0.045, 0.005, g)
  }
  for (const x of [0.635, 2.481]) {
    part('switchPlate', 'paint', x, 1.201, 0.019, 0, 0, 0, side)
    part('outlet', 0xc4bba6, x, 1.201, 0.025, 0, 0, 0, side)
  }
  // Stored crockery and pantry goods break up the high line of cupboards.
  for (let i = 0; i < 4; i++) cyl(0x806041, 2.471, 2.39 + 0.022 * i, 0.163, 0.108, 0.024, 0.079, side, 36)
  for (const [x, y, z, s] of [
    [1.184, 2.38, 0.163, 1],
    [0.71, 2.38, 0.144, 0.74],
    [3.06, 2.38, 0.156, 0.87],
  ]) {
    const g = w.group(x, y, z, side)
    g.scale.setScalar(s)
    mesh(
      new T.LatheGeometry(
        [
          [0.003, 0],
          [0.076, 0],
          [0.087, 0.023],
          [0.093, 0.117],
          [0.08, 0.146],
          [0.051, 0.187],
          [0.047, 0.216],
          [0.05, 0.236],
          [0.041, 0.235],
          [0.039, 0.201],
          [0.061, 0.147],
          [0.074, 0.043],
          [0.003, 0.021],
        ].map((p) => new T.Vector2(...p)),
        38,
      ),
      'ceramic',
      0,
      0,
      0,
      g,
    )
  }
  for (const [i, col] of [0x813a32, 0xb38c4e, 0x5c766e].entries()) {
    const h = 0.298 + 0.048 * Math.cos(i * 3.3)
    box(col, 4.734, 2.017 + h * 0.5, 3.73 + i * 0.143, 0.254, h, 0.122, 0.005)
    box(0xefe7d4, 4.605, 2.017 + h * 0.55, 3.73 + i * 0.143, 0.003, 0.075, 0.092)
  }
  for (const [x, z, r] of [
    [2.415, 0.269, 0.043],
    [2.476, 0.371, 0.038],
    [2.36, 0.494, 0.041],
  ]) {
    cyl(0x425334, x, 1.034, z, r, 0.193, r, side, 24)
    cyl(0x425334, x, 1.15, z, 0.016, 0.055, r, side, 24)
    cyl('brass', x, 1.213, z, 0.016, 0.071, 0.016, side, 24)
    cyl(0xe6d8ad, x, 1.024, z, r + 0.001, 0.085, r + 0.001, side, 24)
  }
  for (let j = 0; j < 5; j++) {
    const x = 2.54 + j * 0.041
    ball('wood', x, 1.354 + 0.054 * Math.cos(j * 4), 0.442, 0.027, 0.043, 0.013, side)
    rod('wood', [x, 1.354 + 0.054 * Math.cos(j * 4), 0.442], [2.61, 1.014, 0.41], 0.007, 0.006, side)
  }
}
