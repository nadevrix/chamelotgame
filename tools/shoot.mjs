// Takes pictures of pages with the Chrome that is already installed.
//   node tools/shoot.mjs jobs.json     [{ url, out, width, height, wait, before, click, run, after }]
// before: script for a new page. passkey: pretend the device has a fingerprint reader. click: places to click once it has loaded. run: script after that. after: seconds to wait after that.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const sleep = (s) => new Promise((done) => setTimeout(done, s * 1000))
const jobs = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const profile = mkdtempSync(join(tmpdir(), 'shoot-'))
const browser = process.env.CHROME ?? ['google-chrome-stable', 'google-chrome', 'chromium'].map((name) => `/usr/bin/${name}`).find(existsSync)
const chrome = spawn(browser, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars',
  '--mute-audio', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] })

// If this is cut short, the browser must not stay behind.
process.on('exit', () => chrome.kill())
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1))

const address = await new Promise((done, fail) => {
  let said = ''
  chrome.stderr.on('data', (data) => { said += data; const found = said.match(/ws:\/\/\S+/); if (found) done(found[0]) })
  setTimeout(() => fail(new Error('the browser did not start')), 20000)
})
const socket = new WebSocket(address)
await new Promise((done) => { socket.onopen = done })
let calls = 0
const waiting = new Map()
let heard = () => {}
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data)
  if (message.id) { waiting.get(message.id)?.(message); waiting.delete(message.id) } else heard(message)
}
const send = (method, params = {}, sessionId) => new Promise((done) => {
  const id = ++calls
  waiting.set(id, done)
  socket.send(JSON.stringify({ id, method, params, sessionId }))
})

for (const job of jobs) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' })
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true })
  const problems = new Set()
  heard = ({ method, params }) => {
    if (method === 'Runtime.exceptionThrown') problems.add(params.exceptionDetails.exception?.description?.split('\n')[0] ?? params.exceptionDetails.text)
    if (method === 'Log.entryAdded' && params.entry.level === 'error') problems.add(`${params.entry.text} ${params.entry.url ?? ''}`)
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') problems.add(params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300))
  }
  const on = (method, params) => send(method, params, sessionId)
  for (const domain of ['Page', 'Runtime', 'Log']) await on(`${domain}.enable`)
  await on('Emulation.setDeviceMetricsOverride', { width: job.width ?? 1366, height: job.height ?? 768, deviceScaleFactor: job.scale ?? 1, mobile: (job.width ?? 1366) < 600 })
  if (job.passkey) {
    await on('WebAuthn.enable')
    await on('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } })
  }
  if (job.before) await on('Page.addScriptToEvaluateOnNewDocument', { source: job.before })
  await on('Page.navigate', { url: job.url })
  await sleep(job.wait ?? 3)
  for (const [x, y] of job.click ?? []) {
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await on('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 })
    await sleep(0.6)
  }
  if (job.run) {
    const { result, error } = await on('Runtime.evaluate', { expression: `(async () => { ${job.run} })()`, awaitPromise: true, returnByValue: true })
    if (error) problems.add(`run: ${error.message}`)
    else if (result.exceptionDetails) problems.add(`run: ${result.exceptionDetails.exception?.description}`)
    else if (result.result.value !== undefined) console.log(JSON.stringify(result.result.value))
    await sleep(job.after ?? 1.5)
  }
  const { result: shot } = await on('Page.captureScreenshot', { format: job.out.endsWith('.webp') ? 'webp' : job.out.endsWith('.jpg') ? 'jpeg' : 'png', ...(job.out.endsWith('.png') ? {} : { quality: 84 }) })
  writeFileSync(job.out, Buffer.from(shot.data, 'base64'))
  console.log(job.out, problems.size ? [...problems] : 'ok')
  await send('Target.closeTarget', { targetId })
}
socket.close()
chrome.kill()
await sleep(0.5)
rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
