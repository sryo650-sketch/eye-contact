// Comparer le premier repos, joueur immobile, avec deux dates de pivot.
// Sur les deux parcours HARD, seul le temps restant avant le pivot change.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output = 'docs/proofs/E9.3'
function instrument(draw) {
  let time = 0, queue = []
  Math.random = () => draw
  Object.defineProperty(performance, 'now', { value: () => time })
  window.requestAnimationFrame = fn => queue.push(fn)
  const voices = []
  const start = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function(...args) {
    voices.push(this.frequency.value)
    return start.apply(this, args)
  }
  window.beforeTurn = () => {
    const samples = []
    const canvas = document.querySelector('#game-eye canvas')
    const gl = canvas.getContext('webgl'), program = gl.getParameter(gl.CURRENT_PROGRAM)
    const uniforms = ['rotation','turn','cue','pupil','fear','wound'].map(k => gl.getUniformLocation(program, k))
    if (uniforms.includes(null)) throw Error('Paramètre du globe absent')
    const lid = () => document.querySelector('#signal').dataset.lid
    const frame = () => {
      time += 20
      const next = queue
      queue = []
      next.forEach(fn => fn(time))
    }
    while (time < 1180) {
      frame()
      if (lid() !== 'closed') throw Error('Pivot prématuré')
      samples.push(uniforms.map(u => gl.getUniform(program, u)).flatMap(v => typeof v === 'number' ? v : [...v]))
    }
    const peakCue = Math.max(...samples.map(s => s[5]))
    while (lid() === 'closed' && time < 1900) frame()
    if (lid() !== 'opening') throw Error('Pivot absent')
    return { samples, peakCue, voices, turnMs: time }
  }
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  const results = {}
  for (const [mode, key, draw] of [['hard','h',0],['hardLater','h',.99],['solo','Space',0],['duel','a',0]]) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(instrument, draw)
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
    await page.keyboard.press(key)
    results[mode] = await page.evaluate(() => window.beforeTurn())
    assert.deepEqual(errors, [])
    await page.close()
  }
  assert.notEqual(results.hard.turnMs, results.hardLater.turnMs)
  assert.deepEqual(results.hard.samples, results.hardLater.samples)
  for (const [name, run] of Object.entries(results)) {
    if (name.startsWith('hard')) {
      assert.equal(run.peakCue, 0)
      assert.deepEqual(run.voices, [])
    } else {
      assert(run.peakCue > .01)
      assert.deepEqual(run.voices, [76,46,104])
    }
  }
  const report = { chrome: browser.version(), equalHardFrames: results.hard.samples.length, stepMs: 20,
    compared: ['rotation','turn','cue','pupil','fear','wound'], runs: {} }
  for (const [name, { samples, ...data }] of Object.entries(results)) report.runs[name] = data
  console.log(report)
  await mkdir(output, { recursive: true })
  await writeFile(output + '/hard.json', JSON.stringify(report, null, 2) + '\n')
} finally {
  await browser?.close()
  await server.close()
}
