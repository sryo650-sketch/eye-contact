export const hardLight:[number,number,number]=[.30,.88,.42]

// Bruit continu propre à la lampe. Aucune consommation du hasard du jeu.
function noise(t:number) {
  const sample=(i:number)=>{
    const x=Math.sin(127.1*i+311.7)*43758.5453
    return 2*(x-Math.floor(x))-1
  }
  const i=Math.floor(t), f=t-i, k=f*f*(3-2*f)
  return (1-k)*sample(i)+k*sample(i+1)
}

// Force de la lanterne du joueur solo : 1 en temps normal, 0 une fois éteinte.
export function lanternForce(light:number,out:boolean,fading:number,time:number) {
  if(out)return 0
  if(light>=fading)return 1
  const f=.10+.90*(light/fading)**.85
  // Vacillement irrégulier et doux dans les quatre dernières secondes.
  const weak=Math.max(0,1-light/4000)
  return f*(1-weak*(.20+.20*noise(time*.0042)+.10*noise(time*.0105+60)))
}

export class Flame {
  private lastTime=NaN
  private lastX=0
  private speed=0
  private tilt=0
  private rate=0
  private motion=0

  constructor(private readonly player:number) {}

  update(time:number,x:number,moving:boolean,stone:boolean,fuel=1,burnTime=time) {
    const ms=time-this.lastTime
    if(stone || !(ms>=0) || ms>200){
      this.speed=this.tilt=this.rate=this.motion=0
    }else if(ms>0){
      // La cage vitrée entraîne l’air dans le virage. Filtrer la vitesse
      // pour ne pas amplifier les pas de simulation de la cape à 120 Hz.
      const speed=moving ? 1000*(x-this.lastX)/ms : 0
      const dv=(speed-this.speed)*(1-Math.exp(-ms/28))
      this.speed+=dv
      const target=Math.max(-1.3,Math.min(1.3,3.4*dv/ms))
      const steps=Math.ceil(ms/4), dt=.001*ms/steps
      for(let i=0;i<steps;i++){
        this.rate+=dt*(150*(target-this.tilt)-17*this.rate)
        this.tilt+=dt*this.rate
      }
      // Au relâchement, 95 % du surcroît d’agitation se dissipe en 600 ms.
      this.motion+=(Number(moving)-this.motion)*(1-Math.exp(-ms/(moving ? 170 : 200)))
    }
    this.lastX=x
    this.lastTime=time
    if(stone)return {tip:0,height:0,seconds:0,agitation:0,intensity:0}

    const seconds=time*.001+37.39*this.player
    const lit=burnTime*.001+37.39*this.player
    const slow=noise(1.7*lit), quick=noise(4.3*lit+9)
    const gust=.9*Math.max(0,noise(.55*seconds+40)-.25)
    return {
      tip:this.tilt, seconds,
      agitation:.60+.42*this.motion+.55*gust,
      height:9.5*(.42+.58*fuel)*(1+.055*slow+.035*quick-.07*this.motion-.10*gust),
      intensity:fuel*(.905+.035*slow+.018*quick),
    }
  }
}

// Repli 2D : dessiner du bas vers le haut, avec un retard croissant sur
// chaque tranche. Le repère est vertical et son origine est la mèche.
export function paintFlame(g:CanvasRenderingContext2D,fire:ReturnType<Flame['update']>,tint:string) {
  if (!fire.intensity) return
  g.globalAlpha *= Math.min(1,fire.intensity/.13)
  const {height,tip,seconds,agitation}=fire
  g.beginPath()
  g.moveTo(0,0)
  for(const side of [-1,1])for(let i=0;i<=16;i++){
    const u=side<0 ? i/16 : 1-i/16
    const wave=noise(1.55*seconds-1.25*u)+.38*noise(3.4*seconds-2.3*u+11)
    const axis=tip*u*u+agitation*1.18*u**1.7*wave
    const radius=3.18*Math.min(1,height/7.6)*(u+.05)**.52*(1-u)**.8
    g.lineTo(axis+side*radius,-height*u)
  }
  g.closePath()
  const light=g.createLinearGradient(0,0,0,-height)
  light.addColorStop(0,tint)
  light.addColorStop(.3,'#fff9de')
  light.addColorStop(.54,'#fff9de')
  light.addColorStop(1,'rgba(255,255,255,0)')
  g.fillStyle=light
  g.fill()
}
