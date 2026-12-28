// node scripts/check-hard-lamp.mjs
// L’option --before rejoue uniquement l’archive E9.1 quater dans le cache.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const before=process.argv.includes('--before')
const outDir=before?'node_modules/.cache/avant-quinquies':'dist'
const output=before?'node_modules/.cache/avant-quinquies-hard':'docs/proofs/E9.1-quinquies'
const viewport={width:1920,height:1080}
const errors=[]

// Même tirage et même horloge pour les deux parties. Le moteur et les commandes
// au clavier produisent les scores et les publient dans le profil temporaire.
function instrument(){
  let time=0, queue=[], seed=1209
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  window.advance=goal=>{
    for(let i=0;i<1000;i++){
      time+=20
      const callbacks=queue
      queue=[]
      callbacks.forEach(callback=>callback(time))
      const lid=document.querySelector('#signal').dataset.lid
      if(goal==='result' && !document.querySelector('#tag-form').hidden)return
      if(goal==='approach' && (lid==='opening' || Number(document.querySelector('.walker').dataset.distance)>=68))return
      if(goal===lid || goal==='sample')return
    }
    throw Error('État non atteint : '+goal)
  }
  // La surface du shader est encore lisible au moment de la composition.
  // Dans le halo seul, RGB est prémultiplié par alpha. Le quotient des sommes
  // retrouve la teinte émise avant le mélange avec le décor.
  const draw=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(...args){
    const surface=args[0]
    if(window.sampleLamp===true && this.canvas.className==='walker' && surface.className==='cloth-surface'){
      const gl=surface.getContext('webgl'), program=gl.getParameter(gl.CURRENT_PROGRAM)
      const uniform=key=>gl.getUniform(program,gl.getUniformLocation(program,key))
      function tint(layer,key){
        const ctx=layer.getContext('webgl'), p=ctx.getParameter(ctx.CURRENT_PROGRAM)
        const location=ctx.getUniformLocation(p,key)
        if(location)return Array.from(ctx.getUniform(p,location),v=>+v.toFixed(5))
      }
      const [x,y]=uniform('lamp'), [left,top,w,h]=uniform('bounds')
      const rgba=new Uint8Array(8*12*4), totals=[0,0,0,0]
      gl.readPixels(Math.round((x+8-left)*surface.width/w),surface.height-Math.round((y-top)*surface.height/h)-6,
        8,12,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      rgba.forEach((v,i)=>totals[i%4]+=v)
      if(!totals[3])throw Error('Halo absent')
      const r=this.canvas.getBoundingClientRect()
      const p=this.getTransform().transformPoint({x,y})
      window.sampleLamp={
        flameTint:tint(surface,'flameTint'),
        fuel:1-Number(document.querySelector('#dusk').style.opacity)/.97,
        reflectionTint:tint(document.querySelector('#scene .crypt-surface'),'reflectionTint'),
        glowTint:tint(document.querySelector('#scene .ground-mist'),'glowTint'),
        haloRGB:totals.slice(0,3).map(v=>+(v/totals[3]).toFixed(4)),
        x:Math.round(r.left+p.x*r.width/this.canvas.width),
        y:Math.round(r.top+p.y*r.height/this.canvas.height),
        groundY:Math.round(r.top+122*r.height/153),
      }
    }
    return draw.apply(this,args)
  }
}

async function screenshot(page,name){
  const buffer=await page.screenshot({path:join(output,name+'.png')})
  return buffer.toString('base64')
}

// Lire les pixels composés de la capture 1080p dans un canvas hors écran.
function decode(){
  window.readShot=async png=>{
    const im=new Image()
    im.src='data:image/png;base64,'+png
    await im.decode()
    const c=document.createElement('canvas')
    c.width=im.width;c.height=im.height
    const ctx=c.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(im,0,0)
    return (x,y,w,h)=>ctx.getImageData(x,y,w,h).data
  }
}

async function play(page,hard){
  const key=hard?'h':'Space', tag=hard?'HEX':'SOL'
  const advance=goal=>page.evaluate(goal=>window.advance(goal),goal)
  await page.keyboard.down(key)
  assert.equal(await page.locator('#signal').isHidden(),hard)
  await advance('opening')
  await page.keyboard.up(key)
  await advance('closing')
  await page.keyboard.down(key)
  await advance('approach')
  await page.keyboard.up(key)
  await advance('open')
  const state=await page.evaluate(()=>{
    window.sampleLamp=true
    window.advance('sample')
    for(const animation of document.getAnimations()){animation.pause();animation.currentTime=performance.now()}
    const player=document.querySelector('#field .walker')
    return {ms:performance.now(),distanceM:+player.dataset.distance,stance:player.dataset.pose,lamp:window.sampleLamp}
  })
  assert.equal(state.stance,'still')
  assert(state.lamp.haloRGB,'Le rendu WebGL de la lampe est requis')
  const image=await screenshot(page,hard?'hard-jeu':'solo-jeu')
  const rendered=await page.evaluate(async({image,lamp})=>{
    const pixels=await window.readShot(image)
    function meanRGB(dx,dy,w,h){
      const x=lamp.x+dx,y=lamp.y+dy
      const data=pixels(x,y,w,h), totals=[0,0,0]
      for(let i=0;i<data.length;i+=4)for(let k=0;k<3;k++)totals[k]+=data[i+k]
      return {x,y,w,h,rgb:totals.map(v=>+(v/(w*h)).toFixed(2))}
    }
    return {glass:meanRGB(-5,-8,11,17),halo:meanRGB(19,-8,14,17),
      litCloth:meanRGB(-48,-7,16,15),back:meanRGB(-95,-40,35,30),
      floor:meanRGB(19,lamp.groundY-lamp.y-10,48,18)}
  },{image,lamp:state.lamp})
  // Le solo se laisse prendre. En HARD, attendre la fermeture avant de repartir.
  if(hard)await advance('closing')
  await page.keyboard.down(key)
  await advance('result')
  await page.keyboard.up(key)
  await page.keyboard.type(tag)
  await page.keyboard.press('Enter')
  const score=await page.locator('#result-title').innerText()
  assert((await page.locator('#result-board .current').innerText()).includes(tag))
  assert.equal(await page.locator('#result-mode .hard-badge').count(),Number(hard))
  return {key,tag,score,...state,rendered}
}

async function contrasts(page,name,selectors){
  await page.evaluate(()=>document.fonts.ready)
  const visible=await screenshot(page,name)
  const style=await page.addStyleTag({content:selectors.join(',')+'{-webkit-text-fill-color:transparent!important;text-shadow:none!important}'})
  const masked=(await page.screenshot()).toString('base64')
  await style.evaluate(el=>el.remove())
  return page.evaluate(async({name,selectors,visible,masked})=>{
    const shot=await window.readShot(visible), bg=await window.readShot(masked)
    function luminance(rgb){
      const [r,g,b]=rgb.map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      return .2126*r+.7152*g+.0722*b
    }
    const hex=rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('')
    return selectors.map(selector=>{
      const targets=document.querySelectorAll(selector)
      if(targets.length!==1)throw Error('Nombre inattendu de badges : '+selector)
      const el=targets[0], box=el.getBoundingClientRect()
      if(box.left<0 || box.top<0 || box.right>innerWidth || box.bottom>innerHeight)throw Error('Hors champ : '+selector)
      const rect=[Math.floor(box.left),Math.floor(box.top),Math.ceil(box.width)+1,Math.ceil(box.height)+1]
      const rgb=getComputedStyle(el).color.match(/\d+/g).map(Number)
      const ink=luminance(rgb)
      const a=shot(...rect), b=bg(...rect)
      let minimum=Infinity, background, pixels=0
      for(let i=0;i<a.length;i+=4){
        if(a[i]===b[i] && a[i+1]===b[i+1] && a[i+2]===b[i+2])continue
        pixels++
        const color=[b[i],b[i+1],b[i+2]], ground=luminance(color)
        const ratio=(Math.max(ink,ground)+.05)/(Math.min(ink,ground)+.05)
        if(ratio<minimum){minimum=ratio;background=hex(color)}
      }
      if(!pixels)throw Error('Texte absent : '+selector)
      return {name,selector,text:el.innerText,ink:hex(rgb),background,pixels,minimum}
    })
  },{name,selectors,visible,masked})
}

const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
let browser
try{
  await mkdir(output,{recursive:true})
  const url='http://127.0.0.1:'+server.httpServer.address().port
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const context=await browser.newContext({viewport,deviceScaleFactor:1})
  await context.addInitScript(decode)
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  const board=await context.newPage()
  await board.goto(url+'/board.html')
  await board.getByText('Be the first to play').waitFor()
  const page=await context.newPage()
  await page.addInitScript(instrument)
  await page.goto(url)
  const solo=await play(page,false)
  await page.reload()
  const hard=await play(page,true)
  assert.deepEqual([hard.ms,hard.distanceM,hard.lamp.x,hard.lamp.y],[solo.ms,solo.distanceM,solo.lamp.x,solo.lamp.y])
  const readings=await contrasts(page,'hard-classement',['#result-mode .hard-badge','#result-board .hard-badge'])
  await page.keyboard.press('Space')
  readings.push(...await contrasts(page,'hard-accueil',['.hard-hint kbd','#home-board .hard-badge']))
  await board.bringToFront()
  await board.locator('#ranking .hard-badge').waitFor()
  assert.equal(await board.locator('#last').innerText(),hard.score)
  assert((await board.locator('#detail').innerText()).includes(hard.tag))
  readings.push(...await contrasts(board,'hard-board',['#ranking .hard-badge','#detail .hard-badge']))
  const report={browser:browser.version(),viewport,seed:1209,solo,hard,contrasts:readings}
  console.log(JSON.stringify(report))
  assert.deepEqual(errors,[])
  for(const sample of readings){
    assert(sample.minimum>=4.5,sample.selector)
    if(!before)assert.equal(sample.ink,'#4de06b',sample.selector)
  }
  for(const run of [solo,hard]){
    const green=!before && run===hard
    const expected=green?[.30,.88,.42]:[.25,.79,.90]
    if(!before){
      assert.deepEqual(run.lamp.flameTint,expected)
      // Depuis E9.7, la dalle suit le combustible par paliers d'un point.
      const base=green?expected:[.14,.79,1]
      assert(run.lamp.fuel>0 && run.lamp.fuel<=1)
      base.forEach((v,i)=>assert(Math.abs(run.lamp.reflectionTint[i]/v-run.lamp.fuel)<.0101))
      assert.deepEqual(run.lamp.glowTint,green?expected:[.29,.80,.89])
    }
    expected.forEach((channel,i)=>assert(Math.abs(run.lamp.haloRGB[i]-channel)<.02,'Teinte WebGL du halo'))
    const [r,g,b]=run.rendered.glass.rgb
    assert(g>r && (green?g>b:b>r),'Teinte de la vitre')
    const [red,greenWool,blue]=run.rendered.back.rgb
    assert(blue>greenWool && greenWool>red,'Cape bleu pétrole')
  }
  // Le cœur clair de la flamme et le décor atténuent la teinte émise.
  // Comparer le gain du canal vert sur le bleu pour chaque zone éclairée.
  const green=area=>area.rgb[1]-area.rgb[2]
  for(const key of ['glass','halo','litCloth','floor']){
    const gain=green(hard.rendered[key])-green(solo.rendered[key])
    assert(before?Math.abs(gain)<1:gain>0,'Écart de teinte HARD / solo : '+key)
  }
  await writeFile(join(output,'hard.json'),JSON.stringify(report,null,2)+'\n')
}finally{
  await browser?.close()
  await server.close()
}
