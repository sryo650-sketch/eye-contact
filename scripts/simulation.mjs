import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

// Deux suites indépendantes pour la perception du joueur et le tirage de l'œil.
function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}
const counts = 1000
const step = 25
const still = new Set()

async function simulate() {
  const loader = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' })
  try {
    const { start, advance } = await loader.ssrLoadModule('/src/engine/game.ts')
    const { openness, pupilCue } = await loader.ssrLoadModule('/src/engine/eye.ts')
    function play(mode, reaction, prudent, index, stride = 0, onStart = false) {
      const eyes = random(0x20e40000 + Math.imul(index, 7919))
      const player = random(0x51700000 + Math.imul(index, 104729))
      const remaining = []
      let game = start(mode, eyes)
      const moving = new Set([game.players[0].key])
      let held = true, intent = true, due = 0, t = 0
      let until = onStart ? stride : 0, previous, blackout = false, cuts = 0
      while (game.stage !== 'result' && t < 900000) {
        const eye = game.eye
        const angle = openness(eye)
        let desired = intent
        if (game.stage === 'play' && eye.lid === 'dark' && previous !== 'dark') cuts++
        if (eye.lid === 'dark') desired = false
        else if (game.stage === 'between') desired = true
        else if (eye.lid === 'open' || (prudent && !game.hard && pupilCue(eye, game.level) >= .42)
          || angle >= (prudent ? .25 : .70)) desired = false
        else if (eye.lid === 'closed' || eye.lid === 'closing' && angle < .25) desired = true
        if (desired !== intent) {
          intent = desired
          const jitter = .75 + .5 * player()
          const lapse = player() < .08 ? 150 + 500 * player() : 0
          due = t + reaction * jitter + lapse
        }
        if (t >= due) held = intent
        // Un pas quand l’œil se détourne. Comparer au joueur qui profite aussi
        // du repos initial de chaque niveau, sans attendre un premier regard.
        if (stride) {
          if (eye.lid === 'closed' && previous && previous !== 'closed') {
            until = previous === 'between' && !onStart ? 0 : t + reaction + stride
          }
          held = game.stage === 'play' && eye.lid === 'closed' && t >= until - stride && t < until
        }
        previous = game.stage === 'play' ? eye.lid : game.stage
        const next = advance(game, step, held ? moving : still, eyes)
        if (next.cues.includes('scare') && next.game.eye.surge) blackout = true
        if (!stride && next.cues.includes('level')) remaining.push(next.game.light / 1000)
        game = next.game
        t += step
      }
      return { remaining, t: t / 1000, level: game.level, out: game.out, blackout, cuts, censored: game.stage !== 'result' }
    }
    return { solo: profiles('solo', play), hard: profiles('hard', play) }
  } finally { await loader.close() }
}

function profiles(mode, play) {
  const rows = []
  const mediumRuns = [], strides = [], withInitialStep = []
  const median = a => { a.sort((x, y) => x - y); const mid = Math.floor(a.length / 2); return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2 }
  for (const reaction of [180, 250, 350]) {
    for (const prudent of [true, false]) {
      const runs = Array.from({ length: counts }, (_, i) => play(mode, reaction, prudent, i))
      if (reaction === 250) mediumRuns.push(...runs)
      const remaining = runs.flatMap(r => r.remaining)
      rows.push({ reaction, style: prudent ? 'prudent' : 'audacieux', games: counts,
        cleared: remaining.length, medianRemainingSec: remaining.length ? +median(remaining).toFixed(2) : null,
        medianSec: +median(runs.map(r => r.t)).toFixed(2), medianLevel: median(runs.map(r => r.level)),
        out: runs.filter(r => r.out).length, blackout: runs.filter(r => r.blackout).length,
        cuts: runs.reduce((n,r) => n+r.cuts,0),
        over180: runs.filter(r => r.t > 180).length, censored900: runs.filter(r => r.censored).length })
    }
  }
  const medium = { games: mediumRuns.length, medianSec: +median(mediumRuns.map(r => r.t)).toFixed(2),
    medianLevel: median(mediumRuns.map(r => r.level)), over180: mediumRuns.filter(r => r.t > 180).length }
  const beginner = rows.find(row => row.reaction === 350 && row.style === 'audacieux')
  const games = rows.reduce((total, row) => total + row.games, 0)
  const over180 = rows.reduce((total, row) => total + row.over180, 0)
  for (const reaction of [180,250]) for (const stride of [350,500,700,900,1100]) {
    for (const onStart of [false,true]) {
      const runs = Array.from({length:counts}, (_,i) => play(mode,reaction,true,i,stride,onStart))
      const table = onStart ? withInitialStep : strides
      table.push({reaction, stride, games:counts, medianSec:median(runs.map(r=>r.t)), maxSec:Math.max(...runs.map(r=>r.t)),
        secondLevel:runs.filter(r=>r.level>1).length, out:runs.filter(r=>r.out).length,
        over60:runs.filter(r=>r.t>60).length,over180:runs.filter(r=>r.t>180).length,censored900:runs.filter(r=>r.censored).length,
        firstOver60:runs.findIndex(r=>r.t>60)})
    }
  }
  const out = rows.reduce((n,r)=>n+r.out,0)
  const blackout = rows.reduce((n,r)=>n+r.blackout,0)
  const cuts = rows.reduce((n,r)=>n+r.cuts,0)
  const safety = {
    petitsPas: [...strides,...withInitialStep].every(row => row.stride <= 900
      ? row.over60 === 0 : row.censored900 / row.games <= .005),
    extinction: out / games < .005,
    coupure: cuts > 0 && blackout / cuts < .05 && rows.every(r => r.blackout / r.cuts < .05),
  }
  console.log({mode,out,blackout,cuts,safety})
  console.table(strides)
  console.table(withInitialStep)
  if (Object.values(safety).includes(false)) process.exitCode = 1
  const criteria = {
    debutant: beginner.medianSec >= 20,
    dureeMediane250: medium.medianSec >= 60 && medium.medianSec <= 120,
    partiesLongues: over180 / games < .05,
  }
  console.log({ mode, medium, games, over180, criteria })
  console.table(rows)
  // Les seuils de durée du solo normal servent de repères comparatifs en HARD.
  if (mode === 'solo' && Object.values(criteria).includes(false)) process.exitCode = 1
  const rates = { outPerGame: out/games, caughtPerGame: blackout/games, caughtPerCut: blackout/cuts }
  return { rows, medium, games, over180, criteria, out, blackout, cuts, rates, strides, withInitialStep, safety }
}

const report = { stepMs: step, gamesPerProfile: counts, ...await simulate() }
const output = process.argv[2] ?? 'docs/proofs/E9.9/simulation.json'
await mkdir(dirname(output), { recursive: true })
await writeFile(output, JSON.stringify(report, null, 2) + '\n')
