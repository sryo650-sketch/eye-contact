import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdir, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output=process.env.CAPE_PROOFS || 'docs/proofs/E9.1-bis'
const reference=process.env.CAPE_BEFORE || 'node_modules/.cache/avant-cape'
const current=process.env.CAPE_DIST || 'dist'
const viewport={width:1920,height:1080}
const clip={x:828,y:646,width:272,height:410}
const caption=28, frameMs=40, durationMs=10000, introMs=800
const changes=new Map([[200,true],[2240,false],[4320,true],[6120,false],[7040,true]])

// Un tirage dans le haut de la plage donne deux phases de marche assez longues.
// Deux images de jeu de 20 ms par image du GIF, y compris pendant la prise.
function clock(){
  let time=0, queue=[]
  Math.random=()=>.98
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  window.tick=()=>{
    time+=20
    const pending=queue
    queue=[]
    pending.forEach(callback=>callback(time))
  }
  const original=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(...args){
    const context=original.apply(this,args)
    if(this.className==='cloth-surface' && args[0]==='webgl')window.clothGL=context
    return context
  }
}

function advance(){
  window.tick()
  window.tick()
  const player=document.querySelector('#field .walker')
  const {distance,pose,cloth}=player.dataset
  const state={ms:performance.now(),distance:Number(distance),pose,cloth}
  if(pose==='stone'){
    // Lire une copie CPU. Des lectures répétées du canvas du jeu font changer
    // Chrome de moteur de rastérisation, jusque dans les bords anticrénelés.
    const copy=window.reader ??=new OffscreenCanvas(player.width,player.height)
      .getContext('2d',{willReadFrequently:true})
    copy.clearRect(0,0,player.width,player.height)
    copy.drawImage(player,0,0)
    const pixels=copy.getImageData(0,0,player.width,player.height).data
    window.firstStone ??=pixels
    state.opaque=0
    state.differences=0
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]===255)state.opaque++
      for(let j=i;j<i+4;j++){
        if(window.firstStone[j]!==pixels[j]){state.differences++;break}
      }
    }
  }
  return state
}

async function replay(browser,outDir,label){
  const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
  const page=await browser.newPage({viewport})
  const errors=[], frames=[], timeline=[], events=[]
  const fallback=!label
  try{
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(clock)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    await page.keyboard.press('Space')
    assert.equal(await page.locator('#field .walker').getAttribute('data-cloth'),'webgl')
    if(fallback){
      await page.evaluate(()=>window.clothGL.getExtension('WEBGL_lose_context').loseContext())
    }else{
      // Ce bandeau de comparaison est recadré hors du GIF individuel.
      await page.evaluate(({clip,caption,label})=>{
        const title=document.createElement('div')
        Object.assign(title.style,{position:'fixed',zIndex:100,left:clip.x+'px',top:clip.y+'px',
          width:clip.width+'px',height:caption+'px',background:'#11181d',color:'#eef3f6',
          font:'bold 15px/'+caption+'px sans-serif',textAlign:'center'})
        title.textContent=label
        document.body.append(title)
      },{clip,caption,label})
    }
    let caughtAt,stoneFrames=0
    for(let ms=frameMs;ms<=durationMs-introMs;ms+=frameMs){
      if(changes.has(ms-frameMs)){
        if(changes.get(ms-frameMs))await page.keyboard.down('Space')
        else await page.keyboard.up('Space')
      }
      const {distance,pose,cloth,opaque,differences}=await page.evaluate(advance)
      assert.equal(cloth,fallback?'canvas':'webgl')
      if(pose!==timeline.at(-1)?.pose)events.push({ms,pose,distance})
      timeline.push({ms,distance,pose})
      if(pose==='stone'){
        caughtAt ??=ms
        stoneFrames++
        assert(opaque>10000,'Statue absente')
        assert.equal(differences,0,'La statue a changé à '+ms+' ms')
      }
      if(!fallback)frames.push(await page.screenshot({clip}))
      if(ms===caughtAt+360)break
    }
    assert.deepEqual(events.map(event=>event.pose),['still','walking','still','walking','still','walking','stone'])
    assert.equal(stoneFrames,10)
    assert.deepEqual(errors,[])
    return {frames,timeline,events,stoneFrames,caughtAt}
  }finally{
    await page.close()
    await server.close()
  }
}

function encode(name,frames,comparison){
  const fps=1000/frameMs, path=output+'/'+name+'.gif'
  const layout=comparison?'tile=2x1':'crop=iw:ih-'+caption+':0:'+caption
  const filter=layout+',split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=bayer:bayer_scale=5'
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg',[
    '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(comparison?2*fps:fps),
    '-i','pipe:0','-filter_complex',filter,'-loop','0',path
  ],{input:Buffer.concat(frames)})
  const metadata=JSON.parse(execFileSync(process.env.FFPROBE_PATH || 'ffprobe',[
    '-v','error','-show_entries','stream=width,height,duration,nb_frames','-of','json',path
  ]).toString()).streams[0]
  assert.equal(Number(metadata.duration)*1000,durationMs)
  assert.equal(Number(metadata.nb_frames),durationMs/frameMs)
  return metadata
}

let browser
try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const before=await replay(browser,reference,'E9.1')
  const after=await replay(browser,current,'E9.1 bis')
  const fallback=await replay(browser,current)
  assert.deepEqual(before.timeline,after.timeline)
  assert.deepEqual(after.timeline,fallback.timeline)
  const solo=[],pair=[]
  for(let ms=0;ms<durationMs;ms+=frameMs){
    const index=Math.max(0,Math.min((ms-introMs)/frameMs,after.frames.length-1))
    solo.push(after.frames[index])
    pair.push(before.frames[index],after.frames[index])
  }
  const report={browser:browser.version(),viewport,frameMs,introMs,events:after.events,
    lastFrameMs:after.timeline.at(-1).ms,holdMs:durationMs-introMs-after.frames.length*frameMs,
    stone:{startMs:after.caughtAt,webglFrames:after.stoneFrames,canvasFrames:fallback.stoneFrames,differentPixels:0},
    solo:encode('cape',solo,false),comparison:encode('comparaison',pair,true)}
  await writeFile(output+'/cape.json',JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report))
}finally{
  await browser?.close()
}
