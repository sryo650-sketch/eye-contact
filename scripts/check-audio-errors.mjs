// Le jeu compilé tourne en temps réel avec le clavier et le graphe audio de Chrome.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output = process.env.AUDIO_ERRORS_PROOFS || 'docs/proofs/E9.2-bis'
const outDir = process.env.AUDIO_ERRORS_DIST || 'dist'

function inject(failure) {
  Math.random = () => .5 // mêmes ouvertures et hauteurs de pas dans les trois parties
  const log = window.audioTest = { failure, refusals: 0, startsHz: [], playPeak: 0, scarePeak: 0 }
  function refuse() {
    log.refusals++
    throw new DOMException('Refus simulé de ' + failure, 'NotSupportedError')
  }
  window.AudioContext = class extends AudioContext {
    constructor(...args) {
      if (failure === 'AudioContext') refuse()
      super(...args)
    }
    createBuffer(channels, frames, rate) {
      if (failure === 'createBuffer(8000 Hz)' && rate === 8000) refuse()
      return super.createBuffer(channels, frames, rate)
    }
    createOscillator() {
      if (failure === 'createOscillator') refuse()
      const osc = super.createOscillator(), start = osc.start.bind(osc)
      osc.start = (...args) => { log.startsHz.push(osc.frequency.value); start(...args) }
      return osc
    }
  }
  // Observer la sortie du mixage en parallèle, sans modifier son trajet.
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function(target, ...args) {
    if (target === this.context.destination) {
      const meter = this.context.createAnalyser(), samples = new Float32Array(meter.fftSize)
      connect.call(this, meter)
      let caughtAt
      setInterval(() => {
        const playing = document.getElementById('scare').hidden
        // Écarter la dernière fenêtre d'analyse qui chevauche la prise.
        if (!playing) {
          caughtAt ??= meter.context.currentTime
          if (meter.context.currentTime - caughtAt < .1) return
        }
        meter.getFloatTimeDomainData(samples)
        const key = playing ? 'playPeak' : 'scarePeak'
        for (const x of samples) log[key] = Math.max(log[key], Math.abs(x))
      }, 20)
    }
    return connect.call(this, target, ...args)
  }
}

async function check(browser, url, failure) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(10000)
  try {
    await page.addInitScript(inject, failure)
    await page.goto(url)
    await page.keyboard.down('Space')
    await page.waitForFunction(() => Number(document.querySelector('#field .walker')?.dataset.distance) > 10)
    await page.locator('#scare strong').waitFor()
    const distance = Number(await page.locator('#scare .walker').getAttribute('data-distance'))
    assert(distance > 30)
    await page.keyboard.up('Space')
    await page.locator('#tag').waitFor()
    const score = await page.locator('#result-title').innerText()
    assert.equal(parseInt(score, 10), Math.floor(distance))
    await page.keyboard.type('ear')
    await page.keyboard.press('Enter')
    await page.locator('#tag-form').waitFor({ state: 'hidden' })
    await page.keyboard.press('Space')
    await page.locator('#title').waitFor()
    assert.match(await page.locator('#home-board').innerText(), /EAR/)
    const log = await page.evaluate(() => window.audioTest)
    assert.deepEqual(errors, [])
    assert(log.refusals > 0)
    if (failure === 'createBuffer(8000 Hz)') {
      assert.equal(log.refusals, 1)
      // Trois voix de l’œil, deux voix par pas et quatre voix pour la peur.
      for (const hz of [76, 46, 104, 156, 710, 96, 530, 814, 1960]) assert(log.startsHz.includes(hz))
      assert(log.playPeak > .01 && log.scarePeak > .1)
    } else if (failure === 'createOscillator') {
      assert(log.playPeak > .01 && log.scarePeak === 0)
    } else {
      assert(log.playPeak === 0 && log.scarePeak === 0)
    }
    return { ...log, distance, scare: true, score, homeTag: 'EAR', errors }
  } catch (error) {
    console.error(failure, errors)
    throw error
  } finally { await page.close() }
}

const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  const url = 'http://127.0.0.1:' + server.httpServer.address().port
  const runs = []
  for (const failure of ['createBuffer(8000 Hz)', 'createOscillator', 'AudioContext'])
    runs.push(await check(browser, url, failure))
  console.log(runs)
  await mkdir(output, { recursive: true })
  await writeFile(output + '/erreurs-audio.json', JSON.stringify({ chrome: browser.version(), runs }, null, 2) + '\n')
} finally {
  await browser?.close()
  await server.close()
}
