// Rejouer dans Chrome le premier tirage de simulation.mjs, avec et sans pas au départ.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const url='http://127.0.0.1:'+server.httpServer.address().port

function install(){
  let time=0, queue=[]
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=cb=>queue.push(cb)
  window.step=()=>{
    time+=25
    const pending=queue
    queue=[]
    pending.forEach(cb=>cb(time))
  }
}

function replay({initial,seed,mode}){
  const el=id=>document.getElementById(id)
  const send=(key,code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
    {key,code,bubbles:true,cancelable:true}))
  // La sourdine évite les tirages des pas. L'œil reçoit la même suite que dans le moteur seul.
  send('m','KeyM',true)
  send('m','KeyM',false)
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
  const [key,code]=mode==='solo'?[' ','Space']:['h','KeyH']
  send(key,code,true)
  let held=true, until=initial?1100:0, previous
  const checkpoints=[]
  for(let t=0;t<=61000;t+=25){
    const signal=el('signal')
    const phase=signal.textContent==='Level cleared'?'between':signal.dataset.lid
    const result=!el('results').hidden
    if(phase!==previous || result || t===61000){
      checkpoints.push({ms:t,level:el('level').textContent,phase,seconds:+el('fuel').textContent,
        distance:+document.querySelector('.walker').dataset.distance,result})
    }
    if(result||t===61000)break
    if(phase==='closed' && previous && previous!=='closed')
      until=previous==='between' && !initial ? 0 : t+180+1100
    const down=phase==='closed' && t>=until-1100 && t<until
    if(down!==held){send(key,code,down);held=down}
    previous=phase
    window.step()
  }
  return checkpoints
}

let browser
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const seed=0x20e40000,runs=[],errors=[]
  for(const mode of ['solo','hard'])for(const initial of [false,true]){
    const page=await browser.newPage({viewport:{width:960,height:540}})
    page.on('pageerror',e=>errors.push(String(e)))
    await page.addInitScript(install)
    await page.goto(url)
    const checkpoints=await page.evaluate(replay,{initial,seed,mode})
    const end=checkpoints.at(-1)
    console.log(mode,initial,end)
    assert.equal(end.result,!initial)
    assert.equal(end.ms,initial?61000:26700)
    assert.equal(end.level,initial?'Level 3':'Level 1')
    assert.equal(end.seconds,initial?12:0)
    await page.screenshot({path:'docs/proofs/E9.9/pas-'+mode+'-'+(initial?'depart':'attente')+'.png'})
    runs.push({mode,initial,checkpoints})
    await page.close()
  }
  assert.deepEqual(errors,[])
  await writeFile('docs/proofs/E9.9/pas.json',JSON.stringify({chrome:browser.version(),seed,runs,errors},null,2)+'\n')
}finally{await browser?.close();await server.close()}
