// Même parcours au premier niveau, sur deux builds servis successivement.
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const [outDir, label] = process.argv.slice(2)
const server = await preview({ build: { outDir }, preview: { host:'127.0.0.1', port:0 } })
let browser
try {
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--enable-gpu','--use-angle=d3d11','--force_low_power_gpu']})
  const runs = []
  for (const mode of ['solo','hard']) {
    const page = await browser.newPage({viewport:{width:1920,height:1080}})
    await page.addInitScript(() => { Math.random = () => .5 })
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    const run = await page.evaluate(async mode => {
      const key = mode === 'solo' ? ' ' : 'h'
      const input = down => dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
        {key,code:key===' '?'Space':'KeyH',bubbles:true,cancelable:true}))
      input(true)
      input(false)
      const surface = document.querySelector('#scene .crypt-surface')
      const gl = surface.getContext('webgl'), info = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
      let draws = 0
      const draw = gl.drawArrays.bind(gl)
      gl.drawArrays = (...args) => { draws++; draw(...args) }
      const next = () => new Promise(resolve => requestAnimationFrame(resolve))
      const walker = document.querySelector('#field .walker')
      let last = await next(), start = last, held = false
      const samples = { still:[], moving:[] }
      let staticDraws = 0
      while (last-start < 16000) {
        const before = draws, t = await next()
        if (last-start >= 2000) {
          samples[held?'moving':'still'].push(t-last)
          if (!held) staticDraws += draws-before
        }
        const move = t-start >= 8500 && document.querySelector('#signal').dataset.lid !== 'open'
        if (held !== move) { input(move); held = move }
        last = t
      }
      const stats = a => ({ frames:a.length, fps:+(1000*a.length/a.reduce((s,n)=>s+n,0)).toFixed(2),
        p95ms:+a.sort((x,y)=>x-y)[Math.floor(.95*a.length)].toFixed(2) })
      return { mode, gpu, width:surface.width, entry:document.querySelector('script[type=module]').src.split('/').pop(),
        still:stats(samples.still), moving:stats(samples.moving), staticDraws, distance:+walker.dataset.distance }
    }, mode)
    console.log(run)
    assert(run.distance > 0 && run.width === 1920)
    runs.push(run)
    await page.close()
  }
  await writeFile('docs/proofs/E9.7/'+label+'.json',JSON.stringify({browser:browser.version(),runs},null,2)+'\n')
} finally { await browser?.close(); await server.close() }
