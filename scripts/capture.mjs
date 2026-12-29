// Depuis la racine : node scripts/capture.mjs [nom de séquence ...]
// Playwright et FFmpeg sont des outils de tournage, externes au jeu de stand.
// CAPTURE_OUTPUT choisit la destination des MP4. Avec CAPTURE_PROOFS, produire
// aussi le manifeste vérifié par ffprobe et les deux médias du README.
import { createRequire } from 'node:module'
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, readdir, rm, rename, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const names = ['idle','solo','turn','feint','caught','hard','duel','board','long-stare','score','blackout','lantern','statues']
const selected = process.argv.length > 2 ? process.argv.slice(2) : names
for (const name of selected) assert(names.includes(name), 'Séquence inconnue : '+name)
const fps = 60, seconds = 15, rate = 48000
const base = process.env.CAPTURE_BASE || '/'
const output = process.env.CAPTURE_OUTPUT || 'docs/video-raw'
const proofs = process.env.CAPTURE_PROOFS
await mkdir(output,{recursive:true})
if(proofs)await mkdir(proofs,{recursive:true})

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex')
async function buildFiles(){
  const files={}
  for(const entry of await readdir('dist',{recursive:true,withFileTypes:true})){
    if(!entry.isFile())continue
    const file=relative('.',join(entry.parentPath,entry.name)).replaceAll('\\','/')
    files[file]=sha256(await readFile(file))
  }
  return files
}

// Le temps du jeu et celui du graphe Web Audio avancent ensemble, même si
// l’encodage d’une image prend plus de 16 ms. Aucun micro ni son système.
function installClock({ name, rate, seed }) {
  let time=0, queue=[], held=new Set()
  const animations=new WeakMap()
  // Profils de tournage vierges. Attendre la fin des sculptures sans avancer l'horloge du jeu.
  window.sculpting=0
  window.Worker=class extends Worker{
    constructor(...args){
      super(...args)
      this.addEventListener('message',e=>{
        if(!e.data)throw Error('Sculpture indisponible')
        window.sculpting--
      })
    }
    postMessage(...args){window.sculpting++;super.postMessage(...args)}
  }
  let visible=[]
  if(name==='statues'){
    const date=new Date()
    const day=new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,10)
    const top=['SKY','ICE','SUN'].map((tag,i)=>({tag,id:tag,mode:'solo',level:3,
      distance:[64,46,27][i],score:900-i*100}))
    localStorage.setItem('the-eye:day:'+day,JSON.stringify({top}))
    const proto=CanvasRenderingContext2D.prototype
    const {drawImage,clearRect,fillText}=proto, labels=new WeakMap()
    proto.fillText=function(text,...args){
      if(top.some(s=>s.tag===text))labels.set(this.canvas,text)
      return fillText.call(this,text,...args)
    }
    proto.clearRect=function(...args){
      if(this.canvas.id==='statues')visible=[]
      return clearRect.apply(this,args)
    }
    proto.drawImage=function(tile,...args){
      if(this.canvas.id==='statues'&&labels.has(tile)&&this.globalAlpha>.65)visible.push(labels.get(tile))
      return drawImage.call(this,tile,...args)
    }
  }
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  Math.random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    // Tirage reproductible de la première feinte éligible au troisième niveau.
    if(name==='feint' && document.getElementById('level')?.textContent==='Level 2'
      && document.getElementById('signal')?.textContent==='Level cleared')return .04
    // Choisir le tirage du regard dans la prise consacrée à chaque événement.
    const signal=document.getElementById('signal')
    if(name==='blackout' && signal?.dataset.lid==='dark')return .5
    if(name==='long-stare'){
      const level=document.getElementById('level')?.textContent
      if(level==='Level 3' && signal?.textContent==='Level cleared')return .6
      if(level==='Level 4' && signal?.dataset.lid==='opening')return .08
    }
    return seed/2**32
  }
  const offline=new OfflineAudioContext(2,rate*80,rate)
  // Le vent du jeu lance en boucle une enveloppe et deux lectures du souffle.
  const windLoops=[]
  const startSource=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
    startSource.apply(this,args)
    if(this.loop && this.context===offline)windLoops.push(this.buffer.length)
  }
  const audio=new Proxy(offline,{get(target,key){
    if(key==='resume')return async()=>{}
    const value=Reflect.get(target,key,target)
    return typeof value==='function' ? value.bind(target) : value
  }})
  window.AudioContext=class {constructor(){return audio}}
  let rendered
  function input(keys){
    for(const key of new Set([...held,...keys])){
      if(held.has(key)===keys.includes(key))continue
      window.dispatchEvent(new KeyboardEvent(keys.includes(key)?'keydown':'keyup',{
        key,code:key===' '?'Space':'Key'+key.toUpperCase(),bubbles:true,cancelable:true,
      }))
    }
    held=new Set(keys)
  }
  const by=id=>document.getElementById(id)
  const events=new Set(), gestures=new Set()
  let started=false, cleared=false, peakCue=0, closedFrames=0, maxShiverRad=0
  function uniform(surface,key){
    const gl=surface.getContext('webgl'), program=gl.getParameter(gl.CURRENT_PROGRAM)
    const location=gl.getUniformLocation(program,key)
    if(!location)throw Error('Uniforme absent : '+key)
    return gl.getUniform(program,location)
  }
  let lamp,sampleLamp=false
  if(name==='hard'){
    // Localiser la vitre sur le MP4 par la transformation utilisée à la composition.
    const draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(surface,...args){
      if(sampleLamp && this.canvas.className==='walker' && surface.className==='cloth-surface'){
        const [x,y]=uniform(surface,'lamp')
        const p=this.getTransform().transformPoint({x,y}), r=this.canvas.getBoundingClientRect()
        lamp={frame:180,tint:Array.from(uniform(surface,'flameTint'),v=>+v.toFixed(5)),
          x:Math.round(r.left+p.x*r.width/this.canvas.width),y:Math.round(r.top+p.y*r.height/this.canvas.height)}
      }
      return draw.call(this,surface,...args)
    }
  }
  window.film={
    get time(){return time},
    async frame(frame,preroll=false){
      sampleLamp=frame===180
      const pause=offline.suspend((time+1000/60)/1000)
      if(!rendered)rendered=offline.startRendering()
      else await offline.resume()
      await pause
      const lid=by('signal').dataset.lid
      const safe=lid!=='open' && !(name==='long-stare' && lid==='opening')
      let keys=[]
      if(name!=='idle' && by('results').hidden) {
        const mode=name==='duel'?['a','l']:[name==='hard'?'h':' ']
        if(!started){
          if(name!=='board'||frame>=150){keys=mode;started=true}
        }else if(name==='lantern'){
          if(preroll && frame<90)keys=mode
        }else if(name==='board'||(name==='score' && !preroll)||(name==='caught' && frame>=370)){
          keys=mode
        }else if(name==='turn'||name==='feint'){
          if(preroll && safe)keys=mode
        }else if(!cleared && safe && !(name==='blackout' && lid==='dark')){
          keys=mode
          if(name==='duel' && frame>55 && frame<195) keys=['a']
        }
      }
      input(keys)
      time+=1000/60
      const pending=queue;queue=[];for(const cb of pending)cb(time)
      // Garder le texte de la peur et le mouvement CSS de l’œil à l’heure de la prise.
      for(const animation of document.getAnimations()){
        if(!animations.has(animation)){
          animations.set(animation,time)
          animation.pause()
        }
        animation.currentTime=time-animations.get(animation)
      }
      const phase=by('signal').dataset.lid, level=by('level').textContent
      const player=document.querySelector('#field .walker')
      const distance=Number(player?.dataset.distance || 0)
      let yaw
      if(!preroll){
        if(player && player.dataset.cloth!=='webgl')throw Error('Shader du personnage absent')
        if(name==='solo' && frame<300){
          const scene=by('scene').getBoundingClientRect()
          if(!player || scene.x!==0 || scene.y!==0 || scene.width!==innerWidth || scene.height!==innerHeight)
            throw Error('Cadrage du GIF incomplet')
        }
        const globe=document.querySelector('#game-eye canvas')
        if(name==='long-stare' && phase==='open')yaw=uniform(globe,'rotation')[0]
        if(name==='turn'||name==='hard')peakCue=Math.max(peakCue,Math.abs(uniform(globe,'cue')))
        if(name==='hard'){
          if(!by('signal').hidden||!by('message').hidden)throw Error('Aide visible en HARD')
          if(phase==='closed'){
            closedFrames++
            const pitch=uniform(globe,'rotation')[1]
            maxShiverRad=Math.max(maxShiverRad,Math.abs(pitch-.09*Math.sin(time/1800)))
          }
        }
        if(phase)events.add(phase)
        if(by('signal').textContent.includes('cleared') || by('signal').textContent.includes('wins round'))cleared=true
        if(Number(by('scene').style.getPropertyValue('--wound'))>.7)events.add('wound')
        if(document.querySelector('.walker[data-pose=stone]'))events.add('stone')
        if(!by('scare').hidden)events.add('scare')
        if(!by('results').hidden)events.add('result')
        if(by('cover-eye').dataset.gesture)gestures.add(by('cover-eye').dataset.gesture)
      }
      return {phase,level,distance,visible:name==='statues'?visible:undefined,pose:player?.dataset.pose,yaw,
        seconds:Number(by('fuel').textContent),bar:by('fuel').querySelector('b').style.transform,
        shade:by('dusk').style.opacity,dark:+by('blackout').style.opacity,
        out:!by('results').hidden && by('result-detail').textContent.startsWith('Your light went out · '),
        tag:!by('results').hidden && !by('tag-form').hidden}
    },
    async finish(start){
      await offline.resume()
      const buffer=await rendered
      const left=buffer.getChannelData(0), right=buffer.getChannelData(1)
      const bytes=new Uint8Array(15*rate*4)
      const pcm=new DataView(bytes.buffer)
      let peak=0, stereoDifference=0
      for(let i=0;i<15*rate;i++){
        const l=left[start+i], r=right[start+i]
        peak=Math.max(peak,Math.abs(l),Math.abs(r))
        stereoDifference=Math.max(stereoDifference,Math.abs(l-r))
        pcm.setInt16(4*i,Math.round(l*32767),true)
        pcm.setInt16(4*i+2,Math.round(r*32767),true)
      }
      if(name==='duel' && stereoDifference<.001)throw Error('Pas du duel absents du champ stéréo')
      let raw='';for(let i=0;i<bytes.length;i+=16000)raw+=String.fromCharCode(...bytes.subarray(i,i+16000))
      return {pcm:btoa(raw),peak,events:[...events],gestures:[...gestures],cleared,peakCue,windLoops,
        hard:name==='hard'?{closedFrames,maxShiverRad,lamp}:undefined}
    }
  }
}

function ffmpeg(args){
  const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(child,'close').then(([code])=>assert.equal(code,0,'FFmpeg'))
  done.catch(()=>{})
  return {child,done}
}

// Horodatages relatifs à la première image du MP4, fin du regard exclue.
function checkStare(frames,seed){
  const opening=frames.findIndex(s=>s.phase==='opening')
  const open=frames.findIndex(s=>s.phase==='open')
  const closing=frames.findIndex(s=>s.phase==='closing')
  const closed=frames.findIndex((s,i)=>i>closing && s.phase==='closed')
  assert(0<=opening && opening<open && open<closing && closing<closed,'Retournement incomplet')
  const gaze=frames.slice(open,closing), levelDistanceM=gaze[0].distance
  assert(gaze.length>=4*fps && gaze.length<=5*fps,'Durée du long regard')
  assert(gaze.every(s=>s.level==='Level 4' && s.phase==='open' && s.pose==='still' && s.distance===levelDistanceM),
    'Le personnage doit rester figé pendant tout le long regard')
  const yaw=gaze.map(s=>s.yaw)
  assert(Math.min(...yaw)<-.1 && Math.max(...yaw)>.1,'Balayage absent')
  const ms=i=>Math.round(i*1000/fps)
  return {seed,level:4,openingMs:ms(opening),startMs:ms(open),endMs:ms(closing),closedMs:ms(closed),
    durationMs:ms(gaze.length),stillFrames:gaze.length,levelDistanceM,minYaw:Math.min(...yaw),maxYaw:Math.max(...yaw)}
}

function probe(file){
  const data=execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',file],
    {encoding:'utf8',windowsHide:true})
  return JSON.parse(data).streams
}

async function checkClip(file,name){
  const streams=probe(file)
  const video=streams.find(s=>s.codec_type==='video'), audio=streams.find(s=>s.codec_type==='audio')
  assert(video && audio && streams.length===2,'Pistes du MP4')
  assert.deepEqual([video.codec_name,video.width,video.height,video.avg_frame_rate,+video.nb_read_frames,+video.duration],
    ['h264',1920,1080,fps+'/1',fps*seconds,seconds])
  assert.deepEqual([audio.codec_name,+audio.sample_rate,audio.channels,+audio.duration],['aac',rate,2,seconds])
  const pcm=execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-f','f32le','pipe:1'],
    {windowsHide:true,maxBuffer:8*1024*1024})
  assert(pcm.length>=seconds*rate*8,'Piste audio tronquée')
  let decodedPeak=0,decodedMaxLeftRightDifference=0
  for(let i=0;i<pcm.length;i+=8){
    const l=pcm.readFloatLE(i),r=pcm.readFloatLE(i+4)
    decodedPeak=Math.max(decodedPeak,Math.abs(l),Math.abs(r))
    decodedMaxLeftRightDifference=Math.max(decodedMaxLeftRightDifference,Math.abs(l-r))
  }
  assert(name==='idle'?decodedPeak===0:decodedPeak>.001,'Niveau audio inattendu : '+name)
  if(name!=='idle')assert(decodedMaxLeftRightDifference>.001,'Canaux identiques : '+name)
  const bytes=await readFile(file)
  return {file:name+'.mp4',bytes:bytes.length,sha256:sha256(bytes),
    frames:+video.nb_read_frames,seconds:+video.duration,fps,width:video.width,height:video.height,
    video:video.codec_name,audio:audio.codec_name,hz:+audio.sample_rate,channels:audio.channels,
    decodedPeak,decodedMaxLeftRightDifference}
}

function checkGreen(file,{x,y,frame,tint}){
  assert.deepEqual(tint,[.30,.88,.42])
  const rgb=execFileSync('ffmpeg',['-v','error','-ss',String(frame/fps),'-i',file,'-frames:v','1',
    '-vf',`format=rgb24,crop=11:17:${x-5}:${y-8}`,'-f','rawvideo','pipe:1'],{windowsHide:true})
  assert.equal(rgb.length,11*17*3)
  const mean=[0,0,0]
  rgb.forEach((v,i)=>mean[i%3]+=v/(11*17))
  assert(mean[1]>Math.max(mean[0],mean[2])+15,'Lanterne verte absente sur le MP4')
  return mean.map(v=>+v.toFixed(2))
}

function makeGif(file,target,frames){
  const first=frames.slice(0,5*fps)
  assert(first.every(s=>s.pose==='walking'||s.pose==='still') &&
    ['opening','open','closing'].every(phase=>first.some(s=>s.phase===phase)),'Cycle de jeu incomplet dans le GIF')
  execFileSync('ffmpeg',['-v','error','-y','-t','5','-i',file,'-filter_complex',
    'fps=10,scale=640:360:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=3',
    '-loop','0',target],{windowsHide:true})
  const [gif]=probe(target)
  assert.deepEqual([gif.width,gif.height,+gif.duration,+gif.nb_read_frames],[640,360,5,50])
}

async function shoot(browser,url,name){
  const startedAt=new Date().toISOString()
  console.log(startedAt,name)
  const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  const temp=await mkdtemp(join(output,'.take-'))
  let video
  try{
    const errors=[]
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).origin===new URL(url).origin)return route.continue()
      errors.push('Requête externe');return route.abort()
    })
    let board
    if(name==='board'){
      board=await context.newPage()
      board.on('pageerror',e=>errors.push(String(e)))
      await board.goto(new URL('board.html',url).href)
      await board.getByText('Be the first to play').waitFor()
    }
    const game=await context.newPage()
    game.on('pageerror',e=>errors.push(String(e)))
    // Garder le même parcours entre deux tournages.
    const seed=name==='long-stare'?1677:1643
    await game.addInitScript(installClock,{name,rate,seed})
    await game.goto(url)
    await game.evaluate(()=>document.fonts.ready)
    assert(await game.locator('#cover-eye canvas').count(),'WebGL requis pour le tournage')
    const cdp=await context.newCDPSession(board||game)
    const readyArt=()=>game.waitForFunction(()=>window.sculpting===0,undefined,{polling:100,timeout:180000})
    await readyArt()
    if(['turn','feint','long-stare','score','blackout','lantern','statues'].includes(name)){
      let ready=false
      const level=['feint','blackout','statues'].includes(name)?'Level 3':name==='score'?'Level 2':'Level 4'
      for(let i=0;i<3600&&!ready;i++){
        const s=await game.evaluate(i=>window.film.frame(i,true),i)
        if(i%30===0)await readyArt()
        ready=name==='turn'?s.distance>=60:name==='lantern'?s.seconds===8:s.level===level&&s.phase==='closed'
      }
      await readyArt()
      assert(ready,'Prélude non atteint : '+name)
    }
    const start=Math.round(await game.evaluate(()=>window.film.time)*rate/1000)
    video=ffmpeg(['-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0',
      '-an','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',join(temp,'image.mp4')])
    const frames=[]
    let screenshot,tagEntry
    for(let i=0;i<fps*seconds;i++){
      const state=await game.evaluate(i=>window.film.frame(i),i)
      frames.push(state)
      if((name==='score'||name==='board') && state.tag){
        tagEntry??={resultFrame:i,score:await game.locator('#result-title').textContent(),input:[]}
        const keyIndex=[90,135,180,255].indexOf(i-tagEntry.resultFrame)
        if(keyIndex>=0){
          const key=['e','y','e','Enter'][keyIndex]
          assert(await game.locator('#tag').evaluate(el=>el===document.activeElement))
          await game.keyboard.press(key)
          const value=await game.locator('#tag').inputValue()
          assert.equal(value,'EYE'.slice(0,keyIndex+1))
          tagEntry.input.push({frame:i,key,value})
        }
      }
      if(proofs && name==='turn' && !screenshot && state.phase==='open' && state.pose==='still'){
        const png=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false})
        screenshot=Buffer.from(png.data,'base64')
        assert.deepEqual([screenshot.readUInt32BE(16),screenshot.readUInt32BE(20)],[1920,1080])
      }
      const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true})
      if(!video.child.stdin.write(Buffer.from(shot.data,'base64')))await once(video.child.stdin,'drain')
    }
    video.child.stdin.end();await video.done
    const {pcm,peak,events,gestures,cleared,peakCue,hard,windLoops}=await game.evaluate(start=>window.film.finish(start),start)
    assert.deepEqual(errors,[])
    assert.deepEqual(windLoops,name==='idle'?[]:[8192,65536,65536],'Enveloppe et deux boucles du vent')
    if(name==='idle')assert(gestures.length>1)
    else assert(peak>.001,'Piste audio vide : '+name)
    if(name==='solo'||name==='duel')assert(cleared && events.includes('wound'),'Arrivée manquante')
    if(name==='turn')assert(events.includes('opening')&&events.includes('open')&&peakCue>.01)
    if(name==='hard'){
      assert(events.includes('opening') && events.includes('open') && hard.closedFrames>0)
      assert.equal(peakCue,0)
      assert(hard.maxShiverRad<1e-7 && hard.lamp,'Frisson en HARD ou lanterne absente')
    }
    if(name==='feint')assert(events.includes('fake'))
    let blackout,lantern,statues
    if(name==='statues'){
      const together=frames.filter(f=>f.level==='Level 3'&&f.pose==='walking'&&new Set(f.visible).size===3&&f.phase!=='dark')
      assert(together.length>=30 && frames.some(f=>f.level==='Level 3'&&f.distance>70),'Traversée du groupe manquante')
      statues={tags:together[0].visible,walkingFrames:together.length}
    }
    if(name==='blackout'){
      const first=frames.findIndex(f=>f.phase==='dark')
      const end=frames.findIndex((f,i)=>i>first && f.phase!=='dark')
      assert(first>0 && frames[first].level==='Level 3' && frames[end]?.phase==='open')
      assert(frames.slice(first,end).some(f=>f.dark===1))
      assert.equal(frames.filter(f=>f.phase==='dark').length,end-first)
      blackout={first,returnFrame:end,durationMs:Math.round((end-first)*1000/fps)}
    }
    if(name==='lantern'){
      // Un regard entier avant la panne, avec reprise à la fermeture.
      const first=frames.findIndex((f,i)=>i>0 && f.phase==='open' && frames[i-1].phase==='opening' && f.seconds>0)
      const closing=frames.findIndex((f,i)=>i>first && f.phase==='closing')
      assert(first>0 && closing-first>=60)
      const {seconds,bar,shade}=frames[first]
      assert(frames.slice(first,closing).every(f=>f.phase==='open' && f.seconds===seconds && f.bar===bar && f.shade===shade))
      assert(frames[closing+1].bar!==bar)
      lantern={first,closing,seconds,bar,shade,zero:frames.findIndex(f=>f.seconds===0),result:frames.findIndex(f=>f.out)}
      assert(closing<lantern.zero)
      assert(lantern.zero>0 && lantern.result>lantern.zero && events.includes('scare'))
    }
    if(name==='caught')assert(events.includes('stone')&&events.includes('scare'))
    if(name==='board'||name==='score'){
      assert.equal(tagEntry?.input.length,4)
      assert(await game.locator('#tag-form').isHidden())
      tagEntry.row=await game.locator('#result-board .current td').allTextContents()
      assert.equal(tagEntry.row[1],'EYE')
      assert.equal(tagEntry.row[4],tagEntry.score)
      if(board)assert((await board.locator('#ranking').innerText()).includes('EYE'))
    }
    const longStare=name==='long-stare'?checkStare(frames,seed):undefined
    const audio=join(temp,'audio.pcm')
    await writeFile(audio,Buffer.from(pcm,'base64'))
    const target=join(output,name+'.mp4')
    const mux=ffmpeg(['-i',join(temp,'image.mp4'),'-f','s16le','-ar',String(rate),'-ac','2','-i',audio,
      '-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',join(temp,'clip.mp4')])
    mux.child.stdin.end();await mux.done
    const clip=join(temp,'clip.mp4')
    let report
    if(proofs){
      if(hard)hard.lamp.decodedMeanRGB11x17=checkGreen(clip,hard.lamp)
      report={...await checkClip(clip,name),startedAt,seed,events,windLoopSamples:windLoops,
        peakCue:name==='turn'||name==='hard'?peakCue:undefined,gestures:name==='idle'?gestures:undefined,
        longStare,hard,tagEntry,blackout,lantern,statues}
      if(name==='turn'){
        assert(screenshot,'Capture du README absente')
        await writeFile(join(proofs,'gameplay.png'),screenshot)
      }
      if(name==='solo')makeGif(clip,join(proofs,'gameplay.gif'),frames)
    }
    await rename(clip,target)
    if(report)report.finishedAt=new Date().toISOString()
    console.log(JSON.stringify({name,peak,events,gestures,cleared,peakCue,longStare}))
    return report
  }finally{
    if(video?.child.exitCode===null)video.child.kill()
    await context.close()
    await rm(temp,{recursive:true,force:true})
  }
}

const server=await preview({base,preview:{host:'127.0.0.1',port:0}})
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu','--disable-background-timer-throttling']})
  const url='http://127.0.0.1:'+server.httpServer.address().port+base
  const clips=new Map()
  const manifest=proofs && join(proofs,'video.json')
  const dist=manifest && await buildFiles()
  // Si le tournage précède le commit unique, distinguer la base des fichiers réellement filmés.
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true})
  const baseCommit=manifest && git('rev-parse','HEAD').trim()
  const changes=manifest && git('diff','--no-ext-diff','HEAD','--','src','public','index.html','board.html')
  const version=changes?{baseCommit,sourceDiffSha256:sha256(changes)}:{commit:baseCommit}
  if(manifest && selected.length<names.length){
    try {
      const prior=JSON.parse(await readFile(manifest,'utf8'))
      assert.deepEqual(prior.dist,dist,'Le build a changé entre deux prises')
      for(const clip of prior.clips)clips.set(clip.file,clip)
    }catch(error){if(error.code!=='ENOENT')throw error}
  }
  for(const name of selected){
    const report=await shoot(browser,url,name)
    if(manifest){
      assert.deepEqual(await buildFiles(),dist,'Le build a changé pendant le tournage')
      clips.set(report.file,report)
      const list=[...clips.values()]
      const totalBytes=list.reduce((sum,c)=>sum+c.bytes,0)
      const startedAt=list.map(c=>c.startedAt).sort()[0], finishedAt=list.map(c=>c.finishedAt).sort().at(-1)
      await writeFile(manifest,JSON.stringify({...version,dist,chrome:browser.version(),startedAt,finishedAt,totalBytes,clips:list},null,2)+'\n')
    }
  }
}finally{await browser?.close();await server.close()}
