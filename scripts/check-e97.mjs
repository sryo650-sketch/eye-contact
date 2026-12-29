// Captures du build. Le temps et les tirages sont pilotés, les commandes passent par Chrome.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { preview } from 'vite'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const out=process.env.LIGHT_PROOFS || 'docs/proofs/E9.9/light'
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const url='http://127.0.0.1:'+server.httpServer.address().port
const errors=[], runs=[]
let browser

function clock(fallback) {
  Math.random=()=>.5
  let t=0, queue=[]
  Object.defineProperty(performance,'now',{value:()=>t})
  window.requestAnimationFrame=cb=>queue.push(cb)
  window.advance=ms=>{
    do {
      const dt=Math.min(50,ms)
      t+=dt
      ms-=dt
      const pending=queue
      queue=[]
      pending.forEach(cb=>cb(t))
    } while(ms>0)
  }
  // Mesurer la lumière projetée indépendamment du mouvement dessiné dans le verre.
  const draw=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(surface,...args){
    if(surface.className==='cloth-surface' && this.canvas.className==='walker'){
      const gl=surface.getContext('webgl'), p=gl.getParameter(gl.CURRENT_PROGRAM)
      const read=name=>gl.getUniform(p,gl.getUniformLocation(p,name))
      window.lamp=read('lamp')[3]
      window.flameTime=read('flameShape')[2]
    }
    return draw.call(this,surface,...args)
  }
  window.echo=[]
  const convolve=AudioContext.prototype.createConvolver
  AudioContext.prototype.createConvolver=function(){
    window.echo.push(t)
    if(fallback)throw new DOMException('Refus audio simulé')
    return convolve.call(this)
  }
  if(fallback){
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl') ? null : original.call(this,type,...args)
    }
  }
}

async function play(hard,phone,fallback=false) {
  const name=(phone?'phone-':fallback?'2d-':'')+(hard?'hard':'solo')
  const viewport=phone?{width:360,height:640}:{width:1920,height:1080}
  const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone})
  const cdp=await page.context().newCDPSession(page)
  page.on('pageerror',e=>errors.push(String(e)))
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).origin===url)return route.continue()
    errors.push(route.request().url())
    return route.abort()
  })
  await page.addInitScript(clock,fallback)
  await page.goto(url)
  await page.evaluate(()=>document.fonts.ready)
  const key=hard?'h':'Space'
  const move=down=>phone ? cdp.send('Input.dispatchTouchEvent',{
    type:down?'touchStart':'touchEnd',touchPoints:down?[{x:180,y:330}]:[],
  }) : page.keyboard[down?'down':'up'](key)
  const begin=async()=>{
    if(phone)await page.locator(hard?'#hard':'#solo').tap()
    else await page.keyboard.press(key)
  }
  const state=(ms=0)=>page.evaluate(ms=>{
    window.advance(ms)
    const el=id=>document.getElementById(id)
    const box=id=>el(id).getBoundingClientRect()
    const signal=el('signal'), message=el('message')
    const gl=document.querySelector('#scene .crypt-surface')?.getContext('webgl')
    const program=gl?.getParameter(gl.CURRENT_PROGRAM)
    const gaze=program&&gl.getUniformLocation(program,'gaze')
    return {
      gaze:gaze?gl.getUniform(program,gaze)[0]:undefined,level:el('level').textContent,lid:signal.dataset.lid,visible:!el('fuel').hidden,
      seconds:+el('fuel').textContent,low:el('fuel').classList.contains('low'),
      clear:box('level').right<box('fuel').left && box('fuel').right<box('points').left,
      shade:+el('dusk').style.opacity,dark:+el('blackout').style.opacity,
      width:box('game-eye').width,signal:signal.hidden?'':signal.textContent,
      hint:message.hidden?'':message.textContent,
      distance:+document.querySelector('.walker').dataset.distance,
      lamp:window.lamp,flameTime:window.flameTime,bar:el('fuel').querySelector('b').style.transform,
      reflection:program?Array.from(gl.getUniform(program,gl.getUniformLocation(program,'reflectionTint'))):undefined,
      elapsed:Math.round(18000*(1-new DOMMatrix(document.querySelector('#fuel b').style.transform).a)),
      echo:window.echo.slice(),svg:!!document.querySelector('#game-eye svg'),
    }
  },ms)
  const shot=async label=>page.screenshot({path:out+'/'+name+'/'+label+'.png'})
  await mkdir(out+'/'+name,{recursive:true})
  await begin()
  assert.equal(await page.locator('#proto, input[name=lvl]').count(),0)
  const checkpoints=[]
  // À tirage constant, les regards durent 1 310 ms et le dernier commence à 22 530 ms.
  let t=0
  const at=async ms=>{
    const s=await state(ms-t)
    t=ms
    return {ms,...s}
  }
  const fire=()=>page.evaluate(()=>document.querySelector('#fuel canvas').toDataURL())
  const frozen=s=>[s.seconds,s.bar,s.shade,s.lamp,s.reflection]
  async function stare(start,duration,label){
    const first=await at(start), shape=await fire()
    assert.equal(first.lid,'open')
    await shot(label+'-debut')
    const last=await at(start+duration-1)
    assert.equal(last.lid,'open')
    assert.deepEqual(frozen(last),frozen(first))
    assert.notEqual(await fire(),shape)
    if(!fallback)assert(last.flameTime>first.flameTime && first.lamp>0)
    await shot(label+'-fin')
    const closing=await at(start+duration)
    assert.equal(closing.lid,'closing')
    assert.deepEqual(frozen(closing),frozen(first))
    const after=await at(start+duration+1)
    assert.notEqual(after.bar,first.bar)
    return {first,last,closing,after}
  }
  const stares=[]
  for(const [ms,left] of [[0,18000],[8620,12000],[15930,6000],[15931,5999],[19240,4000],[21240,2000],[24550,0]]){
    if(ms===8620)stares.push(await stare(2190,1310,'regard'))
    if(ms===24550)stares.push(await stare(22530,1310,'regard-faible'))
    const s=await at(ms)
    assert(s.visible && s.clear && s.seconds===Math.ceil(left/1000) && s.distance===0 && s.svg===fallback,JSON.stringify(s))
    assert.equal(s.elapsed,18000-left)
    assert.equal(s.low,left<6000)
    if(hard)assert.equal(s.signal+s.hint,'')
    else assert.equal(s.hint==='Your light is fading. Hurry!',left<6000)
    if(checkpoints.length)assert(s.shade>checkpoints.at(-1).shade)
    await shot(left===5999?'alerte':left?String(left/1000):'extinction')
    checkpoints.push(s)
  }
  await state(1950)
  assert.match(await page.locator('#result-detail').innerText(),/^Your light went out · /)
  await shot('result')
  await page.keyboard.press('Escape')
  await begin()
  let s=await state(),held=false
  for(let i=0;i<800 && s.level!=='Level 3';i++){
    const go=s.lid!=='open'
    if(held!==go){await move(go); held=go}
    s=await state(50)
  }
  if(held)await move(false)
  assert.equal(s.level,'Level 3')
  const before=await state(4474-s.elapsed)
  assert.equal(before.lid,'closed')
  assert.equal(before.dark,0)
  const curve=[]
  for(let i=0;i<55;i++){
    // Sonder au milieu de chaque milliseconde pour éviter l'arrondi du dernier mètre.
    s=await state(i?10:1.5)
    assert.equal(s.lid,'dark')
    if(!fallback)assert.equal(s.gaze,0)
    assert.equal(s.signal+s.hint,'')
    assert(s.dark>=(curve.at(-1)??0))
    if(i>=11)assert.equal(s.dark,1)
    curve.push(s.dark)
    if(i===22)await shot('blackout')
  }
  const seen=await state(10)
  assert.equal(seen.dark,0)
  assert.equal(seen.lid,'open')
  if(!fallback)assert.equal(seen.gaze,1)
  assert(Math.abs(seen.width/before.width-1.62)<.001)
  assert.deepEqual(seen.echo,[0,26500])
  await shot('return')
  const surge=await state(1400)
  assert.equal(surge.lid,'open')
  assert.deepEqual(frozen(surge),frozen(seen))
  const retreat=await state(230)
  assert.notEqual(retreat.bar,seen.bar)
  assert(Math.abs(retreat.width/before.width-(1+.62*.91**12))<.001)
  runs.push({name,viewport,checkpoints,stares,before,curve,seen,surge,retreat})
  console.log(name,seen.width/before.width,seen.echo)
  await page.close()
}

try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  for(const phone of [false,true])for(const hard of [false,true])await play(hard,phone)
  await play(false,false,true)
  assert.deepEqual(errors,[])
  await writeFile(out+'/chrome.json',JSON.stringify({chrome:browser.version(),errors,runs},null,2)+'\n')
} finally { await browser?.close(); await server.close() }
