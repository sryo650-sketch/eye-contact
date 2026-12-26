import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output=process.env.DRAPE_PROOFS || 'docs/proofs/E9.1'
const viewport={width:1920,height:1080}
const clip={x:820,y:660,width:300,height:420}
const stepMs=20, releaseMs=1600, durationMs=2400
const firstContact=240, strideMs=960, poseCount=8

// Le pas de 20 ms se représente exactement dans le GIF et divise 120 ms.
function clock(step){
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
  const original=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(...args){
    const context=original.apply(this,args)
    if(this.className==='cloth-surface' && args[0]==='webgl')window.clothGL=context
    return context
  }
}

async function sheet(page,poses){
  const png=await page.evaluate(async({poses,clip})=>{
    const canvas=document.createElement('canvas'), gap=6, label=32
    canvas.width=4*clip.width+5*gap
    canvas.height=2*(clip.height+label)+3*gap
    const g=canvas.getContext('2d')
    g.fillStyle='#10151a'
    g.fillRect(0,0,canvas.width,canvas.height)
    g.font='16px monospace'
    g.fillStyle='#ecf2f5'
    g.textAlign='center'
    for(const [i,pose] of poses.entries()){
      const x=gap+(i%4)*(clip.width+gap)
      const y=gap+Math.floor(i/4)*(clip.height+gap+label)
      const image=new Image()
      image.src='data:image/png;base64,'+pose.image
      await image.decode()
      g.drawImage(image,x,y)
      g.fillText('+'+pose.offsetMs+' ms',x+clip.width/2,y+clip.height+22)
    }
    return canvas.toDataURL().split(',')[1]
  },{poses,clip})
  await writeFile(output+'/foulee.png',Buffer.from(png,'base64'))
}

async function capture(page){
  await page.keyboard.down('Space')
  const frames=[], poses=[]
  let stoppedDistance
  for(let ms=stepMs;ms<=durationMs;ms+=stepMs){
    if(ms===releaseMs+stepMs)await page.keyboard.up('Space')
    const state=await page.evaluate(()=>{
      window.tick()
      const {distance,pose,cloth}=document.querySelector('#field .walker').dataset
      return {distance:Number(distance),pose,cloth}
    })
    assert.equal(state.cloth,'webgl')
    assert.equal(state.pose,ms<=releaseMs?'walking':'still')
    if(ms===releaseMs)stoppedDistance=state.distance
    if(ms>releaseMs)assert.equal(state.distance,stoppedDistance)
    const frame=await page.screenshot({clip})
    frames.push(frame)
    const offsetMs=ms-firstContact
    if(offsetMs>=0 && offsetMs<strideMs && offsetMs%(strideMs/poseCount)===0){
      poses.push({ms,offsetMs,distance:state.distance,image:frame.toString('base64')})
    }
  }
  assert.equal(poses.length,poseCount)
  await sheet(page,poses)
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg',[
    '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(1000/stepMs),'-i','pipe:0',
    '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=3',
    '-loop','0',output+'/marche-arret.gif'
  ],{input:Buffer.concat(frames)})
  return {frames:frames.length,stepMs,releaseMs,durationMs,stoppedDistance,strideMs,
    poses:poses.map(({ms,offsetMs,distance})=>({ms,offsetMs,distance}))}
}

// Rejouer le même duel, puis comparer les deux statues en RGBA dans chaque rendu.
async function checkDuel(page,fallback){
  await page.keyboard.down('a')
  await page.keyboard.down('l')
  const result=await page.evaluate(({fallback,firstContact})=>{
    const players=[...document.querySelectorAll('#field .walker')]
    const modes=()=>players.map(player=>player.dataset.cloth)
    window.tick()
    const initial=modes()
    if(fallback)window.clothGL.getExtension('WEBGL_lose_context').loseContext()
    while(performance.now()<firstContact)window.tick()
    const walking=modes()
    const poses=players.map(p=>p.dataset.pose)
    while(performance.now()<5000 && players.some(p=>p.dataset.pose!=='stone'))window.tick()
    if(players.some(p=>p.dataset.pose!=='stone'))throw Error('Prise simultanée introuvable')
    const [a,b]=players.map(p=>p.getContext('2d').getImageData(0,0,p.width,p.height).data)
    let opaquePixels=0,differentPixels=0
    for(let i=0;i<a.length;i+=4){
      if(a[i+3]===255)opaquePixels++
      if(a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2] || a[i+3]!==b[i+3])differentPixels++
    }
    return {initial,walking,poses,stone:modes(),ms:performance.now(),pixels:a.length/4,opaquePixels,differentPixels}
  },{fallback,firstContact})
  const expected=fallback?'canvas':'webgl'
  assert.deepEqual(result.initial,['webgl','webgl'])
  assert.deepEqual(result.walking,[expected,expected])
  assert.deepEqual(result.poses,['walking','walking'])
  assert.deepEqual(result.stone,[expected,expected])
  assert(result.opaquePixels>10000)
  assert.equal(result.differentPixels,0)
  return result
}

const server=await preview({build:{outDir:process.env.DRAPE_DIST || 'dist'},preview:{host:'127.0.0.1',port:0}})
let browser
try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const errors=[]
  async function scene(){
    const page=await browser.newPage({viewport})
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(clock,stepMs)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    return page
  }
  const solo=await scene()
  const walk=await capture(solo)
  await solo.close()
  const duel={}
  for(const mode of ['webgl','canvas']){
    const page=await scene()
    duel[mode]=await checkDuel(page,mode==='canvas')
    await page.close()
  }
  assert.equal(duel.webgl.ms,duel.canvas.ms)
  assert.deepEqual(errors,[])
  const report={browser:browser.version(),viewport,clip,walk,duel}
  await writeFile(output+'/drape.json',JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report))
}finally{
  await browser?.close()
  await server.close()
}
