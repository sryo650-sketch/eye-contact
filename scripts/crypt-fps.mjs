import {createRequire} from 'node:module'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {preview} from 'vite'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const server=await preview({preview:{host:'127.0.0.1',port:0}})
let browser
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--use-angle=d3d11','--force_low_power_gpu']})
  const results=[]
  for(const throttle of [1,4])for(const mode of ['solo','duel']){
    const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:throttle})
    const data=await page.evaluate(async(mode)=>{
      const keys=mode==='duel'?['a','l']:[' ']
      const send=(key,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{
        key,code:key===' '?'Space':'Key'+key.toUpperCase(),bubbles:true,cancelable:true}))
      keys.forEach(k=>send(k,true))
      const surface=document.querySelector('#scene .crypt-surface')
      const gl=surface.getContext('webgl'), info=gl.getExtension('WEBGL_debug_renderer_info')
      const gpu=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
      let held=true
      const samples=[]
      const next = () => new Promise(resolve=>requestAnimationFrame(resolve))
      // Échauffer les deux rendus, puis chronométrer de vraies images consécutives.
      const warm=await next()
      let last=warm,first=warm,previous=0
      while(last-first<10000 || first===warm){
        const t=await next()
        const distance=Number(document.querySelector('#field .walker').dataset.distance)
        const lid=document.querySelector('#signal').dataset.lid
        const safe=lid!=='open'
        if(safe!==held){keys.forEach(k=>send(k,safe));held=safe}
        if(t-warm>=1700){
          if(first===warm)first=t
          else samples.push({dt:t-last,moving:distance!==previous})
        }
        last=t;previous=distance
      }
      keys.forEach(k=>send(k,false))
      const moving=samples.filter(s=>s.moving)
      const rate=s=>+(s.length*1000/s.reduce((v,r)=>v+r.dt,0)).toFixed(2)
      const bins=[]
      for(let ms=0,count=0,i=0;i<samples.length;i++){
        ms+=samples[i].dt;count++
        if(ms>=1000){bins.push(+(count*1000/ms).toFixed(2));ms=0;count=0}
      }
      return {gpu,width:innerWidth,height:innerHeight,drawingWidth:surface.width,
        frames:samples.length,ms:last-first,fps:rate(samples),movingFrames:moving.length,movingFps:rate(moving),oneSecondBins:bins}
    },mode)
    results.push({throttle,mode,...data})
    console.log(JSON.stringify(results.at(-1)))
    assert(data.movingFrames>100 && data.drawingWidth===1920)
    assert(Math.min(data.movingFps,...data.oneSecondBins)>=(throttle===1?60:50))
    await page.close()
  }
  await writeFile((process.env.CRYPT_PROOFS || 'docs/proofs/E7')+'/cadence.json',JSON.stringify({browser:browser.version(),results},null,2)+'\n')
}finally{await browser?.close();await server.close()}
