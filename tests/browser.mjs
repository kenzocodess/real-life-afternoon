import { spawn } from 'node:child_process'
import { writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { preview } from 'vite'

const test = process.argv[2] || 'interaction'
if (!['interaction', 'playback', 'gallery', 'closeups', 'fallback'].includes(test))
  throw Error('Unknown browser check')
const server = await preview({ preview: { port: 0, host: '127.0.0.1' } })
const profile = resolve('.local/profile')
await mkdir(profile, { recursive: true })
await mkdir('.local/tmp', { recursive: true })
await mkdir('tests/screenshots', { recursive: true })
const browser = spawn(
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--remote-debugging-port=0',
    '--enable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-sync',
    '--disable-component-update',
    '--disable-extensions',
    '--disable-breakpad',
    '--disable-crash-reporter',
    '--disable-features=OptimizationHints,MediaRouter',
    '--window-size=1440,960',
    '--user-data-dir=' + profile,
    'about:blank',
  ],
  {
    windowsHide: true,
    env: { ...process.env, TMP: resolve('.local/tmp'), TEMP: resolve('.local/tmp') },
    stdio: ['ignore', 'ignore', 'pipe'],
  },
)
browser.on('error', console.error)
let stderr = ''
browser.stderr.on('data', (chunk) => (stderr += chunk))
let socket
let id = 0
let failures = 0
const pending = new Map()
const timeout = setTimeout(() => {
  console.error('Timeout', stderr.slice(-1500))
  browser.kill()
  process.exit(1)
}, 160000)
async function send(method, params = {}, sessionId) {
  const n = ++id
  const promise = new Promise((resolve, reject) => pending.set(n, { resolve, reject }))
  socket.send(JSON.stringify({ id: n, method, params, sessionId }))
  return promise
}
try {
  for (let i = 0; i < 100 && !stderr.includes('DevTools listening on ws:') && browser.exitCode === null; i++)
    await wait(100)
  const endpoint = stderr.match(/DevTools listening on (ws:\/\/\S+)/)?.[1]
  if (!endpoint) throw Error(stderr.slice(-1500) || 'No Chrome endpoint')
  socket = new WebSocket(endpoint)
  await new Promise((res, rej) => {
    socket.onopen = res
    socket.onerror = rej
  })
  socket.onmessage = ({ data }) => {
    const { id, method, params, result, error } = JSON.parse(data)
    if (id) {
      const { resolve, reject } = pending.get(id)
      pending.delete(id)
      if (error) reject(Error(error.message))
      else resolve(result)
    } else if (method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(params.type)) {
      if (params.type === 'error') failures++
      console.log(
        params.type,
        params.args
          .map((arg) => arg.value || arg.description)
          .join(' ')
          .slice(0, 500),
      )
    } else if (method === 'Runtime.exceptionThrown') {
      failures++
      console.error(params.exceptionDetails.exception?.description)
    }
  }
  const { gpu } = await send('SystemInfo.getInfo')
  console.log(
    'Chrome:',
    gpu.devices.map((d) => [d.vendorId, d.deviceId, d.deviceString]),
    gpu.auxAttributes.glRenderer,
    gpu.featureStatus.webgpu,
  )
  const { targetInfos } = await send('Target.getTargets')
  const { sessionId } = await send('Target.attachToTarget', {
    targetId: targetInfos.find((t) => t.type === 'page').targetId,
    flatten: true,
  })
  const page = (method, params) => send(method, params, sessionId)
  const run = async (expression) =>
    (await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value
  await page('Runtime.enable')
  await page('Page.enable')
  if (test === 'fallback') {
    await page('Page.addScriptToEvaluateOnNewDocument', {
      source: "Object.defineProperty(navigator,'gpu',{value:undefined})",
    })
  }
  await page('Page.navigate', { url: server.resolvedUrls.local[0] + '?qa' })
  let report
  for (let i = 0; i < 270; i++) {
    await wait(160)
    report = await run('window.renderReport')
    if (report) break
  }
  console.log('Report:', report || (await run('document.body.innerText')))
  async function shot(name, width, height) {
    await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    await wait(230)
    const { data } = await page('Page.captureScreenshot', { format: 'jpeg', quality: 94 })
    await writeFile('tests/screenshots/' + name + '.jpg', Buffer.from(data, 'base64'))
  }
  await shot(test === 'fallback' ? 'fallback' : 'desktop', 1440, 920)
  if (test === 'fallback') {
    if (failures || report?.backend !== 'WebGL 2' || !report.triangles) process.exitCode = 1
  } else if (report) {
    await writeFile(
      test === 'playback' ? 'tests/hardware.json' : '.local/verification.json',
      JSON.stringify(
        {
          report,
          devices: gpu.devices,
          renderer: gpu.auxAttributes.glRenderer,
          webgpu: gpu.featureStatus.webgpu,
        },
        null,
        2,
      ),
    )
    const suite = await import('./' + test + '.mjs')
    await suite.default({ page, run, shot, wait })
    if (
      failures ||
      !report.queueCompleted ||
      report.backend !== 'WebGPU' ||
      !report.triangles ||
      report.fallback !== false ||
      !(report.gpuMs > 0)
    )
      process.exitCode = 1
  } else process.exitCode = 1
} finally {
  if (socket?.readyState === 1) await send('Browser.close').catch(() => {})
  else browser.kill()
  socket?.close()
  await server?.close()
  clearTimeout(timeout)
}
