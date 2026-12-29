// Rejouer les mêmes entrées sur les deux builds, sans modifier le moteur.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { chromium, chrome, serve, save, clock } from './e98-run.mjs'

const browser=await chromium.launch(chrome)
const log=[]
// E9.9 change uniquement la jauge solo dans les états comparés.
const newTimer=process.argv.includes('--e99')
try {
  for(const dir of [process.argv[2]||process.env.E98_BEFORE||'node_modules/.cache/avant-e98','dist']){
    const {url,stop}=await serve(dir)
    const runs=[]
    try {
      for(const mode of ['solo','hard','duel']){
        const page=await browser.newPage({viewport:{width:480,height:270}})
        await page.addInitScript(clock,{mode,crowd:true})
        await page.addInitScript(()=>{
          window.seed=1643
          window.draws=[]
        })
        await page.goto(url)
        const entry=await page.locator('script[type=module]').getAttribute('src')
        const {frames,draws,score,cuts,level}=await page.evaluate(({mode,newTimer})=>{
          Math.random=()=>{
            seed=(Math.imul(seed,1664525)+1013904223)>>>0
            draws.push(seed)
            return seed/2**32
          }
          const duel=mode==='duel',key=duel?'a':mode==='solo'?' ':'h'
          press(key,true)
          let held=true,cuts=0,previous
          const by=id=>document.getElementById(id)
          const frames=[]
          for(let index=0;index<3000 && by('results').hidden;index++){
            const phase=lid()
            if(phase==='dark'&&previous!==phase)cuts++
            previous=phase
            const go=(!duel&&levelNo()===5)||(!['dark','open'].includes(phase)&&!cleared())
            if(held!==go){press(key,go);held=go}
            step()
            const players=Array.from(document.querySelectorAll('.walker'),el=>[el.dataset.distance,el.dataset.pose])
            frames.push([levelNo(),lid(),by('signal').textContent,by('points').textContent,
              newTimer && !duel ? null : by('fuel').textContent,by('blackout').style.opacity,players,draws.length])
          }
          if(by('results').hidden)throw Error('Partie inachevée')
          return {frames,draws,cuts,level:levelNo(),score:[by('result-title').textContent,by('result-detail').textContent]}
        },{mode,newTimer})
        assert(mode==='duel'?level===2:level===5&&cuts>0)
        const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
        runs.push({mode,level,cuts,score,frames:frames.length,draws:draws.length,inputs:hash(draws),states:hash(frames)})
        console.log(entry,mode,score,frames.length,draws.length)
        if(mode==='solo')log.push({entry,runs})
        await page.close()
      }
    } finally {await stop()}
  }
  assert.deepEqual(log[1].runs,log[0].runs)
  await save('comparison',newTimer ? {excluded:'fuel in solo and HARD',builds:log} : log)
} finally {await browser.close()}
