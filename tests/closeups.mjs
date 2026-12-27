// Matched eye-level views for the user's seated, doorway, patio and kitchen reports.
export default async ({ page, run, wait, shot }) => {
  const start = await run("document.getElementById('explore').getBoundingClientRect().toJSON()")
  for (const type of ['mousePressed', 'mouseReleased'])
    await page('Input.dispatchMouseEvent', {
      type,
      x: start.x + 23,
      y: start.y + 18,
      button: 'left',
      clickCount: 1,
    })
  await wait(300)
  const aim = async (name, x, z, yaw, pitch, delay = 470) => {
    await run('qa.input(' + [x, z, yaw, pitch].join(',') + ')')
    await wait(delay)
    await shot(name, 1680, 900)
  }
  await aim('armchair', -2.65, 4.55, 0, -1.453)
  const key = async () => {
    for (const type of ['keyDown', 'keyUp'])
      await page('Input.dispatchKeyEvent', { type, code: 'KeyE', key: 'e' })
  }
  await key()
  await wait(1100)
  await aim('handsStanding', 0.6, 2.14, 0, -1.46)
  await aim('entry', -0.36, 2.22, 0, -0.02)
  await aim('handle', -0.381, 1.079, -0.269, -0.547)
  await aim('basin', 2.393, 1.398, 0, -0.707)
  await aim('flowers', -2.115, -1.42, Math.PI, -1.003, 950)
  await aim('facade', -0.65, -5.18, Math.PI, 0.04)
  await aim('sofa', -3.13, 2.856, -Math.PI / 2, -0.52)
  await key()
  await wait(1200)
  await aim('lap', -4.07, 2.856, Math.PI / 2, -1.453)
  for (const t of [9.85, 10.25, 10.92]) {
    await run('qa.sample(' + t + ')')
    await shot('reach' + Math.round(t * 100), 1680, 900)
  }
}
