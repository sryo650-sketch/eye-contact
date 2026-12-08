// Depuis la racine : node scripts/capture.mjs [nom de séquence ...]
// Playwright et FFmpeg sont des outils de tournage, externes au jeu de stand.
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, rm, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const names = ['idle','solo','turn','feint','caught','hard','duel','board']
const selected = process.argv.length > 2 ? process.argv.slice(2) : names
for (const name of selected) assert(names.includes(name), 'Séquence inconnue : '+name)
const fps = 60, seconds = 15, rate = 48000
const base = process.env.CAPTURE_BASE || '/'
const output = 'docs/video-raw'
await mkdir(output,{recursive:true})

// Le temps du jeu et celui du graphe Web Audio avancent ensemble, même si
// l’encodage d’une image prend plus de 16 ms. Aucun micro ni son système.
function installClock({ name, rate }) {
  let time=0, queue=[], held=new Set(), seed=1643
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  Math.random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    // Tirage reproductible de la première feinte éligible au troisième niveau.
    if(name==='feint' && document.getElementById('level')?.textContent==='Level 2'
      && document.getElementById('signal')?.textContent==='Level cleared')return .04
    return seed/2**32
  }
  const offline=new OfflineAudioContext(2,rate*80,rate)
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
  let started=false, cleared=false, peakCue=0, recording=false
  if(name==='turn'){
    const gl=WebGLRenderingContext.prototype, get=gl.getUniformLocation, send=gl.uniform1f
    const cues=new WeakSet()
    gl.getUniformLocation=function(program,key){
      const location=get.call(this,program,key)
      if(key==='cue' && location)cues.add(location)
      return location
    }
    gl.uniform1f=function(location,value){
      if(recording && cues.has(location))peakCue=Math.max(peakCue,value)
      return send.call(this,location,value)
    }
  }
  window.film={
    get time(){return time},
    async frame(frame,preroll=false){
      recording=!preroll
      const pause=offline.suspend((time+1000/60)/1000)
      if(!rendered)rendered=offline.startRendering()
      else await offline.resume()
      await pause
      const lid=by('signal').dataset.lid
      const safe=lid!=='open'
      let keys=[]
      if(name!=='idle' && !by('results').hidden) {
        if(name==='board' && !by('tag-form').hidden && frame>=520){
          by('tag').value='EYE'; by('tag-form').requestSubmit()
        }
      } else if(name!=='idle') {
        const mode=name==='duel'?['a','l']:[name==='hard'?'h':' ']
        if(!started){
          if(name!=='board'||frame>=150){keys=mode;started=true}
        }else if(name==='board'||(name==='caught' && frame>=370)){
          keys=mode
        }else if(name==='turn'||name==='feint'){
          if(preroll && safe)keys=mode
        }else if(!cleared && safe){
          keys=mode
          if(name==='duel' && frame>55 && frame<195) keys=['a']
        }
      }
      input(keys)
      time+=1000/60
      const pending=queue;queue=[];for(const cb of pending)cb(time)
      const phase=by('signal').dataset.lid, level=by('level').textContent
      const distance=Number(document.querySelector('#field .walker')?.dataset.distance || 0)
      if(!preroll){
        if(phase)events.add(phase)
        if(by('signal').textContent.includes('cleared') || by('signal').textContent.includes('wins round'))cleared=true
        if(Number(by('scene').style.getPropertyValue('--wound'))>.7)events.add('wound')
        if(document.querySelector('.walker[data-pose=stone]'))events.add('stone')
        if(!by('scare').hidden)events.add('scare')
        if(!by('results').hidden)events.add('result')
        if(by('cover-eye').dataset.gesture)gestures.add(by('cover-eye').dataset.gesture)
      }
      return {phase,level,distance}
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
      return {pcm:btoa(raw),peak,events:[...events],gestures:[...gestures],cleared,peakCue}
    }
  }
}

function ffmpeg(args){
  const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(child,'close').then(([code])=>assert.equal(code,0,'FFmpeg'))
  done.catch(()=>{})
  return {child,done}
}

async function shoot(browser,url,name){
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
      await board.goto(new URL('board.html',url).href)
      await board.getByText('Waiting for a game').waitFor()
    }
    const game=await context.newPage()
    game.on('pageerror',e=>errors.push(String(e)))
    await game.addInitScript(installClock,{name,rate})
    await game.goto(url)
    assert(await game.locator('#cover-eye canvas').count(),'WebGL requis pour le tournage')
    const cdp=await context.newCDPSession(board||game)
    if(name==='turn'||name==='feint'){
      let ready=false
      for(let i=0;i<3000&&!ready;i++){
        const s=await game.evaluate(i=>window.film.frame(i,true),i)
        ready=name==='turn'?s.distance>=60:s.level==='Level 3'&&s.phase==='closed'
      }
      assert(ready,'Prélude non atteint : '+name)
    }
    const start=Math.round(await game.evaluate(()=>window.film.time)*rate/1000)
    video=ffmpeg(['-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0',
      '-an','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',join(temp,'image.mp4')])
    for(let i=0;i<fps*seconds;i++){
      await game.evaluate(i=>window.film.frame(i),i)
      const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true})
      if(!video.child.stdin.write(Buffer.from(shot.data,'base64')))await once(video.child.stdin,'drain')
    }
    video.child.stdin.end();await video.done
    const {pcm,peak,events,gestures,cleared,peakCue}=await game.evaluate(start=>window.film.finish(start),start)
    assert.deepEqual(errors,[])
    if(name==='idle')assert(gestures.length>1)
    else assert(peak>.001,'Piste audio vide : '+name)
    if(name==='solo'||name==='duel')assert(cleared && events.includes('wound'),'Arrivée manquante')
    if(name==='turn')assert(events.includes('opening')&&events.includes('open')&&peakCue>.01)
    if(name==='feint')assert(events.includes('fake'))
    if(name==='caught')assert(events.includes('stone')&&events.includes('scare'))
    if(name==='board')assert((await board.locator('#ranking').innerText()).includes('EYE'))
    const audio=join(temp,'audio.pcm')
    await writeFile(audio,Buffer.from(pcm,'base64'))
    const target=join(output,name+'.mp4')
    const mux=ffmpeg(['-i',join(temp,'image.mp4'),'-f','s16le','-ar',String(rate),'-ac','2','-i',audio,
      '-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',join(temp,'clip.mp4')])
    mux.child.stdin.end();await mux.done
    await rename(join(temp,'clip.mp4'),target)
    console.log(JSON.stringify({name,peak,events,gestures,cleared,peakCue}))
  }finally{
    if(video?.child.exitCode===null)video.child.kill()
    await context.close()
    await rm(temp,{recursive:true,force:true})
  }
}

const server=await preview({base,preview:{host:'127.0.0.1',port:0}})
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--disable-background-timer-throttling']})
  const url='http://127.0.0.1:'+server.httpServer.address().port+base
  for(const name of selected)await shoot(browser,url,name)
}finally{await browser?.close();await server.close()}
