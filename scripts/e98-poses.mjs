import { readdir, writeFile } from 'node:fs/promises'
import { chromium, chrome, serve, out } from './e98-run.mjs'
const {url,stop}=await serve()
let browser
try {
  const script=(await readdir('dist/assets')).find(f=>f.startsWith('statue-worker-'))
  browser=await chromium.launch(chrome)
  const page=await browser.newPage()
  await page.goto(url+'/board.html')
  const png=await page.evaluate(async script=>{
    const worker=new Worker('/assets/'+script,{type:'module'})
    const canvas=document.createElement('canvas')
    canvas.width=1200;canvas.height=1200
    const g=canvas.getContext('2d')
    g.fillStyle='#192025';g.fillRect(0,0,1200,1200)
    g.font='18px system-ui';g.textAlign='center'
    for(let i=0;i<12;i++){
      const pose=i%8,outfit=i<8?[3,1,2,0,4,5,6,7][i]:[8,3,3,3][i-8],turn=i<8?0:i%3
      const {images}=await new Promise((resolve,reject)=>{
        worker.onmessage=e=>resolve(e.data); worker.onerror=reject
        worker.postMessage({statue:{id:String(i),pose,outfit,turn,side:1,seed:Math.PI},detail:512})
      })
      const x=300*(i%4),y=400*Math.floor(i/4)
      g.drawImage(images[0],x-40,y,380,380)
      g.globalCompositeOperation='lighter'
      g.globalAlpha=.7;g.drawImage(images[1],x-40,y,380,380)
      g.globalAlpha=1;g.globalCompositeOperation='source-over'
      images.forEach(img=>img.close())
      g.fillStyle='#e3eef1'
      g.fillText('Pose '+pose+'   /   Tenue '+outfit,x+150,y+375)
    }
    worker.terminate()
    return canvas.toDataURL().split(',')[1]
  },script)
  await writeFile(out+'poses.png',Buffer.from(png,'base64'))
} finally {await browser?.close();await stop()}
