import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output=process.env.SLEEVE_PROOFS || 'docs/proofs/E9.1-ter'
const reference=process.env.SLEEVE_BEFORE || 'node_modules/.cache/avant-bras'
const current=process.env.SLEEVE_DIST || 'dist'
const fallback=process.env.SLEEVE_FALLBACK || 'node_modules/.cache/e91ter-fallback'
const viewport={width:1920,height:1080}
const comparison=720, release=1600, duration=2400
const stride=Array.from({length:8},(_,i)=>240+i*120)

// Même horloge de jeu et même tirage pour toutes les prises. Le décor garde son
// rendu normal, même quand on force le repli du vêtement.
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
  // Le passage indexé sur le maillage distingue les deux builds en WebGL.
  const draw=WebGLRenderingContext.prototype.drawElements
  window.mesh=false
  WebGLRenderingContext.prototype.drawElements=function(...args){
    if(this.canvas.className==='cloth-surface')window.mesh=true
    return draw.apply(this,args)
  }
  // Lire le masque effectivement envoyé au shader. À chaque hauteur entre
  // coude et poignet, relever les deux bords de la manche encore visible.
  window.masks=[]
  const upload=WebGLRenderingContext.prototype.texSubImage2D
  WebGLRenderingContext.prototype.texSubImage2D=function(...args){
    if(this.canvas.className==='cloth-surface'){
      const mask=args.at(-1), {width,height}=mask
      const pixels=mask.getContext('2d').getImageData(0,0,width,height).data
      const rows={},glove=[],lamp=[]
      let leaks=0
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i+3]!==255)continue
        if(pixels[i+1]===255)lamp.push(i)
        if(pixels[i+2]===255)glove.push(i)
        if(pixels[i]!==102 || pixels[i+1]!==0 || pixels[i+2]>112)continue
        const x=i/4%width, y=(Math.floor(i/4/width)+.5)*136/height-112
        if(y<=-60 && pixels[i+2]>0)leaks++
        if(y>=-61 && y<=-46){
          rows[y]??=[x,x]
          rows[y][1]=x
        }
      }
      window.masks.push({time,leaks,rows,glove,lamp})
    }
    return upload.apply(this,args)
  }
}

async function sheet(browser,name,tiles,columns,width){
  const page=await browser.newPage()
  const png=await page.evaluate(async({tiles,columns,width})=>{
    const canvas=document.createElement('canvas'), height=Math.round(width*1.5), gap=6
    canvas.width=columns*(width+gap)+gap
    canvas.height=Math.ceil(tiles.length/columns)*(height+32+gap)+gap
    const g=canvas.getContext('2d')
    g.fillStyle='#10151a'
    g.fillRect(0,0,canvas.width,canvas.height)
    g.fillStyle='#ecf2f5'
    g.font='600 16px sans-serif'
    g.textAlign='center'
    for(const [i,{image,label}] of tiles.entries()){
      const x=gap+(i%columns)*(width+gap), y=gap+Math.floor(i/columns)*(height+32+gap)
      const im=new Image()
      im.src='data:image/png;base64,'+image
      await im.decode()
      g.drawImage(im,x,y,width,height)
      g.fillText(label,x+width/2,y+height+22)
    }
    return canvas.toDataURL().split(',')[1]
  },{tiles,columns,width})
  await page.close()
  await writeFile(output+'/'+name+'.png',Buffer.from(png,'base64'))
}

async function replay(browser,outDir,mode,duel,capture){
  const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
  const page=await browser.newPage({viewport})
  const errors=[]
  try{
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(instrument,mode==='canvas')
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    for(const key of duel?['a','l']:['Space'])await page.keyboard.down(key)
    const cdp=await page.context().newCDPSession(page)
    async function frame(ms,expected){
      const {time,players,mesh}=await page.evaluate(ms=>{
        const walkers=[...document.querySelectorAll('#field .walker')]
        while(performance.now()<ms){
          window.tick()
          if(walkers.every(p=>p.dataset.pose==='stone'))break
        }
        for(const a of document.getAnimations()){a.pause();a.currentTime=performance.now()}
        const players=walkers.map(p=>{
          // Du haut de la pèlerine au bas de la lanterne, en unités du personnage.
          const r=p.getBoundingClientRect(), u=r.height/153
          const clip={x:Math.round(r.x+87*u),y:Math.round(r.y+27*u),
            width:Math.round(60*u),height:Math.round(90*u),scale:2}
          return {clip,distance:Number(p.dataset.distance),pose:p.dataset.pose,renderer:p.dataset.cloth}
        })
        return {time:performance.now(),players,mesh:window.mesh}
      },ms)
      assert.equal(players.length,duel?2:1)
      if(expected!=='stone')assert.equal(time,ms)
      assert.equal(mesh,mode==='webgl' && outDir!==fallback)
      const images=[]
      for(const player of players){
        assert.equal(player.renderer,mode)
        assert.equal(player.pose,expected)
        const {data}=await cdp.send('Page.captureScreenshot',{format:'png',clip:player.clip})
        images.push(data)
      }
      return {time,images,distance:players.map(p=>p.distance)}
    }
    const result=await capture(frame,page)
    assert.deepEqual(errors,[])
    return result
  }finally{
    await page.close()
    await server.close()
  }
}

async function solo(frame,page){
  const frames=[],poses=[],stop=[]
  let after,distance
  for(let ms=40;ms<=duration;ms+=40){
    if(ms===release+40)await page.keyboard.up('Space')
    const state=await frame(ms,ms<=release?'walking':'still')
    const image=state.images[0]
    frames.push(Buffer.from(image,'base64'))
    if(stride.includes(ms))poses.push({image,label:ms+' ms'})
    if(ms===comparison)after=state
    if(ms===release)distance=state.distance[0]
    if(ms>release)assert.equal(state.distance[0],distance)
    if([0,200,600].includes(ms-release))stop.push({image,label:'+'+(ms-release)+' ms'})
  }
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg',[
    '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','25','-i','pipe:0',
    '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4',
    '-loop','0',output+'/marche-arret.gif'
  ],{input:Buffer.concat(frames)})
  return {after,poses,stop,distance,masks:await page.evaluate(()=>window.masks)}
}

function compareMasks(before,after){
  assert.equal(after.length,before.length)
  assert(after.length>=duration/20)
  const samples=before.map(({time,rows,glove,lamp},i)=>{
    const now=after[i]
    assert.equal(now.time,time)
    assert.equal(now.leaks,0,'Manche au-dessus du coude à '+time+' ms')
    assert(glove.length && lamp.length)
    assert.deepEqual(now.glove,glove)
    assert.deepEqual(now.lamp,lamp)
    // Proportion de la ligne médiane d’origine qui ressort sous le bord.
    const visible=Object.entries(rows).filter(([y,[left,right]])=>{
      const middle=(left+right)/2
      return now.rows[y] && now.rows[y][0]<=middle && now.rows[y][1]>=middle
    })
    return {time,visible:visible.length,total:Object.keys(rows).length}
  })
  const fractions=samples.map(s=>s.visible/s.total)
  const stats={frames:samples.length,leaks:0,gloveAndLampIdentical:true,
    min:Math.min(...fractions),max:Math.max(...fractions),mean:fractions.reduce((a,b)=>a+b)/samples.length}
  console.log('Masques',stats)
  assert(stats.min>=.4 && stats.max<=.6,'La sortie s’écarte de plus de dix points de la mi-manche')
  return {stats,samples}
}

let browser
try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const before=await replay(browser,reference,'webgl',false,async(frame,page)=>{
    const shot=await frame(comparison,'walking')
    await frame(release,'walking')
    await page.keyboard.up('Space')
    await frame(duration,'still')
    return {...shot,masks:await page.evaluate(()=>window.masks)}
  })
  const {after,poses,stop,distance,masks}=await replay(browser,current,'webgl',false,solo)
  assert.deepEqual(before.distance,after.distance)
  await sheet(browser,'avant-apres',[
    {image:before.images[0],label:'Avant · '+comparison+' ms'},
    {image:after.images[0],label:'Après · '+comparison+' ms'}
  ],2,480)
  await sheet(browser,'foulee',poses,4,320)
  await sheet(browser,'arret',stop,3,368)
  const checks=compareMasks(before.masks,masks)
  await writeFile(output+'/masques.json',JSON.stringify(checks,null,2)+'\n')
  console.log('Solo',comparison,'ms',after.distance,'arrêt',release,'ms',distance,'foulée',stride)

  const tiles=[]
  let control
  for(const [outDir,version] of [[current,'simulée'],[fallback,'sans simulation']]){
    for(const mode of ['webgl','canvas']){
      const renderer=mode==='webgl'?'WebGL':'Canvas'
      await replay(browser,outDir,mode,true,async(frame,page)=>{
        const walk=await frame(comparison,'walking')
        if(!control)await page.screenshot({path:output+'/duel.jpg',quality:96})
        const stone=await frame(5000,'stone')
        if(mode==='webgl')assert(await page.evaluate(()=>window.masks.every(m=>!m.leaks)))
        const state={distance:walk.distance,priseMs:stone.time,prise:stone.distance}
        control ??= state
        assert.deepEqual(state,control)
        for(const shot of [walk,stone]){
          shot.images.forEach((image,i)=>tiles.push({image,label:'P'+(i+1)+' · '+renderer+' · '+version}))
        }
        console.log('Duel',renderer,version,state)
      })
    }
  }
  await sheet(browser,'rendus',tiles,4,256)
  await sheet(browser,'pierre',[
    {image:tiles[2].image,label:'P1 · '+control.priseMs+' ms'},
    {image:tiles[3].image,label:'P2 · '+control.priseMs+' ms'}
  ],2,416)
}finally{await browser?.close()}
