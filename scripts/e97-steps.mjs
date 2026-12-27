// Rejouer dans Chrome le premier tirage de simulation.mjs, avec et sans pas au départ.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const sources={build:'http://127.0.0.1:'+server.httpServer.address().port}
const prototype='docs/style-ref/e97-prototype.html'
if(existsSync(prototype))sources.prototype=pathToFileURL(prototype).href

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

function replay({initial,seed}){
  const el=id=>document.getElementById(id)
  const send=(key,code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
    {key,code,bubbles:true,cancelable:true}))
  // La sourdine évite les tirages des pas. L'œil reçoit la même suite que dans le moteur seul.
  send('m','KeyM',true)
  send('m','KeyM',false)
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
  send(' ','Space',true)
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
    if(down!==held){send(' ','Space',down);held=down}
    previous=phase
    window.step()
  }
  return checkpoints
}

let browser
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const seed=0x20e40000,runs=[],errors=[]
  for(const [source,url] of Object.entries(sources))for(const initial of [false,true]){
    const page=await browser.newPage({viewport:{width:960,height:540}})
    page.on('pageerror',e=>errors.push(String(e)))
    await page.addInitScript(install)
    await page.goto(url)
    if(source==='prototype')await page.locator('input[name=lvl][value="1"]').check()
    const checkpoints=await page.evaluate(replay,{initial,seed})
    const end=checkpoints.at(-1)
    console.log(source,initial,end)
    if(source==='build'){
      assert.equal(end.result,!initial)
      assert.equal(end.ms,initial?61000:26950)
      await page.screenshot({path:'docs/proofs/E9.7/pas-'+(initial?'depart':'attente')+'.png'})
    }
    runs.push({source,initial,checkpoints})
    await page.close()
  }
  assert.deepEqual(errors,[])
  await writeFile('docs/proofs/E9.7/pas.json',JSON.stringify({chrome:browser.version(),seed,runs,errors},null,2)+'\n')
}finally{await browser?.close();await server.close()}
