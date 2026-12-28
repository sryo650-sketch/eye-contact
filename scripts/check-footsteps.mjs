// Mesure les semelles dessinées et la sortie PCM du synthétiseur, sans micro.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output = 'docs/proofs/E6.1'
async function measure(mode) {
  const [{ Sound }, { PlayView }, { start }, { SPEED }] = await Promise.all([
    import('/src/audio/sound.ts'), import('/src/render/play.ts'),
    import('/src/engine/game.ts'), import('/src/engine/settings.ts'),
  ])
  const rate = 48000
  const audio = new OfflineAudioContext(2,rate*6,rate)
  // Le banc de mesure avance le graphe par blocs, indépendamment du temps CPU.
  window.AudioContext = class { constructor() {
    return new Proxy(audio,{get(target,key) {
      if (key === 'resume') return async () => {}
      const value = Reflect.get(target,key,target)
      return typeof value === 'function' ? value.bind(target) : value
    }})
  }}
  const sound = new Sound()
  sound.unlock()
  let time = 0
  Object.defineProperty(performance,'now',{value:() => time})
  const game = start(mode,() => .5)
  const commands = [], contacts = []
  const view = new PlayView({draw(){}}, pan => {
    commands.push({pan,time:audio.currentTime*1000})
    sound.step(pan)
  })
  document.getElementById('game').hidden = false
  document.getElementById('title').hidden = true
  view.setup(game)
  const held = new Set()
  for (const [player,canvas] of [...document.querySelectorAll('#field .walker')].entries()) {
    const ctx = canvas.getContext('2d')
    const ground = [], airborne = [false,false]
    let leg = 0
    const ellipse = ctx.ellipse, fill = ctx.fill
    ctx.ellipse = function(...args) {
      if (args[2]===3.8 && args[3]===.73) ground.push(this.getTransform().f)
      return ellipse.apply(this,args)
    }
    ctx.fill = function(...args) {
      if (this.fillStyle === '#101920') {
        const height = ground.shift() - this.getTransform().f
        const lifted = height > .00001
        const walking = held.has(game.players[player].key)
        if (walking && airborne[leg] && !lifted) contacts.push({player:player+1,leg,time})
        airborne[leg] = walking && lifted
        leg = 1-leg
      }
      return fill.apply(this,args)
    }
  }
  let rendering
  // Trajectoires imposées pour isoler cinq secondes de marche hors des phases de peur.
  for (let frame=0; frame<=330; frame++) {
    time = frame*1000/60
    if (frame) {
      const pause = audio.suspend(time/1000)
      if (rendering) await audio.resume()
      else rendering = audio.startRendering()
      await pause
    }
    held.clear()
    game.players.forEach((p,i) => {
      const begin = i===1 ? 150 : 0
      const end = mode==='duel' && i===0 ? 2000 : 5000
      p.distance = SPEED * Math.max(0,Math.min(time,end)-begin)
      if (time>=begin && time<end) held.add(p.key)
    })
    view.draw(game,held,time)
  }
  await audio.resume()
  const buffer = await rendering
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
  const onsets = []
  let previous = -rate
  for (let i=0;i<left.length;i++) {
    if (Math.max(Math.abs(left[i]),Math.abs(right[i]))<=.00001) continue
    if (i-previous>.025*rate) onsets.push({sample:i,left:0,right:0})
    const onset = onsets.at(-1)
    onset.left += left[i]**2
    onset.right += right[i]**2
    previous = i
  }
  if (contacts.length!==commands.length || commands.length!==onsets.length)
    throw Error(JSON.stringify({contacts,commands,onsets}))
  const round = x => Math.round(x*1000)/1000
  return contacts.map((contact,i) => {
    const {sample,left,right} = onsets[i]
    return {player:contact.player,foot:contact.leg===0?'L':'R',contactMs:round(contact.time),
      triggerMs:round(commands[i].time),pcmMs:round(sample/rate*1000),
      deltaMs:round(sample/rate*1000-contact.time),pan:commands[i].pan,
      leftOverRightRms:round(Math.sqrt(left/right))}
  })
}

const server = await createServer({base:'/',server:{host:'127.0.0.1',port:0}})
let browser
try {
  await server.listen()
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
  const reports = {}
  for (const mode of ['solo','hard','duel']) {
    const page = await browser.newPage({viewport:{width:640,height:360}})
    await page.addInitScript(() => {window.requestAnimationFrame = () => 1})
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    const rows = await page.evaluate(measure,mode)
    for (const row of rows) {
      assert(Math.abs(row.deltaMs)<20 && Math.abs(row.triggerMs-row.contactMs)<20)
      if (mode==='duel') {
        assert(row.player===1 ? row.leftOverRightRms>1.1 : row.leftOverRightRms<.9)
        assert(row.contactMs < (row.player===1 ? 2000 : 5000))
      } else assert(Math.abs(row.leftOverRightRms-1)<.001)
    }
    if (mode==='duel') {
      assert.equal(rows.filter(row=>row.player===1).length,4)
      assert.equal(rows.filter(row=>row.player===2).length,10)
    } else assert.equal(rows.length,10)
    reports[mode]=rows
    await page.close()
  }
  await mkdir(output,{recursive:true})
  await writeFile(output+'/contacts.json',JSON.stringify({fps:60,hz:48000,walkingMs:5000,reports},null,2)+'\n')
  for (const [mode,rows] of Object.entries(reports))
    console.log(mode, rows.length, 'contacts, écart PCM maximal', Math.max(...rows.map(r=>Math.abs(r.deltaMs))), 'ms')
} finally { await browser?.close(); await server.close() }
