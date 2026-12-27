import * as T from 'three/webgpu'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

const textures = {
  floor: 'wood_floor',
  oak: 'oak_veneer_01',
  walnut: 'wood_table_001',
  linen: 'rough_linen',
  denim: 'denim_fabric_03',
  plaster: 'white_plaster_02',
  boards: 'weathered_planks',
  stone: 'concrete_floor_02',
  turf: 'leafy_grass',
  bark: 'trident_maple_bark',
  roof: 'roof_tiles_14',
  blue: 'blue_painted_planks',
}
const props = [
  'plastic_monobloc_chair_01',
  'potted_plant_02',
  'rubber_boots',
  'bananas',
  'outdoor_table_chair_set_01',
  'painted_wooden_chair_01',
  'pot_enamel_01',
  'shrub_03',
  'garden_hose_wall_mounted_01',
  'periwinkle_plant',
  'dandelion_01',
  'throw_pillows_01',
  'shrub_02',
  'food_apple_01',
]

export async function loadAssets(renderer, progress) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const ktx = new KTX2Loader().setTranscoderPath('/basis/').setWorkerLimit(3).detectSupport(renderer)
  const jpg = new T.TextureLoader()
  const tasks = {
    ...Object.fromEntries(
      [10497, 10501, 11226, 11231].map((id) => ['print' + id, jpg.loadAsync('/assets/print' + id + '.jpg')]),
    ),
    arm: loader.loadAsync('/models/arm.glb'),
    skin: jpg.loadAsync('/assets/arm.jpg'),
    kit: loader.loadAsync('/models/home.glb'),
    sky: new HDRLoader().loadAsync('/assets/sky.hdr'),
    rug: jpg.loadAsync('/assets/rug.jpg'),
    field: new T.FileLoader().setResponseType('arraybuffer').loadAsync('/assets/audio/summer.mp3'),
    audio: new T.FileLoader().setResponseType('arraybuffer').loadAsync('/assets/audio/garden.mp3'),
  }
  for (const name of props) tasks[name] = loader.loadAsync('/assets/' + name + '/model.gltf')
  for (const [name, dir] of Object.entries(textures)) {
    const path = '/assets/pbr/' + dir + '-'
    tasks[name] = jpg.loadAsync(path + 'color.jpg')
    tasks[name + 'Normal'] = ktx.loadAsync(path + 'normal.ktx2')
    tasks[name + 'Arm'] = ktx.loadAsync(path + 'arm.ktx2')
  }
  let complete = 0
  const assets = {}
  await Promise.all(
    Object.entries(tasks).map(async ([key, task]) => {
      const value = await task
      assets[key] = value.scene || value
      if (key === 'skin') {
        value.flipY = false
        value.anisotropy = 12
        value.colorSpace = T.SRGBColorSpace
      } else if (value.isTexture && key !== 'sky') {
        if (!key.endsWith('Normal') && !key.endsWith('Arm')) value.colorSpace = T.SRGBColorSpace
        value.wrapS = value.wrapT = T.RepeatWrapping
        value.anisotropy = 12
        if (value.isCompressedTexture) {
          value.repeat.y = -1
          value.offset.y = 1
        }
      }
      progress(++complete, Object.keys(tasks).length)
    }),
  )
  ktx.dispose()
  assets.sky.mapping = T.EquirectangularReflectionMapping
  return assets
}
