import assert from 'node:assert/strict'
import { chromium, chrome, serve, save, clock, go, settled } from './e98-run.mjs'

// Les niveaux 1 à 7 sont franchis au clavier en temps simulé. Le niveau 8
// suit les vrais rafraîchissements du navigateur, sans capture ni lecture GPU.
const results=[]
for(const dir of [process.argv[2]||process.env.E98_BEFORE||'node_modules/.cache/avant-e98','dist']){
  const {url,stop}=await serve(dir)
  let browser
  try {
    browser=await chromium.launch(chrome)
    const page=await browser.newPage({viewport:{width:480,height:270}})
    await page.addInitScript(clock,{crowd:true})
    await page.goto(url)
    await page.keyboard.press('Space')
    for(let i=2;i<=8;i++)await go(page,i)
    await page.setViewportSize({width:1920,height:1080})
    await settled(page)
    const data=await page.evaluate(async()=>{
      step(0)
      const gl=document.querySelector('#scene .crypt-surface').getContext('webgl')
      const info=gl.getExtension('WEBGL_debug_renderer_info')
      const gpu=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
      const samples={walk:[],gaze:[],other:[]}
      const next=()=>new Promise(resolve=>nativeFrame(()=>resolve(real())))
      let last=await next(), start=last
      while(last-start<23000&&!cleared()){
        const state=lid()
        const walk=!['open','dark'].includes(state)
        move(walk)
        const now=await next()
        const dt=now-last
        samples[walk?'walk':state==='open'?'gaze':'other'].push(dt)
        step(dt)
        last=now
      }
      const stats=a=>a.length && ({frames:a.length,fps:+(a.length*1000/a.reduce((s,n)=>s+n,0)).toFixed(2),
        p95ms:a.sort((x,y)=>x-y)[Math.floor(.95*a.length)],maxMs:a.at(-1),over50:a.filter(t=>t>50).length})
      return {gpu,width:gl.canvas.width,entry:document.querySelector('script[type=module]').src.split('/').pop(),
        cleared:cleared(),level:levelNo(),cache,walk:stats(samples.walk),gaze:stats(samples.gaze),other:stats(samples.other)}
    })
    console.log(data)
    assert(data.cleared&&data.level===8&&data.width===1920&&data.gaze.frames>0)
    if(dir==='dist')assert.equal(data.cache.levels[8],57)
    results.push({chrome:browser.version(),...data})
  } finally {await browser?.close();await stop()}
}
const delta={}
for(const phase of ['walk','gaze'])delta[phase]=+(100*(results[1][phase].fps/results[0][phase].fps-1)).toFixed(2)
console.log(delta)
await save('fps',{results,delta})
