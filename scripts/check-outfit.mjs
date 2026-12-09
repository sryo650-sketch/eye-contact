import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {preview} from 'vite'

const output='docs/proofs/E8.1',before=process.argv.includes('--before'),tag=before?'avant':'apres'
const server=await preview({build:{outDir:process.env.OUTFIT_DIST || 'dist'},preview:{host:'127.0.0.1',port:0}})
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
let browser

function clock(){
  let time=0, queue=[],seed=1209
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=cb=>queue.push(cb)
  window.tick=()=>{time+=1000/60;const pending=queue;queue=[];pending.forEach(cb=>cb(time))}
  window.key=(key,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
    {key,code:key===' '?'Space':'Key'+key.toUpperCase(),bubbles:true}))
}

async function contours({foreground,background}){
  async function pixels(data){
    const bitmap=await createImageBitmap(await(await fetch('data:image/png;base64,'+data)).blob())
    const ctx=new OffscreenCanvas(bitmap.width,bitmap.height).getContext('2d')
    ctx.drawImage(bitmap,0,0)
    return ctx.getImageData(0,0,bitmap.width,bitmap.height).data
  }
  const front=await pixels(foreground),back=await pixels(background)
  const linear=Array.from({length:256},(_,i)=>{const s=i/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4})
  const lum=(img,i)=>.2126*linear[img[i]]+.7152*linear[img[i+1]]+.0722*linear[img[i+2]]
  return [...document.querySelectorAll('#field .walker')].map(walker=>{
    const rect=walker.getBoundingClientRect()
    const mask=new OffscreenCanvas(innerWidth,innerHeight).getContext('2d')
    mask.drawImage(walker,rect.x,rect.y,rect.width,rect.height)
    const alpha=mask.getImageData(0,0,innerWidth,innerHeight).data
    const unit=rect.height/153,center=Math.round(rect.x+rect.width/2)
    const samples=[]
    // Dix coupes fixées dans le repère du personnage, de la capuche au bas de la cape.
    for(const level of [-96,-88,-77,-68,-58,-45,-40,-32,-22,-12]){
      const y=Math.round(rect.y+(122+level)*unit)
      assertOpaque(center)
      function assertOpaque(x){if(alpha[4*(y*innerWidth+x)+3]<230)throw Error('Centre hors tissu '+level)}
      for(const side of [-1,1]){
        let edge=center
        while(alpha[4*(y*innerWidth+edge+side)+3]>=230)edge+=side
        let ratio=1
        for(let x=edge;Math.abs(x-edge)<=3*unit;x-=side){
          const i=4*(y*innerWidth+x),a=lum(front,i),b=lum(back,i)
          ratio=Math.max(ratio,(Math.max(a,b)+.05)/(Math.min(a,b)+.05))
        }
        samples.push({level,side,y,edge,ratio:+ratio.toFixed(3)})
      }
    }
    return {minimum:Math.min(...samples.map(s=>s.ratio)),samples}
  })
}

try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const url='http://127.0.0.1:'+server.httpServer.address().port
  const states={},contrast={}
  let stoneDifference
  for(const name of ['depart','milieu','duel','pierre','duel-depart','duel-milieu','duel-pierre']){
    const page=await browser.newPage({viewport:{width:1920,height:1080}})
    await page.addInitScript(clock);await page.goto(url)
    const state=await page.evaluate(name=>{
      const two=name.startsWith('duel'), key=two?'a':' '
      window.key(key,true);if(two)window.key('l',true)
      let held=true,second=two
      for(let f=1;f<2000;f++){
        const run=!name.endsWith('depart') && (name.endsWith('pierre') || document.querySelector('#signal').dataset.lid!=='open')
        if(run!==held){window.key(key,run);held=run}
        const p2=two && run && (name!=='duel' || f>64)
        if(second!==p2){window.key('l',p2);second=p2}
        window.tick()
        const players=[...document.querySelectorAll('#field .walker')]
        const d=players.map(p=>Number(p.dataset.distance)), pose=players.map(p=>p.dataset.pose)
        if((name.endsWith('depart') && f===2) || (name.endsWith('milieu') && d[0]>=50) ||
          (name==='duel' && d[0]>=26) || (name.endsWith('pierre') && pose.every(p=>p==='stone'))){
          for(const a of document.getAnimations()){a.pause();a.currentTime=performance.now()}
          return {frame:f,ms:Math.round(performance.now()),distances:d,pose,signal:document.querySelector('#signal').dataset.lid}
        }
      }
      throw Error(name)
    },name)
    states[name]=state
    if(!name.startsWith('duel-'))await page.screenshot({path:output+'/'+tag+'-'+name+'.jpg',quality:94})
    if(name==='duel-pierre'){
      stoneDifference=await page.locator('#field .walker').evaluateAll(players=>{
        const [a,b]=players.map(p=>p.getContext('2d').getImageData(0,0,p.width,p.height).data)
        let differentPixels=0
        for(let i=0;i<a.length;i+=4){
          if(a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2] || a[i+3]!==b[i+3])differentPixels++
        }
        return {totalPixels:a.length/4,differentPixels}
      })
      assert.equal(stoneDifference.differentPixels,0)
    }
    if(!name.endsWith('pierre')){
      const foreground=await page.screenshot()
      const hidden=await page.addStyleTag({content:'#field .walker{visibility:hidden}'})
      const background=await page.screenshot()
      await hidden.evaluate(el=>el.remove())
      contrast[name]=await page.evaluate(contours,{foreground:foreground.toString('base64'),background:background.toString('base64')})
    }
    if(!before && name==='milieu'){
      const box=await page.locator('#field .walker').boundingBox()
      const u=box.height/153
      const clip={x:Math.floor(box.x+66*u),y:Math.floor(box.y+2*u),width:Math.ceil(82*u),height:Math.min(Math.ceil(151*u),1080-Math.floor(box.y+2*u))}
      const cdp=await page.context().newCDPSession(page)
      const png=await cdp.send('Page.captureScreenshot',{format:'png',clip:{...clip,scale:2}})
      await writeFile(output+'/habit-en-marche.png',Buffer.from(png.data,'base64'))
    }
    await page.close()
  }
  if(!before){
    const old=JSON.parse(await readFile(output+'/avant.json','utf8'))
    assert.deepEqual(states,old.states)
    const page=await browser.newPage({viewport:{width:1920,height:1080}})
    await page.addInitScript(clock);await page.goto(url);await page.keyboard.down('Space')
    const frames=[], poses=[]
    for(let i=0;i<70;i++){
      if(i===40)await page.keyboard.up('Space')
      await page.evaluate(()=>{window.tick();window.tick()})
      poses.push(await page.locator('#field .walker').getAttribute('data-pose'))
      frames.push(await page.screenshot({clip:{x:775,y:640,width:390,height:440}}))
    }
    assert(poses.slice(1,40).every(p=>p==='walking'))
    assert(poses.slice(40).every(p=>p==='still'))
    execFileSync(process.env.FFMPEG_PATH || 'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe',
      '-framerate','30','-i','pipe:0','-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=3',
      '-loop','0',output+'/marche-arret.gif'],{input:Buffer.concat(frames)})
    await page.close()
  }
  await writeFile(output+'/'+tag+'.json',JSON.stringify({states,stoneDifference,contrast},null,2)+'\n')
  for(const [name,players] of Object.entries(contrast))console.log(name,players.map(p=>p.minimum))
  if(!before)assert(Object.values(contrast).flat().every(p=>p.minimum>=3))
}finally{await browser?.close();await server.close()}
