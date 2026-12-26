// Vérification au clavier sur le build servi localement, avec une horloge contrôlée.
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {preview} from 'vite'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const base=process.env.CAPTURE_BASE || '/', out='docs/proofs/E6.1/'
await mkdir(out,{recursive:true})
const server=await preview({base,preview:{host:'127.0.0.1',port:0}})
let browser
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[],external=[],log=[]
  const origin='http://127.0.0.1:'+server.httpServer.address().port
  await page.route('**/*',r=>{
    if(new URL(r.request().url()).origin===origin)return r.continue()
    external.push(r.request().url())
    return r.abort()
  })
  page.on('pageerror',e=>errors.push(String(e)))
  await page.addInitScript(()=>{
    let t=0, queue=[], idle
    Object.defineProperty(performance,'now',{value:()=>t})
    const interval=window.setInterval.bind(window)
    window.setInterval=(cb,ms,...args)=>{
      if(ms!==250)return interval(cb,ms,...args)
      idle=cb
      return 0
    }
    window.requestAnimationFrame=cb=>queue.push(cb)
    window.jump=ms=>{t+=ms;let pending=queue;queue=[];for(const cb of pending)cb(t);idle()}
  })
  await page.goto(origin+base)
  const jump=ms=>page.evaluate(ms=>window.jump(ms),ms)
  const key=page.keyboard
  async function check(label,screen,count=0){
    const state=await page.evaluate(()=>{
      const warning=document.querySelector('#idle-warning')
      return {ms:performance.now(),screen:['title','game','results'].find(id=>!document.getElementById(id).hidden),
        banner:warning.hidden?'':warning.textContent,tag:document.querySelector('#tag').value,
        distances:[...document.querySelectorAll('#field .walker')].map(e=>e.dataset.distance)}
    })
    assert.equal(state.screen,screen,label)
    assert.equal(state.banner,count?'Still there? Press any key · '+count+'…':'',label)
    log.push({label,...state});return state
  }
  await jump(120000);await check('accueil après 120 s','title')
  for(const [mode,move,wake] of [['solo','Space','Space'],['hard','h','Escape'],['duel','l','f']]){
    if(mode==='duel')await key.down('a')
    await key.press(move)
    if(mode==='duel')await key.up('a')
    await jump(39750);await check(mode+' à 39,75 s','game')
    await jump(250);const before=await check(mode+' à 40 s','game',5)
    if(mode==='solo')await page.screenshot({path:out+'bandeau.png'})
    await jump(4000);await check(mode+' à 44 s','game',1)
    await key.down(wake);await jump(250);await key.up(wake)
    const after=await check(mode+' réveillé par '+wake,'game')
    assert.deepEqual(after.distances,before.distances)
    assert(!await page.evaluate(()=>!!document.fullscreenElement))
    await jump(44750);await check(mode+' réveil + 44,75 s','game',1)
    await jump(250);await check(mode+' réveil + 45 s','title')
  }
  async function reachTag(){
    await key.down('Space')
    await page.evaluate(()=>{
      for(let i=0;i<500 && document.getElementById('results').hidden;i++)window.jump(1000/60)
    })
    await key.up('Space')
    assert(await page.locator('#tag').isVisible())
  }
  await reachTag()
  await key.press('a')
  await jump(35000);await check('saisie à 35 s','results',5)
  await key.press('b');const tag=await check('saisie après B','results')
  assert.equal(tag.tag,'A')
  await jump(39750);await check('saisie à 39,75 s','results',1)
  await jump(250);await check('saisie à 40 s','title')
  await reachTag();await key.type('EYE');await key.press('Enter')
  assert(!await page.locator('#tag').isVisible())
  await jump(15000);await check('résultat à 15 s','results',5)
  await key.press('Space');await check('résultat après Espace','results')
  await jump(19750);await check('résultat à 19,75 s','results',1)
  await jump(250);await check('résultat à 20 s','title')
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
  await writeFile(out+'stand.json',JSON.stringify({log,errors,external},null,2)+'\n')
  console.log(log.length,'contrôles validés')
}finally{await browser?.close();await server.close()}
