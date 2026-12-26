// Une instance par lanterne. La mèche est fixe dans la vitre, seule la
// partie haute réagit au courant d’air et à la vitesse latérale de la cage.
export class Flame {
  private lastTime=NaN
  private lastX=0
  private lean=0

  constructor(private readonly player:number) {}

  update(time:number,x:number,moving:boolean,stone:boolean) {
    const dt=time-this.lastTime
    if(stone || !(dt>=0) || dt>200)this.lean=0
    else if(dt>0){
      const speed=moving ? 1000*(x-this.lastX)/dt : 0
      const target=-1.42*Math.tanh(speed/27)
      this.lean+=(target-this.lean)*(1-Math.exp(-dt/82))
    }
    this.lastTime=time
    this.lastX=x
    if(stone)return {tip:0,height:0,curl:0,intensity:0}

    // Oscillations déphasées et modulées, sans tirage dans le moteur du jeu.
    // Le même flux éclaire le verre, le personnage et les dalles.
    const t=time*.001*(1+.061*this.player)+2.61*this.player
    const breath=Math.sin(6.71*t+.86*Math.sin(2.07*t))
    const ripple=Math.sin(13.37*t+.72*Math.sin(4.29*t+1.1))
    const rise=.6*breath+.4*ripple
    const drift=1.18*Math.sin(8.43*t+1.14*breath)+.57*Math.sin(17.23*t+.6)
    const tip=2.4*Math.tanh((drift+this.lean)/2.4)
    const curl=.44*Math.sin(11.57*t+.7*ripple)+.23*Math.sin(19.73*t)
    const height=8.68+1.76*rise
    const intensity=.9+.058*rise
    return {tip,height,curl,intensity}
  }
}
