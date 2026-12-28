// Depuis la racine, avec Chrome et Playwright. Le navigateur calcule le PCM
// du vrai graphe Web Audio, sans dépendre de la carte son ni du volume système.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output = process.env.WIND_PROOFS || 'docs/proofs/E9.2-bis'

async function measure(seed) {
  const [{ Sound }, { start, advance }, { pupilCue }, { vascularCue }, { SCARE }] = await Promise.all([
    import('/src/audio/sound.ts'), import('/src/engine/game.ts'), import('/src/engine/eye.ts'),
    import('/src/render/eye.ts'), import('/src/engine/settings.ts'),
  ])
  const rate = 48000
  const round = x => Math.round(x * 100) / 100
  const db = power => round(10 * Math.log10(power))
  const sample = t => Math.round(t * rate)
  // Tirage reproductible pour le rapport, sans changer le code du jeu.
  const nativeRandom = crypto.getRandomValues.bind(crypto)
  function seedNoise(seed) {
    crypto.getRandomValues = buffer => {
      // La réverbération solo tire sa graine avant le vent depuis E9.7.
      // Lui donner une graine séparée pour comparer le même vent en duel.
      if (buffer instanceof Uint32Array && buffer.length === 1) {
        buffer[0] = 0x7357
        return buffer
      }
      for (let i = 0; i < buffer.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        buffer[i] = seed >>> 24
      }
      return buffer
    }
  }
  seedNoise(seed)
  function bench(seconds) {
    const audio = new OfflineAudioContext(2, sample(seconds) + 128, rate)
    window.AudioContext = class { constructor() { return audio } }
    const sound = new Sound()
    sound.unlock()
    let rendering
    async function at(t) {
      const pause = audio.suspend(t + .5 / rate)
      if (rendering) await audio.resume()
      else rendering = audio.startRendering()
      await pause
    }
    async function finish() {
      await audio.resume()
      const buffer = await rendering
      return [buffer.getChannelData(0), buffer.getChannelData(1)]
    }
    return { sound, audio, at, finish }
  }
  function rms(pcm, start, end) {
    let power = 0
    for (const channel of pcm) for (let i = sample(start); i < sample(end); i++) power += channel[i] ** 2
    return db(power / (pcm.length * (sample(end) - sample(start))))
  }
  function peak(pcm, start, end, reference) {
    let max = 0
    for (let c = 0; c < pcm.length; c++) for (let i = sample(start); i < sample(end); i++)
      max = Math.max(max, Math.abs(pcm[c][i] - (reference ? reference[c][i] : 0)))
    return max
  }

  // Trois cellules du filtre A, transformée bilinéaire à 48 kHz.
  // Normalisation de chaque cellule à 1 kHz. Valeurs numériques en dBFS,
  // sans étalonnage acoustique de l'appareil.
  function weighting(f1, f2, zero) {
    const pole = f => (rate - Math.PI * f) / (rate + Math.PI * f)
    const p = pole(f1), q = pole(f2)
    const c = Math.cos(2 * Math.PI * 1000 / rate)
    const gain = Math.sqrt((1+p*p-2*p*c) * (1+q*q-2*q*c)) / (2-2*zero*c)
    return [gain, -2*zero*gain, gain, -p-q, p*q]
  }
  const aWeight = [weighting(20.598997, 20.598997, 1), weighting(107.65265, 737.86223, 1),
    weighting(12194.217, 12194.217, -1)]
  // Coupe-bas Butterworth à 250 Hz, 12 dB/octave.
  const k = Math.tan(Math.PI * 250 / rate)
  const hp250 = [1, -2, 1, 2*(k*k-1), 1-Math.SQRT2*k+k*k].map(x => x/(1+Math.SQRT2*k+k*k))
  function filtered(pcm, cells) {
    return pcm.map(channel => {
      const out = Float64Array.from(channel)
      for (const [b0,b1,b2,a1,a2] of cells) {
        let u = 0, v = 0
        for (let i = 0; i < out.length; i++) {
          const x = out[i], y = b0*x + u
          u = b1*x - a1*y + v
          v = b2*x - a2*y
          out[i] = y
        }
      }
      return out
    })
  }
  function measureLevels(pcm, ranges) {
    const weighted = filtered(pcm, aWeight)
    const hp = filtered(pcm, [hp250]), hpWeighted = filtered(weighted, [hp250])
    return Object.fromEntries(Object.entries(ranges).map(([name, [from, to]]) => [name, {
      from, to, rms: rms(pcm, from, to), a: rms(weighted, from, to),
      hp250: rms(hp, from, to), hp250A: rms(hpWeighted, from, to),
    }]))
  }
  function response(hz, cells) {
    const sine = [Float64Array.from({ length: rate }, (_, i) => Math.sin(2*Math.PI*hz*i/rate))]
    return round(rms(filtered(sine, cells), .5, 1) - rms(sine, .5, 1))
  }
  const filtersDb = { a100: response(100, aWeight), a1000: response(1000, aWeight), hp250: response(250, [hp250]) }

  // Niveau des sons en place au premier niveau, chacun seul après le limiteur.
  const cues = bench(3)
  let game = start('solo', () => .5)
  for (let i = 0; i <= 144; i++) {
    if (i) {
      await cues.at(i / 60)
      game = advance(game, 1000 / 60, new Set(), () => .5).game
    }
    cues.sound.update(game, vascularCue(pupilCue(game.eye, 1), 1).pulse)
    if (!i) cues.sound.breeze.gate.gain.cancelScheduledValues(0)
    if (i === 51) cues.sound.bed[0].level.disconnect() // isoler la pulsation
  }
  Math.random = () => .5
  cues.sound.step(0)
  await cues.at(2.6)
  cues.sound.step(.35)
  const sounds = await cues.finish()
  const levels = measureLevels(sounds, {
    rumble: [0, .85], pulse: [.85, 1.5], turn: [1.5, 2.19],
    soloStep: [2.4, 2.485], duelStep: [2.6, 2.685],
    soloAttack: [2.4, 2.415], duelAttack: [2.6, 2.615],
  })

  // Soixante secondes en HARD sans pas. Analyse mono après le limiteur,
  // fenêtre de Blackman, recouvrement de 50 %, moyenne des puissances.
  let sharedDraws = 0
  Math.random = () => { sharedDraws++; return .5 }
  seedNoise(seed)
  const minute = bench(60)
  minute.sound.update(start('hard', () => .5), 0)
  const fft = minute.audio.createAnalyser()
  fft.fftSize = 8192
  fft.smoothingTimeConstant = 0
  minute.sound.master.connect(fft)
  const bins = new Float32Array(fft.frequencyBinCount), power = new Float64Array(bins.length)
  // Part de la bande du sifflement dans chaque seconde du spectre.
  const whistling = Array.from({ length: 60 }, () => ({ range: 0, total: 0 }))
  let windows = 0
  for (let t = fft.fftSize; t < 60 * rate + fft.fftSize / 2; t += fft.fftSize / 2) {
    await minute.at(Math.min(t / rate, 60))
    fft.getFloatFrequencyData(bins)
    const second = whistling[Math.floor((t - fft.fftSize/2) / rate)]
    for (let i = 0; i < bins.length; i++) {
      const p = 10 ** (bins[i] / 10), hz = rate * i / fft.fftSize
      power[i] += p
      second.total += p
      if (hz >= 990 && hz < 1190) second.range += p
    }
    windows++
  }
  const wind = await minute.finish()
  const envelope = Array.from({ length: 60 }, (_, i) => rms(wind, i, i + 1))
  const [left, right] = wind
  let ll = 0, rr = 0, lr = 0
  for (let i = 0; i < 60 * rate; i++) {
    ll += left[i] ** 2; rr += right[i] ** 2; lr += left[i] * right[i]
  }
  const max = Math.max(...power), binHz = rate / fft.fftSize
  const sum = power.reduce((a, b) => a + b)
  const band = (a, b) => round(100 * power.reduce((s, p, i) => s + (i*binHz >= a && i*binHz < b ? p : 0), 0) / sum)
  const spectrum = { seconds: 60, fftSize: fft.fftSize, windows, binHz, strongestHz: round(power.indexOf(max) * binHz),
    percentBelow60Hz: band(0, 60), percent60to300Hz: band(60, 300), percentAbove1kHz: band(1000, rate/2),
    percent300to900Hz: band(300, 900), percent900to1800Hz: band(900, 1800),
    percent990to1190HzBySecond: whistling.map(s => round(100 * s.range / s.total)),
    relativeDbTo2400Hz: Array.from(power.slice(0, Math.ceil(2400 / binHz)), p => db(p / max)) }
  const breeze = { rmsDbfs: rms(wind, 0, 60), loudestSecondDbfs: Math.max(...envelope),
    peakDbfs: db(peak(wind, 0, 60) ** 2), stereoCorrelation: round(lr / Math.sqrt(ll * rr)), envelope }

  const loudest = envelope.indexOf(breeze.loudestSecondDbfs)
  Object.assign(levels, measureLevels(wind, { wind: [0, 60], gust: [loudest, loudest+1] }))

  // Répéter la minute avec d'autres bruits et d'autres rafales. Aucun
  // changement de jeu pendant ces rendus, aucun son de pas en HARD.
  const draws = [{ seed, rmsDbfs: breeze.rmsDbfs, loudestSecondDbfs: breeze.loudestSecondDbfs }]
  for (const other of [1, 2, 3, 4, 5, 6, 7, 12, 52]) {
    seedNoise(other)
    const test = bench(60)
    test.sound.update(start('hard', () => .5), 0)
    const buffer = await test.audio.startRendering()
    const pcm = [buffer.getChannelData(0), buffer.getChannelData(1)]
    draws.push({ seed: other, rmsDbfs: rms(pcm, 0, 60),
      loudestSecondDbfs: Math.max(...Array.from({ length: 60 }, (_, i) => rms(pcm, i, i+1))) })
  }

  // Même bruit injecté trois fois dans des parties aux ouvertures différentes.
  // Seul le bus des autres effets est débranché. L’œil et les pulsations évoluent.
  async function replay(mode, draw) {
    seedNoise(0x9e3779b9)
    const trace = bench(16), openings = []
    trace.sound.mix.disconnect()
    let g = start(mode, () => draw)
    for (let t = 0; t < 16000; t += 50) {
      if (t) {
        await trace.at(t / 1000)
        const next = advance(g, 50, new Set(), () => draw)
        if (next.cues.includes('opening')) openings.push(t)
        g = next.game
      }
      trace.sound.update(g, vascularCue(pupilCue(g.eye, g.level), g.level).pulse)
    }
    return { openings, pcm: await trace.finish() }
  }
  const solo = await replay('solo', .03), hard = await replay('hard', .5), duel = await replay('duel', .95)
  seedNoise(seed)
  const independence = { seconds: 16, openingMs: { solo: solo.openings, hard: hard.openings, duel: duel.openings },
    rmsDbfs: rms(solo.pcm, 0, 16), soloHardMaxDelta: peak(solo.pcm, 0, 16, hard.pcm),
    soloDuelMaxDelta: peak(solo.pcm, 0, 16, duel.pcm), sharedDraws }

  // Prise sans cri pour mesurer la coupure dès le premier échantillon en duel.
  // En solo, comparer le cri complet à celui du même graphe sans vent.
  const gate = bench(9.4), silence = bench(9.4)
  // Garder le même traitement stéréo dans le limiteur du témoin silencieux.
  silence.sound.update(start('hard', () => .5), 0)
  silence.sound.breeze.gate.gain.cancelScheduledValues(0)
  const { sound, at } = gate
  function open(mode) {
    const g = start(mode, () => .5)
    g.eye = { lid: 'open', duration: 1400, elapsed: 500 }
    sound.update(g, 0)
    return g
  }
  function caught(g) {
    const taken = advance(g, 1, new Set([g.players[0].key]), () => .5).game
    sound.update(taken, 0)
    return taken
  }
  await at(.24)
  const race = open('duel')
  await at(1.84); sound.toggle()
  await at(2.24); sound.toggle()
  await at(2.56)
  const taken = caught(race)
  await at(3.664)
  sound.update(advance(taken, SCARE.duel, new Set(), () => .5).game, 0)
  await at(5.2); sound.silence()
  await at(5.88)
  const single = open('solo')
  await at(7.36)
  const lost = caught(single)
  sound.scare()
  await at(9.064)
  sound.update(advance(lost, SCARE.solo, new Set(), () => .5).game, 0)
  await silence.at(7.36)
  silence.sound.scare()
  const live = await gate.finish(), control = await silence.finish()
  const transitions = { titlePeak: peak(live, 0, .24), fadeInDbfs: rms(live, .24, .32),
    playDbfs: rms(live, 1.52, 1.84), mutedPeak: peak(live, 1.84, 2.24), unmutedDbfs: rms(live, 2.24, 2.56),
    duelCaughtPeak: peak(live, 2.56, 3.664), duelResumedDbfs: rms(live, 4.88, 5.2),
    fadeOutDbfs: rms(live, 5.44, 5.52), homePeak: peak(live, 5.552, 5.88),
    soloBeforeDbfs: rms(live, 7.12, 7.36), soloScareMaxDelta: peak(live, 7.36, 9.064, control),
    soloScareDbfs: rms(live, 7.36, 8.48), resultPeak: peak(live, 9.064, 9.4) }
  crypto.getRandomValues = nativeRandom
  return { rate, seed, draws, filtersDb, levelsDbfs: levels, wind: breeze, spectrum, independence, transitions }
}

function chart({ spectrum, wind }) {
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 606" width="980" height="606">
    <title>Vent de la crypte, spectre et niveau sur une minute</title>
    <rect width="980" height="606" fill="#101b26"/>
    <g font-family="Arial,sans-serif" fill="#cfdae2" font-size="14">
    <text x="66" y="40" font-size="24" font-weight="bold">Vent de la crypte</text>
    <text x="914" y="40" text-anchor="end">HARD · 60 s · 48 kHz · sortie Web Audio de Chrome</text>`]
  function plot(title, top, height, values, xmax, dx, ymax, dy, color, offset = 0) {
    parts.push(`<text x="66" y="${top - 20}" font-size="16" fill="${color}">${title}</text>`)
    for (let k = 0; k <= 4; k++) {
      const y = top + k * height / 4
      parts.push(`<path stroke="#334552" d="M66 ${y}h848"/><text x="54" y="${y+5}" text-anchor="end">${ymax-k*dy}</text>`)
    }
    for (let k = 0; k <= 6; k++)
      parts.push(`<text text-anchor="middle" x="${66+848*k/6}" y="${top+height+23}">${xmax*k/6}</text>`)
    const points = values.map((value, i) => {
      const x = 66 + 848 * (i+offset) * dx / xmax
      const y = top + height * Math.min(1, (ymax-value)/(4*dy))
      return x.toFixed(1) + ',' + y.toFixed(1)
    })
    parts.push(`<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${points.join(' ')}"/>`)
  }
  plot('Spectre moyen en Hz · puissance relative au maximum en dB', 108, 190,
    spectrum.relativeDbTo2400Hz, 2400, spectrum.binHz, 0, 15, '#9de3db')
  plot('Temps en secondes · niveau stéréo par seconde en dBFS RMS', 388, 136,
    wind.envelope, 60, 1, -28, 6, '#ffcb85', .5)
  const fr = n => n.toFixed(2).replace('.', ',')
  parts.push(`<text x="66" y="585">${fr(spectrum.percent300to900Hz)} % de l’énergie entre 300 et 900 Hz</text>
    <text x="914" y="585" text-anchor="end">Niveau moyen sur la minute  ${fr(wind.rmsDbfs)} dBFS RMS</text>
    </g></svg>`)
  return parts.join('\n') + '\n'
}

const server = await createServer({ base: '/', server: { host: '127.0.0.1', port: 0 } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  const page = await browser.newPage()
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  await page.route(url, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url)
  const result = await page.evaluate(measure, Number(process.env.WIND_SEED || 92))
  const { levelsDbfs, wind, spectrum, independence, transitions } = result
  console.table(levelsDbfs)
  console.table(result.draws)
  const { a100, a1000, hp250 } = result.filtersDb
  assert(Math.abs(a100 + 19.14) < .05 && Math.abs(a1000) < .01 && Math.abs(hp250 + 3.01) < .01)
  console.log({ wind: { ...wind, envelope: undefined },
    spectrum: { ...spectrum, relativeDbTo2400Hz: undefined, percent990to1190HzBySecond: undefined }, independence, transitions })
  assert(wind.envelope.every(Number.isFinite))
  for (const draw of result.draws) {
    assert(draw.rmsDbfs >= -38 && draw.rmsDbfs <= -36)
    assert(Math.abs(draw.loudestSecondDbfs + 31) < 2)
  }
  for (const key of ['rumble', 'pulse', 'turn', 'soloAttack', 'duelAttack'])
    assert(levelsDbfs[key].rms > wind.loudestSecondDbfs)
  assert(levelsDbfs.wind.hp250 > -43)
  const whistling = spectrum.percent990to1190HzBySecond
  const quiet = whistling.filter((_, i) => wind.envelope[i] < -40)
  const gusts = whistling.filter((_, i) => wind.envelope[i] > -34)
  const mean = values => values.reduce((a, b) => a+b, 0) / values.length
  assert(mean(gusts) > mean(quiet))
  console.log('990–1190 Hz, part moyenne en %', { quiet: mean(quiet), gusts: mean(gusts) })
  assert(wind.stereoCorrelation > .7 && wind.stereoCorrelation < .99)
  assert(spectrum.percent60to300Hz > 30 && spectrum.percent300to900Hz > 20)
  assert.notDeepEqual(independence.openingMs.solo, independence.openingMs.hard)
  assert.notDeepEqual(independence.openingMs.solo, independence.openingMs.duel)
  assert(independence.rmsDbfs > -60)
  assert.equal(independence.soloHardMaxDelta, 0)
  assert.equal(independence.soloDuelMaxDelta, 0)
  assert.equal(independence.sharedDraws, 0)
  const t = transitions
  for (const sample of [t.titlePeak, t.mutedPeak, t.duelCaughtPeak, t.homePeak, t.resultPeak]) assert.equal(sample, 0)
  assert(t.fadeInDbfs < t.playDbfs - 12 && t.fadeOutDbfs < t.duelResumedDbfs - 6)
  for (const level of [t.playDbfs, t.unmutedDbfs, t.duelResumedDbfs, t.soloBeforeDbfs]) assert(level > -60)
  assert(t.soloScareDbfs > -30 && t.soloScareMaxDelta < 1e-6)
  await mkdir(output, { recursive: true })
  await writeFile(output + '/vent.json', JSON.stringify({ chrome: browser.version(), ...result }, null, 2) + '\n')
  await writeFile(output + '/vent.svg', chart(result))
} finally {
  await browser?.close()
  await server.close()
}
