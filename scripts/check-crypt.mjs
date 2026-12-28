// E7_DIST désigne le build témoin pour --before. CRYPT_BASE et CRYPT_PROOFS sont communs aux deux passes.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {preview} from 'vite'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const before=process.argv.includes('--before'), base=process.env.CRYPT_BASE || '/'
const output=process.env.CRYPT_PROOFS || 'docs/proofs/E9.8/crypt', label=before?'avant':'apres'
const server=await preview({base,build:{outDir:process.env.E7_DIST || 'dist'},preview:{host:'127.0.0.1',port:0}})
let browser
try {
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const states={}
  for(const name of ['depart','milieu','duel','hard','ouvert','prise']){
    const page=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:.8})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    await page.addInitScript(()=>{
      let time=0, queue=[], seed=1209
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
      Object.defineProperty(performance,'now',{value:()=>time})
      window.requestAnimationFrame=cb=>queue.push(cb)
      const gl=WebGLRenderingContext.prototype, locate=gl.getUniformLocation, send=gl.uniform1f
      const vascular=new WeakSet()
      window.cue=0
      gl.getUniformLocation=function(p,name) {
        const u=locate.call(this,p,name)
        if(u && name==='cue')vascular.add(u)
        return u
      }
      gl.uniform1f=function(u,value) {
        if(vascular.has(u))window.cue=value
        return send.call(this,u,value)
      }
      window.advanceFrame=()=>{time+=1000/60;const pending=queue;queue=[];pending.forEach(cb=>cb(time))}
    })
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+base)
    const state=await page.evaluate(name=>{
      const key=(value,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{
        key:value,code:value===' '?'Space':'Key'+value.toUpperCase(),bubbles:true,cancelable:true}))
      const move=name==='duel'?'a':name==='hard'?'h':' '
      key(move,true);if(name==='duel')key('l',true)
      let held=true
      for(let f=0;f<1200;f++){
        if(name==='duel' && f===34)key('l',false)
        const lid=document.querySelector('#signal').dataset.lid
        if(name!=='prise'){
          const run=lid!=='open' && name!=='depart'
          if(run!==held){key(move,run);held=run}
        }
        window.advanceFrame()
        const distance=[...document.querySelectorAll('#field .walker')].map(e=>Number(e.dataset.distance))
        const phase=document.querySelector('#signal').dataset.lid
        if((name==='depart' && f===1)||(name==='milieu' && distance[0]>=50)||(name==='duel' && distance[0]>=26)
          ||(name==='hard' && phase==='closed' && f===67)||(name==='ouvert' && phase==='open')||(name==='prise' && !document.querySelector('#scare').hidden)){
          return {frame:f+1,time:performance.now(),distance,phase,cue:window.cue}
        }
      }
      throw Error('Pose manquante '+name)
    },name)
    assert.deepEqual(errors,[])
    if(name==='hard')assert.equal(state.cue,0) // Le frisson a été retiré du mode HARD en E9.3.
    if(!before)assert(await page.locator('#scene .crypt-surface').count())
    // Figer la poussière et le tremblement CSS à un instant reproductible.
    await page.evaluate(t=>{for(const a of document.getAnimations()){a.pause();a.currentTime=t}},state.time)
    await page.screenshot({path:output+'/'+label+'-'+name+'.jpg',quality:76})
    if(!before && name==='duel'){
      const mist=page.locator('#scene .ground-mist')
      assert(await mist.isVisible())
      const boots=await page.locator('#field .walker').last().boundingBox()
      const x=boots.x+boots.width/2, y=boots.y+boots.height*122/153
      const cdp=await page.context().newCDPSession(page)
      const close=await cdp.send('Page.captureScreenshot',{format:'png',
        clip:{x:x-135,y:y-82,width:270,height:114,scale:2}})
      await writeFile(output+'/bottes-brume.png',Buffer.from(close.data,'base64'))
      await mist.evaluate(e=>{e.hidden=true})
      await page.screenshot({path:output+'/duel-sans-nappe.jpg',quality:76})
      await mist.evaluate(e=>{e.hidden=false})
    }
    if(!before && name!=='prise'){
      const contrast=await page.evaluate(async()=>{
        const records=[]
        for(const id of ['signal','message','level','points','sound','foot','brand']){
          const el=id==='brand'?document.querySelector('.bar .brand'):document.getElementById(id)
          if(!el.getClientRects().length)continue
          const text=(id==='sound'?el.querySelector('span'):el).lastChild
          const range=document.createRange();range.selectNodeContents(text)
          const b=range.getBoundingClientRect()
          if(b.width>0)records.push({id,text:text.textContent.trim(),color:getComputedStyle(el).color,
            box:[b.left,b.top,b.right,b.bottom].map(v=>v*devicePixelRatio)})
        }
        return records
      })
      const hidden=await page.addStyleTag({content:'#signal,#message,#level,#points,#sound,#foot,.bar .brand{visibility:hidden!important}'})
      const background=await page.screenshot({type:'png'})
      await hidden.evaluate(el=>el.remove())
      state.contrasts=await page.evaluate(async({data,records})=>{
        const blob=await (await fetch('data:image/png;base64,'+data)).blob(), bitmap=await createImageBitmap(blob)
        const c=new OffscreenCanvas(bitmap.width,bitmap.height), ctx=c.getContext('2d')
        ctx.drawImage(bitmap,0,0)
        const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
          .reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
        return records.map(({id,text,color,box})=>{
          const fg=lum(color.match(/\d+/g).map(Number))
          const [x,y,X,Y]=box
          const pixels=ctx.getImageData(Math.floor(x),Math.floor(y),Math.ceil(X)-Math.floor(x),Math.ceil(Y)-Math.floor(y)).data
          let min=100
          for(let i=0;i<pixels.length;i+=4){
            const bg=lum([pixels[i],pixels[i+1],pixels[i+2]])
            min=Math.min(min,(Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05))
          }
          return {id,text,ratio:+min.toFixed(3)}
        })
      },{data:background.toString('base64'),records:contrast})
    }
    if(!before && name==='duel'){
      const fog=await page.evaluate(()=>{
        for(const key of ['a','l'])window.dispatchEvent(new KeyboardEvent('keyup',{key,bubbles:true}))
        const gl=document.querySelector('#scene .ground-mist').getContext('webgl')
        const program=gl.getParameter(gl.CURRENT_PROGRAM)
        const uniform=name=>Array.from(gl.getUniform(program,gl.getUniformLocation(program,name)))
        const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
        function pixels(){
          window.advanceFrame()
          const buffer=new Uint8Array(width*height*4)
          gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
          return buffer
        }
        // Isoler la dérive au repos après dissipation du sillage (1 650 ms).
        for(let i=0;i<105;i++)window.advanceFrame()
        const start=pixels()
        // Depuis la réduction de la brume au premier plan, le pixel sous
        // une semelle peut être transparent. Comparer les bancs éclairés
        // et éteints à temps égal de chaque côté, sur toute leur surface.
        const lights=gl.getUniformLocation(program,'lit')
        const lit=uniform('lit')
        gl.uniform2f(lights,0,0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.drawArrays(gl.TRIANGLES,0,gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)/32)
        const off=new Uint8Array(start.length)
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,off)
        gl.uniform2fv(lights,lit)
        const difference=[[0,0,0],[0,0,0]]
        for(let i=0;i<start.length;i+=4){
          const half=(i/4)%width<width/2?0:1
          for(let c=0;c<3;c++)difference[half][c]+=start[i+c]-off[i+c]
        }
        const next=pixels()
        for(let i=0;i<598;i++)window.advanceFrame()
        const end=pixels()
        function change(a,b){
          let total=0,max=0
          for(let i=3;i<a.length;i+=4){const d=Math.abs(a[i]-b[i]);total+=d;max=Math.max(max,d)}
          return {mean:total/(width*height),max}
        }
        const [follow,back,bob]=uniform('camera'),[x1,z1,x2,z2]=uniform('lamps')
        function spot(x,z){
          const k=back/(back+z-follow)
          const u=(.5+.66*x*k)*width, v=(1-(.5+.425*k+bob))/.58*height
          const sums=[0,0,0,0]
          for(let y=-2;y<=2;y++)for(let dx=-2;dx<=2;dx++){
            const offset=((Math.round(v)+y)*width+Math.round(u)+dx)*4
            for(let c=0;c<4;c++)sums[c]+=start[offset+c]
          }
          return {opacity:sums[3]/(25*255),rgb:sums[3]?sums.slice(0,3).map(n=>Math.round(n*255/sums[3])):null}
        }
        return {difference,unit:'alpha / 255',frameDelta:change(start,next),tenSecondDelta:change(start,end),
          P1:spot(x1,z1),P2:spot(x2,z2),finish:spot(0,1),pillar:spot(.84,.6),far:spot(.2,1.8)}
      })
      assert(fog.frameDelta.max<=3 && fog.tenSecondDelta.mean>fog.frameDelta.mean)
      assert(fog.P1.opacity<fog.far.opacity && fog.P2.opacity<fog.pillar.opacity)
      const [left,right]=fog.difference
      assert(left[2]>left[0] && right[0]>right[2])
      await writeFile(output+'/brume.json',JSON.stringify(fog,null,2)+'\n')
    }
    if(name==='duel' && process.argv.includes('--trajectory')){
      await page.setViewportSize({width:1920,height:1080})
      await page.reload()
      const positions=await page.evaluate(()=>{
        function key(value,down){
          window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:value,code:'Key'+value.toUpperCase(),bubbles:true}))
        }
        key('a',true);key('l',true);key('l',false)
        const rows=[]
        for(let frame=0;frame<=120;frame++){
          if(frame)window.advanceFrame()
          if(frame%15)continue
          const players=[...document.querySelectorAll('#field .walker')].map(el=>{
            const b=el.getBoundingClientRect()
            return {m:Number(el.dataset.distance),x:b.x+b.width/2,y:b.y+b.height*122/153}
          })
          rows.push({ms:Math.round(performance.now()),players})
        }
        return rows
      })
      assert.equal(positions.length,9)
      assert.equal(positions.at(-1).players[0].m,32)
      assert(positions.every(r=>r.players[1].m===0 && r.players[1].y<1080))
      await writeFile(output+'/trajectoire-'+label+'.json',JSON.stringify(positions,null,2)+'\n')
    }
    states[name]=state
    await page.close()
  }
  if(!before){
    const baseline=JSON.parse(await readFile(output+'/avant.json','utf8'))
    for(const [name,state] of Object.entries(states)){
      const {contrasts,...pose}=state
      assert.deepEqual(pose,baseline[name])
      for(const row of contrasts || [])assert(row.ratio>=4.5,name+' '+row.id+' '+row.ratio)
    }
  }
  await writeFile(output+'/'+label+'.json',JSON.stringify(states,null,2)+'\n')
  console.log(states)
}finally{await browser?.close();await server.close()}
