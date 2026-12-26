import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output=process.env.SHOULDERS_PROOFS || 'docs/proofs/E9.1-quater'
const reference=process.env.SHOULDERS_BEFORE || 'node_modules/.cache/avant-carrure'
const current=process.env.SHOULDERS_DIST || 'dist'
const viewport={width:1920,height:1080}
const stride=Array.from({length:8},(_,i)=>240+i*120)
const comparison=720, duration=2400

function instrument(canvas){
  let time=0, queue=[], seed=1209
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  window.tick=()=>{
    time+=20
    const pending=queue
    queue=[]
    pending.forEach(callback=>callback(time))
  }
  if(canvas){
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(...args){
      if(this.className==='cloth-surface' && args[0]==='webgl')return null
      return get.apply(this,args)
    }
  }
  const upload=WebGLRenderingContext.prototype.texSubImage2D
  WebGLRenderingContext.prototype.texSubImage2D=function(...args){
    if(this.canvas.className==='cloth-surface')window.mask=args.at(-1)
    return upload.apply(this,args)
  }
  // Diagnostic séparé des captures d'écran. Copier le bas du canvas juste
  // avant la composition de la cape, sans supprimer ni retarder cette passe.
  const draw=CanvasRenderingContext2D.prototype.drawImage
  const boots=new WeakMap()
  CanvasRenderingContext2D.prototype.drawImage=function(...args){
    if(this.canvas.className==='walker' && args[0].className==='cloth-surface'){
      const crop=boots.get(this.canvas) || document.createElement('canvas')
      if(!boots.has(this.canvas)){
        crop.width=72;crop.height=48
        boots.set(this.canvas,crop)
      }
      const ctx=crop.getContext('2d')
      ctx.clearRect(0,0,72,48)
      ctx.drawImage(this.canvas,204,254,72,48,0,0,72,48)
      // La surface WebGL est réutilisée par P2. Copier chaque lanterne au
      // moment où le jeu la compose, centrée sur la vitre sans la redresser.
      if(time===window.glassTime){
        const surface=args[0], gl=surface.getContext('webgl')
        const program=gl.getParameter(gl.CURRENT_PROGRAM)
        const [x,y]=gl.getUniform(program,gl.getUniformLocation(program,'lamp'))
        const pane=document.createElement('canvas')
        pane.width=40;pane.height=60
        const sx=Math.round((x+32)*2.5)-20, sy=Math.round((y+112)*2.5)-30
        pane.getContext('2d').drawImage(surface,sx,sy,40,60,0,0,40,60)
        window.glass.set(this.canvas,pane.toDataURL().split(',')[1])
      }
    }
    return draw.apply(this,args)
  }
  window.boots=boots
}

function observe({ms,measure,diagnostic,glass}){
  const walkers=[...document.querySelectorAll('#field .walker')]
  if(glass){
    window.glassTime=ms
    window.glass=new WeakMap()
  }
  while(performance.now()<ms){
    window.tick()
    if(walkers.every(p=>p.dataset.pose==='stone'))break
  }
  for(const a of document.getAnimations()){a.pause();a.currentTime=performance.now()}
  // Repère du buste avant inclinaison. Le masque couvre [-32,52] × [-112,24].
  // Le centre de la ligne 97 tombe à y = -73. Pondérer les pixels de bord
  // par leur couverture évite d'arrondir les mesures à 0,4 unité près.
  let shoulders
  if(measure){
    const mask=window.mask
    if(mask.width!==210 || mask.height!==340)throw Error('Échelle du masque inconnue')
    const data=mask.getContext('2d').getImageData(0,97,210,1).data
    let left=0,right=0
    for(let i=0;i<210;i++){
      const alpha=data[i*4+3]/255
      if(i<80)left+=alpha
      else right+=alpha
    }
    shoulders={left:+(left/2.5).toFixed(2),right:+(right/2.5).toFixed(2)}
  }
  const players=walkers.map(p=>{
    const r=p.getBoundingClientRect(), u=r.height/153
    const clip={x:Math.round(r.x+62*u),y:Math.round(r.y+6*u),
      width:Math.round(84*u),height:Math.round(132*u)}
    const boots=diagnostic ? window.boots.get(p).toDataURL().split(',')[1] : undefined
    return {clip,boots,glass:window.glass?.get(p),distance:Number(p.dataset.distance),
      pose:p.dataset.pose,renderer:p.dataset.cloth}
  })
  return {time:performance.now(),players,shoulders}
}

// Un seul duel, les deux joueurs immobiles pendant 960 ms puis en marche.
async function lanterns(page){
  await page.keyboard.press('a')
  const rows=[[],[],[],[]]
  for(let ms=120;ms<=1920;ms+=120){
    const moving=ms>960
    if(ms===1080){
      await page.keyboard.down('a')
      await page.keyboard.down('l')
    }
    const {time,players}=await page.evaluate(observe,{ms,glass:true})
    assert.equal(time,ms)
    assert.equal(players.length,2)
    assert.equal(players[0].distance,players[1].distance)
    for(const [i,p] of players.entries()){
      assert.equal(p.renderer,'webgl')
      assert.equal(p.pose,moving?'walking':'still')
      assert(p.glass)
      rows[(moving?2:0)+i].push({image:p.glass,label:'P'+(i+1)+' · '+ms+' ms'})
    }
  }
  return rows.flat()
}

async function replay(browser,outDir,mode,scene,film=false){
  const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
  const page=await browser.newPage({viewport})
  const duel=scene==='duel', start=scene==='depart', frames=[],errors=[],shots=[]
  try{
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(instrument,mode==='canvas')
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    if(scene==='flamme'){
      const tiles=await lanterns(page)
      assert.deepEqual(errors,[])
      return tiles
    }
    if(start)await page.keyboard.press('Space')
    else for(const key of duel?['a','l']:['Space'])await page.keyboard.down(key)
    const times=film?Array.from({length:duration/40},(_,i)=>(i+1)*40)
      :start?[40]:duel?[comparison,5000]:stride
    for(const ms of times){
      const keep=start || duel || stride.includes(ms)
      const diagnostic=mode==='webgl' && (start || duel || ms===comparison)
      const {time,players,shoulders}=await page.evaluate(observe,{ms,measure:keep && !duel,diagnostic})
      const stone=ms===5000
      if(!stone)assert.equal(time,ms)
      assert.equal(players.length,duel?2:1)
      if(duel && !stone && mode==='webgl')await page.screenshot({path:output+'/duel.jpg',quality:96})
      for(const player of players){
        assert.equal(player.renderer,mode)
        assert.equal(player.pose,start?'still':stone?'stone':'walking')
        if(start)assert.equal(player.distance,0)
        const image=await page.screenshot({clip:player.clip})
        if(film)frames.push(image)
        if(keep)shots.push({time,distance:player.distance,shoulders,
          image:image.toString('base64'),boots:player.boots})
      }
    }
    assert.deepEqual(errors,[])
    if(film)execFileSync(process.env.FFMPEG_PATH || 'ffmpeg',[
      '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','25','-i','pipe:0',
      '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4',
      '-loop','0',output+'/marche.gif'
    ],{input:Buffer.concat(frames)})
    return shots
  }finally{
    await page.close()
    await server.close()
  }
}

// Recadrages en 1080p, sauf le diagnostic et les vitres prises à la source.
async function sheet(browser,name,tiles,columns,width,height,part='dos'){
  const page=await browser.newPage()
  const png=await page.evaluate(async({tiles,columns,width,height,part})=>{
    const canvas=document.createElement('canvas'), gap=6
    const diagnostic=part==='diagnostic', boots=part==='bottes'
    const glass=part==='flamme'
    const header=diagnostic || boots || glass?42:0, row=height+(boots?106:32)+gap
    canvas.width=columns*(width+gap)+gap
    canvas.height=header+Math.ceil(tiles.length/columns)*row+gap+(glass?42:0)
    const g=canvas.getContext('2d')
    g.fillStyle='#10151a'
    g.fillRect(0,0,canvas.width,canvas.height)
    g.fillStyle='#ecf2f5'
    g.font='600 16px sans-serif'
    g.textAlign='center'
    if(diagnostic)g.fillText('Diagnostic · canvas avant superposition de la cape · ×4',canvas.width/2,28)
    if(boots)g.fillText('Bottes en jeu · gros plan puis taille réelle en 1080p',canvas.width/2,28)
    if(glass){
      g.fillText('Duel · à l’arrêt · surface WebGL ×4',canvas.width/2,28)
      g.fillText('Duel · en marche · touches pressées à 960 ms · surface WebGL ×4',canvas.width/2,header+2*row+28)
    }
    for(const [i,tile] of tiles.entries()){
      const x=gap+(i%columns)*(width+gap), y=header+gap+Math.floor(i/columns)*row+(glass && i>=16?42:0)
      const im=new Image()
      im.src='data:image/png;base64,'+(diagnostic?tile.boots:tile.image)
      await im.decode()
      const region=part==='haut'?[12,4,56,66]:boots?[25,102,30,20]:[0,0,84,132]
      const crop=region.map((v,k)=>Math.round(v*(k%2?im.height/132:im.width/84)))
      g.drawImage(im,...crop,x,y,width,height)
      if(boots){
        const [,,w,h]=crop
        g.drawImage(im,...crop,x+Math.floor((width-w)/2),y+height+Math.floor((74-h)/2),w,h)
      }
      g.fillText(tile.label,x+width/2,y+row-16)
    }
    return canvas.toDataURL().split(',')[1]
  },{tiles,columns,width,height,part})
  await page.close()
  await writeFile(output+'/'+name+'.png',Buffer.from(png,'base64'))
}

let browser
try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const before=await replay(browser,reference,'webgl','depart')
  before.push(...await replay(browser,reference,'webgl','marche'))
  const after=await replay(browser,current,'webgl','depart')
  after.push(...await replay(browser,current,'webgl','marche',true))
  const samples=before.map(({time,distance,shoulders},i)=>{
    assert.equal(after[i].time,time)
    assert.equal(after[i].distance,distance)
    return {time,distance,before:shoulders,after:after[i].shoulders}
  })
  const duel=await replay(browser,current,'webgl','duel')
  const canvas=await replay(browser,current,'canvas','duel')
  assert.deepEqual(duel.map(s=>[s.time,s.distance]),canvas.map(s=>[s.time,s.distance]))
  const report={browser:browser.version(),viewport,axis:0,y:-73,maskPixelsPerUnit:2.5,samples,
    duel:{walkMs:duel[0].time,stoneMs:duel[2].time,stoneDistance:duel[2].distance}}
  await writeFile(output+'/carrure.json',JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report))

  const pairs=[0,stride.indexOf(comparison)+1].flatMap(i=>{
    const pose=i===0?'départ':comparison+' ms'
    return [{...before[i],label:'Avant · '+pose},{...after[i],label:'Après · '+pose}]
  })
  await sheet(browser,'dos',pairs,4,266,418)
  await sheet(browser,'epaules',pairs,4,336,396,'haut')
  await sheet(browser,'foulee',after.slice(1).map(s=>({...s,label:s.time+' ms'})),4,238,374)
  function labeled(shots,renderer){
    return shots.map((s,i)=>({...s,label:'P'+(i%2+1)+' · '+renderer+(i<2?' · marche':' · pierre')}))
  }
  const webgl=labeled(duel,'WebGL')
  await sheet(browser,'rendus',[...webgl,...labeled(canvas,'Canvas')],4,266,418)
  await sheet(browser,'bottes',[...pairs,...webgl],4,288,192,'bottes')
  await sheet(browser,'bottes-diagnostic',[...pairs,...webgl],4,288,192,'diagnostic')
  await sheet(browser,'flamme',await replay(browser,current,'webgl','flamme'),8,160,240,'flamme')
}finally{await browser?.close()}
