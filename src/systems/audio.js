import { MathUtils } from 'three/webgpu'

export function sound(data, settings, field) {
  let ctx, master, env, filter, out, buffer, loop, vent
  function gain(value, to) {
    const g = ctx.createGain()
    g.gain.value = value
    g.connect(to)
    return g
  }
  function spatial(x, y, z, to) {
    const node = ctx.createPanner()
    node.panningModel = 'equalpower'
    node.refDistance = 1.9
    node.positionX.value = x
    node.positionY.value = y
    node.positionZ.value = z
    node.connect(to)
    return node
  }
  function tone(f, end, duration, level, type = 'noise', to = master, delay = 0) {
    if (!ctx) return
    const start = ctx.currentTime + delay
    const source = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator()
    const g = gain(0.00001, to)
    g.gain.linearRampToValueAtTime(level, start + 0.012)
    g.gain.exponentialRampToValueAtTime(0.00001, start + duration)
    if (type === 'noise') {
      source.buffer = buffer
      source.loop = true
      const band = ctx.createBiquadFilter()
      band.type = 'lowpass'
      band.frequency.setValueAtTime(f, start)
      band.frequency.exponentialRampToValueAtTime(end, start + duration)
      source.connect(band).connect(g)
      source.start(start, Math.random())
    } else {
      source.type = type
      source.frequency.setValueAtTime(f, start)
      source.frequency.exponentialRampToValueAtTime(end, start + duration)
      source.connect(g)
      source.start(start)
    }
    source.stop(start + duration + 0.01)
  }
  async function start() {
    if (ctx) return ctx.resume()
    ctx = new AudioContext()
    master = gain(settings.volume, ctx.destination)
    env = gain(settings.ambient, master)
    filter = ctx.createBiquadFilter()
    filter.frequency.value = 640
    filter.connect(env)
    out = gain(0.085, filter)
    buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const arr = buffer.getChannelData(0)
    for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1
    const fan = ctx.createOscillator()
    fan.frequency.value = 61
    fan.connect(gain(0.012, spatial(4.6, 0.557, 4, env)))
    fan.start()
    const wind = ctx.createBufferSource()
    wind.buffer = buffer
    wind.loop = true
    vent = ctx.createBiquadFilter()
    vent.frequency.value = 395
    wind.connect(vent).connect(gain(0.055, env))
    wind.start()
    const [birds, near] = await Promise.all([field, data].map((bytes) => ctx.decodeAudioData(bytes.slice(0))))
    const tree = ctx.createBufferSource()
    tree.buffer = near
    tree.loop = true
    tree.playbackRate.value = 0.957
    tree.connect(gain(0.65, spatial(-3.28, 4.65, -12.53, out)))
    tree.start()
    loop = ctx.createBufferSource()
    loop.buffer = birds
    loop.loop = true
    loop.connect(out)
    loop.start()
  }
  function update(p, door) {
    if (!ctx) return
    const outside = 1 - MathUtils.smoothstep(p.z, -1.22, 0.39)
    const cross = outside + (1 - outside) * door * 0.51 * Math.exp(-Math.hypot(p.x, p.z) * 0.39)
    const t = ctx.currentTime
    master.gain.setTargetAtTime(settings.volume, t, 0.1)
    env.gain.setTargetAtTime(settings.ambient, t, 0.12)
    out.gain.setTargetAtTime(0.185 + cross * 0.68, t, 0.177)
    filter.frequency.setTargetAtTime(850 + cross * 14700, t, 0.19)
    vent.frequency.setTargetAtTime(285 + outside * (516 + 196 * Math.sin(t * 0.84)), t, 0.32)
    const l = ctx.listener
    l.positionX.value = p.x
    l.positionY.value = p.eye
    l.positionZ.value = p.z
    l.forwardX.value = Math.sin(p.yaw)
    l.forwardZ.value = -Math.cos(p.yaw)
  }
  return {
    start,
    update,
    pause: () => ctx?.suspend(),
    close: () => ctx?.close(),
    step(p) {
      const grass = p.z < -4 || (p.z < 0 && Math.abs(p.x) > 3.38)
      const factor = 0.86 + Math.random() * 0.25
      tone(grass ? 3280 : 1090, 184, 0.217, (grass ? 0.114 : 0.161) * factor)
      tone(grass ? 6300 : 1585, 448, 0.175, grass ? 0.074 : 0.064, 'noise', master, 0.075)
      tone(p.z > 0 ? 124 : 84, 52, 0.157, grass ? 0.024 : 0.066, 'sine', master, 0.014)
    },
    chair() {
      tone(1950, 370, 0.72, 0.104)
      tone(241, 117, 0.415, 0.036, 'triangle')
    },
    latch() {
      if (!ctx) return
      const d = spatial(-0.31, 1, 0, master)
      tone(4750, 840, 0.119, 0.264, 'noise', d)
      tone(1820, 470, 0.15, 0.086, 'triangle', d, 0.039)
      tone(319, 220, 0.59, 0.016, 'sine', d, 0.198)
    },
    click() {
      tone(1942, 430, 0.123, 0.171)
    },
  }
}
