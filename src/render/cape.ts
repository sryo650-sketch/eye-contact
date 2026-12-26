import { SPEED, TRACK } from '../engine/settings'
import { drape, hem, restElbow, shoulder } from './drape'
import { footfall } from './gait'

// Réglage unique de repli sur la cape d’E9.1.
export const simulateCape = true
export const columns=11, rows=10, stepMs=1000/120
const stride=columns*3, size=stride*rows, dt2=(stepMs/1000)**2
const floor=-1.05 // réserve pour les pointes effilochées
type Stance='walking'|'still'|'stone'

// Le pan droit s’élargit de l’épaule au coude et revient sur l’avant-bras.
// Les coordonnées des fibres reprennent la même coupe entre deux rangées.
const panel=[3.9,6.45,7.8,1.8,0]
export function patternX(u:number,row:number) {
  const width=12+13*(Math.max(0,row)/(rows-1))**1.45
  const i=Math.max(0,Math.floor(row))
  if(u<=0 || i>=panel.length-1)return u*width
  const extra=panel[i]+Math.max(0,row-i)*(panel[i+1]-panel[i])
  return u*width+u*u*extra
}

// Le drap quitte le bras sur la face intérieure de la manche.
export function sleeveExit(pose:ReturnType<typeof drape>) {
  return {x:(pose.elbow.x+pose.wrist.x)*.5-4.75,y:(pose.elbow.y+pose.wrist.y)*.5}
}

// Capsule de l’épaule au coude et saillie arrondie du coude lui-même.
// L’axe suit les deux articulations dans le repère du buste.
function armSurface(x:number,y:number,elbow:typeof restElbow) {
  if(x<7 || y>elbow.y+5)return -12
  const dx=elbow.x-shoulder.x, dy=elbow.y-shoulder.y
  const u=x-shoulder.x, v=y-shoulder.y
  const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy)))
  const arm=4.5**2-(u-t*dx)**2-(v-t*dy)**2
  const joint=5**2-(x-elbow.x)**2-(y-elbow.y)**2
  return Math.max(arm>0 ? .8+Math.sqrt(arm) : -12,
    joint>0 ? 1.3+Math.sqrt(joint) : -12)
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
      const fold=8.6*Math.sqrt(1-.91*u*u)+(.65+1.25*t)*Math.cos(12*u)
      rest[i+2]=Math.max(fold,armSurface(rest[i],rest[i+1]-3.1,restElbow)+.15)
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

// Enveloppe arrière du buste, du bras et des jambes. Deux tronçons relient
// hanche, genou et cheville. La profondeur suit les appuis réels du marcheur.
class Body {
  x=0
  y=3.1
  c=1
  s=0
  elbow=restElbow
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
    let z=torso>0 ? 6.6*Math.sqrt(torso) : -12
    if(v < -50)return Math.max(z,armSurface(u,v,this.elbow))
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
    const damping=moving ? .952 : .925-.38*Math.min(age/490,1)**4
    for(let i=stride;i<size;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2]
      // Verlet amorti. La traînée, plus forte au bas du manteau, est
      // dirigée vers la caméra et cesse dès le relâchement.
      const exposure=.28+.72*Math.floor(i/stride)/(rows-1)
      p[i]+=damping*(x-old[i])+dt2*drift*exposure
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
