// Rejouer un passage devant la caméra fixe du retardataire, puis la fermeture du sillage.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output = 'docs/proofs/E7.3'
await mkdir(output,{recursive:true})
const frames = await mkdtemp(join(tmpdir(),'eye-mist-'))
const server = await preview({preview:{host:'127.0.0.1',port:0}})
let browser
try {
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--enable-gpu','--use-angle=d3d11','--force_low_power_gpu']})
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  const errors = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.addInitScript(() => {
    let queue=[], now=0, seed=1209
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    Object.defineProperty(performance,'now',{value:()=>now})
    window.requestAnimationFrame = cb => queue.push(cb)
    window.tick = () => {
      now+=1000/60
      const pending=queue
      queue=[]
      pending.forEach(cb => cb(now))
    }
  })
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
  await page.keyboard.press('a')
  const samples=[]
  for(let i=0;i<65;i++) {
    // Traverser le premier banc dense, au-delà de la zone éclaircie près de la caméra.
    if(i===1) await page.keyboard.down('a')
    if(i===31) await page.keyboard.up('a')
    await page.evaluate(() => { for(let n=0;n<4;n++) window.tick() })
    if([5,20,22,29,39,49,60].includes(i)) {
      const probe=await page.evaluate(() => {
        const c=document.querySelector('#scene .ground-mist'), gl=c.getContext('webgl')
        const program=gl.getParameter(gl.CURRENT_PROGRAM), W=c.width,H=c.height
        const camera=gl.getUniform(program,gl.getUniformLocation(program,'camera'))
        const points=[...document.querySelectorAll('#field .walker')].map(e=>Number(e.dataset.distance))
        const read=() => {
          gl.clear(gl.COLOR_BUFFER_BIT)
          gl.drawArrays(gl.TRIANGLES,0,gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)/32)
          const b=new Uint8Array(W*H*4)
          gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,b)
          return b
        }
        const original=read()
        // Même temps, mêmes bancs et mêmes lanternes. Neutraliser uniquement la texture de passage.
        const unit=gl.getUniformLocation(program,'wake')
        gl.activeTexture(gl.TEXTURE2)
        const blank=gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D,blank)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
        gl.activeTexture(gl.TEXTURE1)
        gl.uniform1i(unit,2)
        const undisturbed=read()
        gl.uniform1i(unit,1)
        read()
        gl.deleteTexture(blank)
        const region=[]
        let maxOpening=0, openedPixels=0
        for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
          const k=4*(y*W+x)+3
          if(x>.16*W && x<.45*W && y<H*.60) {
            const delta=(undisturbed[k]-original[k])/255
            maxOpening=Math.max(maxOpening,delta)
            if(delta>.03)openedPixels++
          }
          if(x>.1*W && x<.9*W && y<H*.70)region.push(original[k]/255)
        }
        region.sort((a,b)=>a-b)
        let sideChange=0, sidePixels=0
        if(window.previousMist) {
          for(let y=0;y<H*.77;y++) for(let x=Math.ceil(.66*W);x<.89*W;x++) {
            const k=4*(y*W+x)+3
            sideChange+=Math.abs(original[k]-window.previousMist[k])/255
            sidePixels++
          }
        }
        window.previousMist=original
        const rawBoots=[...document.querySelectorAll('#field .walker')].map(e=>{
          const rect=e.getBoundingClientRect()
          const x=Math.round((rect.x+rect.width/2)*W/innerWidth)
          const y=Math.round((innerHeight-rect.y-rect.height*122/153)*H/(innerHeight*.58))
          let sum=0
          for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)sum+=original[4*((y+dy)*W+x+dx)+3]
          return sum/(25*255)
        })
        // L'opacité à l'écran inclut celle de la nappe entière.
        const layer=Number(getComputedStyle(c).opacity)
        const boots=rawBoots.map(a=>a*layer)
        return {boots,rawBoots,layer,meanSideDrift:sidePixels ? sideChange/sidePixels : null,ms:Math.round(performance.now()),points,camera:Array.from(camera),
          maxOpening,openedPixels,low:region[Math.floor(region.length*.1)],high:region[Math.floor(region.length*.95)]}
      })
      samples.push(probe)
    }
    const filename=join(frames,String(i).padStart(3,'0')+'.png')
    await page.screenshot({path:filename})
    if(i===20) await page.screenshot({path:output+'/bancs.png'})
  }
  assert(samples.every(s=>s.points[1]===0 && s.camera[0]===samples[0].camera[0]))
  assert(samples.some(s=>s.maxOpening>.06 && s.openedPixels>8))
  assert.equal(samples.at(-1).openedPixels,0)
  assert(samples.at(-1).meanSideDrift>.005)
  assert(samples.every(s=>s.boots.every(opacity=>opacity<.12)))
  await page.keyboard.down('a')
  const petrification=await page.evaluate(()=>{
    for(let i=0;i<900;i++){
      window.tick()
      const runner=document.querySelector('#field .walker[data-pose="stone"]')
      if(runner) return {distance:Number(runner.dataset.distance),visible:runner.checkVisibility(),
        fieldZ:Number(getComputedStyle(runner.parentElement).zIndex),
        mistZ:parseInt(getComputedStyle(document.querySelector('#scene .ground-mist')).zIndex)||0}
    }
    throw Error('Pétrification absente')
  })
  assert(petrification.visible && petrification.fieldZ>petrification.mistZ)
  assert.deepEqual(errors,[])
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','15',
    '-i',join(frames,'%03d.png'),'-filter_complex',
    'fps=15,scale=900:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=3',
    '-loop','0',output+'/derive-sillage.gif'])
  await writeFile(output+'/passage.json',JSON.stringify({images:65,fps:15,petrification,samples},null,2)+'\n')
  console.log(samples)
} finally {
  await browser?.close()
  await server.close()
  await rm(frames,{recursive:true,force:true})
}
