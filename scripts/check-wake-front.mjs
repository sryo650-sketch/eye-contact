// Comparer le banc rendu au même instant avec et sans l'action d'une seule voie.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {preview} from 'vite'

const reference=process.argv.includes('--avant')
const output='docs/proofs/E7.5'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const server=await preview({build:{outDir:process.env.WAKE_DIST || 'dist'},preview:{host:'127.0.0.1',port:0}})
let browser

function instruments(){
  let now=0, queue=[], seed=1209
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.defineProperty(performance,'now',{value:()=>now})
  window.requestAnimationFrame=cb=>queue.push(cb)
  window.tick=()=>{now+=1000/60;const pending=queue;queue=[];pending.forEach(cb=>cb(now))}
  // Relever l'origine des deux semelles au moment précis où le walker les trace.
  const pen=CanvasRenderingContext2D.prototype, fill=pen.fill
  const soles=new WeakMap()
  pen.fill=function(...args){
    if(this.fillStyle==='#101920' && this.canvas.classList.contains('walker')){
      const pair=soles.get(this.canvas) || []
      pair.push(this.getTransform().f)
      soles.set(this.canvas,pair.slice(-2))
    }
    return fill.apply(this,args)
  }
  window.bootY=c=>{
    const rect=c.getBoundingClientRect()
    return rect.top+Math.min(...soles.get(c))*rect.height/c.height
  }
  const gpu=WebGLRenderingContext.prototype, shader=gpu.shaderSource, upload=gpu.texSubImage2D
  gpu.shaderSource=function(s,src){
    if(src.includes('uniform sampler2D wake;')){
      src=src.replace('uniform sampler2D wake;','uniform sampler2D wake; uniform vec4 intact;')
        .replace('vec2 spread=age','vec2 spread=(age*(1.-intact.xy))')
        .replace('vec2 feetDist=feet*feet+along*along;', 'vec2 feetDist=feet*feet+along*along+1000.*intact.zw;')
    }
    return shader.call(this,s,src)
  }
  gpu.texSubImage2D=function(...args){
    if(this.canvas.closest('#scene') && args[4]===256 && args[5]===1)window.samples=args.at(-1)
    return upload.apply(this,args)
  }
}

function measure({mode,reference}){
  const scene=document.querySelector('#scene'), mist=scene.querySelector('.ground-mist')
  const gl=mist.getContext('webgl'), prog=gl.getParameter(gl.CURRENT_PROGRAM)
  const uniform=name=>gl.getUniform(prog,gl.getUniformLocation(prog,name))
  const intact=gl.getUniformLocation(prog,'intact'), W=mist.width,H=mist.height
  if(!intact)throw Error('Sonde de sillage absente')
  const count=gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)/32
  const read=(x,y,feetX=x,feetY=y)=>{
    gl.uniform4f(intact,x,y,feetX,feetY);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,count)
    const b=new Uint8Array(W*H*4)
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,b)
    return b
  }
  const rows=[], players=[...scene.querySelectorAll('.walker')]
  const distances=players.map(p=>Number(p.dataset.distance))
  const keys=mode==='solo'?[' ']:['a','l']
  const moving=players.map(p=>p.dataset.pose==='walking')
  if(!moving.some(Boolean))return []
  const normal=read(0,0)
  const [follow,back,bob]=uniform('camera')
  for(let lane=0;lane<keys.length;lane++){
    if(!moving[lane])continue
    const base=read(Number(lane===0),Number(lane===1))
    const noTrace=reference?read(Number(lane===0),Number(lane===1),0,0):null
    let far=-1, traceFar=-1, footFar=-1, displaced=0, thicker=0
    for(let i=3;i<base.length;i+=4){
      const row=Math.floor((i>>2)/W)
      if(noTrace && noTrace[i]!==normal[i])traceFar=Math.max(traceFar,row)
      if(noTrace && noTrace[i]!==base[i])footFar=Math.max(footFar,row)
      if(base[i]===normal[i])continue
      if(normal[i]>base[i])thicker++
      far=Math.max(far,Math.floor((i>>2)/W));displaced++
    }
    const distance=distances[lane],boot=window.bootY(players[lane])
    const rect=mist.getBoundingClientRect()
    // Inclure le demi-texel que le filtre bilinéaire peut reporter vers le fond.
    const edge=far<0?null:rect.bottom-(far+1.5)*rect.height/H
    let last=-1,peak=0,crest=-1
    for(let i=0;i<256;i++){
      const strength=window.samples[4*i+lane]
      if(strength>0){
        last=i
        if(strength>=peak){peak=strength;crest=i}
      }
    }
    const groundY=innerHeight*(.5+bob+.425*back/(back+distance/100-follow))
    const b=players[lane].getBoundingClientRect()
    const lead=row=>row<0?0:Math.max(0,boot-(rect.bottom-(row+1.5)*rect.height/H))
    rows.push({...(reference?{traceLead:lead(traceFar),footLead:lead(footFar)}:{}),thicker,lane:lane+1,distance,boot,edge,advance:edge===null?0:Math.max(0,boot-edge),
      displaced,peak,crestBehind:crest<0?null:distance-crest*100/255,lastCell:last,cellAdvance:last<0?0:Math.max(0,last*100/255-distance),
      cameraError:Math.abs(groundY-(b.top+b.height*122/153)),x:b.left+b.width/2})
  }
  read(0,0)
  return rows
}

try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  for(const mode of ['solo','duel','duel-ecart']){
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    await page.addInitScript(instruments)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
    await page.keyboard.press(mode==='solo'?'Space':'a')
    const rows=[],images=[]
    for(let band=0;band<100;band++){
      const reached=await page.evaluate(({band,mode})=>{
        const keys=mode==='solo'?[' ']:['a','l']
        window.held ||= keys.map(()=>false)
        for(let i=0;i<900;i++){
          const players=[...document.querySelectorAll('#field .walker')]
          const d=players.map(p=>Number(p.dataset.distance))
          const safe=document.querySelector('#signal').dataset.lid!=='open'
          keys.forEach((key,lane)=>{
            const wait=mode==='duel-ecart' && ((lane===1 && d[0]<8) || (lane===0 && d[0]>=45 && d[1]<53))
            const down=safe && !wait
            if(down!==window.held[lane]){
              window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key,code:key===' '?'Space':'Key'+key.toUpperCase(),bubbles:true}))
              window.held[lane]=down
            }
          })
          window.tick()
          if(Math.max(...players.map(p=>Number(p.dataset.distance)))>=band && safe) return true
        }
        return false
      },{band,mode})
      assert(reached,mode+' '+band)
      const sample=await page.evaluate(measure,{mode,reference})
      rows.push(...sample)
      if(!reference && mode!=='duel-ecart' && sample.some(r=>r.displaced>5) &&
        images.length<4 && band>=[3,28,54,78][images.length]){
        const jpg=await page.screenshot({type:'jpeg',quality:90})
        images.push({jpg:jpg.toString('base64'),sample})
      }
    }
    if(!reference && mode!=='duel-ecart'){
      assert.equal(images.length,4)
      const sheet=await page.evaluate(async images=>{
        const c=new OffscreenCanvas(1280,2*385),p=c.getContext('2d')
        for(const [i,{jpg,sample}] of images.entries()){
          const b=await createImageBitmap(await(await fetch('data:image/jpeg;base64,'+jpg)).blob())
          const x=i%2*640,y=Math.floor(i/2)*385
          p.drawImage(b,x,y,640,360)
          p.fillStyle='#11161a';p.fillRect(x,y+360,640,25)
          p.fillStyle='white';p.font='14px sans-serif'
          p.fillText(sample.map(s=>'P'+s.lane+' '+s.distance+' m').join('   /   ')+'     blanc : semelle avant     cyan : bord du sillage',x+8,y+377)
          for(const s of sample){
            const cx=x+s.x/2
            p.fillStyle='white';p.fillRect(cx-28,y+s.boot/2,24,1)
            if(s.edge!==null){p.fillStyle='#52f1ff';p.fillRect(cx+4,y+s.edge/2,24,1)}
          }
        }
        const blob=await c.convertToBlob({type:'image/jpeg',quality:.94})
        return Array.from(new Uint8Array(await blob.arrayBuffer()))
      },images)
      await writeFile(output+'/marche-'+mode+'.jpg',Buffer.from(sheet))
    }
    assert(rows.length && rows.some(r=>r.displaced>0))
    const summary={observations:rows.length,maxAdvance:Math.max(...rows.map(r=>r.advance)),
      maxCellAdvance:Math.max(...rows.map(r=>r.cellAdvance)),maxCameraError:Math.max(...rows.map(r=>r.cameraError))}
    console.log(mode,summary)
    await writeFile(output+'/sillage-'+(reference?'avant-':'apres-')+mode+'.json',JSON.stringify({summary,rows})+'\n')
    if(!reference){
      assert.equal(summary.maxAdvance,0)
      assert.equal(summary.maxCellAdvance,0)
      assert(rows.some(s=>s.thicker>0 && s.displaced>s.thicker))
      assert(rows.some(s=>s.peak>=250 && s.crestBehind>=2 && s.crestBehind<=4))
    }
    await page.close()
  }
}finally{await browser?.close();await server.close()}
