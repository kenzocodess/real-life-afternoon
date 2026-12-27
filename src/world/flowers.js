import * as T from 'three/webgpu'
import { V, pi, painting, surface } from './kit.js'

// Pelargoniums. Each leaf has a shallow cup, a scalloped edge and a darker
// horseshoe zone. Flower heads carry several independently tilted florets.
export function windowGarden(w) {
  const { mesh, rod, block, tube, cyl, ball, group } = w
  let state = 3914
  const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  const tau = 2 * pi
  const clay = w.pbr('clay', 'plaster', 0xbb7051, 1, 0.41)
  const sand = w.pbr('sand', 'plaster', 0xd1a07d, 1, 0.38)
  const soil = w.pbr('soil', 'bark', 0x53392c, 1, 0.9)
  const green = surface(null, { color: 0x527634, roughness: 0.8 })
  const leafMap = painting(512, 512, (c) => {
    c.translate(256, 256)
    const shade = c.createRadialGradient(0, 0, 4, 0, 0, 255)
    for (const [r, color] of [
      [0, '#a8b964'],
      [0.17, '#719143'],
      [0.49, '#597e32'],
      [0.63, '#3a582b'],
      [0.74, '#48652d'],
      [0.94, '#668b39'],
      [1, '#8fa94a'],
    ])
      shade.addColorStop(r, color)
    c.fillStyle = shade
    c.fillRect(-256, -256, 512, 512)
    for (let i = 0; i < 11; i++) {
      c.rotate(tau / 11)
      c.fillStyle = '#d6e6a16e'
      c.beginPath()
      c.moveTo(-3, 0)
      c.lineTo(0, -256)
      c.lineTo(3, 0)
      c.fill()
      for (let j = 1; j < 16; j++) {
        c.beginPath()
        c.moveTo(0, -j * 15)
        c.quadraticCurveTo(15, -j * 15 - 20, 38, -j * 15 - 34)
        c.strokeStyle = '#d1ea883e'
        c.stroke()
      }
    }
    for (let i = 0; i < 6500; i++) {
      c.fillStyle = rand() < 0.5 ? '#e4f88820' : '#162a0d28'
      c.fillRect(rand() * 560 - 280, rand() * 560 - 280, 1.9, 1.6)
    }
  })
  const leaf = surface(leafMap, {
    side: T.DoubleSide,
    roughness: 0.69,
    bumpMap: leafMap,
    bumpScale: 0.00028,
    emissive: 0x343d1d,
    emissiveMap: leafMap,
  })
  const petalMap = painting(192, 128, (c) => {
    const gradient = c.createLinearGradient(0, 128, 0, 0)
    gradient.addColorStop(0, '#7d3024')
    gradient.addColorStop(0.2, '#c24c59')
    gradient.addColorStop(0.64, '#ffc4ba')
    gradient.addColorStop(1, '#fff9d8')
    c.fillStyle = gradient
    c.fillRect(0, 0, 192, 128)
    for (let i = 0; i < 61; i++) {
      c.strokeStyle = rand() < 0.65 ? '#ffffff35' : '#8d36511f'
      c.beginPath()
      c.moveTo(96, 128)
      c.lineTo(i * 3, 0)
      c.stroke()
    }
  })
  const petals = [0xce2340, 0xf0524c, 0xff92c0, 0xf4a8cb, 0xb32841, 0xf44456].map((color) =>
    surface(petalMap, {
      color,
      roughness: 0.66,
      side: T.DoubleSide,
      emissiveMap: petalMap,
      emissive: new T.Color(color).multiplyScalar(0.081),
    }),
  )
  const petal = new T.PlaneGeometry(1, 1, 5, 8)
  const p = petal.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2,
      v = p.getY(i) + 0.5
    const edge = Math.pow(Math.sin(pi * Math.pow(v, 1.35)), 0.47)
    p.setXYZ(i, (0.61 * edge + 0.055) * u, v - 0.067 * u * u * v, 0.18 * u * u + v * v * 0.27 - 0.17 * v)
  }
  petal.computeVertexNormals()
  function blade(seed) {
    const g = new T.PlaneGeometry(1, 1, 64, 6)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) * 5.67,
        f = p.getY(i) + 0.5
      const lobe = 0.07 * Math.sin(a * 9 + seed) + 0.019 * Math.cos(a * 37)
      const r = f * (0.89 + lobe + 0.095 * Math.cos(a * 1.1))
      const x = r * Math.sin(a),
        z = r * Math.cos(a)
      p.setXYZ(i, x, 0.24 * f + 0.046 * Math.sin(9 * a + seed) * f - 0.43 * f * f * f - 0.12 * z * z, z)
      uv.setXY(i, x * 0.46 + 0.5, z * 0.46 + 0.5)
    }
    g.computeVertexNormals()
    return g
  }
  const blades = [blade(0.1), blade(2.4), blade(1.1)]
  function foliage(x, y, z, r, angle) {
    const o = mesh(blades[Math.floor(rand() * 3)], leaf, x, y, z)
    o.scale.set(r, r, r * (0.82 + rand() * 0.34))
    o.rotation.set(-0.45 + rand() * 0.78, angle, rand() * 0.83 - 0.4, 'YXZ')
  }
  function blossom(center, idx, size) {
    const bunch = group(...center)
    for (let i = 0; i < 10; i++) {
      const a = 2.4 * i + rand() * 0.23,
        r = Math.sqrt(i / 10)
      const head = group(
        r * Math.sin(a) * 0.043,
        0.041 * Math.sqrt(1 - r * r),
        r * Math.cos(a) * 0.043,
        bunch,
      )
      head.rotation.set(-pi / 2 + r * 1.04, a, rand() * 2, 'YXZ')
      rod(green, [0, -0.048, 0], head.position.toArray(), 0.0017, 0.001, bunch, 5)
      const m = petals[2 * idx + (rand() < 0.42 ? 1 : 0)]
      const h = size * (0.72 + rand() * 0.36)
      for (let j = 0; j < 5; j++) {
        const o = mesh(petal, m, 0, 0, 0, head)
        o.rotation.set(0.05 + rand() * 0.49, -0.12 + rand() * 0.19, (j * tau) / 5 + rand() * 0.18, 'ZXY')
        o.scale.setScalar(h)
      }
      ball(0xfcc677, 0, 0, 0.0018, 0.0027, 0.0027, 0.002, head, 6)
    }
  }
  for (let j = 0; j < 3; j++) {
    const x = -1.575 - j * 0.555,
      z = [-0.58, -0.532, -0.677][j],
      s = [0.77, 1, 0.69][j]
    const vase = new T.LatheGeometry(
      [
        [0.001, 0],
        [0.128, 0],
        [0.135, 0.006],
        [0.184, 0.258],
        [0.198, 0.259],
        [0.202, 0.266],
        [0.202, 0.312],
        [0.199, 0.32],
        [0.185, 0.323],
        [0.181, 0.319],
        [0.179, 0.301],
        [0.17, 0.265],
        [0.16, 0.25],
        [0.005, 0.25],
      ].map((p) => new T.Vector2(...p)),
      56,
    )
    mesh(vase, j === 2 ? sand : clay, x, -0.079, z).scale.setScalar(s)
    const ground = -0.079 + s * 0.281
    cyl(soil, x, ground - 0.013, z, 0.176 * s, 0.028, 0.168 * s)
    block(x, z, 0.355, 0.355, 0, ground + 0.114)
    for (let k = 0; k < 45; k++) {
      const a = rand() * tau,
        r = Math.sqrt(rand()) * 0.17 * s
      ball(
        k % 4 ? 0x493222 : 0xa08662,
        x + r * Math.cos(a),
        ground,
        z + r * Math.sin(a),
        0.008,
        0.004,
        0.006,
        undefined,
        6,
      )
    }
    for (let k = 0; k < 45; k++) {
      const a = k * 2.4 + j * 0.4,
        r = (0.057 + rand() * 0.201) * s
      const y = ground + s * (0.08 + rand() * 0.165 + 0.114 * (1 - r / s / 0.25))
      const point = [x + r * Math.sin(a), y, z + r * Math.cos(a)]
      rod(green, [x, ground, z], point, 0.0041, 0.002, undefined, 6)
      foliage(...point, (0.049 + rand() * 0.05) * s, a)
    }
    for (let k = 0; k < 8; k++) {
      const a = k * 2.399 + j,
        r = Math.sqrt(k / 8) * 0.247 * s
      const top = [x + r * Math.sin(a), ground + s * (0.44 + rand() * 0.138 - r * 0.82), z + r * Math.cos(a)]
      tube(
        green,
        [[x, ground, z], [x + 0.61 * r * Math.sin(a), top[1] - 0.195, z + 0.46 * r * Math.cos(a)], top],
        0.0031,
      )
      blossom(top, j, 0.0192 * s)
    }
  }
  // Trailing vine next to the sill.
  for (let k = 0; k < 5; k++) {
    const path = []
    for (let i = 0; i < 21; i++) {
      const x = -3.81 + 0.135 * k + Math.sin(i * 0.75 + k) * 0.095,
        y = 0.021 + i * (0.081 - 0.009 * k),
        z = -0.225 - 0.074 * Math.cos(i * 0.63 + k)
      path.push([x, y, z])
      foliage(x, y, z, 0.05 + rand() * 0.037, i * 2.399)
    }
    tube(green, path, 0.004)
  }
}
