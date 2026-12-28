// Instrumentation du navigateur de recette exclusivement, sur le build de production.
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { preview } from 'vite'
export const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
export const chrome={executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--use-gl=angle','--use-angle=d3d11','--force_low_power_gpu']}
export const out='docs/proofs/E9.8-bis/'
export const save=(file,data)=>writeFile(out+file+'.json',JSON.stringify(data,null,2)+'\n')
export const serve=async (outDir='dist')=>{
  const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
  return {url:'http://127.0.0.1:'+server.httpServer.address().port,stop:()=>server.close()}
}

export function clock({mode='solo',crowd=false,refuse=false,empty=false}){
  const tags=['SKY','ICE','SUN','OAK','ASH','FOX','ELM','RIO','RAY','TUX']
  const top=empty?[]:tags.map((tag,i)=>({tag,level:crowd?8:[1,1,3,3,3,5,5,8,8,8][i],
    distance:crowd?42+.42*i:[37,58,27,46,64,39,61,36,51,68][i],score:1000-i,id:String(i),mode:'solo'}))
  const date=new Date()
  window.day='the-eye:day:'+new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,10)
  localStorage.setItem(day,JSON.stringify({top}))
  Math.random=()=>.5
  const by=id=>document.getElementById(id)
  window.nativeFrame=requestAnimationFrame.bind(window)
  window.real=performance.now.bind(performance)
  let t=0, queue=[]
  Object.defineProperty(performance,'now',{value:()=>t})
  window.requestAnimationFrame=cb=>queue.push(cb)
  window.step=(ms=50)=>{
    const callbacks=queue
    queue=[]
    t+=ms
    callbacks.forEach(fn=>fn(t))
  }
  window.press=(key,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
    {key,code:key===' '?'Space':'Key'+key.toUpperCase(),bubbles:true,cancelable:true}))
  let held=false
  window.move=down=>{
    if(held!==down)press(mode==='hard'?'h':' ',down)
    held=down
  }
  window.lid=()=>by('signal').dataset.lid
  window.levelNo=()=>Number(by('level').textContent.split(' ')[1])
  window.cleared=()=>by('signal').textContent==='Level cleared'
  window.travel=(count=500,until=0,phase='')=>{
    for(let i=0;i<count;i++){
      if(until && levelNo()===until && (!phase||phase===lid()) && !cleared())break
      if(!by('results').hidden)throw Error('Pris au niveau '+levelNo())
      move(!cleared()&&!['open','dark'].includes(lid()))
      step()
    }
    move(false)
    return [levelNo(),lid(),by('points').textContent]
  }
  window.uniform=(selector,name)=>{
    const gl=document.querySelector(selector).getContext('webgl'),p=gl.getParameter(gl.CURRENT_PROGRAM)
    return gl.getUniform(p,gl.getUniformLocation(p,name))
  }
  window.beam=()=>uniform('#scene .crypt-surface','gaze')[0]
  const live=new WeakMap()
  window.cache={jobs:0,pending:0,images:0,peak:0,bytes:0,peakBytes:0,levels:{},errors:0}
  const close=ImageBitmap.prototype.close
  ImageBitmap.prototype.close=function(){
    if(live.has(this)){
      const level=live.get(this)
      if(--cache.levels[level]===0)delete cache.levels[level]
      cache.images--;cache.bytes-=this.width*this.height*4
      live.delete(this)
    }
    return close.call(this)
  }
  window.Worker=class extends Worker{
    constructor(...args){
      super(...args)
      this.addEventListener('message',event=>{
        const {data}=event
        if(!data){cache.errors++;return}
        cache.pending--
        const level=data.id.split(',')[0]
        for(const img of data.images){
          live.set(img,level)
          cache.images++
          cache.bytes+=img.width*img.height*4
          cache.levels[level]=(cache.levels[level]??0)+1
        }
        cache.peakBytes=Math.max(cache.peakBytes,cache.bytes)
        cache.peak=Math.max(cache.peak,cache.images)
        // Pour la comparaison en gros plan, présenter les deux versions à temps de jeu identique.
        if(window.holdIce && data.id.startsWith('3,1,') && data.detail>320){
          event.stopImmediatePropagation()
          window.deliverIce=()=>this.onmessage(event)
        }
      })
    }
    postMessage(data,...rest){cache.jobs++;cache.pending++;super.postMessage(data,...rest)}
  }
  if(refuse){
    const orig=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:orig.call(this,type,...args)
    }
  }
}

export const settled=page=>page.waitForFunction(()=>cache.pending===0||cache.errors,undefined,{polling:100,timeout:180000})
export async function go(page,n) {
  const pos=await page.evaluate(n=>travel(520,n),n)
  if(pos[0]!==n)throw Error('Niveau '+n+' non atteint : '+pos)
}
