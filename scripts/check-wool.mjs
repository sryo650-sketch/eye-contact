import assert from 'node:assert/strict'
import {mkdir, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {preview} from 'vite'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const output=process.env.WOOL_PROOFS || 'docs/proofs/E9.1-bis'
const reference=process.env.WOOL_BEFORE || 'node_modules/.cache/avant-cape'
const current=process.env.WOOL_DIST || 'dist'
const viewport={width:1920,height:1080}
// Rectangles en unités du buste, avant son inclinaison, de gauche à droite et de haut en bas.
const patches={
  capuche:[-5,-101,5,-91], pelerine:[-12,-85,8,-79], manche:[13,-69,16,-63],
  cape:[-10,-69,7,-46], loin:[-12,-66,-8,-45], ourlet:[-15,-17,-5,-11]
}

function instrument(fallback){
  let time=0, queue=[], seed=1209
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  Object.defineProperty(performance,'now',{value:()=>time})
  window.requestAnimationFrame=callback=>queue.push(callback)
  window.tick=()=>{
    time+=1000/60
    const pending=queue
    queue=[]
    pending.forEach(callback=>callback(time))
  }
  // Refuser seulement le contexte du vêtement. La crypte et la brume sont les mêmes.
  if(fallback){
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(...args){
      if(this.className==='cloth-surface' && args[0]==='webgl')return null
      return get.apply(this,args)
    }
  }
  // Le passage du vêtement sur le canvas de présentation donne le repère du buste,
  // pour les deux versions et les deux moteurs de rendu.
  window.torso=new WeakMap()
  const draw=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(...args){
    if(this.canvas.className==='walker')window.torso.set(this.canvas,this.getTransform().inverse())
    return draw.apply(this,args)
  }
}

function run(name){
  const duo=name.startsWith('duel'), key=duo?'a':name==='hard'?'h':' '
  const send=(key,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{
    key,code:key===' '?'Space':'Key'+key.toUpperCase(),bubbles:true
  }))
  send(key,true)
  if(duo)send('l',true)
  let held=true,second=duo
  const lid=document.querySelector('#signal')
  const players=[...document.querySelectorAll('#field .walker')]
  for(let frame=1;frame<1000;frame++){
    const moving=name!=='depart' && (name.endsWith('pierre') || lid.dataset.lid!=='open')
    if(moving!==held){send(key,moving);held=moving}
    const other=duo && moving && (name!=='duel' || frame>64)
    if(second!==other){send('l',other);second=other}
    window.tick()
    const distance=players.map(p=>Number(p.dataset.distance))
    const pose=players.map(p=>p.dataset.pose)
    if((name==='depart' && frame===2) || (name==='milieu' && distance[0]>=50) ||
       ((name==='duel' || name==='hard') && distance[0]>=26) ||
       (name.endsWith('pierre') && pose.every(p=>p==='stone'))){
      for(const a of document.getAnimations()){a.pause();a.currentTime=performance.now()}
      return {frame,ms:Math.round(performance.now()),distance,pose,signal:lid.dataset.lid}
    }
  }
  throw Error('Scène introuvable '+name)
}

function sample(players,patches){
  return players.map(player=>{
    const {width,height}=player
    const copy=new OffscreenCanvas(width,height).getContext('2d')
    copy.drawImage(player,0,0)
    const data=copy.getImageData(0,0,width,height).data
    const t=window.torso.get(player)
    const regions=Object.entries(patches).map(([name,bounds])=>({name,bounds,channels:[[],[],[]]}))
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=4*(y*width+x)
      if(data[i+3]!==255)continue
      const u=t.a*(x+.5)+t.c*(y+.5)+t.e, v=t.b*(x+.5)+t.d*(y+.5)+t.f
      for(const {bounds:[left,top,right,bottom],channels} of regions){
        if(u>=left && u<right && v>=top && v<bottom){
          for(let k=0;k<3;k++)channels[k].push(data[i+k])
        }
      }
    }
    const colors={}
    for(const {name,channels} of regions){
      const count=channels[0].length
      if(count<30)throw Error('Échantillon incomplet '+name)
      const rgb=channels.map(channel=>{
        channel.sort((a,b)=>a-b)
        return (channel[Math.floor((count-1)/2)]+channel[Math.floor(count/2)])/2
      })
      colors[name]={count,rgb,chroma:Math.max(...rgb)-Math.min(...rgb)}
    }
    const rect=player.getBoundingClientRect(), unit=rect.height/153
    const clip={x:Math.round(rect.x+64*unit),y:Math.round(rect.y+4*unit),
      width:Math.round(82*unit),height:Math.round(131*unit)}
    return {renderer:player.dataset.cloth,colors,clip}
  })
}

async function replay(browser,outDir,tag,renderer){
  const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0}})
  const states={}, samples={}, crops=[], errors=[]
  try{
    for(const name of ['depart','milieu','hard','duel','pierre','duel-pierre','duel-neutre-pierre']){
      const page=await browser.newPage({viewport})
      page.on('pageerror',error=>errors.push(error.message))
      await page.addInitScript(instrument,renderer==='canvas')
      // Mesurer aussi la couleur propre de la pierre, sans la lumière froide du regard.
      if(name==='duel-neutre-pierre')await page.addInitScript(()=>{
        const gl=WebGLRenderingContext.prototype, locate=gl.getUniformLocation, send=gl.uniform1f
        const gaze=new WeakSet()
        gl.getUniformLocation=function(program,key){
          const id=locate.call(this,program,key)
          if(id && key==='gaze' && this.canvas.className==='cloth-surface')gaze.add(id)
          return id
        }
        gl.uniform1f=function(id,v){return send.call(this,id,gaze.has(id)?0:v)}
      })
      await page.goto('http://127.0.0.1:'+server.httpServer.address().port)
      states[name]=await page.evaluate(run,name)
      const players=await page.locator('#field .walker').evaluateAll(sample,patches)
      assert.equal(players.length,name.startsWith('duel')?2:1)
      if(renderer==='webgl' && ['depart','milieu','duel','pierre'].includes(name)){
        await page.screenshot({path:output+'/laine-'+tag+'-'+name+'.jpg',quality:96})
      }
      samples[name]=[]
      for(const player of players){
        assert.equal(player.renderer,renderer)
        samples[name].push(player.colors)
        if(!name.startsWith('duel-')){
          const crop=await page.screenshot({clip:player.clip})
          crops.push(crop.toString('base64'))
        }
      }
      await page.close()
    }
    assert.deepEqual(errors,[])
    return {states,samples,crops}
  }finally{await server.close()}
}

async function sheet(browser,rows){
  const page=await browser.newPage()
  const image=await page.evaluate(async rows=>{
    const headers=['Départ','Mi-parcours','HARD','Duel · P1','Duel · P2','Prise']
    const canvas=document.createElement('canvas'), w=224,h=358,gap=6,side=115
    canvas.width=side+headers.length*(w+gap)
    canvas.height=42+rows.length*(h+gap)
    const g=canvas.getContext('2d')
    g.fillStyle='#11161b';g.fillRect(0,0,canvas.width,canvas.height)
    g.fillStyle='#e3eef0';g.font='600 17px sans-serif';g.textAlign='center'
    headers.forEach((text,i)=>g.fillText(text,side+i*(w+gap)+w/2,27))
    for(const [j,row] of rows.entries()){
      const y=42+j*(h+gap)
      g.fillText(row.version,side/2,y+h/2-5)
      g.fillText(row.renderer,side/2,y+h/2+20)
      for(const [i,png] of row.crops.entries()){
        const im=new Image()
        im.src='data:image/png;base64,'+png
        await im.decode()
        g.drawImage(im,side+i*(w+gap),y,w,h)
      }
    }
    return canvas.toDataURL().split(',')[1]
  },rows)
  await writeFile(output+'/laine.png',Buffer.from(image,'base64'))
  await page.close()
}

let browser
try{
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--force_low_power_gpu']})
  const report={browser:browser.version(),viewport,patches},rows=[]
  for(const [tag,outDir] of [['avant',reference],['apres',current]]){
    report[tag]={}
    for(const renderer of ['webgl','canvas']){
      const {states,samples,crops}=await replay(browser,outDir,tag,renderer)
      report.states ??= states
      assert.deepEqual(states,report.states)
      report[tag][renderer]=samples
      rows.push({version:tag==='avant'?'Avant':'Après',renderer:renderer==='canvas'?'Canvas':'WebGL',crops})
      console.log(tag,renderer,'pan gauche',samples.depart[0].loin.rgb,samples.milieu[0].loin.rgb,
        samples.hard[0].loin.rgb,samples.duel[1].loin.rgb,'pierre',samples['duel-pierre'].map(p=>p.loin.rgb))
    }
  }
  // Aucun pan du vêtement vivant ne doit redevenir gris. Au même instant
  // et dans la même pose, la pierre ne doit plus distinguer les joueurs.
  for(const samples of Object.values(report.apres)){
    for(const scene of ['depart','milieu','hard','duel']){
      for(const [player,cloth] of samples[scene].entries()){
        for(const [part,{rgb:[r,g,b]}] of Object.entries(cloth)){
          assert(player===0 ? b>g && g>r && b-r>18 : r>g && g>b && r-b>18,
            'Teinte absente : '+scene+' P'+(player+1)+' '+part)
        }
      }
    }
    const [p1,p2]=samples['duel-pierre']
    for(const part of Object.keys(p1)){
      assert.deepEqual(p1[part].rgb,p2[part].rgb)
      const [a,b]=samples['duel-neutre-pierre']
      assert.deepEqual(a[part].rgb,b[part].rgb)
      assert(a[part].chroma<18)
      if(samples===report.apres.webgl){
        const boost=p1[part].rgb.map((v,i)=>v-a[part].rgb[i])
        assert(boost[2]>=boost[0] && boost[0]>=0)
      }
    }
  }
  await sheet(browser,rows)
  await writeFile(output+'/laine.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser?.close()}
