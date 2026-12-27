const $ = (id) => document.getElementById(id)
export const settings = {
  quality: 'Ultra',
  scale: 125,
  sensitivity: 1,
  fov: 63,
  volume: 0.69,
  ambient: 0.77,
  blur: false,
  head: 0.76,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  dot: true,
  diagnostics: false,
  adaptive: false,
}
const fields = [
  ['quality', 'Graphics quality', ['Ultra', 'High', 'Medium', 'Low']],
  ['scale', 'Resolution scale (%)', 50, 125, 5],
  ['adaptive', 'Adaptive resolution'],
  ['sensitivity', 'Mouse sensitivity', 0.1, 3, 0.1],
  ['fov', 'Field of view', 48, 88, 1],
  ['volume', 'Master volume', 0, 1, 0.01],
  ['ambient', 'Environmental volume', 0, 1, 0.01],
  ['blur', 'Motion blur'],
  ['head', 'Head movement', 0, 1, 0.01],
  ['reduced', 'Reduced motion'],
  ['dot', 'Center dot'],
  ['diagnostics', 'Performance diagnostics'],
]
export function ui(game, canvas, report) {
  const main = document.querySelector('main')
  const fullscreen = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen().catch(() => {})
  const locked = () => document.pointerLockElement === canvas
  let drag = false
  const lock = () => {
    if (!locked() && canvas.requestPointerLock) canvas.requestPointerLock()?.catch(() => {})
  }
  const open = (id) => {
    $('menu').hidden = id !== 'menu'
    $('options').hidden = id !== 'options'
  }
  for (const [key, name, low, max, step] of fields) {
    const label = document.createElement('label'),
      title = document.createElement('span')
    const select = Array.isArray(low),
      flag = low === undefined
    const input = document.createElement(select ? 'select' : 'input')
    title.textContent = name
    input.id = key
    label.append(title, input)
    if (select) for (const option of low) input.add(new Option(option, option))
    else if (flag) {
      input.type = 'checkbox'
      input.checked = settings[key]
    } else Object.assign(input, { type: 'range', min: low, max, step })
    const output = document.createElement('output')
    if (!flag && !select) {
      label.append(output)
      output.value = settings[key]
    }
    input.value = settings[key]
    input.oninput = () => {
      settings[key] = select ? input.value : flag ? input.checked : Number(input.value)
      output.value = settings[key]
      game.configure()
    }
    $('fields').append(label)
  }
  $('backend').textContent = [
    report.backend,
    report.vendor?.toUpperCase(),
    report.architecture,
    report.fallback ? 'software fallback' : '',
    report.gpuMs ? report.gpuMs.toFixed(2) + ' ms GPU sample' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  function show() {
    const paused = game.paused,
      menu = game.mode === 'menu',
      end = game.mode === 'end'
    main.hidden = !(menu || paused || end)
    $('loading').hidden = true
    $('resume').hidden = !paused
    $('explore').hidden = game.mode === 'free'
    $('start').querySelector('span').textContent = menu
      ? 'Start Experience'
      : end
        ? 'Replay'
        : 'Restart cinematic'
    $('keys').hidden = !paused
    $('subtitle').textContent = paused ? 'Paused' : 'An ordinary afternoon.'
    $('reticle').hidden = true
    $('prompt').hidden = true
    $('stats').hidden = true
    open('menu')
    if (!main.hidden && locked()) document.exitPointerLock()
  }
  function play(mode) {
    game.play(mode)
    show()
    if (mode === 'free') lock()
  }
  function pause() {
    if (!main.hidden) return
    game.pause()
    show()
  }
  function resume() {
    if (!game.paused) return
    game.resume()
    show()
    if (game.mode === 'free') lock()
  }
  $('start').onclick = () => play('film')
  $('explore').onclick = () => play('free')
  $('resume').onclick = resume
  $('settings').onclick = () => open('options')
  $('back').onclick = () => open('menu')
  $('full').onclick = fullscreen
  document.addEventListener('pointerlockchange', () => {
    if (!locked() && game.mode === 'free' && !game.paused) pause()
  })
  canvas.onpointerdown = (e) => {
    if (game.mode !== 'free') return
    drag = true
    if (e.pointerType === 'mouse') lock()
    else canvas.setPointerCapture(e.pointerId)
  }
  window.addEventListener('pointerup', () => (drag = false))
  window.addEventListener('pointermove', (e) => {
    if (!game.paused && game.mode === 'free' && (locked() || drag)) game.player.look(e.movementX, e.movementY)
  })
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return
    if (e.code === 'Escape') {
      if (!$('options').hidden) open('menu')
      else if (game.paused) resume()
      else pause()
      return
    }
    if (e.code === 'KeyF') fullscreen()
    if (game.paused && e.code === 'KeyR') {
      play('film')
      return
    }
    if (!main.hidden) return
    if (game.mode === 'film' && e.code === 'KeyE') {
      play('free')
      return
    }
    if (game.mode !== 'free') return
    if (e.code === 'KeyE') game.player.interact()
    game.player.keys.add(e.code)
  })
  window.addEventListener('keyup', (e) => game.player.keys.delete(e.code))
  window.addEventListener('blur', () => game.player.keys.clear())
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  show()
  return {
    show,
    draw(text, blink, stats) {
      const free = game.mode === 'free' && !game.paused
      $('reticle').hidden = !free || !settings.dot
      $('prompt').hidden = !free || !text
      if (text) $('prompt').lastChild.textContent = text
      $('eyelid').hidden = game.mode !== 'film' || game.paused || blink < 0.005
      $('eyelid').style.opacity = blink
      $('stats').hidden = !(free && settings.diagnostics)
      if (stats) $('stats').textContent = stats
    },
  }
}
