import * as T from 'three/webgpu'
import { painting, surface, pi, rnd, pick, V } from './kit.js'

// Very short-range ambient occlusion under large static objects complements
// the screen-space pass where the occluder sits outside the viewport.
export function details(w) {
  const { mesh, box, cyl, rod, part, ball, tube, group, block, mat, scene } = w
  const contact = painting(256, 256, (c) => {
    c.filter = 'blur(18px)'
    c.fillStyle = '#160d04'
    c.beginPath()
    c.roundRect(39, 40, 178, 176, 27)
    c.fill()
  })
  const soft = new T.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false, opacity: 0.49 })
  const floorGeo = new T.PlaneGeometry(1, 1)
  function shade(x, y, z, a, b, alpha = 0.49) {
    const m = soft.clone()
    m.opacity = alpha
    const o = mesh(floorGeo, m, x, y + 0.001, z)
    o.rotation.x = -pi / 2
    o.scale.set(a, b, 1)
    o.receiveShadow = false
  }
  shade(-2.72, 0.015, 2.951, 0.976, 1.866, 0.41)
  for (const dx of [-0.267, 0.267])
    for (const dz of [-0.583, 0.583]) shade(-2.72 + dx, 0.017, 2.951 + dz, 0.167, 0.167, 0.66)
  shade(-4.08, 0.016, 2.903, 1.536, 3.54, 0.61)
  shade(-2.65, 0.016, 4.55, 1.394, 1.172)
  shade(-3.49, 0, 0.665, 0.58, 0.58)
  shade(-4.2, 0, 0.39, 1.55, 0.692)
  shade(3.216, 0, 0.404, 4.33, 1.2, 0.69)
  shade(4.853, 0, 2.163, 1.51, 6.74, 0.6)
  shade(2.344, 0, 3.792, 1.843, 2.422, 0.32)
  shade(-2.53, 0.474, 3.19, 0.213, 0.216, 0.75)
  shade(-3.28, -0.109, -12.53, 2.13, 1.82, 0.77)
  shade(4.36, -0.109, -10.34, 0.938, 0.893)
  shade(5.29, -0.109, -15.82, 4.472, 4.174, 0.69)
  for (let i = 0; i < 3; i++) shade(-1.575 - i * 0.555, -0.079, -0.63, 0.57, 0.57, 0.71)
  // Woven doormat with a bound edge
  const fiber = painting(512, 320, (c, x, y) => {
    c.fillStyle = '#77502c'
    c.fillRect(0, 0, x, y)
    for (let j = 0; j < 58000; j++) {
      c.fillStyle = pick(['#8e653f', '#cea67a', '#573924', '#372116', '#b08350'])
      c.fillRect(rnd() * x, rnd() * y, 1 + rnd() * 3, 1)
    }
    c.strokeStyle = '#2f211a'
    c.lineWidth = 5
    c.strokeRect(12, 12, x - 24, y - 24)
    c.lineWidth = 2
    c.strokeRect(21, 21, x - 42, y - 42)
  })
  const coir = surface(fiber, { bumpMap: fiber, bumpScale: 0.006 })
  for (const [z, y, a, b] of [
    [0.408, 0.0165, 0.907, 0.53],
    [-0.505, -0.059, 0.837, 0.502],
  ])
    mesh(new T.PlaneGeometry(a, b), coir, 0, y, z).rotation.x = -pi / 2
  cyl('brass', -0.769, 1.167, 0.171, 0.012, 0.085)
  // Hall fittings
  box('white', 0.167, 1.465, 5.537, 0.155, 0.106, 0.042, 0.012)
  box(0x6d7d67, 0.167, 1.477, 5.513, 0.099, 0.043, 0.008)
  const calendar = painting(294, 370, (c) => {
    c.fillStyle = '#fffdf0'
    c.fillRect(0, 0, 294, 370)
    c.fillStyle = '#636e56'
    c.fillRect(0, 0, 294, 108)
    c.fillStyle = '#fcf5de'
    c.font = '40px Georgia'
    c.fillText('June', 98, 67)
    c.font = '19px Arial'
    for (let i = 0; i < 30; i++) {
      c.fillStyle = i % 7 === 5 ? '#b35034' : '#4e4b44'
      c.fillText(i + 1, 11 + (i % 7) * 40, 154 + 42 * Math.floor(i / 7))
    }
  })
  mesh(new T.PlaneGeometry(0.295, 0.37), surface(calendar), 2.209, 1.459, 5.554).rotation.y = pi
  for (let i = 0; i < 3; i++) {
    part('frame', 'walnut', -1.261, 1.546, 6.088 + i * 0.397, 0.29, 0.317, 0.033).rotation.y = pi / 2
    box('curtain', -1.254, 1.546, 6.088 + i * 0.397, 0.009, 0.27, 0.26)
  }
  // Thin reveal on the garden elevation, with regular nail heads.
  for (let j = 0; j < 19; j++) {
    const y = 0.127 + j * 0.142
    for (const [a, b] of [
      [-4.89, -3.877],
      [-1.453, -0.528],
      [0.528, 2.21],
      [3.755, 5.161],
      ...(y < 0.699 || y > 2.22 ? [[-3.877, -1.453]] : []),
      ...(y < 0.996 || y > 2.226 ? [[2.21, 3.755]] : []),
    ]) {
      box(0x989c99, (a + b) * 0.5, y, -0.129, b - a, 0.009, 0.006)
    }
  }
  // A satellite dish and the garden cart have angled supports.
  rod('metal', [3.628, 3, 0.929], [3.628, 3.83, 0.929], 0.03)
  ball(0x908e87, 3.617, 3.817, 0.922, 0.388, 0.397, 0.071).rotation.x = 0.48
  rod('metal', [3.611, 3.531, 0.801], [3.632, 3.781, 0.493], 0.014)
  ball('black', 3.632, 3.781, 0.493, 0.041)
  const cart = group(-5.134, 0, -9.717)
  cart.rotation.y = 0.345
  mesh(new T.TorusGeometry(0.177, 0.046, 9, 35), 'black', 0, 0.109, 0.47, cart).rotation.y = pi / 2
  cyl('metal', 0, 0.109, 0.47, 0.14, 0.059, 0.14, cart).rotation.z = pi / 2
  for (const s of [-1, 1]) {
    rod('metal', [s * 0.061, 0.103, 0.47], [s * 0.279, 0.61, -1.139], 0.016, 0.02, cart)
    rod('metal', [s * 0.178, 0.38, -0.27], [s * 0.226, -0.105, -0.461], 0.014, 0.017, cart)
    rod('black', [s * 0.279, 0.61, -1.139], [s * 0.26, 0.561, -0.982], 0.026, 0.025, cart)
  }
  const bowl = new T.LatheGeometry(
    [
      [0.001, 0],
      [0.233, 0],
      [0.302, 0.049],
      [0.409, 0.321],
      [0.395, 0.336],
      [0.29, 0.063],
      [0.227, 0.02],
      [0.001, 0.02],
    ].map((p) => new T.Vector2(...p)),
    32,
  )
  mesh(bowl, 0x455b49, 0, 0.332, -0.048, cart).scale.z = 1.36
  block(-5.134, -9.717, 0.827, 1.563, 0, 0.661, 0.345)
  // Falling dust motes in the window light.
  const motes = group(-2.62, 0.936, 1.59, undefined, true)
  const haze = new T.MeshBasicMaterial({
    color: 0xfff5d4,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  })
  const particles = new T.InstancedMesh(new T.SphereGeometry(0.00155, 4, 3), haze, 142)
  for (let i = 0; i < particles.count; i++)
    particles.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(rnd() * 2.13 - 1, rnd() * 1.691 - 0.76, rnd() * 1.938 - 0.92),
    )
  motes.add(particles)
  w.updates.push((t) => {
    motes.rotation.y = 0.103 * Math.sin(t * 0.152)
    motes.position.y = 0.925 + 0.123 * Math.sin(t * 0.414)
  })
}
