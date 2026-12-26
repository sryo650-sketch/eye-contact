// Vue de dos. Les grandes masses de cuir et la boucle basse restent
// lisibles quand l’ourlet ne découvre que quelques pixels de la chaussure.
export function bootPainter(g:CanvasRenderingContext2D) {
  const boot=new Path2D('M -3.4 -.8 Q -3.6 -3 -2.9 -8 Q 0 -9 2.9 -8 Q 3.6 -3 3.4 -.8 Q 2 .3 0 .2 Q -2 .3 -3.4 -.8 Z')
  const sole=new Path2D('M -3.4 -1.6 Q 0 -.5 3.4 -1.6 L 3.4 -.6 Q 0 .6 -3.4 -.6 Z')
  const heel=new Path2D('M -3.5 -2 Q 0 -1.1 3.5 -2 V 0 H -3.5 Z')
  const foot=new Path2D('M -3.6 -3 Q -.5 -4.5 3.6 -3 V 0 H -3.6 Z')
  const seam=new Path2D('M -.2 -8.6 Q .2 -5 -.1 -3.5 L .1 -1.3')
  const fold=new Path2D('M -3.3 -5.3 Q -1.3 -4 2.6 -4.7 M 1.1 -5.5 Q 2.5 -5.5 3.3 -6.1')
  const strap=new Path2D('M -3.6 -3.6 Q -.3 -2.8 3.6 -3.6 L 3.6 -2.3 Q 0 -1.6 -3.6 -2.3 Z')
  const buckle=new Path2D('M 1.15 -3.32 L 2.85 -3.5 L 2.9 -2.06 L 1.15 -1.86 Z')
  function fill(shape:Path2D,paint:string|CanvasGradient) {
    g.fillStyle=paint
    g.fill(shape)
  }
  function stroke(shape:Path2D,paint:string,width:number) {
    g.strokeStyle=paint
    g.lineWidth=width
    g.stroke(shape)
  }

  return (stone:boolean,left:boolean,light:string)=>{
    g.save()
    g.clip(boot)
    const shaft=g.createLinearGradient(-3.4,0,3.4,0)
    shaft.addColorStop(0,stone?'#bdbdbd':'#96715b')
    shaft.addColorStop(.24,stone?'#989898':'#795039')
    shaft.addColorStop(.7,stone?'#767676':'#513222')
    shaft.addColorStop(1,stone?'#535353':'#301e19')
    g.fillStyle=shaft
    g.fillRect(-4,-9,8,10)
    g.lineJoin='round'
    const shadow=stone?'#545454':'#321d15'
    const worn=stone?'#b9b9b9':'#bb8860'
    stroke(fold,shadow,.7)
    g.save(); g.translate(0,-.45); stroke(fold,worn,.36); g.restore()
    const counter=g.createLinearGradient(-1.7,-3.6,-1.2,-1)
    counter.addColorStop(0,stone?'#aaa':'#a66a43')
    counter.addColorStop(1,stone?'#575757':'#482719')
    fill(foot,counter)
    stroke(seam,shadow,.84)
    g.save(); g.translate(-.38,0); stroke(seam,worn,.35); g.restore()
    fill(heel,stone?'#484848':'#291a16')
    stroke(strap,shadow,.46)
    fill(strap,stone?'#878787':'#794b32')
    // Boucle à l’extérieur du pied. Le contre-jour et la lanterne
    // gardent le même côté sur les deux bottes.
    g.save()
    if(left)g.scale(-1,1)
    stroke(buckle,shadow,.86)
    stroke(buckle,stone?'#c2c2c2':'#c6af8a',.46)
    g.restore()
    if(!stone){
      const rim=g.createLinearGradient(-3.4,0,3.4,0)
      rim.addColorStop(0,'rgba(200,218,227,.52)')
      rim.addColorStop(.21,'rgba(200,218,227,0)')
      rim.addColorStop(.68,'rgba(255,255,255,0)')
      rim.addColorStop(1,light)
      g.fillStyle=rim
      g.fillRect(-4,-9,8,10)
    }
    g.restore()
    fill(sole,stone?'#363636':'#101920')
  }
}
