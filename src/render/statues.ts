import type { Solo } from '../booth/leaderboard'
import { projectWorld, type ChaseCamera } from './chase'
import type { Floor } from './corridor'
import { garden, view, type Statue } from './statue-model'

type Sculpture = { images:ImageBitmap[]; detail:number; start?:number }
const rough = 320, fine = 512
type Label = { s:Statue; x:number; at:number; px:number; fade:number }
type Box = { x:number; y:number; w:number; h:number }

// Préparer les deux lignes à taille fixe. Refaire le flou des lettres et charger
// une nouvelle taille de police à chaque pas ralentissait les groupes serrés.
function caption(s:Statue, width:number) {
  const tile = document.createElement('canvas'), em=48
  tile.width=Math.ceil(width*em)
  tile.height=2.5*em
  const pen=tile.getContext('2d')!
  pen.textAlign='center'; pen.shadowColor='#04070a'; pen.shadowBlur=15
  pen.font='400 60px "Archivo Black",sans-serif'
  pen.fillStyle=s.rank===1?'#ffce5c':'#f1eee6'
  pen.fillText(s.tag!,tile.width/2,1.13*em,tile.width)
  pen.font='700 44px Consolas,monospace'
  pen.fillStyle=s.rank===1?'#ffce5c':'#b7cbd1'
  pen.fillText(s.meters+' m',tile.width/2,2.15*em,tile.width)
  return tile
}

export class Statues {
  private captions = new Map<string,HTMLCanvasElement>()
  private worker?:Worker
  private pending = false
  private level = 0
  private podium:readonly Solo[] = []
  private list:Statue[] = []
  private wanted = new Map<string,Statue>()
  private cache = new Map<string,Sculpture>()
  private last = ''
  private follow = 0
  private labelOpacity = new Map<string,number>()
  private firstFrame = true
  private lastTime = 0
  failed = false

  enter() {
    this.firstFrame = true
    this.lastTime = 0
    this.last = ''
  }

  clear() {
    this.level = 0
    this.list = []
    this.wanted.clear()
    this.release()
  }

  private release() {
    for (const [id, sculpture] of this.cache) if (!this.wanted.has(id)) {
      for (const image of sculpture.images) image.close()
      this.cache.delete(id)
    }
    this.captions.clear()
    this.labelOpacity.clear()
    this.last = ''
  }

  private disable() {
    this.failed = true
    this.worker?.terminate()
    this.clear()
  }

  private next() {
    if (this.failed || this.pending) return
    // Une ébauche pour tous d'abord. Puis affiner le niveau en cours, du plus proche au plus lointain.
    const draft = [...this.wanted.values()].find(s => !this.cache.has(s.id))
    const statue = draft ?? this.list.filter(s => s.z > this.follow-.12 && this.cache.get(s.id)!.detail < fine)
      .sort((a,b) => a.z-b.z)[0]
    if (!statue) return
    try {
      if (!this.worker) {
        this.worker = new Worker(new URL('./statue-worker.ts', import.meta.url), {type:'module'})
        this.worker.onerror = e => { e.preventDefault(); this.disable() }
        this.worker.onmessage = ({data}) => {
          if (!data) { this.disable(); return }
          const { id, images, detail }:Sculpture & {id:string} = data
          const previous = this.cache.get(id)
          if (this.wanted.has(id)) {
            this.cache.set(id,{images,detail,start:previous?.start})
            for (const image of previous?.images ?? []) image.close()
          }
          else for (const image of images) image.close()
          this.pending = false
          this.last = ''
          this.next()
        }
      }
      this.pending = true
      this.worker.postMessage({statue, detail:draft ? rough : fine})
    } catch { this.disable() }
  }

  refresh(top:readonly Solo[], level:number) {
    if (this.failed) return
    this.podium = top
    this.firstFrame = this.level !== level || this.lastTime === 0
    if (this.level !== level) this.follow = 0
    this.level = level
    this.list = garden(level,top)
    const jobs = [...this.list].reverse().concat(garden(level+1,top).reverse())
    this.wanted = new Map(jobs.map(s => [s.id,s]))
    this.release()
    this.next()
  }

  draw(canvas:HTMLCanvasElement, floor:Floor, cam:ChaseCamera, level:number, gaze:number, time:number, radius:number, eyeY:number) {
    if (level !== this.level) this.refresh(this.podium,level)
    this.follow = cam.follow
    const {w,h} = floor
    const dpr = Math.min(1.5,devicePixelRatio,1280/w)
    const key = [w,h,dpr,cam.follow,gaze,radius,eyeY].join()
    if (key===this.last) return
    const dt = Math.max(0,Math.min(50,time-this.lastTime))
    this.lastTime = time
    const W = Math.round(w*dpr), H = Math.round(.68*h*dpr)
    if (canvas.width!==W || canvas.height!==H) { canvas.width=W; canvas.height=H }
    const g = canvas.getContext('2d')
    if (!g) { this.disable(); return }
    g.setTransform(dpr,0,0,dpr,0,-.32*h*dpr)
    g.clearRect(0,0,w+2,h+2)
    let changing = false
    const labels:Label[] = []
    for (const s of this.list) {
      const ahead = s.z-cam.follow
      const sculpture = this.cache.get(s.id)
      if (!sculpture || ahead < -.16) continue
      const {images} = sculpture
      // Les images préparées avant l’entrée sont déjà là. Fondre celles qui arrivent en jeu.
      if (this.firstFrame) sculpture.start = time-500
      sculpture.start ??= time
      const appear = Math.min(1,Math.max(0,(time-sculpture.start)/500))
      if (appear<1) changing = true
      const fade = appear*appear*(3-2*appear)*Math.min(1,(ahead+.16)/.08)
      const {x,y,scale} = projectWorld(w,h,s.lane,0,s.z,cam)
      const unit = h*.277*scale*s.size/108
      const size = view.w*108*unit, left=x-size/2, top=y-size*(1+view.y/view.h)
      if (left>w || left+size<0) continue
      const put = (image:ImageBitmap) => g.drawImage(image,left,top,size,size)
      g.globalAlpha = fade
      g.fillStyle='rgba(4,7,10,.55)'
      g.beginPath(); g.ellipse(x,y,27*unit,5.5*unit,0,0,Math.PI*2); g.fill()
      put(images[0])
      g.globalAlpha = fade*Math.min(.80,Math.max(0,ahead)*.72)
      if (g.globalAlpha>0) put(images[2])
      if (gaze>.02) {
        g.globalAlpha = fade*gaze*.85
        g.globalCompositeOperation='lighter'
        put(images[1])
        g.globalCompositeOperation='source-over'
      }
      if (s.tag && scale>.30) labels.push({s,x,at:y-108*s.top*unit,px:Math.max(12,13.5*unit),
        fade:fade*Math.min(1,(scale-.30)/.15)})
    }
    this.firstFrame = false
    // Les textes proches priment, puis les meilleurs scores. Réserver la place des deux
    // lignes pendant leur disparition pour ne jamais superposer deux noms.
    const occupied:Box[] = []
    const reserve = (x:number,y:number,width:number,height:number) => occupied.push({x,y,w:width,h:height})
    // L’espace sous les côtés du globe reste disponible, surtout en portrait.
    reserve(w/2-.085*h,.61*h,.20*h,.36*h)
    reserve(0,0,w,.32*h)
    if (w>560) reserve(0,.78*h,Math.min(460,w*.44),h*.22)
    reserve(w*.72,.87*h,w*.28,h*.13)
    for (const {s,x:anchor,at,px,fade} of labels.sort((a,b)=>a.s.rank-b.s.rank)) {
      const width = px*Math.max(3.8,(String(s.meters).length+2)*.62)
      // Sur téléphone, décaler les légendes vers les bords, du côté de la statue.
      const offset = w<h ? Math.min(w/2-width/2-5, Math.max(radius+width/2+12, .27*w)) : 0
      const x = w<h ? w/2+s.side*Math.max(offset,Math.abs(anchor-w/2)) : anchor
      const left = x-width/2, top = at-px*2.15, bottom = at+.35*px
      const dx = Math.max(0,Math.abs(x-w/2)-width/2)
      const dy = Math.max(0,top-eyeY,eyeY-bottom)
      const space = Math.min(Math.hypot(dx,dy)-radius-4,left,w-left-width,h-bottom,...occupied.map(b =>
        Math.max(b.x-left-width,left-b.x-b.w,b.y-bottom,top-b.y-b.h)))
      const target = fade*Math.max(0,Math.min(1,space/(w<h?5:10)))
      const previous = this.labelOpacity.get(s.id) ?? target
      const opacity = Math.min(target, previous+dt/160)
      if (opacity<target) changing = true
      this.labelOpacity.set(s.id,opacity)
      if (!opacity) continue
      reserve(left,top,width,bottom-top)
      g.globalAlpha=opacity
      let tile=this.captions.get(s.id)
      if (!tile) {
        tile=caption(s,width/px)
        this.captions.set(s.id,tile)
      }
      g.drawImage(tile,left,top,width,bottom-top)
    }
    g.globalAlpha=1
    this.last = changing ? '' : key
  }
}
