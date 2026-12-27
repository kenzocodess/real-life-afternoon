import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
export default async ({ run, page, wait, shot }) => {
  const width = 1920,
    height = 1080
  await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  await wait(720)
  const defaults = await run(
    `[document.querySelector('#quality').value,document.querySelector('#scale').value,document.querySelector('#adaptive').checked,document.querySelector('canvas').width,document.querySelector('canvas').height]`,
  )
  console.log('Initial quality, resolution %, adaptive, canvas', defaults)
  assert.deepEqual(defaults, ['Ultra', '125', false, 2400, 1350])
  const click = async (id) => {
    const { x, y } = await run("document.getElementById('" + id + "').getBoundingClientRect().toJSON()")
    for (const type of ['mousePressed', 'mouseReleased'])
      await page('Input.dispatchMouseEvent', { type, x: x + 11, y: y + 14, button: 'left', clickCount: 1 })
  }
  // Sample every browser animation callback in addition to the in-app counters.
  await run(`(() => {
    const times = window.playbackTimes = []
    function record(now) {
      const { mode } = window.qa.state()
      if (mode === 'film' || mode === 'end') times.push(now)
      if (mode !== 'end') requestAnimationFrame(record)
    }
    requestAnimationFrame(record)
  })()`)
  await click('start')
  const before = Date.now()
  // Allow the GPU queue to drain under load. The timeline and end state
  // are asserted separately, even if the test host is busy.
  for (let j = 0; j < 160; j++) {
    await wait(500)
    const state = await run('qa.state()')
    if (state.mode === 'end') break
    if (j % 30 === 0) console.log(state.mode, state.t.toFixed(2), state.stats.fps?.toFixed(1), state.door)
  }
  const end = await run('qa.state()')
  const rows = await run('qa.samples()')
  const times = await run('window.playbackTimes')
  const intervals = times
    .slice(1)
    .map((t, i) => t - times[i])
    .sort((a, b) => a - b)
  assert.ok(intervals.length > 100)
  const percentile = (q) => +intervals[Math.ceil(q * intervals.length) - 1].toFixed(3)
  const pacing = {
    timelineSeconds: end.t,
    callbackSpanSeconds: +((times.at(-1) - times[0]) / 1000).toFixed(4),
    frameIntervals: intervals.length,
    medianMs: percentile(0.5),
    p95Ms: percentile(0.95),
    p99Ms: percentile(0.99),
    maxMs: percentile(1),
    over33ms: intervals.filter((ms) => ms > 1000 / 30).length,
    over100ms: intervals.filter((ms) => ms > 100).length,
    pauses: times
      .slice(1)
      .flatMap((t, i) =>
        t - times[i] > 33.34
          ? [{ atSeconds: +((t - times[0]) / 1000).toFixed(2), ms: +(t - times[i]).toFixed(2) }]
          : [],
      ),
  }
  console.log('Animation callback spacing', { ...pacing, pauses: pacing.pauses.slice(0, 5) })
  console.log(
    'Completed at',
    end.t,
    (Date.now() - before) / 1000,
    's wall time',
    rows.length,
    'sample windows',
  )
  assert.ok(
    rows.length > 0 && rows.every((r) => r.width === 2400 && r.height === 1350),
    'Fixed 125% supersampling throughout playback',
  )
  assert.equal(end.mode, 'end')
  assert.equal(end.t, 60)
  assert.equal(end.door, 1)
  const avg = (key) => rows.reduce((s, r) => s + r[key], 0) / rows.length
  for (const key of ['fps', 'ms', 'triangles', 'drawCalls', 'memory', 'width'])
    console.log(key, Math.min(...rows.map((r) => r[key])), avg(key), Math.max(...rows.map((r) => r[key])))
  await click('start')
  await wait(525)
  assert.equal((await run('qa.state()')).mode, 'film')
  await writeFile('tests/pacing.json', JSON.stringify(pacing, null, 2) + '\n')
  await writeFile('tests/playback.json', JSON.stringify(rows, null, 2) + '\n')
  console.log('Replay works')
}
