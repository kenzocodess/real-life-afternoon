import { roomContact } from './occlusion.js'
import * as T from 'three/webgpu'
import {
  pass,
  uniform,
  vec2,
  vec4,
  screenUV,
  screenSize,
  mix,
  float,
  abs,
  getViewPosition,
  smoothstep,
  min,
  max,
  vec3,
} from 'three/tsl'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { V } from '../world/kit.js'

export async function createRenderer(canvas) {
  const renderer = new T.WebGPURenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  })
  await renderer.init()
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.03
  return renderer
}
export function lighting(w, renderer, camera, shadowSize) {
  const { scene, assets } = w
  scene.environment = assets.sky
  scene.environmentIntensity = 0.102
  scene.background = assets.sky
  scene.backgroundIntensity = 1.22
  scene.backgroundRotation.y = 2.646
  scene.environmentRotation.y = 2.646
  scene.fog = new T.FogExp2(0xb9cbd9, 0.012)
  const sun = new T.DirectionalLight(0xffedd4, 13.3)
  w.sun = sun
  const dir = V(-0.658, 0.612, -1)
  sun.target.position.set(0, 0, -3)
  sun.position.copy(sun.target.position).addScaledVector(dir, 25)
  sun.castShadow = true
  const shadow = sun.shadow
  shadow.autoUpdate = false
  shadow.mapSize.setScalar(shadowSize)
  Object.assign(shadow.camera, { left: -15, right: 15, bottom: -10, top: 16, near: 2, far: 65 })
  shadow.camera.updateProjectionMatrix()
  shadow.bias = -0.00014
  shadow.normalBias = 0.012
  shadow.radius = 2.3
  scene.add(sun, sun.target, new T.HemisphereLight(0xfff9ee, 0xdac1a6, 0.305))
  for (const [x, y, z, power] of [
    [-2.72, 1.73, -0.42, 2.28],
    [0.06, 1.7, -0.61, 1.18],
    [2.97, 1.85, -0.51, 1.98],
    [-2.69, 1.49, 2.01, 0.54],
    [3.15, 1.32, 2.48, 0.6],
  ]) {
    const light = new T.PointLight(0xffefdc, power * 1.18, 5.65, 1.67)
    light.position.set(x, y, z)
    scene.add(light)
  }
  const ceiling = new T.PointLight(0xffcf91, 0, 6)
  ceiling.position.set(-2.5, 2.47, 2.6)
  scene.add(ceiling)
  w.updates.push(() => (ceiling.intensity = w.lightsOn ? 6 : 0))
  const pipeline = new T.RenderPipeline(renderer)
  const colorPass = pass(scene, camera)
  const color = colorPass.getTextureNode()
  const depth = colorPass.getTextureNode('depth')
  const occlusion = ao(depth, null, camera)
  occlusion.resolutionScale = 0.67
  occlusion.samples.value = 10
  occlusion.radius.value = 0.205
  occlusion.thickness.value = 0.115
  const glow = bloom(color, 0.078, 0.28, 1.58)
  const blur = uniform(new T.Vector2())
  // Resolve the contact term separately. Depth weighting keeps foreground silhouettes
  // out of the background, especially at the dish rack, hooks and fingers.
  const texel = vec2(1).div(screenSize)
  const ambient = occlusion.getTextureNode()
  const centerDepth = depth.sample(screenUV).r
  let sum = ambient.sample(screenUV).r.mul(2)
  let weight = float(2)
  for (let i = 0; i < 12; i++) {
    const a = i * (i >= 8 ? Math.PI / 2 : Math.PI / 4) + (i >= 8 ? Math.PI / 8 : 0)
    const size = i < 8 ? 1.65 : 3.35
    const at = screenUV.add(texel.mul(vec2(Math.cos(a) * size, Math.sin(a) * size)))
    const delta = abs(centerDepth.sub(depth.sample(at).r)).div(centerDepth.oneMinus().add(0.0001))
    const k = float(i < 8 ? 1 : 0.55).div(delta.mul(delta).mul(2600).add(1))
    sum = sum.add(ambient.sample(at).r.mul(k))
    weight = weight.add(k)
  }
  const shade = mix(0.29, 1, sum.div(weight))
  // The same optical centre and pixel coordinates apply to color, depth and AO.
  const image = color.sample(screenUV).rgb
  const filtered = color.sample(screenUV.add(blur)).rgb.add(color.sample(screenUV.sub(blur)).rgb)
  const base = image.mul(0.7).add(filtered.mul(0.15)).mul(shade)
  // Derive the light falloff from the room, not from the viewpoint. The
  // interior stays shaded when it is seen through a window from the patio.
  const eye = uniform(camera.matrixWorld)
  const view = getViewPosition(screenUV, centerDepth, uniform(camera.projectionMatrixInverse))
  const world = eye.mul(vec4(view, 1)).xyz
  const inside = smoothstep(-0.06, 0.25, world.z)
  const bounds = smoothstep(9.2, 9.5, world.z)
    .oneMinus()
    .mul(smoothstep(2.68, 2.8, world.y).oneMinus())
  const room = inside.mul(bounds).mul(smoothstep(4.9, 5.18, abs(world.x.sub(0.15))).oneMinus())
  const outdoorView = smoothstep(-1.4, 0.64, eye[3].z).oneMinus()
  const distanceFromWindow = smoothstep(0.14, 6, world.z).mul(room)
  const floorWall = min(abs(world.y), abs(world.y.sub(2.7)))
  const sideWall = min(abs(world.z.sub(5.57)), abs(abs(world.x.sub(0.15)).sub(4.91)))
  const corner = min(max(floorWall, sideWall), max(floorWall, abs(world.z.sub(0.09))))
  const bounce = mix(0.68, 1, smoothstep(0, 0.48, corner))
  const roomLight = mix(1, bounce, room)
    .mul(distanceFromWindow.mul(-0.36).add(1))
    .mul(room.mul(outdoorView).mul(-0.71).add(1))
  const daylight = smoothstep(0.1, 1.65, world.z.negate()).mul(outdoorView.oneMinus())
  const grading = mix(vec3(1), vec3(1.76, 1.81, 1.74), daylight)
  const skylight = vec3(0.043, 0.044, 0.035).mul(daylight)
  const indirect = roomContact(w.roomField, world, eye[3].xyz)
  const graded = base.mul(indirect).mul(roomLight).mul(grading).add(skylight).add(glow.rgb)
  pipeline.outputNode = vec4(graded, 1)
  return { pipeline, blur, occlusion, glow, colorPass }
}
