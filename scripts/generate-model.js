import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { exportMesh } from 'sculta-3d'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const source = await readFile('models/forma.sculta', 'utf8')
const bytes = await exportMesh(source, 'glb', { scene: true, strict: true })
const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
const { scene, asset } = await new GLTFLoader().parseAsync(data, '')

let meshes = 0
let triangles = 0
scene.traverse((node) => {
  if (!node.isMesh) return
  const { geometry } = node
  const positions = geometry.getAttribute('position')
  if (!positions.count || !positions.array.every(Number.isFinite)) {
    throw new Error(`Invalid mesh: ${node.name}`)
  }
  triangles += (geometry.index?.count ?? positions.count) / 3
  meshes++
})
if (!triangles || !scene.getObjectByName('barrel')) {
  throw new Error('The Sculta assembly is incomplete.')
}

await mkdir('tests', { recursive: true })
await writeFile('tests/forma.glb', bytes)
console.log(
  `${asset.generator} → forma.glb • ${meshes} meshes • ${triangles} triangles • ${bytes.length} bytes`,
)
