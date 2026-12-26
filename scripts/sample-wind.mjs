// Écoute locale du mix du jeu, sans normalisation ni traitement de sortie.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output = process.env.WIND_SAMPLES || 'docs/video-raw'
const rate = 48000, seconds = 20

async function sample({ mode, rate, seconds }) {
  const [{ Sound }, { PlayView }, { start, advance }, { pupilCue }, { vascularCue }] = await Promise.all([
    import('/src/audio/sound.ts'), import('/src/render/play.ts'), import('/src/engine/game.ts'),
    import('/src/engine/eye.ts'), import('/src/render/eye.ts'),
  ])
  const audio = new OfflineAudioContext(2, rate * seconds, rate)
  window.AudioContext = class { constructor() { return audio } }
  const sound = new Sound()
  sound.unlock()

  // Même graine du moteur et mêmes appuis de P1 dans les trois essais.
  // Le bruit du vent et les petites variations de pas gardent leur hasard propre.
  let seed = 32
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const walks = [[144,1088], [4080,5872], [9632,11248], [15184,16736]]
  const openings = [], steps = [[], []]
  let game = start(mode, random)
  Object.defineProperty(performance, 'now', { value: () => audio.currentTime * 1000 })
  const view = new PlayView({ draw() {} }, pan => {
    steps[pan > 0 ? 1 : 0].push(Math.round(performance.now()))
    sound.step(pan)
  })
  document.querySelector('#title').hidden = true
  document.querySelector('#game').hidden = false
  view.setup(game)
  const held = new Set()
  view.draw(game, held)

  // À 48 kHz, 16 ms font exactement six blocs de 128 échantillons.
  // Les contacts sont déclenchés par le dessin des semelles du jeu.
  let rendering
  for (let ms = 16; ms <= 19600; ms += 16) {
    const pause = audio.suspend(ms / 1000 + .5 / rate)
    if (rendering) await audio.resume()
    else rendering = audio.startRendering()
    await pause
    held.clear()
    game.players.forEach((p, i) => {
      const t = ms - 16 - i * 224
      if (walks.some(([from,to]) => from <= t && t < to)) held.add(p.key)
    })
    const next = advance(game, 16, held, random)
    game = next.game
    if (next.cues.includes('opening')) openings.push(ms)
    if (game.stage !== 'play') throw Error('Partie interrompue à ' + ms + ' ms')
    sound.update(game, vascularCue(pupilCue(game.eye, game.level), game.level).pulse)
    view.draw(game, held)
  }
  sound.silence() // Fondu normal de retour au titre.
  await audio.resume()
  const rendered = await rendering
  const left = rendered.getChannelData(0), right = rendered.getChannelData(1)
  const pcm = new Uint8Array(rendered.length * 4), data = new DataView(pcm.buffer)
  let peak = 0, power = 0, stereo = 0
  for (let i = 0; i < rendered.length; i++) {
    const l = left[i], r = right[i]
    peak = Math.max(peak, Math.abs(l), Math.abs(r))
    power += l*l + r*r
    stereo += (l-r)**2
    data.setInt16(i*4, Math.round(32768*l), true)
    data.setInt16(i*4+2, Math.round(32768*r), true)
  }
  const rmsDbfs = 10 * Math.log10(power / (2 * rendered.length))
  return { pcm: pcm.toBase64(), peak, rmsDbfs, stereo, openings, steps }
}

function wav(pcm) {
  const header = Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(36 + pcm.length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(2, 22)
  header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate * 4, 28)
  header.writeUInt16LE(4, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}

const server = await createServer({ base: '/', server: { host: '127.0.0.1', port: 0 } })
let browser
try {
  await mkdir(output, { recursive: true })
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  for (const mode of ['solo', 'hard', 'duel']) {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } })
    await page.addInitScript(() => { window.requestAnimationFrame = () => 1 })
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
    const result = await page.evaluate(sample, { mode, rate, seconds })
    await page.close()
    const { peak, rmsDbfs, stereo, openings, steps: [first, second] } = result
    assert(peak > 0 && peak < 32767 / 32768 && stereo > 0)
    assert.equal(openings.length, 4)
    assert.equal(first.length, 12)
    assert.deepEqual(second, mode === 'duel' ? first.map(t => t + 224) : [])
    const pcm = Buffer.from(result.pcm, 'base64')
    assert.equal(pcm.length, seconds * rate * 4)
    assert(pcm.subarray(-480 * 4).every(byte => byte === 0))
    const file = output + '/E9.2-bis-' + mode + '.wav'
    await writeFile(file, wav(pcm))
    console.log(file, { rate, seconds, rmsDbfs, peak, openings, steps: [first.length, second.length] })
  }
} finally {
  await browser?.close()
  await server.close()
}
