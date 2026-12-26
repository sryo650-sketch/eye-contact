// Vue de dos. Les deux pieds restent dans l’axe de la marche. Le repère
// local est celui du contact au sol, même quand le talon se soulève.
export function bootPainter(g:CanvasRenderingContext2D) {
  const toe=new Path2D('M -2.85 -1.65 Q -3.2 -3.1 -2.75 -3.8 H 2.75 Q 3.2 -3.1 2.85 -1.65 Q 0 -.48 -2.85 -1.65 Z')
  const vamp=new Path2D('M -2.8 -2 Q -3.23 -3.8 -2.25 -5.35 H 2.25 Q 3.23 -3.8 2.8 -2 Q 0 -1.24 -2.8 -2 Z')
  const heel=new Path2D('M -2.16 -1.7 Q 0 -.95 2.16 -1.7 L 2.1 -.32 Q 0 .32 -2.1 -.32 Z')
  const upper=new Path2D('M -2.14 -1.38 Q -2.55 -3.3 -1.91 -5.12 Q -1.66 -6.4 -2.04 -7.7 L -3 -14 H 3 L 2.04 -7.7 Q 1.66 -6.4 1.91 -5.12 Q 2.55 -3.3 2.14 -1.38 Q 0 -.64 -2.14 -1.38 Z')
  const counter=new Path2D('M -2.14 -1.38 Q -2.42 -3.95 0 -4.25 Q 2.42 -3.95 2.14 -1.38 Q 0 -.64 -2.14 -1.38 Z')
  const seam=new Path2D('M 0 -13.6 Q .18 -8 0 -4.25 M -1.9 -3 Q 0 -5.5 1.9 -3')
  const folds=new Path2D('M -1.64 -6.4 Q -.5 -5.78 .8 -6.24 M -.14 -7.52 Q .9 -7 1.83 -7.42')
  // Dessous vu pendant la poussée. La voûte est plus étroite que le
  // coussinet avant. La pointe (0,0) ne bouge pas lors du déroulé.
  const welt=new Path2D('M 0 0 Q -3.28 0 -2.84 -3 Q -1.91 -5.55 -2.64 -8.62 Q -2.88 -11.12 0 -11.2 Q 2.88 -11.12 2.64 -8.62 Q 1.91 -5.55 2.84 -3 Q 3.28 0 0 0 Z')
  const sole=new Path2D('M 0 -.54 Q -2.6 -.6 -2.14 -2.9 Q -1.25 -5.4 -2.02 -8.32 Q -2.31 -10.16 0 -10.24 Q 2.31 -10.16 2.02 -8.32 Q 1.25 -5.4 2.14 -2.9 Q 2.6 -.6 0 -.54 Z')
  const pad=new Path2D('M -1.57 -6.7 Q 0 -6.24 1.57 -6.7 L 1.87 -8.55 Q 2.04 -9.93 0 -10 Q -2.04 -9.93 -1.87 -8.55 Z')
  const tread=new Path2D('M -1.7 -3.55 Q 0 -3 1.7 -3.55 M -1.8 -2.25 Q 0 -1.7 1.8 -2.25')

  function fill(shape:Path2D,paint:string|CanvasGradient) {
    g.fillStyle=paint
    g.fill(shape)
  }
  function stroke(shape:Path2D,paint:string) {
    g.strokeStyle=paint
    g.lineWidth=.39
    g.lineCap='round'
    g.stroke(shape)
  }
  return (stone:boolean,roll:number,light:string)=>{
    const dark=stone?'#484848':'#291d18'
    // L’avant-pied, en retrait, disparaît derrière la semelle à la poussée.
    g.save()
    g.scale(1-.32*roll,1)
    fill(toe,stone?'#363636':'#101920')
    fill(vamp,stone?'#606060':'#2c201b')
    g.restore()

    g.save()
    // À pleine poussée, le contrefort passe derrière le talon de la semelle.
    g.translate(0,-6.75*roll)
    const leather=g.createLinearGradient(-2.45,0,2.4,0)
    leather.addColorStop(0,stone?'#a6a6a6':'#785b4b')
    leather.addColorStop(.4,stone?'#888':'#594135')
    leather.addColorStop(1,stone?'#515151':'#2c201a')
    fill(heel,stone?'#3c3c3c':'#211916')
    fill(upper,leather)
    const reinforcement=g.createLinearGradient(-2.2,-4,1.9,-1.7)
    reinforcement.addColorStop(0,stone?'#bcbcbc':'#896959')
    reinforcement.addColorStop(.45,stone?'#929292':'#674938')
    reinforcement.addColorStop(1,stone?'#606060':'#3f2c23')
    fill(counter,reinforcement)
    stroke(seam,dark)
    stroke(folds,dark)
    if(!stone){
      const rim=g.createLinearGradient(1.48,0,2.55,0)
      rim.addColorStop(0,'rgba(0,0,0,0)')
      rim.addColorStop(1,light)
      g.globalAlpha=.48
      fill(upper,rim)
    }
    g.restore()

    if(roll>0){
      g.save()
      g.scale(1,roll)
      const rubber=g.createLinearGradient(0,-10,0,0)
      rubber.addColorStop(0,stone?'#6c6c6c':'#3a322e')
      rubber.addColorStop(1,stone?'#424242':'#1b1918')
      fill(welt,stone?'#898989':'#5a4233')
      fill(sole,rubber)
      fill(pad,stone?'#565656':'#332b26')
      stroke(tread,stone?'#838383':'#524740')
      g.restore()
    }
  }
}
