import * as T from 'three/webgpu'
import { time, positionLocal, sin, vec3, uv, texture, cameraPosition, distance, smoothstep } from 'three/tsl'
import { V, pi, rnd, pick, painting } from './kit.js'

// Vertex motion is evaluated after instance placement. Local root weights
// keep stems attached while gusts travel through the entire stand.
function wind(material, amplitude, grass = false) {
  const p = positionLocal
  const phase = p.x.mul(1.54).add(p.z.mul(0.79))
  const breeze = sin(time.mul(1.72).add(phase)).mul(0.46)
  const flutter = sin(time.mul(4.61).add(phase.mul(4)).add(p.y.mul(3.6))).mul(0.19)
  const gust = sin(time.mul(0.67).add(p.z.mul(0.54)))
    .mul(0.38)
    .add(0.72)
  const bend = breeze.add(flutter).mul(gust).mul(amplitude).mul(uv().y)
  material.positionNode = p.add(vec3(bend, bend.mul(0.15), bend.mul(0.51)))
  if (grass) {
    const fade = smoothstep(4, 14, distance(p, cameraPosition))
    material.positionNode = material.positionNode.sub(vec3(0, fade.mul(0.084), 0))
  }
}
function instances(w, geo, mat, points, cast = true) {
  const obj = new T.InstancedMesh(geo, mat, points.length)
  const pose = new T.Object3D()
  points.forEach(([x, y, z, a, b, c, s, t, u, color], i) => {
    pose.position.set(x, y, z)
    pose.rotation.set(a, b, c)
    pose.scale.set(s, t, u)
    pose.updateMatrix()
    obj.setMatrixAt(i, pose.matrix)
    obj.setColorAt(i, color)
  })
  obj.castShadow = cast
  obj.receiveShadow = true
  obj.computeBoundingSphere()
  w.scene.add(obj)
  return obj
}
function foliageMap() {
  const map = painting(768, 768, (c) => {
    c.scale(3, 3)
    c.translate(128, 246)
    const lobe = [
      [0, -244],
      [17, -196],
      [29, -203],
      [28, -176],
      [47, -181],
      [38, -129],
      [78, -177],
      [79, -145],
      [113, -160],
      [101, -129],
      [121, -126],
      [75, -76],
      [105, -81],
      [100, -62],
      [124, -58],
      [81, -28],
      [38, -34],
      [3, -17],
    ]
    c.strokeStyle = '#b0a958'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(0, 10)
    c.quadraticCurveTo(1.6, -7, 0, -24)
    c.stroke()
    c.beginPath()
    // Uneven teeth follow the outline of each broad lobe. Use a separate
    // sequence so editing the blade never changes the positions of the trees.
    const outline = [
      ...lobe,
      ...lobe
        .slice()
        .reverse()
        .map(([x, y]) => [-x, y]),
    ]
    c.moveTo(...outline[0])
    for (let i = 1; i < outline.length; i++) {
      const [x, y] = outline[i - 1],
        [u, v] = outline[i],
        dx = u - x,
        dy = v - y
      const n = Math.ceil(Math.hypot(dx, dy) / 6)
      for (let j = 1; j <= n; j++) {
        const t = (j - 0.38) / n,
          depth = (0.28 + 0.17 * Math.sin(7.1 * i + 74 * j)) / n
        c.lineTo(x + t * dx + dy * depth, y + t * dy - dx * depth)
        c.lineTo(x + (j * dx) / n, y + (j * dy) / n)
      }
    }
    c.closePath()
    const green = c.createLinearGradient(-94, 0, 78, -143)
    green.addColorStop(0, '#7d9c43')
    green.addColorStop(1, '#c6d576')
    c.fillStyle = green
    c.fill()
    c.clip()
    c.strokeStyle = '#e2ed96'
    c.lineWidth = 2.45
    c.beginPath()
    c.moveTo(0, 5)
    c.lineTo(0, -224)
    c.stroke()
    c.strokeStyle = '#e2ed96a1'
    for (let s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const y = -24 - i * 28
        c.lineWidth = 1.35
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(113 * s, y - 24 - i * 36)
        c.stroke()
        c.lineWidth = 0.53
        for (let j = 1; j < 8; j++) {
          const x = 13 * j * s,
            h = y - (j * (24 + i * 36)) / 8.7
          c.beginPath()
          c.moveTo(x, h)
          c.lineTo(x + s * (12 + i), h - 22)
          c.stroke()
        }
      }
    for (let i = 0; i < 780; i++) {
      const x = 113 * Math.sin(54.021 * i),
        y = -129 + 108 * Math.sin(23.761 * i)
      const r = 3.9 + 2 * Math.sin(i)
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, i % 7 === 0 ? '#96943c99' : '#22471432')
      g.addColorStop(1, '#6b6e1500')
      c.fillStyle = g
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let j = 0; j < 2000; j++) {
      c.fillStyle = rnd() > 0.5 ? '#f6f38133' : '#17230c24'
      c.fillRect(rnd() * 256 - 128, -rnd() * 242, 2, 2)
    }
  })
  map.anisotropy = 8
  return map
}

function lawn(w) {
  const { scene } = w
  const grass = new T.MeshStandardNodeMaterial({
    side: T.DoubleSide,
    emissive: 0x303811,
    vertexColors: true,
    roughness: 0.94,
  })
  wind(grass, 0.053, true)
  const geo = new T.BufferGeometry(),
    positions = [],
    indices = [],
    colors = [],
    tex = []
  for (let j = 0; j < 7; j++) {
    const a = rnd() * 2 * pi,
      x = (rnd() - 0.5) * 0.086,
      z = (rnd() - 0.5) * 0.086,
      h = 0.025 + rnd() * 0.067
    const wiggle = (rnd() - 0.5) * 0.078
    for (const [v, offset] of [
      [0, -1],
      [0, 1],
      [0.53, -0.72],
      [0.53, 0.72],
      [1, 0],
    ]) {
      const t = 0.0036 * offset
      positions.push(
        x + t * Math.cos(a) + v * v * wiggle * Math.sin(a),
        h * v,
        z + t * Math.sin(a) - v * v * wiggle * Math.cos(a),
      )
      tex.push(0.5 + offset * 0.5, v)
      colors.push(0.27 + 0.73 * v, 0.32 + 0.67 * v, 0.21 + 0.57 * v)
    }
    const k = j * 5
    indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3, k + 2, k + 4, k + 3)
  }
  for (const [name, arr, size] of [
    ['position', positions, 3],
    ['color', colors, 3],
    ['uv', tex, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, size))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const n = geo.attributes.normal
  for (let j = 0; j < n.count; j++) n.setXYZ(j, n.getX(j) * 0.43, 0.86, n.getZ(j) * 0.43)
  const clusters = []
  for (let i = -5; i < 5; i++)
    for (let j = -9; j < 0; j++) {
      const list = []
      for (let k = 0; k < 2400; k++) {
        const x = (i + rnd()) * 2,
          z = (j + rnd()) * 2
        if (x > -3.38 && x < 3.42 && z > -4.04) continue
        const patch = Math.sin(x * 3 + Math.cos(z * 3.4)) * Math.cos(z * 2.6) + Math.sin(z * 5 + x) * 0.39
        const dry = patch > 0.83 || rnd() > 0.966
        const color = new T.Color(dry ? 0x868349 : pick([0x3c702c, 0x6c8b46, 0x356725, 0x6c9146, 0x42752c]))
        const s = (0.71 + rnd() * 0.63) * (dry ? 0.73 : 1)
        list.push([x, -0.117, z, 0, rnd() * pi * 2, 0, s, s, s, color.multiplyScalar(1 + rnd() * 0.46)])
      }
      if (list.length > 0) {
        const obj = instances(w, geo, grass, list, false)
        clusters.push({ obj, x: i * 2 + 1, z: j * 2 + 1, max: list.length })
      }
    }
  w.grass = clusters
  w.updates.push((t, dt, camera) => {
    if (!camera) return
    for (const { obj, x, z, max } of clusters) {
      const d = Math.hypot(x - camera.position.x, z - camera.position.z)
      obj.visible = d < 14.1 && camera.position.z < 5.2
      obj.count = Math.floor(max * (w.density || 1) * T.MathUtils.smoothstep(14.1 - d, 0, 10.2))
    }
  })
}
export function vegetation(w) {
  const { block, rod, mesh, mat } = w
  lawn(w)
  const leaf = new T.MeshStandardNodeMaterial({
    map: foliageMap(),
    side: T.DoubleSide,
    alphaTest: 0.44,
    roughness: 0.87,
  })
  leaf.emissiveNode = texture(leaf.map).rgb.mul(vec3(0.078, 0.119, 0.028))
  wind(leaf, 0.058)
  const card = new T.PlaneGeometry(1, 1, 2, 2).translate(0, 0.5, 0)
  const pos = card.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.11 * Math.cos(pos.getX(i) * 5) + 0.23 * pos.getY(i) ** 2)
  card.computeVertexNormals()
  const leafColors = [0x85ac48, 0x5b892d, 0x99ba58, 0xb5cd66, 0x739541, 0x548833]
  function branch(path, r1, r2, rough = false) {
    const curve = new T.CatmullRomCurve3(path)
    const length = curve.getLength()
    const phase = path[0].x * 1.35 + path.at(-1).z * 3.8
    // Preserve the joints, introduce a slight bend between the controls.
    if (length > 0.54 && path.length === 3) {
      const controls = []
      const tangent = path[2].clone().sub(path[0]).normalize()
      const side = V(tangent.z, 0, -tangent.x).normalize()
      for (let j = 0; j <= 6; j++) {
        const d = Math.sin((j * pi) / 3) * (0.045 + 0.011 * Math.cos(j + phase)) * length
        controls.push(
          curve
            .getPoint(j / 6)
            .addScaledVector(side, d * Math.sin(phase + 1.91 * j))
            .addScaledVector(V(0, 1, 0), d * 0.46 * Math.cos(phase + 2.5 * j)),
        )
      }
      curve.points = controls
      curve.updateArcLengths()
    }
    const n = rough ? 22 : 7,
      segments = rough ? 28 : 9
    const g = new T.TubeGeometry(curve, segments, 1, n)
    const { position: p, uv } = g.attributes
    for (let i = 0; i <= segments; i++) {
      const f = i / segments,
        center = curve.getPointAt(f),
        radius = T.MathUtils.lerp(r1, r2, f)
      for (let j = 0; j <= n; j++) {
        const ix = i * (n + 1) + j,
          a = (j / n) * pi * 2
        const flutes = 1 + 0.047 * Math.cos(7 * a + 4 * f) + 0.07 * Math.sin(5 * a + 1.4 * f)
        const v = V()
          .fromBufferAttribute(p, ix)
          .sub(center)
          .multiplyScalar(radius * flutes)
          .add(center)
        p.setXYZ(ix, ...v.toArray())
        uv.setXY(ix, j / n, ((i / segments) * curve.getLength()) / 1.48)
      }
    }
    g.computeVertexNormals()
    mesh(g, 'bark')
    return curve
  }
  function spray(list, p, r, count, scale, palette = leafColors) {
    for (let j = 0; j < count; j++) {
      const a = rnd() * 2 * pi,
        d = Math.sqrt(rnd()) * r
      const x = p.x + d * Math.cos(a),
        y = p.y + (rnd() - 0.5) * r * 1.15,
        z = p.z + d * Math.sin(a)
      const s = scale * (0.68 + rnd() * 0.77)
      list.push([
        x,
        y,
        z,
        rnd() * pi * 1.6,
        a,
        (rnd() - 0.5) * 3,
        s,
        s * 1.09,
        s,
        new T.Color(pick(palette)).multiplyScalar(0.74 + rnd() * 0.51),
      ])
    }
  }
  function tree(x, z, h, hero = false) {
    const base = V(x, -0.148, z)
    const list = []
    block(x, z, h * 0.066, h * 0.066)
    const at = (a, y, b) => base.clone().add(V(a, y, b).multiplyScalar(h))
    branch(
      [base, at(0.007, 0.091, 0), at(-0.007, 0.159, 0.014), at(0.008, 0.262, 0.01), at(0.018, 0.365, 0)],
      0.033 * h,
      0.016 * h,
      true,
    )
    for (let j = 0; j < 8; j++) {
      const a = (j * pi) / 4
      branch(
        [
          at(0, 0.071, 0),
          at(0.032 * Math.cos(a), 0.02, 0.032 * Math.sin(a)),
          at(0.135 * Math.cos(a), 0, 0.135 * Math.sin(a)),
        ],
        0.017 * h,
        0.003 * h,
      )
    }
    for (let j = 0; j < (hero ? 15 : 8); j++) {
      const a = j * 2.4 + 0.6,
        y = 0.235 + j * 0.0165,
        spread = 0.13 + rnd() * 0.216
      const root = at(0.012, y, 0.006),
        mid = at(0.087 * Math.cos(a), y + 0.169, 0.085 * Math.sin(a)),
        tip = at(spread * Math.cos(a), y + 0.365 + rnd() * 0.12, spread * Math.sin(a))
      if (y > 0.34) root.copy(at(0.019, 0.344, 0))
      const bough = branch([root, mid, tip], 0.013 * h, 0.0034 * h, hero)
      for (let k = 0; k < (hero ? 7 : 4); k++) {
        const t = a + k * 2.14
        const end = tip
          .clone()
          .add(V(Math.cos(t) * 0.142, rnd() * 0.205 - 0.048, Math.sin(t) * 0.13).multiplyScalar(h))
        const joint = bough.getPoint(0.635 + 0.052 * k)
        branch([joint, tip.clone().lerp(end, 0.32), end], h * 0.006, 0.011)
        if (hero) {
          for (let l = 0; l < 4; l++) {
            const p = end.clone().add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.52))
            rod('bark', end.toArray(), p.toArray(), 0.018, 0.004)
            spray(list, p, 0.545, 44, 0.167)
          }
        } else spray(list, end, 0.13 * h, 64, 0.022 * h)
      }
    }
    instances(w, card, leaf, list, hero || (z > -13 && z < 1))
  }
  tree(-3.28, -12.53, 9.78, true)
  for (const p of [
    [-9.2, -3.22, 4.82],
    [7.91, -14.05, 6.87],
    [8.9, -3.4, 6.42],
    [-8, -17, 7.3],
    [-5, -23, 10.76],
    [11, -22, 9.49],
    [-13, -11, 11.28],
    [15, -9, 10.68],
    [-8.7, 14, 8.7],
    [4.6, 17.1, 11.2],
    [9.2, 11.4, 8.2],
    [-11.5, 5.1, 6.8],
  ])
    tree(...p)
  // A low hanging branch makes the transition from the crown to the fence.
  const twig = [
    V(-3.21, 2.657, -12.49),
    V(-2.91, 2.432, -12.02),
    V(-2.28, 2.27, -11.64),
    V(-1.773, 1.947, -11.48),
  ]
  const fork = branch(twig, 0.041, 0.007, true)
  const low = []
  for (let i = 0; i < 7; i++) {
    const p = fork.getPoint((2 + i / 6) / 3)
    const q = p.clone().add(V(i % 2 ? 0.234 : -0.168, -0.088, rnd() * 0.275))
    rod('bark', p.toArray(), q.toArray(), 0.009, 0.004)
    for (let j = 0; j < 3; j++)
      low.push([
        ...q.toArray(),
        0.25 + rnd(),
        rnd() - 0.5,
        1.73 + rnd() * 2,
        0.112 + 0.031 * Math.sin(i * 31 + j * 2),
        0.14 + 0.034 * Math.sin(i * 31 + j * 2),
        0.144,
        new T.Color([0xc2ec92, 0xe0eb95, 0xa6dc69, 0xc9ce7d][(i + j) % 4]),
      ])
  }
  const closeLeaf = new T.PlaneGeometry(1, 1, 18, 14).translate(0, 0.5, 0)
  const v = closeLeaf.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i)
    v.setZ(i, 0.12 * Math.abs(x) + 0.024 * Math.sin(y * 21 + x * 8) * Math.abs(x) + 0.14 * y * y)
  }
  closeLeaf.computeVertexNormals()
  instances(w, closeLeaf, leaf, low)
  for (const s of [-1, 1]) {
    const shrubs = []
    for (let j = 0; j < 36; j++) {
      const z = -0.76 - j * 0.532,
        h = 0.43 + rnd() * 0.824
      const p = V(s * (9.27 + rnd()), h * 0.56, z)
      rod('bark', [p.x, -0.112, z], p.toArray(), 0.025)
      spray(shrubs, p, h * 0.743, 158, 0.163, j % 6 < 2 ? [0xb74739, 0x9c2638, 0x7d2432] : leafColors)
      if (j % 3 === 0) spray(shrubs, V(-9 + j * 0.536, 0.714, -19), 1.31, 260, 0.147)
    }
    instances(w, card, leaf, shrubs)
  }
  // Broken silhouettes of taller shrubs beyond the pickets.
  const hedges = []
  for (let i = 0; i < 67; i++) {
    const x = i < 32 ? -12 + i * 0.76 : i % 2 ? -11.74 : 11.84
    const z = i < 32 ? -20.72 : -19.8 + (i - 32) * 0.569
    const h = 1.3 + 2.07 * rnd() + 0.51 * Math.cos(i)
    rod('bark', [x, 0, z], [x, h, z], 0.064, 0.016)
    spray(
      hedges,
      V(x, h - 0.44, z),
      0.735 + rnd() * 0.52,
      231,
      0.172,
      i % 13 < 3 ? [0xab302a, 0xb23a45, 0x8b3136] : leafColors,
    )
  }
  // Lower crowns beyond the house and garden break up the skyline.
  for (let j = 0; j < 29; j++) {
    const p = V(-14 + j, 2.2 + Math.sin(j * 0.743) * 0.72, 12 + Math.cos(j * 1.29))
    spray(hedges, p, 1.27, 145, 0.244)
  }
  instances(w, card, leaf, hedges, false)
  const debris = []
  for (let i = 0; i < 980; i++) {
    const x = rnd() * 14 - 7,
      z = -rnd() * 15
    const patio = Math.abs(x) < 3.39 && z > -4
    if (patio && rnd() > 0.43) continue
    const s = 0.027 + rnd() * 0.069
    debris.push([
      x,
      patio ? -0.076 : -0.081,
      z,
      pi / 2,
      rnd() * 6,
      0,
      s,
      s,
      s,
      new T.Color(pick([0xda983c, 0x935322, 0x80904d])),
    ])
  }
  instances(w, card, leaf, debris, false)
}
