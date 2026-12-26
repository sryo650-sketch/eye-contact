import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {preview} from 'vite'

const output=process.env.SCARE_PROOFS || 'docs/proofs/E7.5'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const server=await preview({preview:{host:'127.0.0.1',port:0}})
let browser
try {
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const results=[]
  for(const [name,caught] of [['solo',[1]],['duel-p1',[1]],['duel-p2',[2]],['duel-deux',[1,2]]]){
    const page=await browser.newPage({viewport:{width:1440,height:1080}})
    await page.addInitScript(()=>{
      let time=0, queue=[],seed=1209
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
      Object.defineProperty(performance,'now',{value:()=>time})
      window.requestAnimationFrame=cb=>queue.push(cb)
      window.tick=()=>{time+=1000/60;const pending=queue;queue=[];pending.forEach(cb=>cb(time))}
    })
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    const info=await page.evaluate(({name,caught})=>{
      const keys=name==='solo'?[' ']:['a','l']
      const send=(key,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
        {key,code:key===' '?'Space':'Key'+key.toUpperCase(),bubbles:true}))
      keys.forEach(key=>send(key,true))
      const players=[...document.querySelectorAll('#field .walker')]
      const scare=document.querySelector('#scare'), text=scare.querySelector('strong'),eye=scare.querySelector('#scare-eye')
      for(let i=0;scare.hidden;i++){
        if(i>1000)throw Error('Prise absente')
        if(document.querySelector('#signal').dataset.lid==='open')keys.forEach((key,i)=>{if(!caught.includes(i+1))send(key,false)})
        window.tick()
      }
      const start=performance.now()
      for(let i=0;i<40;i++)window.tick()
      const elapsed=performance.now()-start
      for(const a of scare.getAnimations({subtree:true})){a.pause();a.currentTime=elapsed}
      if(scare.hidden || getComputedStyle(text).opacity!=='1')throw Error('Texte incomplet')
      const stones=[...scare.querySelectorAll('.walker[data-pose="stone"]')]
      // Les canvas ignorent le pointeur en jeu. Activer le hit-test le temps du contrôle.
      const paintOrder=()=>[eye,...stones].map(el=>{
        const old=el.style.pointerEvents
        el.style.pointerEvents='auto'
        const a=text.getBoundingClientRect(), b=el.getBoundingClientRect()
        const left=Math.max(a.left,b.left),right=Math.min(a.right,b.right)
        const top=Math.max(a.top,b.top),bottom=Math.min(a.bottom,b.bottom)
        if(left>=right || top>=bottom)throw Error('Chevauchement absent')
        const stack=document.elementsFromPoint((left+right)/2,(top+bottom)/2)
        el.style.pointerEvents=old
        return stack.includes(el) && stack.indexOf(text)>=0 && stack.indexOf(text)<stack.indexOf(el)
      })
      const hits=paintOrder()
      text.style.zIndex='auto'
      const control=paintOrder()
      text.style.removeProperty('z-index')
      const range=document.createRange()
      range.selectNodeContents(text)
      const r=range.getBoundingClientRect()
      return {elapsed,players:stones.map(c=>players.indexOf(c)+1),hits,control,color:getComputedStyle(text).color,
        rect:[Math.floor(r.x),Math.floor(r.y),Math.ceil(r.right),Math.ceil(r.bottom)]}
    },{name,caught})
    assert.deepEqual(info.players,caught)
    assert(info.control.slice(1).every(hit=>!hit),'Le témoin doit reproduire le défaut '+name)
    assert(info.hits.every(Boolean),'Empilement incorrect '+name)
    await page.screenshot({path:output+'/peur-'+name+'.png'})
    // Garder le fond local, les ombres et la scène figée sous les glyphes.
    await page.addStyleTag({content:'#scare strong{-webkit-text-fill-color:transparent}'})
    const [x,y,right,bottom]=info.rect
    const bg=await page.screenshot({clip:{x,y,width:right-x,height:bottom-y}})
    const contrast=await page.evaluate(async({data,color})=>{
      const img=await createImageBitmap(await(await fetch('data:image/png;base64,'+data)).blob())
      const ctx=new OffscreenCanvas(img.width,img.height).getContext('2d')
      ctx.drawImage(img,0,0)
      function lum(rgb){return rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
        .reduce((n,v,i)=>n+[.2126,.7152,.0722][i]*v,0)}
      const fg=lum(color.match(/\d+/g).map(Number)), pixels=ctx.getImageData(0,0,img.width,img.height).data
      let min=Infinity,at=-1
      for(let i=0;i<pixels.length;i+=4){
        const bg=lum([pixels[i],pixels[i+1],pixels[i+2]])
        const ratio=(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)
        if(ratio<min){min=ratio;at=i/4}
      }
      return {min,x:at%img.width,y:Math.floor(at/img.width),width:img.width,height:img.height}
    },{data:bg.toString('base64'),color:info.color})
    results.push({name,...info,contrast})
    console.log(name,contrast,info.hits)
    await page.close()
  }
  assert(results.every(s=>s.contrast.min>=4.5))
  await writeFile(output+'/peur.json',JSON.stringify(results,null,2)+'\n')
}finally{await browser?.close();await server.close()}
