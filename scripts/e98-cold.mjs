// Mesurer le premier appui et l'activité du worker sans retarder le départ.
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const out='docs/proofs/E9.8-bis/'
const before=process.argv.includes('--before')
const booth=process.argv.includes('--booth')
const server=await preview({build:{outDir:before?(process.env.E98_BEFORE||'node_modules/.cache/avant-e98bis'):'dist'},preview:{host:'127.0.0.1',port:0}})
let browser
function probe(){
  const gl=WebGLRenderingContext.prototype
  const compile=gl.compileShader, use=gl.useProgram, draw=gl.drawArrays
  let start, linked, first, parallel, gpu
  gl.compileShader=function(...args){
    start??=performance.now()
    return compile.apply(this,args)
  }
  gl.useProgram=function(...args){
    linked=performance.now()
    parallel=!!this.getExtension('KHR_parallel_shader_compile')
    const info=this.getExtension('WEBGL_debug_renderer_info')
    gpu=this.getParameter(info?info.UNMASKED_RENDERER_WEBGL:this.RENDERER)
    return use.apply(this,args)
  }
  gl.drawArrays=function(...args){first??=performance.now();return draw.apply(this,args)}
  const send=self.postMessage.bind(self)
  self.postMessage=(data,options)=>{
    if(data)data.measure={gpu,parallel,compile:linked-start,carve:performance.now()-first}
    first=undefined
    send(data,options)
  }
}
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--use-gl=angle','--disable-background-timer-throttling','--use-angle=d3d11','--force_low_power_gpu']})
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{console.log(m.text())})
  await page.route('**/statue-worker*.js',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:'('+probe.toString()+')();'+await response.text()})
  })
  await page.addInitScript(()=>{
    window.jobs=[]
    window.Worker=class extends Worker{
      constructor(...a){
        super(...a)
        this.addEventListener('error',e=>console.log(e.message,e.lineno))
        this.addEventListener('message',e=>jobs.push({ms:performance.now(),detail:e.data?.detail,...e.data?.measure}))
      }
    }
    Math.random=()=>.5
  })
  // Lancer Chrome sur about:blank. Le chronomètre part à la navigation vers le jeu.
  await page.waitForTimeout(2000)
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port,{waitUntil:'domcontentloaded'})
  if(booth){
    // Même préparation que celle du README sur un profil isolé.
    await page.keyboard.down('Space')
    await page.locator('#tag').waitFor()
    await page.keyboard.up('Space')
    await page.fill('#tag','ICE')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Control+Shift+x')
    await page.locator('#reset button[value="clear"]').click()
    await page.waitForFunction(()=>!document.querySelector('#reset').open && document.querySelector('#title').offsetWidth && !document.querySelector('#home-board tbody tr'))
  }
  const result=await page.evaluate(async booth=>{
    const send=down=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:' ',code:'Space',cancelable:true}))
    const start=performance.now()
    send(true)
    const inputMs=performance.now()-start
    let moving=true, t=performance.now(), first=t
    const frames=[],over50=[]
    let walked=0
    while(t-first<(booth?30500:10500)){
      const next=await new Promise(r=>requestAnimationFrame(()=>r(performance.now())))
      if(next-t>50)over50.push({i:frames.length,dt:next-t,ms:next,distance:document.querySelector('#points').textContent})
      frames.push(next-t)
      t=next
      if(booth)walked=Math.max(walked,parseInt(document.querySelector('#points').textContent)||0)
      const go=!['open','dark'].includes(document.querySelector('#signal').dataset.lid)
      if(go!==moving){send(go);moving=go}
    }
    return {walked:booth?walked:undefined,playing:!document.querySelector('#game').hidden,titleMs:booth?undefined:start,inputMs,firstFrameMs:frames[0],maxMs:Math.max(...frames),fps:frames.length*1000/(t-first),
      over50,jobs,level:document.getElementById('level').textContent}
  },booth)
  if (!before && !result.jobs.length) {
    await page.waitForFunction(()=>jobs.length>0,undefined,{timeout:45000}).catch(()=>{})
    console.log('Réponse tardive',await page.evaluate(()=>jobs))
  }
  console.log({...result,jobs:result.jobs.length})
  if(booth)assert(result.playing && result.walked>200)
  if(!before&&!booth)await page.screenshot({path:out+'cold.png'})
  await writeFile(out+(booth?'booth':before?'baseline':'cold')+'.json',JSON.stringify({chrome:browser.version(),errors,...result},null,2)+'\n')
  assert.deepEqual(errors,[])
  if(!before)assert(result.jobs.length>=5 && result.jobs[0].gpu)
  if(result.titleMs>=1000 || result.maxMs>50)console.warn('Objectif de latence dépassé',result.titleMs,result.maxMs)
} finally { await browser?.close(); await server.close() }
