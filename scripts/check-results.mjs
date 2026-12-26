// node scripts/check-results.mjs après compilation. Les deux tailles tactiles
// sont émulées par Chrome. Chaque taille utilise un profil temporaire distinct.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const outDir=process.env.RESULTS_DIST || 'dist'
const output=process.env.RESULTS_PROOFS || 'docs/proofs/E9.2-bis'
const sizes=[[1920,1080],[360,640],[844,390]]
const screens=[]

// L’horloge ne bouge pas entre les deux prises servant au calcul du contraste.
function clock(){
  let time=0, queue=[], seed=1209
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  window.advance=goal=>{
    for(let i=0;i<1000;i++){
      time+=40
      const callbacks=queue
      queue=[]
      callbacks.forEach(callback=>callback(time))
      if(!document.querySelector('#results').hidden)return 'result'
      const lid=document.querySelector('#signal').dataset.lid
      if(goal==='stop' && lid==='open')return 'open'
      if(goal==='safe' && (lid==='closing' || lid==='closed'))return 'safe'
      if(goal==='stone' && document.querySelector('.walker[data-pose=stone]'))return 'stone'
    }
    throw Error('Séquence non atteinte : '+goal)
  }
}

// Séparer les nœuds texte pour distinguer, entre autres, les touches, le
// libellé de leur bouton, les codes joueurs et les badges de la même cellule.
async function measure({visible,masked,placeholder}){
  async function decode(data){
    const image=new Image()
    image.src='data:image/png;base64,'+data
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=image.width;canvas.height=image.height
    const ctx=canvas.getContext('2d')
    ctx.drawImage(image,0,0)
    return ctx.getImageData(0,0,image.width,image.height).data
  }
  const image=await decode(visible), bg=await decode(masked)
  const readings=[]
  const paint=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  const hex=rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('')
  function luminance(rgb){
    const [r,g,b]=rgb.map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    return .2126*r+.7152*g+.0722*b
  }
  function label(el){
    if(el.id)return '#'+el.id
    if(el.classList.contains('brand'))return '.brand'
    const part=el.classList.contains('hard-badge')?'.hard-badge':el.localName
    const index=el.matches('th,td,tr')?':nth-child('+([...el.parentElement.children].indexOf(el)+1)+')':''
    return label(el.parentElement)+' '+part+index
  }
  function inspect(el,text,rects,pseudo=''){
    const name=label(el)+pseudo
    const style=getComputedStyle(el,pseudo || null)
    let alpha=pseudo?Number(style.opacity):1
    for(let e=el;e;e=e.parentElement)alpha*=Number(getComputedStyle(e).opacity)
    paint.clearRect(0,0,1,1)
    paint.fillStyle=style.color
    paint.fillRect(0,0,1,1)
    const [r,g,b,a]=paint.getImageData(0,0,1,1).data
    alpha*=a/255
    const ink=[r,g,b]
    let minimum=Infinity, background, pixels=0
    for(const box of rects){
      if(box.top<0 || box.left<0 || box.right>innerWidth || box.bottom>innerHeight)
        throw Error(name+' hors écran : '+JSON.stringify(box))
      for(let y=Math.floor(box.top);y<box.bottom;y++)for(let x=Math.floor(box.left);x<box.right;x++){
        const i=4*(y*innerWidth+x)
        if(image[i]===bg[i] && image[i+1]===bg[i+1] && image[i+2]===bg[i+2])continue
        pixels++
        const ground=[bg[i],bg[i+1],bg[i+2]]
        const fg=luminance(ink.map((v,k)=>v*alpha+ground[k]*(1-alpha)))
        const behind=luminance(ground)
        const ratio=(Math.max(fg,behind)+.05)/(Math.min(fg,behind)+.05)
        if(ratio<minimum){minimum=ratio;background=hex(ground)}
      }
    }
    if(!pixels)throw Error('Aucun glyphe visible pour '+name+' : '+text)
    readings.push({name,text,ink:hex(ink),alpha,background,pixels,minimum})
  }
  const shown=el=>el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})
  const tag=document.querySelector('#tag')
  if(shown(tag)){
    const text=placeholder?tag.placeholder:tag.value
    if(text)inspect(tag,text,[tag.getBoundingClientRect()],placeholder?'::placeholder':'')
  }
  if(!placeholder){
    const nodes=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT)
    const range=document.createRange()
    for(let node=nodes.nextNode();node;node=nodes.nextNode()){
      const el=node.parentElement,text=node.data.trim()
      if(!text || !shown(el))continue
      range.selectNodeContents(node)
      inspect(el,text,range.getClientRects())
    }
  }
  return readings
}

async function contrasts(page,file){
  await page.evaluate(async()=>{
    await document.fonts.ready
    document.getAnimations().forEach(a=>a.pause())
  })
  const visible=await page.screenshot({path:file?join(output,file):undefined})
  const mask=await page.addStyleTag({content:`
    main *, #tag::placeholder { -webkit-text-fill-color:transparent!important; text-shadow:none!important }
  `})
  const masked=await page.screenshot()
  await mask.evaluate(el=>el.remove())
  return page.evaluate(measure,{visible:visible.toString('base64'),masked:masked.toString('base64'),placeholder:!file})
}

async function actualFonts(session,selector){
  const {root}=await session.send('DOM.getDocument')
  const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector})
  const {fonts}=await session.send('CSS.getPlatformFontsForNode',{nodeId})
  assert(fonts.length && fonts.every(f=>f.isCustomFont && f.familyName==='Archivo Black'),JSON.stringify(fonts))
  return fonts
}

async function play(page,session,mode,mobile){
  const advance=goal=>page.evaluate(goal=>window.advance(goal),goal)
  if(mobile){
    await page.locator('#solo').tap()
    const {width,height}=page.viewportSize()
    const touchPoints=[{x:width/2,y:height/2,id:1}]
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
    assert.equal(await advance('stone'),'stone')
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await advance('result')
  }else{
    const key={solo:'Space',hard:'h',duel:'a'}[mode]
    for(let n=0;n<20;n++){
      await page.keyboard.down(key)
      // P1 remporte les deux manches. En HARD, franchir le premier niveau.
      const hold=mode==='solo' || (mode==='hard' && (await page.locator('#level').innerText()).includes('2'))
      const state=await advance(hold?'result':'stop')
      await page.keyboard.up(key)
      if(state==='result' || await advance('safe')==='result')break
    }
  }
  assert(await page.locator('#results').isVisible())
  assert.equal(await page.locator('#result-mode .hard-badge').count(),Number(mode==='hard'))
  assert.equal(await page.locator('#tag-form').isVisible(),mode!=='duel')
  if(mode==='duel')assert.match(await page.locator('#result-title').innerText(),/P1 wins/i)
}

async function shortcuts(page,mode,mobile){
  const pending=await page.locator('#tag-form').isVisible()
  const keys=await page.locator('#foot kbd:visible').evaluateAll(nodes=>nodes.map(el=>{
    const r=el.getBoundingClientRect(), style=getComputedStyle(el)
    return {key:el.textContent,y:r.top+r.height/2,style:[style.font,style.color,style.backgroundColor,style.border]}
  }))
  const expected=mobile?[]:pending?['ESC']:mode==='duel'?['SPACE','ESC','A','L']:['SPACE','ESC']
  assert.deepEqual(keys.map(k=>k.key),expected)
  for(const k of keys){
    assert(Math.abs(k.y-keys[0].y)<1,'Raccourcis sur plusieurs lignes')
    assert.deepEqual(k.style,keys[0].style)
  }
  const text=await page.locator('#results').innerText()
  assert.equal(text.match(/Back to title/gi)?.length,1)
  assert.equal(/Rematch/i.test(text),mode==='duel')
  return keys.map(({key,y})=>({key,y}))
}

async function replay(browser,url,width,height){
  const mobile=width!==1920
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(clock)
  const session=await context.newCDPSession(page)
  await session.send('DOM.enable')
  await session.send('CSS.enable')
  try{
    await page.goto(url)
    await page.evaluate(()=>document.fonts.ready)
    await actualFonts(session,'.hero h1')
    for(const mode of mobile?['solo']:['solo','hard','duel']){
      const base='score-'+mode+'-'+width+'x'+height
      await play(page,session,mode,mobile)
      for(const selector of ['#results #backdrop .crypt-surface','#results #backdrop .ground-mist','#foot button']){
        assert(await page.locator(selector).isVisible(),selector+' absent')
      }
      assert.equal(await page.locator('#game-eye:visible,#cover-eye:visible,.walker:visible').count(),0)
      const fonts=await actualFonts(session,'#result-title')
      async function record(file,extra=[]){
        const keys=await shortcuts(page,mode,mobile)
        const readings=[...extra,...await contrasts(page,file)]
        const worst=readings.reduce((a,b)=>a.minimum<b.minimum?a:b)
        console.log(file,readings.length+' textes',worst.name,worst.minimum.toFixed(2))
        screens.push({file,mobile,fonts,keys,minimum:worst.minimum,readings})
      }
      if(mode!=='duel'){
        const placeholder=await contrasts(page)
        const tag=mode==='hard'?'HEX':'SOL'
        if(mobile){
          await page.locator('#tag').tap()
          await session.send('Input.insertText',{text:tag})
        }else await page.keyboard.type(tag)
        assert.equal(await page.locator('#tag').inputValue(),tag)
        await record(base+'-tag.png',placeholder)
        if(mobile)await page.locator('#tag-form button').tap()
        else await page.keyboard.press('Enter')
        assert((await page.locator('#result-board .current').innerText()).includes(tag))
      }
      await record(base+'.png')
      if(mobile)await page.locator('#foot button').tap()
      else if(mode==='duel'){
        await page.keyboard.down('a')
        await page.keyboard.press('l')
        await page.keyboard.up('a')
        assert.equal(await page.locator('#game .walker:visible').count(),2,'Revanche du duel')
        assert.equal(await page.locator('#foot kbd:visible').count(),1)
        await page.keyboard.press('Escape')
      }else await page.keyboard.press(mode==='solo'?'Space':'Escape')
      assert(await page.locator('#title').isVisible(),'Retour à l’accueil')
    }
    if(!mobile){
      await play(page,session,'solo',false)
      await page.keyboard.press('Space')
      assert(await page.locator('#tag-form').isVisible(),'Espace pendant la saisie')
      await page.keyboard.press('Escape')
      assert(await page.locator('#title').isVisible(),'Échap pendant la saisie')
    }
    assert.deepEqual(errors,[])
  }finally{await context.close()}
}

const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
let browser
try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const url='http://127.0.0.1:'+server.httpServer.address().port
  for(const [w,h] of sizes)await replay(browser,url,w,h)
  const minimum=Math.min(...screens.map(s=>s.minimum))
  const report={browser:browser.version(),mobile:'Émulation tactile Chrome',minimum,screens}
  await writeFile(join(output,'score-contrastes.json'),JSON.stringify(report,null,2)+'\n')
  for(const s of screens)for(const r of s.readings)assert(r.minimum>=4.5,s.file+' · '+r.name+' · '+r.minimum)
}finally{
  await browser?.close()
  await server.close()
}
