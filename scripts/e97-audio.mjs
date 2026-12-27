// Mesurer le mix stéréo, sans le microphone ni le volume du système.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const server = await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
let browser
try {
  await server.listen()
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH})
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0])
  const report = await page.evaluate(async () => {
    const { Sound } = await import('/src/audio/sound.ts')
    const { start } = await import('/src/engine/game.ts')
    const rate = 48000
    const render = async (hard,action) => {
      const ctx = new OfflineAudioContext(2,rate*4,rate)
      const audio = new Proxy(ctx,{get(target,key) {
        if (key === 'resume') return async () => {}
        const value = Reflect.get(target,key,target)
        return typeof value === 'function' ? value.bind(target) : value
      }})
      window.AudioContext = class { constructor() { return audio } }
      const sound = new Sound()
      sound.unlock()
      const game = start(hard?'hard':'solo',()=>.5)
      game.eye.lid = 'dark'
      sound.update(game,0)
      if (hard && action!=='cut') {
        game.eye.lid='open'
        sound.update(game,0)
        // Isoler le nouveau son du vent qui revient.
        sound.fadeWind(false,0)
      }
      if (action === 'scare') sound.scare()
      else if (action === 'cut') sound.cut(hard)
      else sound.lights(action !== 'away')
      const stop = action === 'silence' ? ctx.suspend(.16) : null
      const rendering = ctx.startRendering()
      if (stop) {
        await stop
        sound.silence()
        await ctx.resume()
      }
      const pcm = await rendering
      const l = pcm.getChannelData(0), r = pcm.getChannelData(1)
      let peak=0, energy=0, sum=0, max=0, tail=0
      const block=rate/10
      for (let i=0;i<l.length;i++) {
        const e=(l[i]**2+r[i]**2)/2
        energy+=e
        sum+=e
        if (i%block===block-1) { max=Math.max(max,sum); sum=0 }
        peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
        if (i>rate*.18) tail=Math.max(tail,Math.abs(l[i]),Math.abs(r[i]))
      }
      return {rms:Math.sqrt(energy/l.length),max100ms:Math.sqrt(max/block),peak,tail}
    }
    const scare = await render(false,'scare')
    const samples=[]
    for (const hard of [false,true]) for (const action of ['cut','lights','away','silence']) {
      const runs=[]
      for(let i=0;i<(action==='lights'||action==='cut'&&!hard ? 64 : 1);i++) runs.push(await render(hard,action))
      const maxima=Object.fromEntries(Object.keys(scare).map(k=>[k,Math.max(...runs.map(r=>r[k]))]))
      samples.push({hard,action,count:runs.length,...maxima})
    }
    return {rate,seconds:4,scare,samples}
  })
  console.log(report.scare)
  console.table(report.samples)
  for(const s of report.samples) {
    assert(s.rms < report.scare.rms && s.max100ms < report.scare.max100ms)
    if(s.action==='away'||s.action==='cut'&&s.hard) assert.equal(s.peak,0)
    else assert(s.peak>0)
    if(s.action==='silence') assert.equal(s.tail,0)
  }
  await writeFile('docs/proofs/E9.7/audio.json',JSON.stringify({chrome:browser.version(),...report},null,2)+'\n')
} finally { await browser?.close(); await server.close() }
