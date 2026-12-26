// Outil de recette externe. PLAYWRIGHT_PATH peut désigner une installation de Playwright du poste.
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import assert from 'node:assert/strict'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const server = spawn(process.execPath, ['scripts/stand.mjs'], { windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'] })
const report = { cycles: 0, solo: 0, hard: 0, duel: 0, idle: 0, samples: [], errors: [], external: [], contextLosses: [] }
const save = () => writeFile(process.env.ENDURANCE_REPORT || 'docs/proofs/E4/endurance.json', JSON.stringify(report, null, 2) + '\n')
let browser
try {
  await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => { throw Error('Serveur arrêté') })])
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-gpu', '--use-gl=angle',
    '--use-angle=d3d11', '--force_low_power_gpu', '--disable-background-timer-throttling'] })
  report.browser = browser.version()
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const cdp = await page.context().newCDPSession(page)
  page.on('pageerror', e => report.errors.push(String(e)))
  page.on('crash', () => report.errors.push('Page interrompue'))
  page.on('console', message => {
    if (message.type() === 'error') report.errors.push(message.text())
  })
  page.on('response', response => {
    if (response.status() >= 400) report.errors.push(response.status() + ' ' + response.url())
  })
  await page.route('**/*', route => {
    if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue()
    report.external.push(route.request().url())
    return route.abort()
  })
  await page.exposeFunction('recordContextLoss', info => report.contextLosses.push(info))
  await page.addInitScript(() => {
    // Les surfaces hors écran (dont l’habit) ne propagent pas leurs événements au document.
    const tracked = new WeakSet()
    const getContext = HTMLCanvasElement.prototype.getContext
    window.contextCount = 0
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      const ctx = getContext.call(this, kind, ...args)
      if (ctx && (kind === 'webgl' || kind === 'webgl2') && !tracked.has(ctx)) {
        tracked.add(ctx)
        const id = ++window.contextCount
        this.addEventListener('webglcontextlost', event => {
          window.recordContextLoss({ id, utc: new Date().toISOString(), canvas: this.className, message: event.statusMessage })
        })
      }
      return ctx
    }
    window.draws = 0
    const draw = WebGLRenderingContext.prototype.drawArrays
    WebGLRenderingContext.prototype.drawArrays = function (...args) {
      if (this.canvas.parentElement?.matches('#cover-eye,#game-eye,#scare-eye')) window.draws++
      return draw.apply(this, args)
    }
  })
  await page.goto('http://127.0.0.1:4173/')
  await page.locator('#cover-eye canvas').waitFor()
  report.entry = await page.locator('script[type=module]').getAttribute('src')
  report.stylesheet = await page.locator('link[rel=stylesheet]').first().getAttribute('href')
  report.gpu = await page.locator('#cover-eye canvas').evaluate(canvas => {
    const gl = canvas.getContext('webgl')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  })
  const key = page.keyboard
  async function solo(hard) {
    const move = hard ? 'h' : 'Space'
    await key.down(move)
    await page.locator('#results').waitFor({ timeout: 15000 })
    await key.up(move)
    if (await page.locator('#tag').isVisible()) {
      await page.locator('#tag').fill(hard ? 'HRD' : 'SOL')
      await key.press('Enter')
    }
    await key.press('Escape')
    report[hard ? 'hard' : 'solo']++
  }
  async function duel() {
    await key.down('a')
    await key.down('l')
    await key.down('x')
    await sleep(220)
    const both = await page.locator('.walker').evaluateAll(nodes => nodes.map(n => Number(n.dataset.distance)))
    assert.equal(both.length, 2)
    assert(both.every(d => d > 0))
    await key.up('x')
    await key.up('l')
    let moving = true
    const deadline = Date.now() + 90000
    while (!(await page.locator('#results').isVisible())) {
      assert(Date.now() < deadline, 'Duel en attente')
      const lid = await page.locator('#signal').getAttribute('data-lid')
      const advance = ['closed', 'fake', 'closing'].includes(lid)
      if (advance !== moving) { await key[advance ? 'down' : 'up']('a'); moving = advance }
      await sleep(100)
    }
    await key.up('a')
    await key.press('Escape')
    report.duel++
  }
  async function idle() {
    await key.press('Space')
    // Le contenu en position fixe laisse la section de jeu sans hauteur propre.
    await page.locator('#game-eye canvas').waitFor()
    await page.locator('#title').waitFor({ timeout: 52000 })
    report.idle++
  }
  const start = performance.now()
  report.startUTC = new Date().toISOString()
  await save()
  async function sample() {
    await page.locator('#title').waitFor()
    await cdp.send('HeapProfiler.collectGarbage')
    const heap = await cdp.send('Runtime.getHeapUsage')
    const dom = await cdp.send('Memory.getDOMCounters')
    async function cadence() {
      const initial = await page.evaluate(() => [performance.now(), window.draws])
      await sleep(5000)
      const final = await page.evaluate(() => [performance.now(), window.draws, document.querySelector('#cover-eye canvas, #game-eye canvas').width])
      const fps = (final[1] - initial[1]) * 1000 / (final[0] - initial[0])
      return { drawsPerSecond: +fps.toFixed(2), canvasWidth: final[2] }
    }
    const attract = await cadence()
    await key.press('Space')
    await page.locator('#game-eye canvas').waitFor()
    const play = await cadence()
    await key.press('Escape')
    const elapsed = Math.round((performance.now() - start) / 1000)
    const contexts = await page.evaluate(() => window.contextCount)
    report.samples.push({ elapsed, cycles: report.cycles, heapBytes: heap.usedSize,
      backingStorageBytes: heap.backingStorageSize, ...dom, contexts, losses: report.contextLosses.length, attract, play })
    await save()
    console.log(JSON.stringify(report.samples.at(-1)))
  }
  async function cycle() {
    await solo(false)
    await solo(true)
    await duel()
    await idle()
    report.cycles++
  }
  // Stabiliser le cache, le graphe audio et les deux pistes avant la première comparaison.
  for (let i = 0; i < 5; i++) await cycle()
  await sample()
  let target = 900000
  while (performance.now() - start < 7200000) {
    await cycle()
    if (performance.now() - start >= target) { await sample(); target += 900000 }
    await save()
  }
  if (report.samples.at(-1).cycles !== report.cycles) await sample()
  report.elapsedSeconds = +((performance.now() - start) / 1000).toFixed(2)
  report.endUTC = new Date().toISOString()
  assert.equal(report.errors.length + report.external.length + report.contextLosses.length, 0)
} catch (error) {
  report.failure = String(error)
  process.exitCode = 1
} finally {
  await save()
  await browser?.close()
  server.kill()
}
