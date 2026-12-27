// The compact CC0 source contains only quads belonging to one arm. Keep the
// subdivision stencil continuous across UV seams, including the nail beds.
import { Document } from '@gltf-transform/core'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'

export async function armDocument() {
  const { positions, bind, uv, faces, influences } = JSON.parse(
    await readFile('models/right-arm.json', 'utf8'),
  )
  const doc = new Document()
  const buffer = doc.createBuffer()
  const attr = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
  const base = positions.map((p, i) => {
    const a = Array(18).fill(0)
    for (const [bone, weight] of influences[i]) a[bone] = weight
    return [...p, ...a]
  })
  const mean = (...points) =>
    points[0].map((_, i) => points.reduce((sum, p) => sum + p[i], 0) / points.length)
  const pair = (i, j) => Math.min(i, j) + '/' + Math.max(i, j)
  const centers = faces.map((face) => mean(...face.map(([v]) => base[v])))
  const adjacency = base.map(() => ({ corners: [], edges: new Set() }))
  const edges = new Map()
  faces.forEach((face, f) => {
    face.forEach(([i], k) => {
      const j = face[(k + 1) % 4][0]
      const id = pair(i, j)
      if (!edges.has(id)) edges.set(id, { ids: [i, j], centers: [], mid: mean(base[i], base[j]) })
      const edge = edges.get(id)
      edge.centers.push(centers[f])
      adjacency[i].corners.push(centers[f])
      adjacency[i].edges.add(edge)
      adjacency[j].edges.add(edge)
    })
  })
  const p = base.map((v, i) => {
    const { edges, corners } = adjacency[i]
    const n = corners.length
    if (n !== edges.size || n < 3) return v
    const F = mean(...corners),
      R = mean(...Array.from(edges, (e) => e.mid))
    return v.map((x, j) => (F[j] + 2 * R[j] + (n - 3) * x) / n)
  })
  for (const e of edges.values()) {
    e.index = p.length
    p.push(e.centers.length === 2 ? mean(...e.centers, ...e.ids.map((i) => base[i])) : e.mid)
  }
  const normals = p.map(() => new Vector3())
  const list = [],
    triangles = [],
    vertexMap = new Map()
  function emit(i, t) {
    const key = [i, ...t.map((x) => x.toFixed(7))].join('/')
    if (!vertexMap.has(key)) {
      vertexMap.set(key, list.length)
      list.push([i, t])
    }
    return vertexMap.get(key)
  }
  function tri(...a) {
    const [i, j, k] = a.map((v) => list[v][0])
    const A = new Vector3().fromArray(p[i])
    const n = new Vector3().fromArray(p[j]).sub(A).cross(new Vector3().fromArray(p[k]).sub(A))
    for (const id of [i, j, k]) normals[id].add(n)
    triangles.push(...a)
  }
  faces.forEach((face, f) => {
    const center = emit(p.length, mean(...face.map(([, t]) => uv[t])))
    p.push(centers[f])
    normals.push(new Vector3())
    const mids = face.map(([i, t], k) => {
      const [j, u] = face[(k + 1) % 4]
      return emit(edges.get(pair(i, j)).index, mean(uv[t], uv[u]))
    })
    face.forEach(([v, t], k) => {
      const corner = emit(v, uv[t])
      tri(corner, mids[k], center)
      tri(corner, center, mids[(k + 3) % 4])
    })
  })
  const vertices = [],
    coords = [],
    ns = [],
    joints = [],
    weights = []
  for (const [i, [u, v]] of list) {
    vertices.push(...p[i].slice(0, 3))
    ns.push(...normals[i].normalize().toArray())
    coords.push((u * 2048) / 1160, 1 - (v * 2048) / 1856)
    const top = p[i]
      .slice(3)
      .map((w, j) => [w, j])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 4)
    const total = top.reduce((s, [w]) => s + w, 0)
    if (!(total > 0)) throw Error('Unbound arm vertex')
    for (const [w, j] of top) {
      joints.push(j)
      weights.push(w / total)
    }
  }
  const prim = doc
    .createPrimitive()
    .setAttribute('POSITION', attr('VEC3', new Float32Array(vertices)))
    .setAttribute('NORMAL', attr('VEC3', new Float32Array(ns)))
    .setAttribute('TEXCOORD_0', attr('VEC2', new Float32Array(coords)))
    .setAttribute('JOINTS_0', attr('VEC4', new Uint16Array(joints)))
    .setAttribute('WEIGHTS_0', attr('VEC4', new Float32Array(weights)))
    .setIndices(attr('SCALAR', new Uint16Array(triangles)))
  const assembly = doc.createNode('Right arm')
  const skin = doc.createSkin().setSkeleton(assembly)
  const inv = []
  for (const [i, point] of bind.entries()) {
    const joint = doc.createNode('articulation_' + i).setTranslation(point)
    assembly.addChild(joint)
    skin.addJoint(joint)
    inv.push(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...point.map((x) => -x), 1)
  }
  skin.setInverseBindMatrices(attr('MAT4', new Float32Array(inv)))
  const arm = doc
    .createNode('hand')
    .setMesh(doc.createMesh().addPrimitive(prim))
    .setSkin(skin)
    .setExtras({ bind })
  const scene = doc.createScene().addChild(assembly).addChild(arm)
  doc.getRoot().setDefaultScene(scene)
  return doc
}
