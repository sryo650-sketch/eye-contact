import assert from 'node:assert/strict'
import {mkdir, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output=process.env.TOUCH_PROOFS || 'docs/proofs/E9.2'
const outDir=process.env.TOUCH_DIST || 'dist'

// Le temps du jeu avance par images de 20 ms. Garder le vrai rafraîchissement
// de Chrome pour recevoir ses événements tactiles, y compris les mouvements groupés.
function clock(){
  const native=requestAnimationFrame.bind(window)
  window.flushInput=()=>new Promise(resolve=>native(()=>native(()=>resolve())))
  let time=0, queue=[], seed=1209
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  window.advance=ms=>{
    for(let i=0;i<ms;i+=20){
      time+=20
      const pending=queue
      queue=[]
      pending.forEach(callback=>callback(time))
    }
    const walker=document.querySelector('#field .walker')
    return {time,game:!document.querySelector('#game').hidden,
      distance:Number(walker?.dataset.distance),pose:walker?.dataset.pose,
      lid:document.querySelector('#signal').dataset.lid}
  }
  window.contacts=[]
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
    window.addEventListener(name,e=>{
      if(e.pointerType==='touch')window.contacts.push({type:e.type,id:e.pointerId,
        primary:e.isPrimary,trusted:e.isTrusted,x:e.clientX,y:e.clientY})
    },true)
  }
  window.contextMenus=[]
  window.addEventListener('contextmenu',e=>window.contextMenus.push(e),true)
}

async function check(browser,url,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1})
  const cdp=await page.context().newCDPSession(page)
  const format=width+'x'+height, captures=[],steps=[],errors=[],checks={soundCycles:0,returns:0}
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(clock)
  await page.goto(url)
  await page.evaluate(()=>document.fonts.ready)
  const advance=ms=>page.evaluate(ms=>window.advance(ms),ms)
  const visible=selector=>page.locator(selector).isVisible()
  const text=selector=>page.locator(selector).innerText({timeout:2000})
  const point=(id,x,y)=>({id,x:Math.round(width*x),y:Math.round(height*y)})
  const a=point(1,.28,.52), b=point(2,.73,.61)
  async function send(type,...touchPoints){
    await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
    await page.evaluate(()=>window.flushInput())
  }
  async function press(selector){
    const p=await page.evaluate(selector=>{
      const el=document.querySelector(selector)
      const r=el.getBoundingClientRect()
      const x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
      if(!el.contains(document.elementFromPoint(x,y)))throw Error('Commande inaccessible '+selector)
      return {id:1,x,y}
    },selector)
    await send('Start',p)
  }
  async function tap(selector){
    await press(selector)
    await send('End')
  }
  async function capture(name){
    const file='tactile-'+format+'-'+name+'.png'
    // Laisser disparaître le retour visuel natif sur le bouton qui vient d’être touché.
    if(touch && (name==='accueil' || name==='duel'))await page.waitForTimeout(350)
    const info=await page.evaluate(()=>{
      const boxes={}
      for(const s of ['#solo','#duel','#hard','#sound','#game-eye','#level','#points','#signal','#message','#foot button']){
        const el=document.querySelector(s), r=el?.getBoundingClientRect()
        if(r?.width && r.height)boxes[s]=[r.x,r.y,r.width,r.height].map(Math.round)
      }
      return {boxes,scale:visualViewport.scale,scroll:[scrollX,scrollY],selection:getSelection().toString()}
    })
    assert.equal(info.scale,1,file)
    assert.deepEqual(info.scroll,[0,0],file)
    assert.equal(info.selection,'',file)
    await page.screenshot({path:output+'/'+file})
    captures.push({file,...info})
  }
  let distance=0
  async function movement(name,moving,ms=20){
    const state=await advance(ms)
    const expected=+(distance+(moving ? .016*ms : 0)).toFixed(2)
    assert(state.game,name)
    assert.equal(state.distance,expected,format+' '+name+' à '+state.time+' ms')
    assert.equal(state.pose,moving?'walking':'still',name)
    distance=state.distance
    steps.push({name,ms,distance,pose:state.pose})
    return state.lid
  }
  async function sound(){
    for(const muted of [true,false]){
      await tap('#sound')
      assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),String(muted))
      assert.match(await text('#sound'),muted?/off/i:/on/i)
    }
    checks.soundCycles++
  }
  async function launch(selector){
    distance=0
    await press(selector)
    const held=await advance(160)
    if(held.game)assert.equal(held.distance,0)
    await send('End')
    await movement(selector+' · doigt de lancement relevé',false,80)
  }
  async function home(){
    if(touch)await tap('#foot button')
    else await page.keyboard.press('Escape')
    await advance(40)
    assert(await visible('#title'))
    assert(!await visible('#game'))
    checks.returns++
  }
  async function mixed(key){
    await page.keyboard.down(key)
    await movement(key+' seul',true)
    if(key==='Space')assert.match(await text('#message'),/SPACE/)
    await send('Start',a)
    await movement(key+' puis doigt',true)
    await page.keyboard.up(key)
    await movement('touche relevée, doigt maintenu',true)
    await page.keyboard.down(key)
    await send('End')
    await movement('doigt relevé, touche maintenue',true)
    await page.keyboard.up(key)
    await movement('deux commandes relâchées',false)
    await send('Start',a)
    await movement('retour au doigt',true)
    if(key==='Space')assert.match(await text('#message'),/Hold the screen to move\./)
    await send('End')
    await movement('relâchement après le clavier',false)
  }
  try{
    await advance(240)
    if(touch)await sound()
    await capture('accueil')
    if(touch){
      await tap('#duel')
      assert(await visible('#title'))
      assert(!await visible('#game'))
      checks.duel=await text('#duel .mode-copy')
      assert.equal(checks.duel,'Duel needs a keyboard.')
      await capture('duel')
      await launch('#solo')
      await send('Start',a)
      // Appui long mesuré par Chrome indépendamment de l’horloge du jeu.
      await page.waitForTimeout(650)
    }else await page.keyboard.down('Space')
    assert.equal(await movement('première image de marche',true),'closed')
    assert.equal(await movement('marche continue',true,580),'closed')
    assert(await visible('#signal'))
    assert.match(await text('#signal'),/^Move$/i)
    const hint=await text('#message')
    assert.match(hint,touch?/Hold the screen to move\./i:/Hold SPACE to move\./i)
    await capture('solo-ferme')
    if(touch){
      await send('End')
      await movement('doigt levé',false)
      await sound()
      await movement('son pendant la partie',false)
      await send('Start',a)
      await send('Start',b)
      await movement('second doigt posé',true)
      await send('Move',point(1,.12,.33),point(2,.9,.72))
      await movement('écartement des doigts',true)
      await send('End',point(2,.9,.72))
      await movement('second doigt seul relevé',true)
      await send('Start',b)
      await send('End',point(1,.12,.33))
      await movement('premier doigt relevé, second maintenu',false)
      await send('Move',point(2,.65,.41))
      await movement('second doigt déplacé seul',false)
      await send('End')
      await send('Start',a)
      await movement('reprise',true)
      await send('Cancel')
      await movement('annulation',false)
      await send('Start',a)
      await movement('avant sortie',true)
      await send('Move',{...a,x:-20})
      await movement('hors écran',false)
      await send('Move',a)
      await movement('retour sans lever',false)
      await send('End')
      await send('Start',a)
      await send('Move',point(1,.45,.62))
      await movement('avant perte de capture',true)
      // Lâcher la capture réelle sans lever le doigt. Chrome émet lui-même la perte.
      await page.evaluate(()=>{
        const game=document.querySelector('#game'), id=window.contacts.at(-1).id
        if(!game.hasPointerCapture(id))throw Error('Capture absente sur #game')
        game.releasePointerCapture(id)
      })
      await send('Move',point(1,.58,.47))
      await movement('perte de capture',false)
      await send('End')
      await mixed('Space')
    }else{
      await page.keyboard.up('Space')
      await page.mouse.click(a.x,a.y,{button:'right'})
    }
    await movement('arrêt',false)
    await page.evaluate(()=>{
      for(let i=0;i<150 && document.querySelector('#signal').dataset.lid!=='open';i++)window.advance(20)
    })
    assert.equal(await movement('œil ouvert',false,160),'open')
    assert.match(await text('#signal'),/^Freeze$/i)
    await capture('solo-ouvert')
    await home()
    distance=0
    if(touch){
      await launch('#hard')
      await send('Start',b)
    }else await page.keyboard.down('h')
    assert.equal(await movement('HARD',true,720),'closed')
    assert(!await visible('#signal'))
    await capture('hard')
    if(touch){
      await send('End')
      await movement('HARD · levé',false)
      await mixed('h')
      await sound()
    }else await page.keyboard.up('h')
    await movement('HARD · arrêt',false)
    await home()
    if(touch){
      // Sur un PC tactile, le refus du duel ne doit pas laisser son bouton
      // actif pour le prochain appui sur Espace.
      await tap('#duel')
      await page.keyboard.down('Space')
      distance=0
      await movement('Espace après toucher DUEL',true)
      assert.equal(await page.locator('#field .walker').count(),1)
      assert.match(await text('#message'),/SPACE/)
      await page.keyboard.up('Space')
      await page.keyboard.press('Escape')
      assert(await visible('#title'))
      // Repasser au doigt et franchir la ligne. Le libellé de victoire est
      // plus long que les signaux usuels, surtout en portrait.
      await tap('#solo')
      let held=false
      for(let i=0;i<500;i++){
        const state=await advance(40)
        if(state.distance===100)break
        if(held!==(state.lid!=='open')){
          held=!held
          if(held)await send('Start',a)
          else await send('End')
        }
      }
      if(held)await send('End')
      assert.match(await text('#signal'),/^Level cleared$/i)
      const clear=await page.evaluate(()=>{
        const range=document.createRange()
        range.selectNodeContents(document.querySelector('#signal'))
        const back=document.querySelector('#foot button').getBoundingClientRect()
        return [...range.getClientRects()].every(r=>r.bottom<=back.top || r.right<=back.left)
      })
      assert(clear,'Le retour recouvre le signal')
      await capture('arrivee')
      await home()
    }
    const {events,menus}=await page.evaluate(()=>({events:window.contacts,menus:window.contextMenus.map(e=>e.defaultPrevented)}))
    const count=type=>events.filter(e=>e.type===type).length
    checks.trusted=events.every(e=>e.trusted)
    assert(checks.trusted)
    if(touch){
      checks.secondary=events.filter(e=>e.type==='pointerdown' && !e.primary).length
      checks.minX=Math.min(...events.filter(e=>e.type==='pointermove').map(e=>e.x))
      assert(checks.secondary>=2)
      assert(checks.minX<0)
      assert(count('pointercancel')>0)
    }else assert(menus.length>0)
    assert(menus.every(Boolean))
    assert.deepEqual(errors,[])
    const counts=Object.fromEntries([...new Set(events.map(e=>e.type))].map(type=>[type,count(type)]))
    console.log(format,counts,steps.length,'contrôles de mouvement')
    return {format,touch,hint,checks,counts,menus,captures,steps}
  }finally{await page.close()}
}

const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
let browser
try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const url='http://127.0.0.1:'+server.httpServer.address().port
  const report={browser:browser.version(),input:'Chrome CDP Input.dispatchTouchEvent',runs:[]}
  for(const profile of [[1920,1080,false],[360,640,true],[844,390,true]]){
    report.runs.push(await check(browser,url,...profile))
  }
  await writeFile(output+'/tactile.json',JSON.stringify(report,null,2)+'\n')
}finally{
  await browser?.close()
  await server.close()
}
