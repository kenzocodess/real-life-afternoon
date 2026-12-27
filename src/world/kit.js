import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const V = (x, y, z) => new T.Vector3(x, y, z)
export const pi = Math.PI
let seed = 421
export function rnd() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
export const pick = (a) => a[Math.floor(rnd() * a.length)]
export function painting(width, height, draw) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  draw(c.getContext('2d'), width, height)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function surface(map, options = {}) {
  return new T.MeshStandardMaterial({ map, roughness: 0.84, ...options })
}

export function createWorld(scene, assets) {
  // The scans are blue linen and aged plaster. Tint the albedo while
  // preserving the scanned normal, occlusion and microsurface maps.
  for (const [id, white] of [
    ['linen', 0.46],
    ['plaster', 0.82],
  ]) {
    const original = assets[id]
    const map = painting(1024, 1024, (c, x, y) => {
      c.filter = 'grayscale(100%)'
      c.drawImage(original.image, 0, 0, x, y)
      c.filter = 'none'
      c.fillStyle = 'rgba(255,251,242,' + white + ')'
      c.fillRect(0, 0, x, y)
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    assets[id] = map
  }
  const mat = {}
  const geo = {}
  const obstacles = [],
    targets = [],
    updates = []
  const world = {
    scene,
    assets,
    mat,
    obstacles,
    targets,
    updates,
    chairs: [],
    wind: [],
    dynamic: [],
    outdoor: [],
    inside: [],
  }
  function pbr(name, source, color, roughness = 1, strength = 0.5, scale = 1) {
    const arm = assets[source + 'Arm']
    mat[name] = new T.MeshStandardMaterial({
      color,
      roughness,
      map: assets[source],
      roughnessMap: arm,
      aoMap: arm,
      normalMap: assets[source + 'Normal'],
      normalScale: new T.Vector2(strength, strength),
    })
    mat[name].aoMapIntensity = source === 'plaster' ? 0.18 : 0.74
    mat[name].userData.tile = scale
    return mat[name]
  }
  pbr('floor', 'floor', 0xf5e8d7, 0.738, 0.3, 3.1)
  pbr('oak', 'oak', 0xe5ba8b, 0.78, 0.36, 1.1)
  pbr('walnut', 'walnut', 0xffe6dc, 1.83, 0.24, 1.45)
  pbr('wood', 'oak', 0xad7653, 0.94, 0.44, 1.2)
  pbr('wall', 'plaster', 0xf8f0e4, 1, 0.1, 2.2)
  pbr('paint', 'plaster', 0xfffdf4, 0.97, 0.08, 1.6)
  pbr('stone', 'stone', 0xf6f5f2, 1, 0.38, 2.7)
  pbr('turf', 'turf', 0x81b578, 1.53, 0.37, 3.8)
  pbr('boards', 'boards', 0xffebd6, 1, 0.68, 1.7)
  pbr('blue', 'blue', 0xd8eaff, 1, 0.5, 1.7)
  pbr('roof', 'roof', 0x78685c, 1, 0.45, 3.65)
  pbr('bark', 'bark', 0xfff9dc, 1, 1.2, 1.8)
  mat.bark.emissiveMap = assets.bark
  mat.bark.emissive.set(0x776b5d)
  for (const [key, color] of Object.entries({
    sofa: 0xf4e2ca,
    olive: 0xa6a15e,
    orange: 0xd35b2a,
    grey: 0x737578,
    curtain: 0xfffae8,
    mat: 0x916041,
    coat: 0xb5babe,
    shirt: 0xa6a398,
  }))
    pbr(key, 'linen', color, 1, 0.46, 0.43)
  pbr('denim', 'denim', 0xffffff, 0.94, 0.36, 0.49)
  mat.denim.emissive.set(0x263541)
  mat.denim.emissiveMap = assets.denim
  mat.curtain.emissive.set(0xffe2ad)
  mat.curtain.emissiveMap = assets.linen
  mat.curtain.emissiveIntensity = 0.34
  mat.metal = new T.MeshStandardMaterial({ color: 0xd1cabe, roughness: 0.25, metalness: 0.85 })
  mat.brass = new T.MeshStandardMaterial({ color: 0xb0935f, roughness: 0.3, metalness: 0.74 })
  mat.glass = new T.MeshPhysicalMaterial({
    color: 0xc0d8da,
    metalness: 0.089,
    roughness: 0.21,
    transparent: true,
    opacity: 0.098,
    depthWrite: false,
    clearcoat: 0.19,
    clearcoatRoughness: 0.3,
  })
  mat.black = surface(null, { color: 0x242424, roughness: 0.46 })
  mat.white = surface(null, { color: 0xedece5, roughness: 0.29 })
  mat.ceramic = surface(null, { color: 0xddd5c1, roughness: 0.19 })
  mat.screen = surface(null, { color: 0x090c0d, roughness: 0.16, metalness: 0.48 })
  function material(m) {
    if (m?.isMaterial) return m
    if (!mat[m]) mat[m] = surface(null, { color: m })
    return mat[m]
  }
  assets.kit.traverse((n) => {
    if (n.isMesh) {
      const g = n.geometry.clone().applyMatrix4(n.matrix).center()
      g.computeBoundingBox()
      geo[n.name] = g
    }
  })
  function group(x = 0, y = 0, z = 0, parent = scene, live = false) {
    const g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    g.userData.live = live
    return g
  }
  function mesh(geometry, m, x = 0, y = 0, z = 0, parent = scene) {
    const mat = material(m)
    const o = new T.Mesh(geometry, mat)
    parent.add(o)
    o.position.set(x, y, z)
    o.castShadow = !mat.transparent
    o.receiveShadow = true
    return o
  }
  // Box projection in metres. The longest timber axis follows the grain.
  function project(g, m) {
    const { position: p, normal: n } = g.attributes
    const uv = new Float32Array(2 * p.count),
      tile = material(m).userData.tile || 1
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(n.getX(i)),
        y = Math.abs(n.getY(i)),
        z = Math.abs(n.getZ(i))
      uv[2 * i] = (x > y && x > z ? p.getZ(i) : p.getX(i)) / tile
      uv[2 * i + 1] = (y > x && y > z ? p.getZ(i) : p.getY(i)) / tile
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    return g
  }
  function part(id, m, x, y, z, w, h, d, parent) {
    const g = geo[id].clone(),
      s = g.boundingBox.getSize(V())
    g.scale((w || s.x) / s.x, (h || s.y) / s.y, (d || s.z) / s.z)
    const o = mesh(project(g, m), m, x, y, z, parent)
    o.name = id
    return o
  }
  function box(m, x, y, z, w, h, d, r = 0, parent) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)
    return mesh(project(g, m), m, x, y, z, parent)
  }
  function ball(m, x, y, z, a, b = a, c = a, parent, segments = 16) {
    const o = mesh(new T.SphereGeometry(1, segments, Math.max(6, segments / 2)), m, x, y, z, parent)
    o.scale.set(a, b, c)
    return o
  }
  function cyl(m, x, y, z, r, h, bottom = r, parent, segs = 28) {
    return mesh(new T.CylinderGeometry(r, bottom, h, segs), m, x, y, z, parent)
  }
  function tube(m, points, r, parent, closed = false, segments = 7) {
    const curve = new T.CatmullRomCurve3(
      points.map((a) => V(...a)),
      closed,
    )
    return mesh(
      new T.TubeGeometry(curve, Math.max(8, points.length * 3), r, segments, closed),
      m,
      0,
      0,
      0,
      parent,
    )
  }
  function rod(m, a, b, r1, r2 = r1, parent, n = 10) {
    const A = V(...a),
      B = V(...b),
      p = A.clone().lerp(B, 0.5)
    const o = cyl(m, p.x, p.y, p.z, r2, A.distanceTo(B), r1, parent, n)
    o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize())
    return o
  }
  function prop(name, x, y, z, height, rot = 0, parent, variant) {
    const obj = assets[name].clone()
    if (variant !== undefined) {
      const choice = obj.children[variant]
      if (!choice) throw Error('No such prop variant: ' + name + '/' + variant)
      for (const child of [...obj.children]) if (child !== choice) child.removeFromParent()
    }
    if (name === 'bananas')
      for (const child of [...obj.children]) if (child.name !== 'bananas_bunch') child.removeFromParent()
    const bounds = new T.Box3().setFromObject(obj),
      center = bounds.getCenter(V())
    const s = height / bounds.getSize(V()).y
    const g = group(x, y, z, parent)
    g.add(obj)
    obj.position.sub(V(center.x, bounds.min.y, center.z))
    g.rotation.y = rot
    g.scale.setScalar(s)
    g.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = true
        n.receiveShadow = true
      }
    })
    return g
  }
  function block(x, z, w, d, low = 0, high = 2.7, yaw = 0, active = () => true) {
    const b = { x, z, w, d, low, high, yaw, active }
    obstacles.push(b)
    return b
  }
  function target(label, x, y, z, action, range = 1.65, r = 0.36) {
    const t = { label, pos: V(x, y, z), action, range, r }
    targets.push(t)
    return t
  }
  // Bake static meshes in spatial batches. Keep the actors, hinges, glass
  // and wind-driven parts independent of merged geometry.
  function batch() {
    scene.updateMatrixWorld(true)
    const bins = new Map()
    function collect(o) {
      if (o.userData.live) return
      if (
        o.isMesh &&
        !o.isInstancedMesh &&
        !o.material.transparent &&
        o.geometry.attributes.uv &&
        !o.geometry.attributes.color
      ) {
        const p = o.getWorldPosition(V())
        const key = [o.material.uuid, Math.floor(p.x / 5), Math.floor(p.z / 5), o.castShadow].join('/')
        if (!bins.has(key)) bins.set(key, [])
        bins.get(key).push(o)
      }
      o.children.forEach(collect)
    }
    collect(scene)
    for (const set of bins.values()) {
      if (set.length < 2) continue
      const pieces = set.map((o) => {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        for (const a in g.attributes) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a)
        return g.applyMatrix4(o.matrixWorld)
      })
      const combined = mergeGeometries(pieces)
      if (combined) {
        const o = mesh(combined, set[0].material)
        o.castShadow = set[0].castShadow
        for (const n of set) n.removeFromParent()
      }
      pieces.forEach((g) => g.dispose())
    }
  }
  return Object.assign(world, {
    pbr,
    part,
    box,
    mesh,
    group,
    ball,
    cyl,
    tube,
    rod,
    prop,
    block,
    target,
    batch,
    project,
  })
}
