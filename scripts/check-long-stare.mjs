// Rejouer au clavier le premier long regard rencontré avec cette graine.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {preview} from 'vite'

const output='docs/proofs/E9.9/long'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const server=await preview({preview:{host:'127.0.0.1',port:0}})
let browser
try {
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.addInitScript(()=>{
    let now=0, queue=[], seed=1209, held=false
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    Object.defineProperty(performance,'now',{value:()=>now})
    window.requestAnimationFrame=cb=>queue.push(cb)
    window.tick=()=>{
      const lid=document.querySelector('#signal').dataset.lid
      const move=lid==='closed' || lid==='fake'
      if(move!==held){
        window.dispatchEvent(new KeyboardEvent(move?'keydown':'keyup',{key:' ',code:'Space',bubbles:true}))
        held=move
      }
      now+=50
      const pending=queue
      queue=[]
      pending.forEach(cb=>cb(now))
      return document.querySelector('#signal').dataset.lid
    }
  })
  async function begin(){
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    await page.keyboard.press('Space')
    await page.locator('#game-eye canvas').waitFor()
  }
  await begin()
  const start=await page.evaluate(()=>{
    let first=0
    for(let i=0;i<12000;i++){
      if(window.tick()!=='open'){first=0;continue}
      first ||= performance.now()
      if(performance.now()-first>2600)return first
    }
    throw Error('Aucun long regard pendant le parcours')
  })
  await begin()
  const level=await page.evaluate(start=>{
    while(performance.now()<start)window.tick()
    return document.querySelector('#level').textContent
  },start)
  assert(Number(level.match(/\d+/)[0])>=4)
  const box=await page.locator('#game-eye canvas').boundingBox()
  const size=Math.ceil(box.width*1.35)
  const clip={x:Math.round(box.x+(box.width-size)/2),y:Math.max(0,Math.round(box.y+(box.height-size)/2)),width:size,height:size}
  const frames=[],samples=[]
  for(let i=0;i<120;i++){
    const sample=await page.evaluate(i=>{
      if(i)window.tick()
      const gl=document.querySelector('#game-eye canvas').getContext('webgl')
      const program=gl.getParameter(gl.CURRENT_PROGRAM)
      const get=name=>gl.getUniform(program,gl.getUniformLocation(program,name))
      return {ms:i*50,lid:document.querySelector('#signal').dataset.lid,yaw:get('rotation')[0],
        orbit:get('turn')[1],pupil:get('pupil'),cue:get('cue'),
        seconds:document.querySelector('#fuel span').textContent,
        bar:document.querySelector('#fuel b').style.transform,shade:document.querySelector('#dusk').style.opacity}
    },i)
    samples.push(sample)
    frames.push(await page.screenshot({clip}))
    if(sample.ms===3200)await page.screenshot({path:output+'/long-regard.png'})
    if(sample.lid==='closed')break
  }
  const open=samples.filter(s=>s.lid==='open')
  const closing=samples.find(s=>s.lid==='closing')
  assert(samples[0].lid==='open' && samples.at(-1).lid==='closed')
  assert(closing && closing.ms>=4000 && closing.ms<=5000)
  assert(open.every(s=>s.seconds===open[0].seconds && s.bar===open[0].bar && s.shade===open[0].shade))
  assert.notEqual(samples.at(-1).bar,open[0].bar)
  assert(open.every(s=>s.orbit===0 && s.cue===0))
  assert(open.filter(s=>s.ms<2600).every(s=>s.yaw===0))
  assert(Math.max(...open.map(s=>s.yaw))>.1 && Math.min(...open.map(s=>s.yaw))<-.1)
  assert(open.at(-1).yaw===0)
  assert.deepEqual(errors,[])
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg',['-hide_banner','-loglevel','error','-y',
    '-f','image2pipe','-framerate','20','-i','pipe:0','-filter_complex',
    'split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',output+'/long-regard.gif'],
    {input:Buffer.concat(frames)})
  await writeFile(output+'/sequence.json',JSON.stringify({seed:1209,level,start,frameMs:50,clip,samples},null,2)+'\n')
  console.log(level,closing.ms+' ms ouverts',frames.length+' images')
}finally{await browser?.close();await server.close()}
