import { roomField } from './core/occlusion.js'
import { parquet } from './core/parquet.js'
import { details } from './world/details.js'
import * as T from 'three/webgpu'
import { createRenderer, lighting } from './core/render.js'
import { meter } from './core/exposure.js'
import { loadAssets } from './core/assets.js'
import { createWorld } from './world/kit.js'
import { house } from './world/house.js'
import { living } from './world/living.js'
import { kitchen } from './world/kitchen.js'
import { yard } from './world/yard.js'
import { player } from './player/controller.js'
import { sound } from './systems/audio.js'
import { duration } from './cinematic/timeline.js'
import { measureFrame } from './diagnostics.js'
import { ui, settings } from './ui.js'

const canvas = document.querySelector('canvas'),
  stage = document.querySelector('#stage')
const progress = document.querySelector('progress')
const quality = {
  Ultra: [1, 1, 4096, 30],
  High: [1, 0.79, 3072, 24],
  Medium: [0.86, 0.51, 2048, 12],
  Low: [0.68, 0.26, 1536, 8],
}
async function init() {
  const renderer = await createRenderer(canvas)
  const assets = await loadAssets(renderer, (n, m) => {
    stage.textContent = 'Loading assets   ' + n + ' / ' + m
    progress.value = n / (m + 2)
  })
  stage.textContent = 'Building the house'
  await new Promise(requestAnimationFrame)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(63, innerWidth / innerHeight, 0.03, 160)
  const w = createWorld(scene, assets)
  house(w)
  living(w)
  kitchen(w)
  yard(w)
  details(w)
  roomField(w)
  w.batch()
  const audio = sound(assets.audio, settings, assets.field)
  const actor = player(w, camera, audio, settings)
  const { pipeline, blur, occlusion, glow, colorPass } = lighting(
    w,
    renderer,
    camera,
    quality[settings.quality][2],
  )
  const reflections = parquet(w, renderer)
  const adapt = meter(renderer, colorPass)
  let factor = 1,
    elapsed = 0,
    pausedAt = 0,
    origin = 0,
    previous = 0,
    clock = 0
  let overlay,
    inspecting = false,
    frames = 0,
    windowStart = 0,
    latest = {},
    lastYaw = 0,
    lastPitch = 0
  const samples = []
  const game = {
    mode: 'menu',
    player: actor,
    paused: false,
    play(mode) {
      audio.start()
      if (mode === 'film') {
        actor.reset()
        clock = 0
        origin = performance.now()
      } else {
        if (this.mode === 'menu' || this.mode === 'end') actor.reset()
        actor.takeOver()
      }
      this.mode = mode
      this.paused = false
      inspecting = false
      previous = 0
      frames = 0
    },
    pause() {
      this.paused = true
      pausedAt = performance.now()
      actor.keys.clear()
      audio.pause()
    },
    resume() {
      this.paused = false
      origin += performance.now() - pausedAt
      previous = 0
      audio.start()
    },
    configure() {
      factor = 1
      resize()
    },
  }
  function resize() {
    const [scale, density, size, samples] = quality[settings.quality]
    // Scale once, including the 125% default. Bound render-target memory on very large displays.
    const ratio = (Math.min(devicePixelRatio, 2) * scale * settings.scale) / 100
    renderer.setPixelRatio(Math.min(ratio * factor, Math.sqrt(9800000 / (innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.fov = innerWidth / innerHeight < 1 ? Math.min(91, settings.fov + 17) : settings.fov
    camera.updateProjectionMatrix()
    reflections?.setQuality(settings.quality)
    w.density = density
    occlusion.samples.value = samples
    // At the default 125% scale this still resolves AO above display resolution.
    occlusion.resolutionScale = settings.quality === 'Low' ? 0.5 : settings.quality === 'Ultra' ? 0.86 : 0.75
    glow.strength.value = settings.quality === 'Low' ? 0.027 : 0.091
    // Keep the bound shadow texture alive across live preset changes.
    w.sun.shadow.radius = (2.2 * w.sun.shadow.mapSize.x) / size
  }
  resize()
  window.addEventListener('resize', resize)
  const p = actor.p
  function frame(t, dt, instant = false) {
    const prompt = actor.update(game.mode, t, dt, elapsed, instant)
    for (const update of w.updates) update(elapsed, dt, camera)
    const outside = 1 - T.MathUtils.smoothstep(camera.position.z, -0.92, 0.72)
    scene.environmentIntensity = 0.108 + outside * 0.174
    const motion = game.mode === 'film' && settings.blur && !settings.reduced && !instant
    blur.value.set(
      motion ? T.MathUtils.clamp((p.yaw - lastYaw) * 0.136, -0.0011, 0.0011) : 0,
      motion ? T.MathUtils.clamp((p.pitch - lastPitch) * 0.159, -0.0011, 0.0011) : 0,
    )
    lastYaw = p.yaw
    lastPitch = p.pitch
    if (!instant) audio.update(p, w.door.t)
    adapt(elapsed, dt, camera.position.z, instant)
    // The main view and its floor reflection share one moving sunlight map.
    w.sun.shadow.needsUpdate = true
    pipeline.render()
    overlay?.draw(prompt, p.blink, latest.text)
  }
  stage.textContent = 'Preparing light and shaders'
  progress.value = 0.98
  await new Promise(requestAnimationFrame)
  // Warm both sides of the wall while the loading layer is opaque.
  for (const t of [0, 17, 28, 43, 55]) {
    game.mode = 'film'
    actor.update('film', t, 0.016, t, true)
    for (const update of w.updates) update(t, 0.016, camera)
    await renderer.compileAsync(scene, camera)
    frame(t, 0.016, true)
  }
  actor.reset()
  game.mode = 'menu'
  frame(0, 0.016, true)
  const report = await measureFrame(renderer, scene, camera)
  console.info('Real Life renderer', report)
  window.renderReport = report
  progress.value = 1
  overlay = ui(game, canvas, report)
  function monitor(now) {
    if (!frames) windowStart = now
    frames++
    if (now - windowStart < 1050) return
    const ms = (now - windowStart) / (frames - 1),
      fps = 1000 / ms
    const { drawCalls, triangles } = renderer.info.render
    const memory = renderer.info.memory.total / 1048576
    latest = {
      fps,
      ms,
      drawCalls,
      triangles,
      memory,
      mode: game.mode,
      t: clock,
      width: canvas.width,
      height: canvas.height,
    }
    if (game.mode === 'film' || game.mode === 'free') {
      samples.push(latest)
      if (samples.length > 300) samples.shift()
    }
    latest.text = [
      report.backend + '   ' + Math.round(fps) + ' fps   ' + ms.toFixed(1) + ' ms',
      drawCalls + ' draws   ' + triangles.toLocaleString() + ' triangles',
      canvas.width + ' × ' + canvas.height + '   ' + memory.toFixed() + ' MiB tracked',
    ].join('\n')
    frames = 0
    if (settings.adaptive && game.mode !== 'menu' && game.mode !== 'end' && elapsed > 3) {
      const next = T.MathUtils.clamp(factor + (fps < 37 ? -0.08 : fps > 57 ? 0.025 : 0), 0.66, 1)
      if (next !== factor) {
        factor = next
        resize()
      }
    }
  }
  function loop() {
    const now = performance.now()
    if (game.paused || game.mode === 'end' || inspecting || document.hidden) return
    // Leave the GPU free while the title screen is sitting idle.
    if (game.mode === 'menu' && now - previous < 1000 / 24) return
    const dt = previous ? Math.min(0.075, (now - previous) / 1000) : 0.016
    previous = now
    elapsed += dt
    if (game.mode === 'film') clock = Math.min(duration, (now - origin) / 1000)
    frame(clock, dt)
    monitor(now)
    if (game.mode === 'film' && clock >= duration) {
      game.mode = 'end'
      audio.pause()
      overlay.show()
      document.querySelector('#eyelid').hidden = true
    }
  }
  // The local capture harness exercises the shipped scene at exact timeline samples.
  if (
    ['localhost', '127.0.0.1'].includes(location.hostname) &&
    new URLSearchParams(location.search).has('qa')
  ) {
    window.qa = {
      async sample(t) {
        inspecting = true
        elapsed = t
        game.mode = 'film'
        game.paused = false
        overlay.show()
        for (let i = 0; i < 3; i++) {
          await new Promise(requestAnimationFrame)
          frame(t, 0.016, true)
        }
        await renderer.backend.device?.queue.onSubmittedWorkDone()
      },
      state: () => ({
        mode: game.mode,
        paused: game.paused,
        t: clock,
        x: p.x,
        z: p.z,
        door: w.door.t,
        stats: latest,
      }),
      samples: () => samples,
      input: (x, z, yaw, pitch) => Object.assign(p, { x, z, yaw, pitch }),
      probe: () => ({
        obstacles: w.obstacles.map(({ x, z, w, d, yaw, low, high }) => ({ x, z, w, d, yaw, low, high })),
        door: w.obstacles.indexOf(w.door.collider),
      }),
    }
  }
  renderer.setAnimationLoop(loop)
  window.addEventListener('pagehide', (e) => {
    if (e.persisted) return
    renderer.setAnimationLoop(null)
    audio.close()
    const resources = new Set()
    scene.traverse((o) => {
      if (o.geometry) resources.add(o.geometry)
      if (o.material) {
        resources.add(o.material)
        for (const v of Object.values(o.material)) if (v?.isTexture) resources.add(v)
      }
      if (o.isInstancedMesh) resources.add(o)
    })
    resources.forEach((obj) => obj.dispose())
    w.roomField.dispose()
    assets.sky.dispose()
    reflections?.dispose()
    pipeline.dispose()
    renderer.dispose()
  })
}
init().catch((e) => {
  console.error(e)
  stage.textContent = 'Could not open Real Life. ' + e.message
})
