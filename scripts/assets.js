import { armDocument } from './arm.js'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptEncoder } from 'meshoptimizer'
import { exportMesh } from 'sculta-3d'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

await MeshoptEncoder.ready
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const code = await readFile('models/home.sculta', 'utf8')
const raw = await exportMesh(code, 'glb', { scene: true, strict: true })
const doc = await io.readBinary(raw)
doc.createExtension(EXTMeshoptCompression).setRequired(true)
const bytes = await io.writeBinary(doc)
const { scene } = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.slice().buffer, '')
const parts = {}
scene.traverse((mesh) => {
  if (!mesh.isMesh) return
  const geo = mesh.geometry
  const { position, normal } = geo.attributes
  if (
    !position.count ||
    !position.array.every(Number.isFinite) ||
    !normal?.array.every(Number.isFinite) ||
    !mesh.material.name
  )
    throw Error(mesh.name)
  geo.computeBoundingBox()
  const { min, max } = geo.boundingBox
  const size = max
    .clone()
    .sub(min)
    .toArray()
    .map((n) => +n.toFixed(5))
  if (Math.min(...size) <= 0 || Math.max(...size) > 4) throw Error('Scale: ' + mesh.name)
  parts[mesh.name] = { size, triangles: (geo.index?.count ?? position.count) / 3 }
})
if (Object.keys(parts).length !== code.match(/^\w+ = /gm).length) throw Error('Incomplete kit')
await mkdir('public/models', { recursive: true })
async function writeChanged(path, data) {
  const old = await readFile(path).catch((error) => {
    if (error.code !== 'ENOENT') throw error
  })
  if (!old?.equals(Buffer.from(data))) await writeFile(path, data)
}
await writeChanged('public/models/home.glb', bytes)
await writeChanged('models/parts.json', JSON.stringify(parts, null, 2) + '\n')
console.log('Sculta 0.5.1 •', Object.keys(parts).length, 'parts •', raw.length, '→', bytes.length, 'bytes')

const arm = await armDocument()
arm.createExtension(EXTMeshoptCompression).setRequired(true)
const skin = await io.writeBinary(arm)
const parsed = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(skin.slice().buffer, '')
const mesh = parsed.scene.getObjectByName('hand')
if (
  !mesh?.isSkinnedMesh ||
  mesh.skeleton.bones.length !== 18 ||
  !mesh.geometry.attributes.normal.array.every(Number.isFinite)
)
  throw Error('Armature export failed')
await writeChanged('public/models/arm.glb', skin)
console.log('Arm •', mesh.geometry.index.count / 3, 'triangles •', skin.length, 'bytes')
