import { SPEED, TRACK } from '../engine/settings'
import { drape, hem, restElbow, shoulder } from './drape'
import { footfall } from './gait'

// Réglage unique de repli sur la cape d’E9.1.
export const simulateCape = true
export const columns=11, rows=10, stepMs=1000/120
const stride=columns*3, size=stride*rows, dt2=(stepMs/1000)**2
const floor=-1.05 // réserve pour les pointes effilochées
type Stance='walking'|'still'|'stone'

// Même carrure aux attaches. À gauche, le tissu enveloppe aussi l’avant-bras
// au lieu de s’ouvrir vers la lanterne. Les fibres suivent la même coupe.
const leftPanel=[3.9,5.9,4.9,2.9,.7,0]
const rightPanel=[3.9,6.45,7.8,1.8,0]
export function patternX(u:number,row:number) {
  const width=12+13*(Math.max(0,row)/(rows-1))**1.45
  const panel=u<0 ? leftPanel : rightPanel
  const i=Math.max(0,Math.floor(row))
  if(i>=panel.length-1)return u*width
  const extra=panel[i]+Math.max(0,row-i)*(panel[i+1]-panel[i])
  return u*width+u*Math.abs(u)*extra
}

// Le drap quitte le bras sur la face intérieure de la manche.
export function sleeveExit(pose:ReturnType<typeof drape>) {
  return {x:(pose.elbow.x+pose.wrist.x)*.5-4.75,y:(pose.elbow.y+pose.wrist.y)*.5}
}

type Point={x:number,y:number}
const leftShoulder={x:-12.5,y:shoulder.y,z:1.5}

// Repères de collision uniquement. Le bras libre oscille en sens inverse
// du bras droit et se replie légèrement vers la hanche.
export function leftArm(step:number) {
  const angle=.12+.024*step, swing=.105*step
  const c=Math.cos(swing), s=Math.sin(swing)
  const elbow={x:leftShoulder.x-17*c*Math.sin(angle),y:leftShoulder.y+17*c*Math.cos(angle),z:leftShoulder.z+17*s}
  const wrist={x:elbow.x+16.8*c*Math.sin(.19-angle),y:elbow.y+16.8*c*Math.cos(.19-angle),z:elbow.z+16.8*s}
  return {shoulder:leftShoulder,elbow,wrist}
}
const relaxed=leftArm(0)

// Enveloppe arrière d’une capsule, dans le repère du buste.
function capsule(x:number,y:number,a:Point,b:Point,r:number,z:number,endZ=z) {
  const dx=b.x-a.x, dy=b.y-a.y
  const u=x-a.x, v=y-a.y
  const span=dx*dx+dy*dy, dz=endZ-z
  const t=(u*dx+v*dy)/span
  const d=r*r-(u-t*dx)**2-(v-t*dy)**2
  if(d<=0)return -12
  // La section à X,Y fixes s’allonge quand l’axe s’incline vers la caméra.
  // Au-delà du tronçon, la demi-sphère de l’articulation prend le relais.
  const rise=Math.sqrt(d*(1+dz*dz/span))
  const along=t+dz*rise/(span+dz*dz)
  if(along<0)return sphere(x,y,a,r,z)
  if(along>1)return sphere(x,y,b,r,endZ)
  return z+dz*t+rise
}

function sphere(x:number,y:number,center:Point,r:number,z:number) {
  const d=r*r-(x-center.x)**2-(y-center.y)**2
  return d>0 ? z+Math.sqrt(d) : -12
}

function armSurface(x:number,y:number,elbow:Point,left:ReturnType<typeof leftArm>) {
  if(x>=7 && y<=elbow.y+5){
    return Math.max(capsule(x,y,shoulder,elbow,4.5,.8),sphere(x,y,elbow,5,1.3))
  }
  if(x>-7 || y>left.wrist.y+4)return -12
  return Math.max(sphere(x,y,leftShoulder,5.2,leftShoulder.z),
    capsule(x,y,leftShoulder,left.elbow,4.4,leftShoulder.z,left.elbow.z),
    sphere(x,y,left.elbow,4.7,left.elbow.z),
    capsule(x,y,left.elbow,left.wrist,3.8,left.elbow.z,left.wrist.z))
}

// X latéral, Y vers le sol, Z vers la caméra. Le patron inclut le volume
// du bras au repos, sans tendre les fils dès la première image.
function pattern() {
  const rest=new Float64Array(size)
  for(let row=0;row<rows;row++){
    const t=row/(rows-1)
    for(let col=0;col<columns;col++){
      const u=2*col/(columns-1)-1, i=row*stride+3*col
      rest[i]=patternX(u,row)
      rest[i+1]=3.1+shoulder.y+(hem-shoulder.y)*t
      // Le pli rentre entre l’omoplate et le bras puis s’efface à la taille.
      const crease=col===2 ? 2.45*Math.max(0,1-(row/5)**2) : 0
      const fold=8.6*Math.sqrt(1-.91*u*u)+(.65+1.25*t)*Math.cos(12*u)-crease
      // Aux attaches de gauche, seule une marge d’arrondi sépare
      // le tissu de l’épaule lors du changement de repère.
      const padding=u>=0 ? .15 : row===0 ? 1e-9 : .02
      rest[i+2]=Math.max(fold,armSurface(rest[i],rest[i+1]-3.1,restElbow,relaxed)+padding)
    }
  }
  return rest
}
const cut=pattern()

// Chaîne et trame, diagonales souples et liens de flexion sur deux mailles.
function weave(structuralOnly:boolean) {
  const links:number[]=[]
  function join(a:number,b:number,k:number) {
    if(structuralOnly && k!==1)return
    const length=Math.hypot(cut[a]-cut[b],cut[a+1]-cut[b+1],cut[a+2]-cut[b+2])
    links.push(a,b,length,a<stride?0:k/2,a<stride?k:k/2)
  }
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const i=row*stride+col*3
    if(col+1<columns && row>0)join(i,i+3,1)
    if(col+2<columns && row>0)join(i,i+6,.17)
    if(row+1<rows){
      if(col+1<columns)join(i,i+stride+3,.16)
      if(col>0)join(i,i+stride-3,.16)
      join(i,i+stride,1)
    }
    if(row+2<rows)join(i,i+2*stride,.23)
  }
  return Float64Array.from(links)
}
const weaveLinks=weave(false), threadLinks=weave(true)

function constrain(p:Float64Array,links:Float64Array) {
  for(let i=0;i<links.length;i+=5){
    const a=links[i], b=links[i+1]
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
    const strain=1-links[i+2]/Math.sqrt(x*x+y*y+z*z)
    const da=strain*links[i+3], db=strain*links[i+4]
    p[a]+=da*x; p[a+1]+=da*y; p[a+2]+=da*z
    p[b]-=db*x; p[b+1]-=db*y; p[b+2]-=db*z
  }
}

// Enveloppe arrière du buste, des bras et des jambes. Deux tronçons relient
// hanche, genou et cheville. La profondeur suit les appuis réels du marcheur.
class Body {
  x=0
  y=3.1
  c=1
  s=0
  elbow=restElbow
  left=relaxed
  exitX=0
  knees=[0,0]
  ankles=[0,0]
  lift=[0,0]

  set(pose:ReturnType<typeof drape>,distance:number) {
    this.x=pose.shift
    this.y=pose.bodyY
    this.c=Math.cos(pose.lean)
    this.s=Math.sin(pose.lean)
    this.elbow=pose.elbow
    this.left=leftArm(pose.step)
    this.exitX=sleeveExit(pose).x
    for(let leg=0;leg<2;leg++){
      const foot=footfall(distance,leg)
      this.ankles[leg]=(distance-foot.depth*TRACK)*1.3*pose.weight
      this.lift[leg]=foot.lift*pose.weight
      this.knees[leg]=.68*this.ankles[leg]+4.9*this.lift[leg]+1.6*foot.heel*pose.weight
    }
  }

  // Le bord glisse sur le coude et s’appuie à mi-avant-bras. Il suit
  // le balancement latéral avec du jeu, sans épingler le pan en Y ou Z.
  wrap(p:Float64Array) {
    for(let row=2;row<=3;row++){
      const i=(row+1)*stride-3
      const x=(p[i]-this.x)*this.c+(p[i+1]-this.y+33)*this.s
      const dx=.18*((row===2 ? this.elbow.x+3.7 : this.exitX)-x)
      p[i]+=this.c*dx
      p[i+1]+=this.s*dx
    }
  }

  surface(x:number,y:number) {
    const u=(x-this.x)*this.c+(y-this.y+33)*this.s
    const v=(y-this.y+33)*this.c-(x-this.x)*this.s-33
    const torso=1-(u/13)**2-((v+61)/26)**2
    let z=Math.max(torso>0 ? 6.6*Math.sqrt(torso) : -12,armSurface(u,v,this.elbow,this.left))
    if(v < -50)return z
    const leg=u<0?0:1, knee=-27-3*this.lift[leg]
    const upper=v<knee
    const t=Math.max(0,Math.min(1,upper ? (v+46)/(knee+46) : (v-knee)/(-5-knee)))
    const axis=upper ? 5.4+t : 6.4-1.3*t
    const radius=upper ? 5.7-.5*t : 5.2-1.45*t
    const depth=upper ? (1-t)+this.knees[leg]*t : this.knees[leg]*(1-t)+this.ankles[leg]*t
    const d=radius*radius-(Math.abs(u)-axis)**2-Math.max(0,-46-v)**2
    if(d>0)z=Math.max(z,depth+Math.sqrt(d))
    return z
  }
}

export class Cape {
  readonly rest=cut
  readonly points=cut.slice()
  private readonly previous=cut.slice()
  private readonly body=new Body()
  private lastTime=NaN
  private distance=0
  private level=0
  private clock=0
  private tick=0
  private stopTick=0
  private walked=0
  private frozen=false
  pose=drape(0,false,0,0,0)
  settled=true

  private reset(time:number,distance:number,level:number) {
    this.lastTime=time
    this.distance=distance
    this.level=level
    this.tick=this.clock=this.walked=0
    this.stopTick=0
    this.frozen=false
    this.settled=true
    this.points.set(cut)
    this.previous.set(cut)
    this.pose=drape(0,false,0,0,0)
    this.body.set(this.pose,0)
  }

  clearance(index:number) {
    const i=3*index,p=this.points
    return p[i+2]-this.body.surface(p[i],p[i+1])
  }

  private step(moving:boolean, distance:number, age:number) {
    const p=this.points, old=this.previous, body=this.body
    if(moving){
      this.walked+=stepMs
      this.pose=drape(distance,true,this.walked,0,0)
      body.set(this.pose,distance)
    }
    // Seule la première rangée est solidaire du buste. Les autres points
    // conservent leur inertie dans le repère du sol.
    for(let i=0;i<stride;i+=3){
      p[i]=body.x+body.c*cut[i]-body.s*(shoulder.y+33)
      p[i+1]=body.y-33+body.s*cut[i]+body.c*(shoulder.y+33)
      p[i+2]=cut[i+2]
    }
    const seconds=this.tick*stepMs/1000
    const air=moving ? 87+14*Math.sin(seconds*4.3) : 0
    const drift=moving ? 17*Math.sin(seconds*3.1)+8*Math.sin(seconds*5.7) : 0
    // L’air déplacé par les jambes pousse alternativement le pan libre.
    const wake=moving ? -135*this.pose.step : 0
    const damping=moving ? .952 : .925-.38*Math.min(age/490,1)**4
    for(let i=stride;i<size;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2]
      // Verlet amorti. La traînée, plus forte au bas du manteau, est
      // dirigée vers la caméra et cesse dès le relâchement.
      const exposure=.28+.72*Math.floor(i/stride)/(rows-1)
      p[i]+=damping*(x-old[i])+dt2*exposure*(drift+wake*exposure)
      p[i+1]+=damping*(y-old[i+1])+dt2*720
      p[i+2]+=damping*(z-old[i+2])+dt2*air*exposure
      old[i]=x;old[i+1]=y;old[i+2]=z
    }
    // Terminer sur la chaîne et la trame, pour que la flexion souple ne
    // raccourcisse pas les fils au contact des genoux.
    for(let pass=0;pass<8;pass++){
      constrain(p,pass<6 ? weaveLinks : threadLinks)
      if(pass%2===0)continue
      body.wrap(p)
      for(let i=stride;i<size;i+=3){
        p[i+1]=Math.min(floor,p[i+1])
        p[i+2]=Math.max(p[i+2],body.surface(p[i],p[i+1]))
      }
    }
  }

  // Deux instants de clavier peuvent tomber entre deux images. Séparer le
  // temps de marche du temps immobile avant de passer à la commande suivante.
  private advanceTo(end:number, moving:boolean, distance:number) {
    const ticks=Math.floor(end/stepMs+1e-8)
    if(moving){
      this.settled=false
      this.stopTick=ticks
    }
    while(this.tick<ticks){
      const t=++this.tick*stepMs
      const age=moving ? 0 : (this.tick-this.stopTick)*stepMs
      if(age>=550 && !this.settled){
        this.settled=true
        this.previous.set(this.points)
      }
      if(!this.settled){
        // Éliminer le bruit d’arrondi de l’intégration des mètres par image.
        const at=Math.round((distance-(end-t)*SPEED)*1e9)/1e9
        this.step(moving,at,age)
      }
    }
  }

  update(time:number,distance:number,stance:Stance,level=1) {
    if(!Number.isFinite(this.lastTime) || level!==this.level || time<this.lastTime-1e-7 ||
        (stance!=='stone' && (distance<this.distance-1e-9 || this.frozen)))this.reset(time,distance,level)
    if(stance==='stone'){
      this.frozen=true
      return
    }
    const elapsed=Math.max(0,Math.min(50,time-this.lastTime))
    const travel=Math.min(elapsed,Math.max(0,(distance-this.distance)/SPEED))
    const end=this.clock+elapsed
    const walking=stance==='walking'
    if(walking)this.advanceTo(end-travel,false,this.distance)
    if(travel>0)this.advanceTo(walking ? end : this.clock+travel,true,distance)
    if(!walking)this.advanceTo(end,false,distance)
    this.clock=end
    this.lastTime=time
    this.distance=distance
  }
}
