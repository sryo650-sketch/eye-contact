import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output=process.env.LANTERN_PROOFS || 'docs/proofs/E9.1-quinquies'
const outDir=process.env.LANTERN_DIST || 'dist'
const viewport={width:1920,height:1080}
const step=20, start=800, stop=2240, end=3600
const stride=Array.from({length:12},(_,i)=>160+i*80)

// Horloge et repli ciblé de check-shoulders. Aucun changement de la scène.
function instrument({step,canvas}){
  let time=0, queue=[], seed=1209
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  window.tick=()=>{
    time+=step
    const pending=queue
    queue=[]
    pending.forEach(callback=>callback(time))
  }
  if(canvas){
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(...args){
      if(this.className==='cloth-surface' && args[0]==='webgl')return null
      return get.apply(this,args)
    }
  }
  const draw=CanvasRenderingContext2D.prototype.drawImage
  window.lamps=new WeakMap()
  CanvasRenderingContext2D.prototype.drawImage=function(surface,...args){
    if(this.canvas.className==='walker' && surface.className==='cloth-surface'){
      const gl=surface.getContext('webgl'), program=gl.getParameter(gl.CURRENT_PROGRAM)
      const [x,y,,intensity]=gl.getUniform(program,gl.getUniformLocation(program,'lamp'))
      // Appliquer exactement la transformation du buste au centre de la vitre.
      // La capture vient ensuite de l'écran composé, sans rotation corrective.
      const p=this.getTransform().transformPoint({x,y})
      window.lamps.set(this.canvas,{x:p.x,y:p.y,intensity,time})
      if(time===window.bootTime){
        const crop=document.createElement('canvas')
        crop.width=72;crop.height=48
        crop.getContext('2d').drawImage(this.canvas,204,254,72,48,0,0,72,48)
        window.boots=crop.toDataURL().split(',')[1]
      }
    }
    return draw.call(this,surface,...args)
  }
}

function observe({ms,boots}){
  const walkers=[...document.querySelectorAll('#field .walker')]
  if(boots){window.bootTime=ms;window.boots=null}
  while(performance.now()<ms){
    window.tick()
    if(walkers.every(p=>p.dataset.pose==='stone'))break
  }
  for(const a of document.getAnimations()){a.pause();a.currentTime=performance.now()}
  return walkers.map(p=>{
    const r=p.getBoundingClientRect(), u=r.height/153, lamp=window.lamps.get(p)
    const clip=boots?[87,108,30,20]:[62,6,84,132]
    return {ms:performance.now(),pose:p.dataset.pose,renderer:p.dataset.cloth,distance:Number(p.dataset.distance),
      boots:boots?window.boots:null,clip:{x:Math.round(r.x+clip[0]*u),y:Math.round(r.y+clip[1]*u),
        width:Math.round(clip[2]*u),height:Math.round(clip[3]*u)},
      lamp:lamp && {...lamp,x:r.x+lamp.x*r.width/p.width,y:r.y+lamp.y*r.height/p.height}}
  })
}

async function solo(page){
  const frames=[],boots=[],light=[]
  const cdp=await page.context().newCDPSession(page)
  await page.keyboard.press('Space')
  let distance
  for(let ms=step;ms<=end;ms+=step){
    if(ms===start+step)await page.keyboard.down('Space')
    if(ms===stop+step)await page.keyboard.up('Space')
    const elapsed=ms-start, capture=stride.includes(elapsed)
    const [p]=await page.evaluate(observe,{ms,boots:capture})
    assert.equal(p.renderer,'webgl')
    assert.equal(p.pose,ms>start && ms<=stop?'walking':'still')
    if(ms<=start)assert.equal(p.distance,0)
    if(ms===stop)distance=p.distance
    if(ms>stop)assert.equal(p.distance,distance)
    assert.equal(p.lamp.time,ms)
    light.push(p.lamp.intensity)
    const clip={x:p.lamp.x-36,y:p.lamp.y-56,width:72,height:96,scale:3}
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',clip})
    frames.push(Buffer.from(data,'base64'))
    if(capture){
      assert(p.boots)
      const image=await page.screenshot({clip:p.clip})
      const push=elapsed===240?' · poussée gauche':elapsed===720?' · poussée droite':''
      boots.push({image:image.toString('base64'),diagnostic:p.boots,label:elapsed+' ms'+push})
    }
  }
  assert.equal(boots.length,stride.length)
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg',[
    '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(1000/step),'-i','pipe:0',
    '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4',
    '-loop','0',output+'/flamme.gif'
  ],{input:Buffer.concat(frames)})
  console.log('Solo',{frames:frames.length,start,stop,end,distance,light:[Math.min(...light),Math.max(...light)],stride})
  return boots
}

async function duel(page,renderer){
  await page.keyboard.down('a')
  await page.keyboard.down('l')
  const tiles=[]
  for(const ms of [720,5000]){
    const stone=ms===5000
    const players=await page.evaluate(observe,{ms})
    assert.equal(players.length,2)
    if(renderer==='webgl' && !stone)await page.screenshot({path:output+'/duel.jpg',quality:96})
    for(const [i,p] of players.entries()){
      assert.equal(p.renderer,renderer)
      assert.equal(p.pose,stone?'stone':'walking')
      if(renderer==='webgl')assert.equal(p.lamp.intensity===0,stone)
      const image=await page.screenshot({clip:p.clip})
      const mode=renderer==='webgl'?'WebGL':'Canvas'
      tiles.push({image:image.toString('base64'),ms:p.ms,distance:p.distance,
        label:'P'+(i+1)+' · '+mode+' · '+(stone?'pierre':'marche')})
    }
  }
  console.log('Duel',renderer,{prise:tiles[2].ms,distance:tiles[2].distance})
  return tiles
}

async function sheet(browser,name,tiles,header,diagnostic=false){
  const page=await browser.newPage()
  const png=await page.evaluate(async({tiles,header,diagnostic})=>{
    const canvas=document.createElement('canvas'), gap=6
    const full=tiles.length===8, w=full?266:288,h=full?418:192
    const row=h+(full || diagnostic?32:106)+gap
    canvas.width=4*(w+gap)+gap
    canvas.height=42+tiles.length/4*row+gap
    const g=canvas.getContext('2d')
    g.fillStyle='#10151a';g.fillRect(0,0,canvas.width,canvas.height)
    g.fillStyle='#ecf2f5';g.font='600 16px sans-serif';g.textAlign='center'
    g.fillText(header,canvas.width/2,28)
    for(const [i,tile] of tiles.entries()){
      const x=gap+(i%4)*(w+gap), y=42+gap+Math.floor(i/4)*row
      const im=new Image()
      im.src='data:image/png;base64,'+(diagnostic?tile.diagnostic:tile.image)
      await im.decode()
      g.drawImage(im,x,y,w,h)
      if(!full && !diagnostic)g.drawImage(im,x+Math.floor((w-im.width)/2),y+h+Math.floor((74-im.height)/2))
      g.fillText(tile.label,x+w/2,y+row-16)
    }
    return canvas.toDataURL().split(',')[1]
  },{tiles,header,diagnostic})
  await page.close()
  await writeFile(output+'/'+name+'.png',Buffer.from(png,'base64'))
}

const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
let browser
try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  async function replay(scene,renderer){
    const page=await browser.newPage({viewport}),errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(instrument,{step,canvas:renderer==='canvas'})
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    const result=await scene(page,renderer)
    await page.close()
    assert.deepEqual(errors,[])
    return result
  }
  const boots=await replay(solo,'webgl')
  await sheet(browser,'bottes',boots,'Une foulée · gros plan puis taille réelle en 1080p · temps depuis le départ en marche')
  await sheet(browser,'bottes-diagnostic',boots,'Diagnostic · avant superposition de la cape · ×4',true)
  const gpu=await replay(duel,'webgl'), fallback=await replay(duel,'canvas')
  const states=tiles=>tiles.map(t=>[t.ms,t.distance])
  assert.deepEqual(states(gpu),states(fallback))
  await sheet(browser,'pierre',[...gpu,...fallback],'Duel · marche à 720 ms · pétrification à '+gpu[2].ms+' ms')
}finally{
  await browser?.close()
  await server.close()
}
