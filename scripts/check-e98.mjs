import assert from 'node:assert/strict'
import { chromium, chrome, serve, save, clock, go, settled, out } from './e98-run.mjs'

const {url,stop}=await serve()
const browser=await chromium.launch(chrome)
const errors=[],checks={}
function observe() {
  const proto=CanvasRenderingContext2D.prototype
  const {drawImage,clearRect,fillText}=proto
  const captions=new WeakMap()
  window.labels=[]
  window.appearance=[]
  window.placements=[]
  window.clashes=[]
  proto.fillText=function(text,...args){
    if(/^[A-Z]{3}$/.test(text))captions.set(this.canvas,{text,color:this.fillStyle})
    return fillText.call(this,text,...args)
  }
  proto.clearRect=function(...args){
    if(this.canvas.id==='statues'){window.labels=[];window.appearance=[];window.placements=[]}
    return clearRect.apply(this,args)
  }
  proto.drawImage=function(tile,x,y,w,h,...rest){
    if(this.canvas.id==='statues'&&tile instanceof ImageBitmap){
      window.appearance.push(this.globalAlpha)
      window.placements.push({size:tile.width,x,y,w,h,alpha:this.globalAlpha})
    }
    if(this.canvas.id==='statues'&&captions.has(tile)){
      for(const b of labels)if(Math.min(x+w,b.x+b.w)-Math.max(x,b.x)>.01&&Math.min(y+h,b.y+b.h)-Math.max(y,b.y)>.01)
        clashes.push(b.text)
      labels.push({...captions.get(tile),x,y,w,h,alpha:this.globalAlpha})
    }
    return drawImage.call(this,tile,x,y,w,h,...rest)
  }
}
async function start(opts){
  const phone=!!opts.phone
  const page=await browser.newPage({viewport:phone?{width:360,height:640}:{width:1280,height:720},hasTouch:phone,isMobile:phone})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('request',req=>{if(!req.url().startsWith(url)&&/^https?:/.test(req.url()))errors.push(req.url())})
  await page.addInitScript(clock,opts)
  await page.addInitScript(observe)
  if(opts.failure){
    await page.route('**/statue-worker*.js',async route=>{
      const response=await route.fetch()
      const fault=opts.failure==='lost'?
        'const draw=WebGLRenderingContext.prototype.drawArrays; WebGLRenderingContext.prototype.drawArrays=function(...args){draw.apply(this,args);this.getExtension("WEBGL_lose_context").loseContext()}':
        'const source=WebGLRenderingContext.prototype.shaderSource; WebGLRenderingContext.prototype.shaderSource=function(s){source.call(this,s,"invalid")}'
      await route.fulfill({response,body:'{'+fault+'};'+await response.text()})
    })
  }
  await page.goto(url)
  await page.evaluate(()=>document.fonts.ready)
  if(opts.mode!=='duel'&&!opts.failure&&!opts.immediate)await settled(page)
  if(phone)await page.locator('#'+opts.mode).tap()
  else await page.keyboard.press(opts.mode==='hard'?'h':opts.mode==='duel'?'a':'Space')
  return page
}
async function shot(page,file){
  const r=await page.evaluate(()=>({
    level:levelNo(),lid:lid(),beam:beam(),labels,clashes:clashes.length,
    gauge:document.querySelector('#fuel').style.getPropertyValue('--tint'),
    seconds:document.querySelector('#fuel span').textContent,
    statues:!document.querySelector('#statues').hidden
  }))
  console.log(file,r.level,r.lid,r.beam,r.labels.map(x=>x.text))
  assert.equal(r.clashes,0)
  assert.equal(r.beam,Number(r.lid==='open'))
  checks[file]=r
  await page.screenshot({path:out+file+'.png'})
}
async function sequence(opts){
  const name=(opts.phone?'phone-':'')+(opts.crowd?'crowd-':'')+opts.mode
  const page=await start(opts)
  const memory=[]
  const cdp=await page.context().newCDPSession(page)
  for(let n=1;n<=(opts.memory?20:8);n++){
    if(n>1)await go(page,n)
    await settled(page)
    if(opts.memory){
      await cdp.send('HeapProfiler.collectGarbage')
      const heap=await cdp.send('Runtime.getHeapUsage')
      const cache=await page.evaluate(()=>window.cache)
      assert.equal(cache.errors,0)
      for(const i of [n,n+1])assert.equal(cache.levels[i],3*(Math.min(9,i+1)+(i===8?10:0)))
      assert.equal(Object.keys(cache.levels).length,2)
      // Lors d'un remplacement, les trois nouvelles images précèdent la fermeture des anciennes.
      assert(cache.images<=84 && cache.peak<=87)
      assert(cache.peakBytes<=100*1024**2)
      memory.push({n,cache,heap,dom:await cdp.send('Memory.getDOMCounters')})
      await save('memory',memory)
      console.log('Mémoire',n,cache.images,cache.bytes,heap.usedSize)
    }
    if(opts.crowd?n!==8:![1,3,5,8].includes(n))continue
    await page.evaluate(()=>{move(true);for(let i=0;i<14;i++)step();move(false)})
    await shot(page,name+'-'+n+'-closed')
    await page.evaluate(()=>{
      for(let i=0;i<80&&lid()!=='open';i++)step()
      for(let i=0;i<4;i++)step()
    })
    await shot(page,name+'-'+n+'-open')
    if(opts.crowd){
      const samples=await page.evaluate(()=>{
        const rows=[]
        for(let i=0;i<250 && !cleared();i++){
          move(!['open','dark'].includes(lid()));step()
          rows.push({m:document.querySelector('#points').textContent,tags:labels.filter(l=>l.alpha>.55).map(l=>l.text)})
        }
        move(false)
        return {clashes,rows}
      })
      assert.equal(samples.clashes.length,0)
      assert(samples.rows.some(s=>s.tags.length>0))
      checks[name]=samples
    }
  }
  await page.close()
}
async function pivot(){
  const page=await start({mode:'hard'})
  const rows=await page.evaluate(()=>{
    const frames=[]
    const gauge=document.querySelector('#fuel'),fire=gauge.querySelector('canvas')
    const before=fire.toDataURL(),tint=gauge.style.getPropertyValue('--tint')
    for(let i=0;i<=380;i++){
      if(i)step(10)
      const angle=uniform('#game-eye canvas','turn')[1]
      frames.push({ms:performance.now(),lid:lid(),angle,openness:1-Math.abs(angle)/Math.PI,gaze:beam()})
    }
    const animated=before!==fire.toDataURL()
    for(let i=0;i<270;i++)step()
    return {frames,tint,animated,lowTint:gauge.style.getPropertyValue('--tint'),lowColor:getComputedStyle(gauge).color}
  })
  const {frames,...flame}=rows
  assert.deepEqual(flame,{tint:'rgb(77,224,107)',animated:true,lowTint:'rgb(77,224,107)',lowColor:'rgb(255, 82, 98)'})
  assert(frames.some(f=>f.openness>.3&&f.openness<.35))
  assert(frames.some(f=>f.gaze>0&&f.gaze<.04))
  assert(frames.some(f=>f.lid==='closing'&&f.gaze>0))
  for(const f of frames){
    const expected=Math.max(0,(f.openness-.35)/.65)**1.4
    assert(Math.abs(f.gaze-expected)<1e-5)
    if(f.openness<=.35)assert.equal(f.gaze,0)
  }
  await save('hard-frames',frames)
  checks.pivot={flame,first:frames.find(f=>f.gaze>0),last:frames.findLast(f=>f.gaze>0)}
  await page.close()
}
async function duel(){
  const page=await start({mode:'duel'})
  await page.evaluate(()=>{press('a',true);press('l',true);for(let i=0;i<20;i++)step()})
  await shot(page,'duel-closed')
  const state=await page.evaluate(()=>{
    press('a',false);press('l',false)
    for(let i=0;i<30 && lid()!=='open';i++)step()
    return {targets:Array.from(uniform('#scene .crypt-surface','targets')),cache}
  })
  const [a,b,c,d]=state.targets
  assert(Math.abs(a+c-1)<1e-5 && b===d && a<c)
  assert.equal(state.cache.images,0)
  checks.targets=state.targets
  await shot(page,'duel-open')
  assert(!checks['duel-open'].statues)
  await page.evaluate(()=>{
    for(let i=0;i<40 && lid()==='open';i++)step()
    press('a',true)
    for(let i=0;i<36;i++)step()
    press('a',false)
    for(let i=0;i<60 && lid()!=='open';i++)step()
  })
  await shot(page,'duel-offset')
  await page.close()
}
async function fallback(kind){
  const page=await start({mode:'solo',refuse:kind==='2d',failure:kind==='2d'?null:kind})
  await settled(page)
  const r=await page.evaluate(()=>{
    travel(20)
    return {hidden:document.querySelector('#statues').hidden,metres:document.querySelector('#points').textContent,cache}
  })
  checks[kind]=r
  assert(r.hidden&&parseInt(r.metres)>0)
  assert.equal(r.cache.errors,kind==='2d'?0:1)
  await page.screenshot({path:out+kind+'.png'})
  await page.close()
}
async function end(){
  const page=await start({mode:'solo',empty:true})
  const r=await page.evaluate(()=>{
    const fire=()=>document.querySelector('#fuel canvas').toDataURL()
    const first=fire()
    move(true);step(40);move(false)
    const anim=first!==fire()
    for(let i=0;i<360;i++)step()
    const color=getComputedStyle(document.querySelector('#fuel')).color
    const tint=document.querySelector('#fuel').style.getPropertyValue('--tint')
    for(let i=0;i<140&&document.querySelector('#fuel span').textContent!=='0';i++)step()
    return {anim,color,tint,extinction:beam()}
  })
  assert(r.anim && r.color==='rgb(255, 82, 98)')
  await page.evaluate(()=>{for(let i=0;i<8;i++)step()})
  r.seized=await page.evaluate(()=>beam())
  assert.equal(r.seized,1)
  await page.evaluate(()=>{for(let i=0;i<45;i++)step()})
  await page.fill('#tag','ICE')
  await page.keyboard.press('Enter')
  r.saved=await page.evaluate(()=>JSON.parse(localStorage.getItem(day)).top[0])
  assert.equal(r.saved.distance,.64)
  checks.run=r
  await page.close()
}
async function arrival(){
  const page=await start({mode:'solo',immediate:true,empty:true})
  const first=await page.evaluate(()=>({pending:cache.pending,images:cache.images}))
  assert(first.pending && !first.images)
  await settled(page)
  const opacity=await page.evaluate(()=>{
    const samples=[]
    for(let i=0;i<12;i++){
      step(50)
      samples.push(Math.max(...appearance))
    }
    return samples
  })
  assert.equal(opacity[0],0)
  assert.equal(opacity[10],1)
  assert(opacity.every((v,i)=>!i||(v>=opacity[i-1] && v-opacity[i-1]<.15)))
  checks.arrival={first,stepMs:50,opacity}
  await page.close()
}
// Figer le jeu pendant le travail réel du GPU, d'abord à mi-fondu puis à pleine opacité.
async function refinement(){
  const page=await start({mode:'solo',immediate:true,empty:true})
  const wait=jobs=>page.waitForFunction(n=>cache.jobs>=n&&cache.images===15,jobs,{polling:20,timeout:60000})
  const frame=ms=>page.evaluate(ms=>{step(ms);return placements},ms)
  await wait(6)
  await frame(0)
  const a=await frame(250)
  await wait(7)
  const b=await frame(0)
  const c=await frame(350)
  await settled(page)
  const d=await frame(0)
  const geometry=rows=>rows.map(({size,...box})=>box)
  for(const [before,after,opacity] of [[a,b,.5],[c,d,1]]){
    assert.deepEqual(geometry(before),geometry(after))
    assert(after.some((img,i)=>img.size===512 && before[i].size===320 && img.alpha===opacity))
  }
  checks.refinement={halfway:[a,b],complete:[c,d]}
  await page.close()
}
async function closeup(){
  const page=await start({mode:'solo',immediate:true,empty:true})
  await page.setViewportSize({width:1920,height:1080})
  await page.evaluate(()=>{
    window.holdIce=true
    const top=['SKY','ICE','SUN'].map((tag,i)=>({tag,id:tag,mode:'solo',level:3,
      distance:[64,46,27][i],score:900-i*100}))
    localStorage.setItem(day,JSON.stringify({top}))
    dispatchEvent(new StorageEvent('storage',{key:day}))
  })
  await go(page,2)
  await go(page,3)
  await page.evaluate(()=>{
    for(let i=0;i<350&&parseInt(document.querySelector('#points').textContent)<251;i++){
      move(!['open','dark'].includes(lid()))
      step()
    }
    move(false)
  })
  await page.waitForFunction(()=>window.deliverIce!==undefined,undefined,{polling:50,timeout:120000})
  const view=async name=>{
    const state=await page.evaluate(()=>{
      step(0)
      return {distance:document.querySelector('#points').textContent,placements,labels}
    })
    await page.screenshot({path:out+name+'.png',clip:{x:1490,y:560,width:390,height:520}})
    return state
  }
  await page.evaluate(()=>{step(0);for(let i=0;i<11;i++)step()})
  const draft=await view('ice-320')
  await page.evaluate(()=>deliverIce())
  const fine=await view('ice-512')
  assert.equal(draft.distance,'251 m')
  assert(draft.labels.some(l=>l.text==='ICE'))
  assert.deepEqual(draft.labels,fine.labels)
  const changed=fine.placements.filter((box,i)=>box.size!==draft.placements[i].size)
  assert(changed.length && changed.every(box=>box.size===512))
  const geometry=rows=>rows.map(({size,...box})=>box)
  assert.deepEqual(geometry(draft.placements),geometry(fine.placements))
  checks.closeup={draft,fine}
  await page.close()
}
async function ranks() {
  const page=await start({mode:'solo',empty:true})
  const tags=()=>page.evaluate(()=>{
    for(let i=0;i<16;i++)step()
    return labels.map(l=>l.text)
  })
  const replace=async top=>{
    await page.evaluate(top=>{
      localStorage.setItem(day,JSON.stringify({top}))
      dispatchEvent(new StorageEvent('storage',{key:day}))
    },top)
    await settled(page)
    return tags()
  }
  const old={mode:'solo',tag:'OLD',score:900,id:'1',level:1}
  const ice={...old,id:'2',tag:'ICE',score:850,distance:34.79}
  const r={before:await tags(),arrival:await replace([old,ice]),exit:await replace([old])}
  assert.deepEqual(r,{before:[],arrival:['ICE'],exit:[]})
  await replace([ice])
  await page.keyboard.press('Control+Shift+x')
  await page.locator('#reset button[value="clear"]').click()
  await page.locator('#title').waitFor()
  await page.keyboard.press('Space')
  r.cleared=await tags()
  assert.deepEqual(r.cleared,[])
  assert.equal(await page.evaluate(()=>localStorage.getItem(day)),null)
  await replace([ice])
  await page.evaluate(()=>{
    const Now=Date
    window.Date=class extends Now {
      constructor(...args){ super(...(args.length?args:[Now.now()+86400000])) }
    }
  })
  await page.waitForTimeout(1250)
  r.nextDay=await tags()
  assert.deepEqual(r.nextDay,[])
  checks.ranks=r
  await page.close()
}
async function feint(){
  const page=await start({mode:'hard',empty:true})
  await go(page,2)
  await page.evaluate(()=>{
    Math.random=()=>levelNo()===2 && cleared() ? .04 : .5
  })
  await go(page,3)
  const result=await page.evaluate(()=>{
    const fake=[]
    for(let i=0;i<240;i++){
      step(10)
      if(lid()==='fake')fake.push(beam())
    }
    const peak=Math.max(...fake)
    const threshold=((.5-.35)/.65)**1.4
    return {peak,threshold,fake}
  })
  assert(result.peak>0&&result.peak<=result.threshold+1e-6)
  checks.feint=result
  await page.close()
}
async function match(){
  const page=await start({mode:'duel'})
  for(let n=1;n<=3;n++){
    const r=await page.evaluate(n=>{
      const key=n===2?'l':'a'
      let pressed=false
      const input=down=>{if(pressed!==down)press(key,down);pressed=down}
      for(let i=0;i<600;i++){
        if(levelNo()!==n||document.querySelector('#signal').textContent.includes('wins round'))break
        input(!['open','opening'].includes(lid()))
        step()
      }
      input(false)
      return {beam:beam(),round:levelNo(),winner:document.querySelector('#signal').textContent,hidden:document.querySelector('#statues').hidden}
    },n)
    assert(r.winner.includes('wins round')&&r.hidden&&r.beam===0)
    checks['round'+n]=r
    if(n===3)break
    await page.evaluate(n=>{for(let i=0;i<40&&levelNo()===n;i++)step()},n)
    await page.evaluate(()=>{for(let i=0;i<11;i++)step()})
    await shot(page,'duel-'+(n+1)+'-closed')
    await page.evaluate(()=>{for(let i=0;i<70&&lid()!=='open';i++)step()})
    await shot(page,'duel-'+(n+1)+'-open')
  }
  await page.close()
}
try {
  const tests={
    ranks,feint,match,pivot,arrival,refinement,closeup,
    solo:()=>sequence({mode:'solo'}),hard:()=>sequence({mode:'hard'}),
    phone:()=>sequence({mode:'solo',phone:true}),green:()=>sequence({mode:'hard',phone:true}),
    memory:()=>sequence({mode:'solo',crowd:true,memory:true}),
    group:()=>sequence({mode:'hard',crowd:true,phone:true}),
    duel,end,fail:async()=>{for(const kind of ['2d','shader','lost'])await fallback(kind)}
  }
  for(const name of (process.argv.length>2?process.argv.slice(2):Object.keys(tests))){
    await tests[name]()
    await save('checks-'+name,{errors,checks})
    for(const k in checks)delete checks[k]
    assert.deepEqual(errors,[])
  }
} finally { await browser.close();await stop() }
