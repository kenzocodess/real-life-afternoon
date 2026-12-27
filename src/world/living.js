import * as T from 'three/webgpu'
import { V, pi, rnd, pick, painting, surface } from './kit.js'

function cushion(w, m, x, y, z, a, b, c, r, parent, back = false) {
  // Even subdivisions across the centre allow the cushion to sag between
  // its edges. Keep each fabric panel's original UV island as it bends.
  const g = new T.BoxGeometry(a, b, c, 28, 24, 26)
  const { position: p, uv, normal } = g.attributes
  const max = V(a / 2 - r, b / 2 - r, c / 2 - r),
    min = max.clone().negate()
  function pad(point) {
    const centre = point.clone().clamp(min, max)
    point.sub(centre).setLength(r).add(centre)
    const u = (point.x * 2) / a,
      v = (point.y * 2) / b,
      t = (point.z * 2) / c
    const folds =
      0.0037 * Math.sin(u * 18 + v * 2) * Math.cos(t * 9 + v * 2.4) + 0.0015 * Math.sin(u * 42 + t * 22)
    const loft = (1 - u * u) * (1 - (back ? v * v : t * t))
    if (back) point.z += t * (0.049 * loft + folds)
    else point.y += v * (0.026 * loft + folds - 0.019 * loft ** 4)
    point.x += u * (0.019 * (1 - v * v) * (1 - t * t) + 0.32 * folds)
    return point
  }
  for (let i = 0; i < p.count; i++) {
    const panelX = Math.abs(normal.getX(i)) > 0.5,
      panelY = Math.abs(normal.getY(i)) > 0.5
    uv.setXY(i, (uv.getX(i) * (panelX ? c : a)) / 0.435, (uv.getY(i) * (panelY ? c : b)) / 0.435)
    p.setXYZ(i, ...pad(V().fromBufferAttribute(p, i)).toArray())
  }
  g.computeVertexNormals()
  const o = w.mesh(g, m, x, y, z, parent)
  const seam = []
  const W = a / 2,
    H = (back ? b : c) / 2
  const corners = [
    [-W, -H],
    [W, -H],
    [W, H],
    [-W, H],
  ]
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 22; i++) {
      const u = i / 22
      const [px, py] = corners[j].map((v, k) => T.MathUtils.lerp(v, corners[(j + 1) % 4][k], u))
      seam.push(pad(back ? V(px, py, c / 2 - r * 0.63) : V(px, b / 2 - r * 0.63, py)).toArray())
    }
  w.tube(m, seam, 0.0033, o, true)
  return o
}
function textile(w, m, x, y, z, fn, u = 60, v = 40) {
  const g = new T.PlaneGeometry(1, 1, u, v)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(0.5 + p.getX(i), 0.5 - p.getY(i)))
  g.computeVertexNormals()
  const mat = w.mat[m]?.clone() || m
  mat.side = T.DoubleSide
  return w.mesh(g, mat, x, y, z)
}

export function mug(w, x, y, z, rotation = 0) {
  const g = w.group(x, y, z)
  g.rotation.y = rotation
  w.part('mug', 'ceramic', 0, 0.05, 0, 0, 0, 0, g)
  w.cyl(0x27130c, 0, 0.086, 0, 0.038, 0.002, 0.038, g)
  w.tube(
    'ceramic',
    [
      [0.037, 0.086, 0],
      [0.066, 0.081, 0],
      [0.067, 0.048, 0],
      [0.039, 0.021, 0],
    ],
    0.006,
    g,
  )
}
export function paper(w, x, y, z, angle = 0, magazine = 0) {
  const map = painting(384, 512, (c, a, b) => {
    c.fillStyle = ['#fff9e7', '#29454e', '#557465', '#ddd6c0'][magazine]
    c.fillRect(0, 0, a, b)
    if (magazine) {
      const sky = c.createLinearGradient(0, 0, 0, b)
      sky.addColorStop(0, ['', '#9eb7b8', '#e9d0ab', '#b9c4cb'][magazine])
      sky.addColorStop(1, '#60888c')
      c.fillStyle = sky
      c.fillRect(12, 14, a - 24, b * 0.61)
      for (let i = 0; i < 5; i++) {
        c.fillStyle = ['#8f9c9e', '#708774', '#4c6560', '#254744', '#172f32'][i]
        c.beginPath()
        c.moveTo(12, 345)
        for (let j = 0; j <= 60; j++)
          c.lineTo(12 + j * 6, 195 + i * 28 + Math.sin(j / 9 + i) * 30 + rnd() * 9)
        c.lineTo(a - 12, 345)
        c.fill()
      }
      c.fillStyle = '#fff7db'
      c.font = 'bold 68px Georgia'
      c.fillText(['', 'Fieldwork', 'Outdoors', 'HOME'][magazine], 23, 99)
      c.font = '17px Georgia'
      c.fillText('Travel     /     The summer issue', 28, 408)
    }
    for (let i = 0; i < 7; i++) {
      c.fillStyle = magazine ? '#cec7ae' : '#777e86'
      c.fillRect(29, magazine ? 434 + i * 6 : 79 + i * 18, 110 + rnd() * 144, magazine ? 1 : 3)
    }
    c.fillStyle = '#9b5352'
    c.fillRect(298, magazine ? 411 : 300, 44, 37)
  })
  const g = w.group(x, y, z)
  g.rotation.y = angle
  const a = magazine ? 0.201 : 0.137,
    b = magazine ? 0.276 : 0.192
  w.box(0xeee4ca, 0, 0.001, 0, a, 0.003, b, 0, g)
  w.mesh(new T.PlaneGeometry(a, b), surface(map), 0, 0.003, 0, g).rotation.x = -pi / 2
}
function chairs(w) {
  const { group, box, block, mat, rod } = w
  function seat(x, z, width, n, m, yaw) {
    const g = group(x, 0, z)
    g.rotation.y = yaw
    for (const side of [-1, 1]) {
      for (const v of [-1, 1])
        box('walnut', side * (width / 2 - 0.113), 0.083, v * 0.321, 0.079, 0.166, 0.083, 0.009, g)
      cushion(w, m, side * (width / 2 - 0.103), 0.434, 0.021, 0.218, 0.47, 0.897, 0.087, g)
    }
    cushion(w, m, 0, 0.231, 0, width - 0.061, 0.257, 0.865, 0.057, g)
    cushion(w, m, 0, 0.635, -0.335, width - 0.043, 0.633, 0.237, 0.083, g, true).rotation.x = -0.086
    const b = (width - 0.396) / n
    for (let j = 0; j < n; j++) {
      const dx = b * (j - (n - 1) / 2)
      cushion(w, m, dx, 0.397, 0.101, b - 0.009, 0.173, 0.7, 0.059, g).rotation.z = (rnd() - 0.5) * 0.012
      cushion(w, m, dx, 0.736, -0.216, b - 0.006, 0.545, 0.231, 0.092, g, true).rotation.x = -0.195
    }
    block(x, z, width, 0.907, 0, 1.02, yaw)
    return g
  }
  const sofa = seat(-4.104, 2.866, 2.685, 3, 'sofa', pi / 2)
  const arm = seat(-2.65, 4.55, 1.044, 1, 'olive', pi)
  w.chairs.push({ x: -2.65, z: 4.55, yaw: 0, exit: [-1.79, 4.33], arm: true })
  w.chairs.push({ x: -4.07, z: 2.856, yaw: pi / 2, exit: [-3.42, 2.856] })
  for (const [dx, m] of [
    [-0.82, 'orange'],
    [0.674, 'grey'],
  ]) {
    const pillow = w.prop(
      'throw_pillows_01',
      dx,
      m === 'orange' ? 0.469 : 0.519,
      0.079,
      0.435,
      dx * 0.22,
      sofa,
      m === 'orange' ? 0 : 1,
    )
    pillow.rotation.z = dx * 0.164
    pillow.rotation.y += m === 'orange' ? -0.676 : 0
    pillow.traverse((o) => {
      if (!o.isMesh) return
      // Use the scan's quilting and creases on both dyed fabrics.
      const fabric = o.material.clone()
      fabric.color.set(m === 'orange' ? 0xd67343 : 0x757677)
      fabric.map = w.assets.linen
      if (m === 'orange') fabric.color.set(0xc56837)
      fabric.roughness = 0.96
      o.material = fabric
    })
  }
  const plaid = painting(512, 512, (c) => {
    c.fillStyle = '#b5a89a'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 512; i += 64) {
        c.fillStyle = '#31323c8f'
        c.fillRect(i, 0, 21, 512)
        c.fillStyle = '#eee4cd'
        c.fillRect(i + 5, 0, 2, 512)
        c.fillStyle = '#652d2888'
        c.fillRect(i + 33, 0, 3, 512)
        c.fillStyle = '#332e2c'
        c.fillRect(i + 39, 0, 1, 512)
      }
      c.translate(512, 0)
      c.rotate(pi / 2)
    }
  })
  const cloth = surface(plaid, { normalMap: w.assets.linenNormal })
  const path = new T.CatmullRomCurve3(
    [
      [0.33, 0.99],
      [0.21, 1.06],
      [0.079, 1.022],
      [-0.038, 0.559],
      [-0.312, 0.521],
      [-0.479, 0.444],
      [-0.494, 0.151],
    ].map(([x, y]) => V(-x, y, 0)),
  )
  textile(w, cloth, -4.104, 0, 1.981, (u, v) => {
    const p = path.getPointAt(v),
      fold = 0.017 * Math.sin(31 * u + v * 4) + 0.012 * Math.cos(61 * u - v * 6)
    return [
      p.x + fold,
      p.y + fold + 0.15 * Math.max(0, 0.33 - u) * 2,
      0.757 * (u - 0.5) + 0.043 * Math.cos(v * 9),
    ]
  })
}
export function living(w) {
  const { part, box, ball, rod, mesh, cyl, tube, prop, target, block, group, mat, assets } = w
  chairs(w)
  const rug = surface(assets.rug, { color: 0xb8b2a6, normalMap: assets.linenNormal, roughness: 1 })
  rug.normalScale.set(0.33, 0.33)
  box(0x392834, -2.881, 0.007, 2.956, 2.29, 0.014, 3.45, 0.005)
  mesh(new T.PlaneGeometry(2.29, 3.45), rug, -2.881, 0.0146, 2.956).rotation.x = -pi / 2
  for (let j = 0; j < 126; j++)
    rod(
      0xb39d80,
      [-4 + j * 0.018, 0.008, 1.229],
      [-4 + j * 0.018, 0.005, 1.189 - rnd() * 0.02],
      0.003,
      0.002,
      undefined,
      4,
    )
  const x = -2.72,
    z = 2.951
  part('tabletop', 'walnut', x, 0.45, z)
  for (const dx of [-0.267, 0.267])
    for (const dz of [-0.583, 0.583]) part('leg', 'walnut', x + dx, 0.223, z + dz, 0.062, 0.416, 0.062)
  part('shelf', 'walnut', x, 0.135, z, 0.56, 0.034, 1.184)
  for (const dx of [-0.107, 0.107]) box(0x301d18, x + dx, 0.4732, z, 0.0015, 0.0007, 1.29)
  block(x, z, 0.65, 1.3, 0, 0.48)
  cyl('mat', x + 0.195, 0.478, 3.186, 0.074, 0.008)
  mug(w, x + 0.189, 0.482, 3.186, 1.11)
  paper(w, -2.818, 0.474, 3.093, 0.21, 1)
  paper(w, -2.738, 0.474, 2.548, -0.126, 2)
  paper(w, -2.935, 0.475, 2.79, 0.63)
  paper(w, -2.91, 0.48, 2.825, 0.8)
  box(0xa19178, x, 0.167, 3.114, 0.34, 0.027, 0.436, 0.003).rotation.y = 0.078
  const remote = group(-2.534, 0.49, 2.891, undefined, true)
  remote.rotation.y = -0.49
  box('black', 0, 0, 0, 0.054, 0.026, 0.212, 0.01, remote)
  for (let j = 0; j < 8; j++)
    for (let k = -1; k < 2; k++)
      cyl(j === 0 ? 0xbb3821 : 0x686764, k * 0.014, 0.014, j * 0.022 - 0.08, 0.005, 0.003, 0.005, remote, 8)
  const phone = group(-2.936, 0.481, 3.435, undefined, true)
  phone.rotation.y = -0.144
  box(0x34434a, 0, 0, 0, 0.078, 0.012, 0.155, 0.006, phone)
  for (const sx of [-0.022, -0.004]) cyl('black', sx, 0.008, -0.051, 0.008, 0.005, 0.008, phone)
  target('Inspect phone', -2.936, 0.49, 3.435, () => w.inspect(phone), 1.74, 0.15)
  target('Inspect remote', -2.534, 0.49, 2.891, () => w.inspect(remote), 1.68, 0.14)
  const toy = group(-2.03, 0.082, 1.91)
  toy.rotation.y = 0.68
  ball('sofa', 0, 0.021, 0, 0.087, 0.07, 0.119, toy)
  ball('sofa', 0, 0.1, 0.116, 0.092, 0.088, 0.079, toy)
  for (const s of [-1, 1]) {
    ball('wood', s * 0.079, 0.141, 0.116, 0.041, 0.043, 0.017, toy)
    ball('black', s * 0.029, 0.112, 0.186, 0.006, 0.007, 0.006, toy)
    for (const t of [-1, 1]) ball('sofa', s * 0.089, 0, t * 0.075, 0.056, 0.042, 0.043, toy)
  }
  ball('wood', 0, 0.09, 0.192, 0.02, 0.017, 0.008, toy)
  // Low cabinet, screen, lamp and books
  box('wood', -4.235, 0.267, 0.382, 1.03, 0.508, 0.421, 0.018)
  for (const dx of [-0.24, 0.24]) part('panel', 'oak', -4.235 + dx, 0.27, 0.597, 0.465, 0.403, 0.024)
  box('black', -4.2, 0.883, 0.425, 1.164, 0.674, 0.041, 0.014).rotation.y = 0.26
  box('screen', -4.194, 0.883, 0.446, 1.133, 0.641, 0.005).rotation.y = 0.26
  rod('black', [-4.2, 0.51, 0.421], [-4.2, 0.6, 0.421], 0.04)
  box('black', -4.2, 0.536, 0.425, 0.463, 0.018, 0.193, 0.008)
  block(-4.235, 0.382, 1.08, 0.47)
  prop('potted_plant_02', -3.49, 0, 0.665, 1.119, 0.65)
  block(-3.49, 0.665, 0.39, 0.37)
  prop('potted_plant_02', -3.856, 0.011, 4.933, 0.741, 2.07)
  cyl('brass', -3.529, 0.035, 4.722, 0.176, 0.059)
  rod('brass', [-3.529, 0.041, 4.722], [-3.529, 1.576, 4.722], 0.012)
  cyl('curtain', -3.529, 1.565, 4.722, 0.216, 0.337, 0.288)
  for (const x of [-2.37, -1.59]) box('wood', x, 0.984, 5.359, 0.042, 1.968, 0.351, 0.003)
  box('walnut', -1.98, 0.984, 5.516, 0.754, 1.95, 0.017)
  for (let i = 0; i < 6; i++) {
    const y = 0.094 + i * 0.369
    part('shelf', 'wood', -1.98, y, 5.337, 0.848, 0.038, 0.372)
    if (i === 5) break
    fillShelf(w, y, i)
  }
  block(-1.98, 5.337, 0.84, 0.379)
  for (let i = 0; i < 3; i++)
    box(
      [0xd6b384, 0x542e2c, 0x526259][i],
      -2.176,
      1.984 + i * 0.035,
      5.321,
      0.271,
      0.035,
      0.213,
      0.004,
    ).rotation.y = i * 0.132
  const pot = new T.LatheGeometry(
    [
      [0, 0],
      [0.051, 0],
      [0.071, 0.11],
      [0.055, 0.16],
      [0.033, 0.177],
      [0.034, 0.203],
      [0.027, 0.201],
      [0.027, 0.187],
    ].map((p) => new T.Vector2(...p)),
    32,
  )
  mesh(pot, 'ceramic', -1.801, 1.964, 5.337)
  cyl('wood', -1.98, 2.257, 5.531, 0.185, 0.044).rotation.x = pi / 2
  cyl('white', -1.98, 2.257, 5.507, 0.16, 0.012).rotation.x = pi / 2
  for (let j = 0; j < 60; j++) {
    const a = (pi * j) / 30
    box(
      0x3a3127,
      -1.98 + 0.143 * Math.sin(a),
      2.257 + 0.143 * Math.cos(a),
      5.498,
      0.0023,
      j % 5 === 0 ? 0.018 : 0.008,
      0.002,
    ).rotation.z = -a
  }
  for (const [x, y] of [
    [0.113, 0.039],
    [-0.053, 0.055],
  ])
    rod('black', [-1.98, 2.257, 5.498], [-1.98 + x, 2.257 + y, 5.498], 0.005)
  let print = 0
  for (const [cx, cy, cz, a] of [
    [-4.77, 1.71, 2.9, pi / 2],
    [-3.19, 1.66, 5.551, pi],
    [0.975, 1.575, 5.55, pi],
    [1.604, 1.48, 5.55, pi],
  ]) {
    const g = group(cx, cy, cz)
    g.rotation.y = a
    const s = cx < -4 ? 1.77 : 0.783
    part('frame', 'wood', 0, 0, 0, 0.62 * s, 0.48 * s, 0.035, g)
    const art = assets['print' + [10497, 10501, 11226, 11231][print++]]
    box(0xe2d8bd, 0, 0, 0.004, 0.586 * s, 0.446 * s, 0.005, 0, g)
    mesh(new T.PlaneGeometry(0.489 * s, 0.334 * s), surface(art, { roughness: 0.64 }), 0, 0, 0.007, g)
    part('frame', 'brass', 0, 0, 0.01, 0.514 * s, 0.355 * s, 0.008, g)
  }
  // Curtain stacks and entryway clutter
  rod('black', [-4.08, 2.392, 0.199], [-1.204, 2.392, 0.199], 0.014)
  for (const [cx, s] of [
    [-3.869, 1],
    [-1.469, -1],
  ]) {
    const curtain = textile(w, 'curtain', cx, 2.36, 0.182, (u, v) => [
      s * (u - 0.44) * (0.547 - 0.108 * Math.sin(v * 3.1)) + 0.02 * Math.sin(v * 7),
      -2.287 * v + 0.009 * Math.cos(28 * u),
      0.045 * Math.cos(36 * u + 1.5 * Math.sin(v * 3 + u * 1.28)) +
        0.013 * Math.sin(69 * u + v * 2) -
        0.014 * Math.sin(15 * v + u * 5) * v * v,
    ])
    curtain.material.emissiveIntensity = 0.53
    curtain.castShadow = false
    w.updates.push((t) => (curtain.rotation.x = 0.012 * Math.sin(t * 0.83 + s)))
    for (let j = 0; j < 7; j++)
      mesh(
        new T.TorusGeometry(0.028, 0.004, 6, 14),
        'brass',
        cx - 0.215 + j * 0.079,
        2.382,
        0.197,
      ).rotation.y = pi / 2
  }
  for (const x of [-1.275, -1, -0.773]) part('bracket', 'brass', x, 1.862, 0.127, 0.018, 0.092, 0.09)
  hangingCoat(w)
  hatAndLeash(w)
  cyl('black', -1.397, 0.463, 0.311, 0.057, 0.863, 0.008)
  tube(
    'black',
    [
      [-1.397, 0.816, 0.311],
      [-1.397, 1.036, 0.311],
      [-1.449, 1.054, 0.311],
      [-1.467, 1.012, 0.311],
    ],
    0.012,
  )
  for (const [cx, cz, m] of [
    [-1.104, 0.331, 'grey'],
    [-3.48, 3.779, 0x273246],
  ]) {
    for (const side of [-1, 1]) {
      const g = group(cx + side * 0.094, 0.044, cz + side * 0.042)
      g.rotation.y = side * 0.314
      box(m, 0, 0.018, 0, 0.117, 0.096, 0.263, 0.044, g)
      ball(0x1d1919, 0, 0.058, -0.056, 0.042, 0.014, 0.059, g)
      box(0xb8aa94, 0, -0.02, 0, 0.123, 0.032, 0.271, 0.014, g)
    }
  }
}

function hatAndLeash(w) {
  const { mesh, group, tube, ball, box, rod } = w
  const fabric = w.pbr('cap', 'linen', 0x396151, 1, 0.29)
  const cap = group(-0.985, 1.81, 0.157)
  cap.rotation.set(-0.24, 0.169, -0.076)
  const crown = new T.SphereGeometry(1, 44, 26, 0, pi * 2, 0, pi * 0.52)
  mesh(crown, fabric, 0, -0.042, 0, cap).scale.set(0.098, 0.138, 0.101)
  ball(fabric, 0, 0.096, 0, 0.009, 0.005, 0.009, cap)
  for (let i = 0; i < 6; i++) {
    const path = []
    for (let j = 0; j < 16; j++) {
      const a = (j * pi) / 29
      path.push([
        0.098 * Math.sin(a) * Math.cos((i * pi) / 3),
        0.138 * Math.cos(a) - 0.042,
        0.101 * Math.sin(a) * Math.sin((i * pi) / 3),
      ])
    }
    tube(0x3d594b, path, 0.0012, cap)
  }
  const bill = new T.PlaneGeometry(1, 1, 32, 24)
  const p = bill.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2,
      v = p.getY(i) + 0.5
    p.setXYZ(
      i,
      u * 0.086 * (1 - 0.115 * v * v),
      -0.046 - 0.028 * u * u - 0.033 * v,
      0.031 + v * (0.15 - 0.027 * u * u),
    )
  }
  bill.computeVertexNormals()
  fabric.side = T.DoubleSide
  mesh(bill, fabric, 0, 0, 0, cap)
  const leather = w.pbr('leather', 'linen', 0xb32b22, 0.84, 0.24)
  const strap = [
    [-0.774, 1.898, 0.182],
    [-0.834, 1.74, 0.179],
    [-0.821, 1.421, 0.165],
    [-0.782, 1.176, 0.165],
    [-0.749, 1.204, 0.142],
    [-0.739, 1.536, 0.139],
    [-0.715, 1.736, 0.151],
  ]
  const path = new T.CatmullRomCurve3(
    strap.map((p) => V(...p)),
    true,
  )
  const band = new T.TubeGeometry(path, 148, 0.01, 12, true)
  for (let i = 0; i <= 148; i++) {
    const c = path.getPointAt(i / 148)
    for (let j = 0; j <= 12; j++) {
      const v = band.attributes.position,
        k = i * 13 + j
      v.setZ(k, c.z + (v.getZ(k) - c.z) * 0.35)
    }
  }
  band.computeVertexNormals()
  mesh(band, leather)
  mesh(new T.TorusGeometry(0.016, 0.003, 10, 26), 'brass', -0.771, 1.126, 0.169)
  box('brass', -0.779, 1.085, 0.17, 0.009, 0.039, 0.009, 0.004)
  tube(
    'brass',
    [
      [-0.779, 1.07, 0.17],
      [-0.775, 1.05, 0.17],
      [-0.755, 1.055, 0.17],
      [-0.754, 1.078, 0.17],
    ],
    0.0036,
  )
  rod('metal', [-0.777, 1.107, 0.17], [-0.753, 1.071, 0.17], 0.0022)
}

function fillShelf(w, y, row) {
  const titles = [
    'RIVERS',
    'WILD IRIS',
    'THE COAST',
    'A FIELD GUIDE',
    'GARDEN NOTES',
    'ATLAS',
    'LANDSCAPES',
    'BIRDS',
    'WOODWORK',
    'ESSAYS',
    'THE PACIFIC',
    'HOME',
  ]
  const colors = ['#693229', '#344941', '#a69877', '#48566a', '#a84c30', '#cec3a7', '#906636', '#2d4148']
  const tex = painting(1024, 512, (c) => {
    for (let i = 0; i < 12; i++) {
      c.save()
      c.translate(i * 85.33, 0)
      const color = colors[(i * 5 + row * 3) % colors.length]
      c.fillStyle = color
      c.fillRect(0, 0, 86, 512)
      c.fillStyle = '#00000037'
      c.fillRect(0, 0, 6, 512)
      c.fillStyle = '#ffffff26'
      c.fillRect(9, 0, 3, 512)
      c.fillStyle = i % 4 === 0 ? '#eed9a2' : '#e6dbbc'
      for (const off of [26, 35, 427, 438]) c.fillRect(6, off, 73, 3)
      c.font = 'bold 25px Georgia'
      c.fillText('✧', 31, 480)
      c.translate(33, 65)
      c.rotate(pi / 2)
      c.font = i % 2 ? 'bold 32px Georgia' : '25px Georgia'
      c.fillText(titles[(i * 7 + row) % titles.length], 0, 0, 345)
      c.restore()
    }
  })
  const paper = surface(tex, { roughness: 0.77 })
  let b = -2.344
  for (let i = 0; i < 12; i++) {
    const width = 0.025 + rnd() * 0.036,
      h = 0.181 + rnd() * 0.128
    b += width / 2
    const z = 5.314 + rnd() * 0.028
    const spine = w.group(b, y + 0.019, z)
    if (i === 11 || (i === 8 && row === 1)) spine.rotation.z = -0.173
    w.box(0xccbfa0, 0, h / 2, 0.002, width - 0.006, h - 0.006, 0.195, 0.002, spine)
    for (const sign of [-1, 1])
      w.box(0x583e35, sign * (width / 2 - 0.001), h / 2, 0, 0.002, h, 0.201, 0, spine)
    const cover = new T.PlaneGeometry(width, h, 6, 1)
    const { uv, position } = cover.attributes
    for (let k = 0; k < uv.count; k++) {
      const u = uv.getX(k)
      uv.setX(k, (i + 0.012 + 0.973 * u) / 12)
      position.setZ(k, Math.sin(u * pi) * 0.005)
    }
    cover.computeVertexNormals()
    w.mesh(cover, paper, 0, h / 2, -0.102, spine).rotation.y = pi
    b += width / 2 + 0.004 + (i === 8 && row === 1 ? 0.058 : 0)
  }
}

// Hanging weight pulls the shoulders toward the hook. All trim samples
// the same surface as the shell, so it stays on the ridges of the fabric.
function hangingCoat(w) {
  const { tube, ball } = w
  const knit = w.pbr('sweatshirt', 'linen', 0xa2a8ab, 0.98, 0.35)
  const binding = w.pbr('ribbing', 'linen', 0x83878a, 1, 0.4)
  knit.side = binding.side = T.DoubleSide
  const seam = 0x85888a
  function edge(mat, fn, along, fixed, r, start = 0, end = 1, closed = false) {
    const path = Array.from({ length: closed ? 64 : 44 }, (_, i) => {
      const f = start + ((end - start) * i) / (closed ? 64 : 43)
      return along ? fn(fixed, f) : fn(f, fixed)
    })
    tube(mat, path, r, undefined, closed, 6)
  }
  const { sin, cos } = Math
  function torso(u, v) {
    const a = 2 * pi * u + 0.04 + 0.11 * sin(5 * v)
    const width = 0.023 + 0.146 * (1 - Math.exp(-v * 11)) + 0.012 * sin(7 * v)
    const fold =
      0.014 * sin(a * 7 + 2.3 * v) +
      0.01 * sin(a * 11 - v * 3) +
      0.004 * sin(a * 19 + 7 * v) +
      0.003 * cos(49 * v + sin(a * 4) * 3)
    const hem = 0.022 * sin(2 * a + 1) + 0.009 * sin(3 * a + 2)
    return [
      -1.269 + 0.015 * sin(4 * v) + sin(a) * (width + fold),
      1.874 - 0.805 * v + hem * v * v,
      0.227 + cos(a) * (0.046 + 0.036 * sin(pi * v) + fold) + 0.009 * sin(v * 9),
    ]
  }
  textile(w, knit, 0, 0, 0, torso, 120, 78)
  edge(binding, torso, false, 1, 0.005, 0, 1, true)
  edge(seam, torso, false, 0.944, 0.0016, 0, 1, true)
  edge(binding, torso, true, 0, 0.005)
  edge(0xbeb9ae, torso, true, 0, 0.002)
  for (const side of [-1, 1]) {
    const sleeve = (u, v) => {
      const a = 2 * pi * u
      const crease =
        0.009 * sin(v * 51 + cos(a * 2) * 2.2 + side * 1.2) * (0.5 + 0.45 * cos(v * 11)) +
        0.004 * sin(6 * a + 12 * v) +
        0.0021 * sin(a * 9 - 19 * v)
      const radius = 0.048 + 0.033 * sin(pi * Math.pow(v, 0.73)) - 0.006 * v + crease
      const bend = Math.sin(pi * v)
      return [
        -1.269 +
          side * (0.055 + 0.107 * (1 - Math.exp(-v * 7)) + 0.021 * bend - 0.028 * v ** 3) +
          sin(a) * radius,
        1.797 - (0.603 + 0.022 * side) * v + 0.015 * cos(a) * sin(5 * v) + 0.01 * sin(a) * side,
        0.234 + 0.104 * v + 0.024 * bend + 0.01 * sin(7 * v + side) + cos(a) * radius * 0.77,
      ]
    }
    textile(w, knit, 0, 0, 0, sleeve, 44, 72)
    edge(seam, sleeve, true, side > 0 ? 0.177 : 0.823, 0.0017)
    const cuff = (u, v) => {
      const [x, y, z] = sleeve(u, 1),
        a = 2 * pi * u
      return [
        x - side * v * 0.018 + sin(a) * (0.0011 * cos(48 * a) - v * 0.008),
        y - v * 0.066,
        z + 0.003 * v - cos(a) * v * 0.006,
      ]
    }
    textile(w, binding, 0, 0, 0, cuff, 96, 8)
    for (const v of [0, 0.94]) edge(binding, cuff, false, v, 0.0025, 0, 1, true)
    ball(0x353334, ...cuff(0, 0.9), 0.03, 0.009, 0.027).position.z -= 0.029
    const pocket = (_, v) => torso(side * (0.098 - 0.067 * v), 0.652 + 0.219 * v)
    edge(seam, pocket, true, 0, 0.0036)
  }
  function hood(u, v) {
    const a = 2 * pi * u
    const h = 0.023 + 0.093 * Math.pow(sin(pi * v * 0.93), 0.76)
    const fold = 0.016 * sin(a * 4 + 3 * v) + 0.007 * sin(11 * a - 4 * v) + 0.005 * sin(v * 34 + cos(a * 3))
    return [
      -1.293 + sin(a) * (h + fold) - 0.036 * v,
      1.895 - 0.305 * v - 0.024 * cos(2 * a) * v,
      0.259 + 0.064 * v + cos(a) * (0.044 + fold + 0.026 * sin(v * pi)),
    ]
  }
  textile(w, knit, 0, 0, 0, hood, 80, 42)
  edge(binding, hood, false, 1, 0.005, 0, 1, true)
  edge(seam, hood, true, 0, 0.002)
  for (const side of [-1, 1]) {
    const [x, y, z] = hood(side * 0.167, 1)
    const end = [x + 0.014 * side, y - 0.151 + side * 0.026, z - 0.032]
    tube(0xd9d3be, [[x, y, z], [x + 0.006 * side, y - 0.066, z - 0.012], end], 0.0027)
    ball('metal', ...end, 0.0033, 0.008, 0.0033)
  }
}
