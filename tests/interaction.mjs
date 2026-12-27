import assert from 'node:assert/strict'
export default async ({ page, run, shot, wait }) => {
  const click = async (id) => {
    const p = await run('document.getElementById("' + id + '").getBoundingClientRect().toJSON()')
    for (const type of ['mousePressed', 'mouseReleased'])
      await page('Input.dispatchMouseEvent', {
        type,
        x: p.x + p.width / 2,
        y: p.y + p.height / 2,
        button: 'left',
        clickCount: 1,
      })
  }
  const key = async (code, duration = 0) => {
    for (const type of ['keyDown', 'keyUp']) {
      await page('Input.dispatchKeyEvent', { type, code, key: code.replace('Key', '') })
      if (type === 'keyDown') await wait(duration)
    }
    await wait(125)
  }
  const state = () => run('qa.state()')
  const until = async (predicate) => {
    for (let i = 0; i < 60; i++) {
      if (predicate(await state())) return
      await wait(100)
    }
    throw Error('Timed out waiting for ' + predicate + ' at ' + JSON.stringify(await state()))
  }
  const prompt = () =>
    run("document.querySelector('#prompt').hidden?'':document.querySelector('#prompt span').textContent")
  await click('settings')
  await run(
    `for(const key of ['Low','Medium','High','Ultra']){const a=document.querySelector('#quality');a.value=key;a.dispatchEvent(new Event('input'))}`,
  )
  await shot('settings', 1280, 720)
  await click('back')
  await click('explore')
  await wait(320)
  console.log('First action', await prompt())
  assert.equal((await state()).mode, 'free')
  assert.equal(await prompt(), 'Stand up')
  await key('KeyE')
  await until((s) => s.x === -1.79)
  const standing = await state()
  console.log('Standing', standing.x, standing.z)
  assert.ok(standing.x > -2)
  const aim = async (x, z, yaw, pitch) => {
    await run('qa.input(' + [x, z, yaw, pitch].join(',') + ')')
    await wait(230)
  }
  await aim(-0.17, 1.08, 0, -0.54)
  console.log('At door', await prompt())
  assert.equal(await prompt(), 'Open door')
  await key('KeyW', 650)
  assert.ok((await state()).z > 0.2)
  await aim(-0.17, 1.158, 0, -0.54)
  await key('KeyE')
  await until((s) => s.door > 0.999)
  console.log('Door opening', (await state()).door)
  assert.ok((await state()).door > 0.97)
  await key('KeyW', 1590)
  console.log('Patio', (await state()).z)
  assert.ok((await state()).z < -0.35)
  await aim(0, -0.91, Math.PI, -0.25)
  await key('KeyW', 1670)
  assert.ok((await state()).z > 0.7)
  await aim(-0.287, 1.39, 1.021, -0.36)
  console.log('From inside', await prompt())
  assert.equal(await prompt(), 'Close door')
  await key('KeyE')
  await until((s) => s.door < 0.001)
  assert.ok((await state()).door < 0.03)
  await aim(1.945, 1.596, 0, -0.784)
  console.log('At drawer', await prompt())
  assert.equal(await prompt(), 'Open drawer')
  await key('KeyE')
  await wait(465)
  // Follow the pull after it slides 36 cm toward us.
  await aim(1.945, 1.596, 0, -1.14)
  assert.equal(await prompt(), 'Close drawer')
  await key('KeyE')
  await aim(1.94, 1.63, 0.202, 0.082)
  console.log('Upper cabinet', await prompt())
  assert.equal(await prompt(), 'Open cupboard')
  await key('KeyE')
  await wait(500)
  await aim(3.13, 3.748, Math.PI / 2, -0.48)
  console.log('Fridge', await prompt())
  assert.equal(await prompt(), 'Open fridge')
  await key('KeyE')
  await wait(420)
  await aim(-2.108, 3.853, -1.1, -0.98)
  console.log('Phone', await prompt())
  assert.equal(await prompt(), 'Inspect phone')
  await key('KeyE')
  assert.equal(await prompt(), 'Put down')
  await key('KeyE')
  await key('Escape')
  if (!(await state()).paused) await key('Escape')
  assert.equal((await state()).paused, true)
  await key('KeyR')
  assert.equal((await state()).mode, 'film')
  await wait(3920)
  const before = await state()
  await key('KeyE')
  const after = await state()
  console.log('Film → control', before.mode, before.x, before.z, after.mode, after.x, after.z)
  assert.equal(after.mode, 'free')
  assert.ok(Math.hypot(before.x - after.x, before.z - after.z) < 0.32)
}
