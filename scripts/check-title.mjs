// Contrôle du build local, dans un profil Chrome jetable.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output = 'docs/proofs/E7.2'
const base = '/eye-contact/'
const server = await preview({base, preview: {host: '127.0.0.1', port: 0}})
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
let browser

async function contrast(page) {
  const ranges = await page.evaluate(() => {
    const nodes = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT)
    const result = []
    while (nodes.nextNode()) {
      const node = nodes.currentNode
      if (!node.textContent.trim() || !node.parentElement.closest('#title,.bar')) continue
      const range = document.createRange()
      // Les espaces de « Hold » touchent la bordure du raccourci H.
      // Mesurer le fond du texte, sans la bordure du bouton voisin.
      range.setStart(node,node.textContent.length-node.textContent.trimStart().length)
      range.setEnd(node,node.textContent.trimEnd().length)
      const style = getComputedStyle(node.parentElement)
      for (const rect of range.getClientRects()) {
        if (rect.width && rect.height) result.push({text:node.textContent.trim(), color:style.color,
          fontPx:parseFloat(style.fontSize), x:Math.floor(rect.left), y:Math.floor(rect.top),
          right:Math.ceil(rect.right), bottom:Math.ceil(rect.bottom)})
      }
    }
    return result
  })
  const mask = await page.addStyleTag({content:'main * {-webkit-text-fill-color:transparent!important;text-shadow:none!important}'})
  const background = await page.screenshot()
  await mask.evaluate(element => element.remove())
  return page.evaluate(async ({ranges, image}) => {
    const blob = await (await fetch('data:image/png;base64,' + image)).blob()
    const bitmap = await createImageBitmap(blob)
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')
    context.drawImage(bitmap, 0, 0)
    function luminance(rgb) {
      return rgb.map(v => v/255).map(v => v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4)
        .reduce((sum,v,i) => sum + v*[.2126,.7152,.0722][i],0)
    }
    return ranges.map(({text,color,fontPx,x,y,right,bottom}) => {
      const fg = luminance(color.match(/\d+/g).map(Number))
      const pixels = context.getImageData(x,y,right-x,bottom-y).data
      let min = Infinity
      for (let i=0; i<pixels.length; i+=4) {
        const bg = luminance([pixels[i],pixels[i+1],pixels[i+2]])
        min = Math.min(min,(Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05))
      }
      return {text,fontPx,ratio:+min.toFixed(2)}
    })
  }, {ranges, image:background.toString('base64')})
}

async function cadence(page, throttle) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:throttle})
  const report = await page.evaluate(async () => {
    const next = () => new Promise(resolve => requestAnimationFrame(resolve))
    const eye = document.querySelector('#cover-eye')
    const gl = eye.querySelector('canvas').getContext('webgl')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const warm = await next()
    while ((await next()) - warm < 1500) { /* Échauffement du rendu. */ }
    const start = await next()
    let last = start, bin = start, count = 0, frames = 0, alwaysVisible = true
    const bins = [], gestures = new Set()
    while (last-start < 12000) {
      last = await next()
      frames++
      count++
      gestures.add(eye.dataset.gesture)
      alwaysVisible &&= document.querySelector('#home-board tbody').checkVisibility()
        && document.querySelector('#solo').checkVisibility() && document.querySelector('#duel').checkVisibility()
      if (last-bin >= 1000) {
        bins.push(+(count*1000/(last-bin)).toFixed(2))
        count = 0
        bin = last
      }
    }
    return {gpu:gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
      viewport:[innerWidth,innerHeight],globePx:gl.drawingBufferWidth,frames,ms:last-start,
      fps:+(frames*1000/(last-start)).toFixed(2),bins,gestures:[...gestures],alwaysVisible}
  })
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})
  await cdp.detach()
  assert(report.alwaysVisible && report.gestures.length >= 2)
  assert(Math.min(...report.bins) >= (throttle === 1 ? 60 : 50))
  return {throttle,...report}
}

try {
  await mkdir(output,{recursive:true})
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--enable-gpu','--use-angle=d3d11','--force_low_power_gpu']})
  const page = await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'})
  const errors = [], external = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.context().route(/^https?:/, route => {
    if (new URL(route.request().url()).origin === origin) return route.continue()
    external.push(route.request().url())
    return route.abort()
  })
  await page.goto(origin+base)
  await page.evaluate(() => document.fonts.ready)
  assert(await page.evaluate(() => [...document.fonts].some(f => f.family.includes('Archivo Black') && f.status === 'loaded')))
  assert(await page.locator('.cover-scene .crypt-surface').isVisible())
  assert(await page.getByText('No scores yet today.').isVisible())
  await page.screenshot({path:output+'/accueil-repos.png'})
  const empty = await contrast(page)
  // Les trois entrées sont des données de démonstration propres au profil de capture.
  await page.evaluate(() => {
    const date = new Date(), pad = n => String(n).padStart(2,'0')
    const day = [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-')
    const top = [['ASH',8,92,10485],['ION',6,86,7920],['NYX',5,79,6450]].map(([tag,level,nerve,score]) =>
      ({id:tag,mode:'solo',tag,level,nerve,score}))
    localStorage.setItem('the-eye:day:'+day,JSON.stringify({top,last:top[0]}))
  })
  await page.reload()
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('#home-board tbody tr').count(),3)
  assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight))
  await page.screenshot({path:output+'/accueil-top3.png'})
  const filled = await contrast(page)
  assert([...empty,...filled].every(r => r.ratio >= 4.5))
  await page.emulateMedia({reducedMotion:'no-preference'})
  const fps = []
  for (const throttle of [1,4]) fps.push(await cadence(page,throttle))
  for (const [key,players] of [['Space',1],['a',2],['l',2],['h',1]]) {
    await page.keyboard.press(key)
    assert.equal(await page.locator('#field .walker').count(),players)
    await page.keyboard.press('Escape')
  }
  await page.keyboard.press('Control+Shift+k')
  for (const key of ['d','ArrowRight']) {
    await page.keyboard.press(key)
    assert.equal(await page.locator('#field .walker').count(),2)
    await page.keyboard.press('Escape')
  }
  for (const [id,players] of [['solo',1],['duel',2]]) {
    await page.locator('#'+id).click()
    assert.equal(await page.locator('#field .walker').count(),players)
    await page.keyboard.press('Escape')
  }
  await page.keyboard.press('m')
  assert(await page.getByText('Sound off').isVisible())
  await page.keyboard.press('f')
  assert(await page.evaluate(() => Boolean(document.fullscreenElement)))
  await page.keyboard.press('f')
  await page.setViewportSize({width:360,height:740})
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors,[])
  assert.deepEqual(external,[])
  await writeFile(output+'/accueil.json', JSON.stringify({chrome:browser.version(),empty,filled,fps,external,errors},null,2)+'\n')
  console.log(fps)
} finally {
  await browser?.close()
  await server.close()
}
