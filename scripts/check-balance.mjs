import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output=process.env.BALANCE_PROOFS || 'docs/proofs/E9.2-equilibre'
const reference=process.env.BALANCE_BEFORE || 'node_modules/.cache/avant-equilibre'
const current=process.env.BALANCE_DIST || 'dist'
const clip={x:840,y:644,width:240,height:396}
const step=20, start=720, duration=2*960

// Tirage long pour marcher sans interruption. Laisser passer le démarrage.
function clock(){
  let time=0, queue=[]
  Math.random=()=>.98
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  window.advanceTo=ms=>{
    while(time<ms){
      time+=20
      const pending=queue
      queue=[]
      pending.forEach(callback=>callback(time))
    }
    const {distance,pose,cloth}=document.querySelector('#field .walker').dataset
    return {time,distance,pose,cloth}
  }
}

async function replay(browser,outDir,label){
  const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  const frames=[],states=[],errors=[]
  try{
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(clock)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    await page.keyboard.down('Space')
    // Deux tirets sur l'axe du couloir. Ni suivi de silhouette ni stabilisation.
    await page.evaluate(({clip,label})=>{
      const panel=document.createElement('div')
      Object.assign(panel.style,{position:'fixed',zIndex:100,left:clip.x+'px',top:clip.y+'px',
        width:clip.width+'px',height:'28px',background:'#11181d',color:'#eef3f6',
        font:'bold 15px/28px sans-serif',textAlign:'center'})
      panel.textContent=label
      const mark=document.createElement('div')
      Object.assign(mark.style,{margin:'0 auto',width:'2px',height:'16px',background:'#f7cd85',
        boxShadow:'0 '+(clip.height-44)+'px #f7cd85'})
      panel.append(mark)
      document.body.append(panel)
    },{clip,label})
    for(let ms=start;ms<start+duration;ms+=step){
      const state=await page.evaluate(ms=>window.advanceTo(ms),ms)
      assert.equal(state.time,ms)
      assert.equal(state.pose,'walking')
      assert.equal(state.cloth,'webgl')
      states.push(state)
      frames.push(await page.screenshot({clip}))
    }
    assert.deepEqual(errors,[])
    return {frames,states}
  }finally{
    await page.close()
    await server.close()
  }
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
try{
  await mkdir(output,{recursive:true})
  const before=await replay(browser,reference,'Avant · 13bea49')
  const after=await replay(browser,current,'Après · correction')
  assert.deepEqual(after.states,before.states)
  const pairs=before.frames.flatMap((image,i)=>[image,after.frames[i]])
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg',[
    '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(2000/step),'-i','pipe:0',
    '-filter_complex','tile=2x1:padding=4,scale=605:495,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=5',
    '-loop','0',output+'/marche.gif'
  ],{input:Buffer.concat(pairs)})
  console.log({clip,start,duration,step,frames:before.frames.length,first:before.states[0],last:before.states.at(-1)})
}finally{await browser.close()}
