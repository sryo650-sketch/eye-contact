// Capture E7.3 rejouée à l’identique, puis mesure isolée de l’effet de la brume sur la ligne.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'

const output='docs/proofs/E7.4'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const reference=process.env.MIST_REFERENCE_DIST
const server=await preview({build:{outDir:reference || 'dist'},preview:{host:'127.0.0.1',port:0}})
let browser

function clock() {
  let queue=[], now=0, seed=1209
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.defineProperty(performance,'now',{value:()=>now})
  window.requestAnimationFrame=cb=>queue.push(cb)
  window.tick=()=>{
    now+=1000/60
    const pending=queue
    queue=[]
    pending.forEach(cb=>cb(now))
  }
}

function inspectCapture() {
  for(let n=0;n<60;n++)window.tick()
  const layer=document.querySelector('#scene .ground-mist'),gl=layer.getContext('webgl')
  const opacity=Number(getComputedStyle(layer).opacity), W=layer.width,H=layer.height
  const pixels=new Uint8Array(W*H*4)
  gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  const region=[]
  let foregroundMax=0
  for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
    const alpha=opacity*pixels[(y*W+x)*4+3]/255
    if(x>.1*W && x<.9*W && y<H*.70)region.push(alpha)
    if((y+.5)*.58/H<.2)foregroundMax=Math.max(foregroundMax,alpha)
  }
  region.sort((a,b)=>a-b)
  return {ms:Math.round(performance.now()),distances:[...document.querySelectorAll('#field .walker')].map(e=>Number(e.dataset.distance)),
    p99:region[Math.floor(.99*region.length)],p95:region[Math.floor(.95*region.length)],maximum:region.at(-1),foregroundMax}
}

function scan(mode) {
  const send=(key,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
    {key,code:key===' '?'Space':'Key'+key.toUpperCase(),bubbles:true,cancelable:true}))
  const keys=mode==='solo'?[' ']:['a','l']
  keys.forEach(k=>send(k,true))
  const floor=document.querySelector('#scene .crypt-surface'), mist=document.querySelector('#scene .ground-mist')
  const gl=mist.getContext('webgl'), program=gl.getParameter(gl.CURRENT_PROGRAM)
  const cameraLoc=gl.getUniformLocation(program,'camera'), timeLoc=gl.getUniformLocation(program,'time')
  const count=gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)/32
  const W=floor.width,H=floor.height, fogTop=mist.getBoundingClientRect().top
  const opacity=Number(getComputedStyle(mist).opacity)
  const stripe=document.createElement('canvas')
  stripe.width=W
  stripe.height=Math.ceil(.12*H)
  const ctx=stripe.getContext('2d',{willReadFrequently:true})
  const weights=[.2126,.7152,.0722]
  const linear=Array.from({length:256},(_,i)=>{
    const v=i/255
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
  })
  const Y=(data,i)=>weights[0]*linear[data[i]]+weights[1]*linear[data[i+1]]+weights[2]*linear[data[i+2]]
  const contrast=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
  const rows=[]
  let held=true, nextMeter=0
  for(let frame=0;frame<5000 && nextMeter<=100;frame++) {
    const safe=frame>0 && document.querySelector('#signal').dataset.lid!=='open'
    if(safe!==held){keys.forEach(k=>send(k,safe));held=safe}
    window.tick()
    const runner=document.querySelector('#field .walker')
    const distance=Number(runner.dataset.distance)
    if(distance<nextMeter)continue
    nextMeter++
    const [follow,back,bob]=gl.getUniform(program,cameraLoc)
    const yAt=z=>Math.floor(H*(.50+bob+.425*back/(back+z-follow)))
    const y1=yAt(1.014), y2=yAt(.986)
    const above=Math.min(y1-2,yAt(1.035)), below=Math.max(y2+2,yAt(.965))
    const height=below-above+1
    if(height>stripe.height || above<0 || below>=H)throw Error('Bande de mesure hors cadre')
    const centerScale=back/(back+1-follow)
    const x1=Math.max(0,Math.floor(W*(.5-1.13*.66*centerScale)))
    const x2=Math.min(W-1,W-1-x1)
    ctx.globalAlpha=1
    ctx.drawImage(floor,0,-above,W,H)
    const bare=ctx.getImageData(0,0,W,height).data
    let retained=Infinity,worst,probes=0
    const baseTime=performance.now()/1000
    // Le même décor est recomposé à trois phases de dérive, aux deux bords de la ligne.
    for(const seconds of [baseTime,baseTime+4,baseTime+11]){
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(timeLoc,seconds)
      gl.drawArrays(gl.TRIANGLES,0,count)
      ctx.globalAlpha=1
      ctx.drawImage(floor,0,-above,W,H)
      ctx.globalAlpha=opacity
      ctx.drawImage(mist,0,fogTop-above,W,H*.58)
      const wet=ctx.getImageData(0,0,W,height).data
      for(let x=x1;x<=x2;x++)for(let y=y1;y<=y2;y++){
        const i=4*((y-above)*W+x)
        const bright=Y(bare,i), veiled=Y(wet,i)
        for(const stoneY of [above,below]){
          const j=4*((stoneY-above)*W+x)
          const reference=contrast(bright,Y(bare,j)), measured=contrast(veiled,Y(wet,j))
          const ratio=measured/reference
          if(ratio<retained){retained=ratio;worst={x,y,stoneY,seconds,reference,measured}}
          probes++
        }
      }
    }
    rows.push({distance,retained,probes,worst})
  }
  return rows
}

try {
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--enable-gpu','--use-angle=d3d11','--force_low_power_gpu']})
  const url='http://127.0.0.1:'+server.httpServer.address().port
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(60000)
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.addInitScript(clock)
  await page.goto(url)
  await page.keyboard.press('a')
  await page.evaluate(()=>{for(let n=0;n<24;n++)window.tick()})
  await page.keyboard.down('a')
  // Lire le tampon avant que le navigateur ne le présente et le libère.
  const capture=await page.evaluate(inspectCapture)
  assert.equal(capture.ms,1400)
  assert.deepEqual(capture.distances,[16,0])
  if(reference) {
    await writeFile(output+'/capture-e73.json',JSON.stringify(capture,null,2)+'\n')
  } else {
    assert(capture.maximum>0 && capture.foregroundMax<.12)
    await page.screenshot({path:output+'/bancs.png'})
    await writeFile(output+'/capture.json',JSON.stringify(capture,null,2)+'\n')
    await page.setViewportSize({width:1920,height:1080})
    const modes={}
    for(const mode of ['solo','duel']){
      await page.goto(url)
      const rows=await page.evaluate(scan,mode)
      assert.equal(rows.length,101)
      const worst=rows.reduce((a,b)=>a.retained<b.retained?a:b)
      modes[mode]={worst,probes:rows.reduce((n,r)=>n+r.probes,0),rows}
      console.log(mode,JSON.stringify(worst))
      assert(worst.retained>=.80)
    }
    assert.deepEqual(errors,[])
    await writeFile(output+'/contraste.json',JSON.stringify({viewport:[1920,1080],modes},null,2)+'\n')
  }
  console.log(capture)
} finally {await browser?.close();await server.close()}
