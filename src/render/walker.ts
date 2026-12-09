import type { Floor } from './corridor'
import { projectWorld, type ChaseCamera } from './chase'
import { bootPlacement, clothAfterStop, phaseAt } from './gait'

export type Stance = 'walking' | 'still' | 'stone'
export function createWalker(index: number, onContact: () => void) {
  const canvas=document.createElement('canvas')
  canvas.className='walker'
  canvas.width=480
  canvas.height=360
  const g=canvas.getContext('2d')!
  const tint=index===0 ? '68,213,242' : '255,160,79'
  const color=(alpha: number) => 'rgba('+tint+','+alpha+')'
  const base=(path: string) => new Path2D(path)
  const hood=base('M -15 -74 Q -21 -86 -13 -99 Q -10 -105 -3 -108 Q 12 -103 15 -93 Q 22 -75 12 -70 Q 7 -68 1 -70 Q -11 -71 -15 -74 Z')
  const glove=base('M -5 -4 Q -2 -5 0 -3 L 2 -3 Q 4 -2 3.6 0 L 3 2 Q 2 4 0 3 Q -2 4 -3 2 L -5 0 Q -6 -2 -5 -4 Z')
  const fissures=base('M -10 -98 l 7 11 -4 5 9 10 M -3 -87 l 8 -4 M -16 -57 l 12 9 -5 11 7 12 -5 11 M -4 -48 l 9 -5 7 4 M 17 -27 l -7 4 -2 6')
  const pane=base('M -4 -13 L 4 -13 3 0 -3 0 Z')
  const boot=base('M -3.4 -.8 Q -3.6 -3 -2.6 -5 Q 0 -6.4 2.6 -5 Q 3.6 -3 3.4 -.8 Q 2 .3 0 .2 Q -2 .3 -3.4 -.8 Z')
  const sole=base('M -3.4 -1.6 Q 0 -.5 3.4 -1.6 L 3.4 -.6 Q 0 .6 -3.4 -.6 Z')
  function fill(path: Path2D, paint: string | CanvasGradient) { g.fillStyle=paint; g.fill(path) }
  let active = false, changeTime = -Infinity, startWeight = 0, weight = 0
  let startCloth = 0, clothWeight = 0
  const extension=[0,0], startFeet=[0,0]
  const airborne = [false, false]
  let supportingLeg=0
  function draw(floor: Floor, distance: number, duel: boolean, stance: Stance, time: number, camera: ChaseCamera) {
    const lane=duel ? (index===0 ? -.48 : .48) : 0
    const {x,y,scale}=projectWorld(floor.w,floor.h,lane,0,distance/100,camera)
    const h=floor.h*.277*scale
    const unit=h/108
    const left=x-102*unit, top=y-122*unit
    canvas.style.width=204*unit+'px'
    canvas.style.height=153*unit+'px'
    canvas.style.transform='translate('+left+'px,'+top+'px)'
    canvas.dataset.distance=distance.toFixed(2)
    canvas.dataset.pose=stance
    g.setTransform(1,0,0,1,0,0)
    g.clearRect(0,0,canvas.width,canvas.height)
    const k=canvas.width/204
    g.setTransform(k,0,0,k,102*k,122*k)
    const moving=stance==='walking', stone=stance==='stone'
    if (moving !== active) {
      active=moving; changeTime=time; startWeight=weight; startCloth=clothWeight
      startFeet[0]=extension[0]; startFeet[1]=extension[1]
      supportingLeg=phaseAt(distance)%1<.5 ? 0 : 1
    }
    const age=time-changeTime
    const blend=Math.min(1,age/(moving ? 100 : 90))
    weight=stone ? 0 : startWeight+(Number(moving)-startWeight)*blend*blend*(3-2*blend)
    clothWeight=moving ? startCloth+(1-startCloth)*blend : startCloth*clothAfterStop(age)
    if (stone) clothWeight=0
    const phase=2*Math.PI*phaseAt(distance)
    const step=weight*Math.sin(phase)
    const impact=Math.cos(2*phase)
    const shift=-2.6*step, lean=-.028*step
    const bodyY=3.1+weight*(1.45*impact-.75)
    const clothSwing=clothWeight*Math.sin(phase-.65)
    const flicker=.90+.08*Math.sin(time*.015+index)*Math.cos(time*.007)
    const handX=25+2*step
    const handY=-46-2*weight+1.6*step
    // Pendule court : la cage suit la main avec un retard de phase, autour de l’anse.
    const pendulum=.15*weight*Math.sin(phase-.65)
    const lamp=shift+handX-22*Math.sin(pendulum)-handY*Math.sin(lean)
    if(!stone){
      g.save(); g.translate(lamp,0); g.scale(1,.27)
      const glow=g.createRadialGradient(0,0,1,0,0,64)
      glow.addColorStop(0,color(.40*flicker)); glow.addColorStop(.45,color(.17*flicker)); glow.addColorStop(1,color(0))
      g.fillStyle=glow; g.fillRect(-65,-65,130,130); g.restore()
      // La même géométrie de joints est éclairée aux coordonnées du sol.
      g.save()
      g.scale(1/unit,1/unit); g.translate(-x,-y); g.scale(1,.25)
      const light=g.createRadialGradient(x+lamp*unit,4*y,0,x+lamp*unit,4*y,64*unit)
      light.addColorStop(0,color(.94*flicker)); light.addColorStop(1,color(0))
      g.strokeStyle=light; g.lineWidth=2+scale*3; g.stroke(floor.litSeams)
      g.restore()
    }
    const feet = [0,1].map(leg => {
      const pose=bootPlacement(distance,leg,moving,age,startFeet[leg],supportingLeg===leg)
      extension[leg]=stone ? 0 : pose.extension
      const floorPoint=projectWorld(floor.w,floor.h,lane,0,stone ? distance/100 : pose.depth,camera)
      const size=floorPoint.scale/scale
      const groundY=(floorPoint.y-y)/unit
      // Les semelles restent parallèles sous le bassin, même dans une voie latérale.
      const toeX=(leg===0 ? -1 : 1)*5.1*size
      const lift=stone ? 0 : pose.lift
      if (moving && airborne[leg] && lift === 0) onContact()
      airborne[leg] = moving && lift > 0
      return {x:toeX,groundY,size,lift,heel:stone ? 0 : pose.heel,y:groundY-1.6*size*lift}
    })
    for (const foot of feet) {
      // La pénombre s’élargit au passage ; le noyau sombre touche la semelle en appui.
      g.save(); g.translate(foot.x,foot.groundY); g.scale(foot.size,foot.size)
      g.fillStyle='rgba(6,10,14,'+(.35-.15*foot.lift)+')'
      g.beginPath(); g.ellipse(0,.35,5.1+.5*foot.lift,1.35,0,0,Math.PI*2); g.fill()
      g.fillStyle='rgba(4,7,10,'+(.85-.62*foot.lift)+')'
      g.beginPath(); g.ellipse(0,0,3.8,.73,0,0,Math.PI*2); g.fill()
      g.restore()
    }
    for (const foot of feet) {
      g.save(); g.translate(foot.x,foot.y); g.scale(foot.size,foot.size*(1+.12*foot.heel))
      const leather=g.createLinearGradient(-3.4,-5,2.5,0)
      leather.addColorStop(0,stone?'#858985':'#47525b')
      leather.addColorStop(.52,stone?'#6c7370':'#35404a')
      leather.addColorStop(1,stone?'#4c5454':'#202b34')
      fill(boot,leather); fill(sole,stone?'#3f4747':'#101920')
      g.restore()
    }
    g.save(); g.translate(shift,bodyY-33); g.rotate(lean); g.translate(0,33)
    const wool=g.createLinearGradient(-24,-75,18,-30)
    wool.addColorStop(0,stone?'#b6b4aa':'#666a6e')
    wool.addColorStop(.28,stone?'#909391':'#3c4652')
    wool.addColorStop(.65,stone?'#666d70':'#1c2633')
    wool.addColorStop(1,stone?'#94918a':'#303a43')
    g.save()
    // Les chevilles gouvernent le bas du vêtement ; les épaules, le haut.
    // Revenir dans le repère du buste empêche son rebond de soulever l’ourlet.
    const ankles=feet.map(foot => (foot.y-bodyY+33)*Math.cos(lean)
      -(foot.x-shift)*Math.sin(lean)-33-foot.size*(2.5+.7*foot.lift))
    // Vue de dos, le pan le plus proche recouvre la cheville éloignée.
    // Un ourlet continu ne peut pas remonter jusqu’à chaque pied séparément.
    const back=Math.max(...ankles)
    const hem=ankles.map(ankle=>back-5*Math.tanh((back-ankle)/5))
    const [leftHem,rightHem]=hem
    const middle=(leftHem+rightHem)/2
    const sway=2.2*clothSwing
    const leftEdge=-19+sway, rightEdge=19+sway
    const leftSide=leftHem*.7+middle*.3-1.8, rightSide=rightHem*.7+middle*.3-1.8
    g.beginPath(); g.moveTo(-3,-80)
    g.quadraticCurveTo(-15,-79,-15.5,-59)
    g.bezierCurveTo(-16,-42,leftEdge+2,-17,leftEdge,leftSide)
    // Les mèches effilochées suivent l’ourlet et la poussée existante du genou.
    for (const [x,fray] of [[-18,0],[-16,2],[-15,.1],[-13,3.8],[-11,.4],[-8,1.4],[-6,.2],[-4,2.4],[-2,0],[1,.9],[3,.1],[6,2.8],[8,.3],[10,1.5],[12,0],[14,2.1],[16,.3],[18,1]]) {
      const y=x<0 ? leftHem+(middle-leftHem)*(x+18)/18 : middle+(rightHem-middle)*x/18
      g.lineTo(x+sway*.5,y+fray)
    }
    g.lineTo(rightEdge,rightSide)
    g.bezierCurveTo(rightEdge-2,-17,16,-44,15.5,-59)
    g.quadraticCurveTo(15,-77,5,-80); g.closePath()
    g.fillStyle=wool; g.fill(); g.clip()
    // Le pli du genou suit la poussée avec le même retard que le tissu.
    for (const leg of [0,1]) {
      const side=leg===0 ? -1 : 1
      const push=clothWeight*(1-side*Math.cos(phase-.65))*.5
      const kneeX=side*(6+2.2*push)+sway*.5, kneeY=-29-5*push
      const endX=side*12+sway, endY=hem[leg]+1
      g.beginPath(); g.moveTo(side*7,-66)
      g.quadraticCurveTo(kneeX-side*3,kneeY-6,kneeX,kneeY)
      g.quadraticCurveTo(kneeX+side*2,kneeY+8,endX,endY)
      g.quadraticCurveTo(endX-side*3,endY+1,kneeX-side*1.6,kneeY+3)
      g.quadraticCurveTo(kneeX-side*2,kneeY-7,side*7,-66)
      g.fillStyle=stone?'#929892':side<0?'#4c5964':'#424e59'; g.fill()

      const tension=weight*Math.max(0,(push-.2)/.8)
      if (tension>0) {
        const fold=new Path2D()
        fold.moveTo(kneeX+side*2,kneeY)
        fold.quadraticCurveTo(kneeX-side*(4-2*tension),kneeY+4,
          sway*.5+side*(2.5-2*tension),kneeY+(endY-kneeY)*(.38+.34*tension))
        g.save(); g.globalAlpha=.72*tension; g.lineCap='round'; g.lineWidth=.55
        g.strokeStyle='#59646b'; g.stroke(fold)
        g.translate(side*.5,.75); g.strokeStyle='#1c2633'; g.stroke(fold)
        g.restore()
      }
    }
    g.strokeStyle=stone?'#acafa8':'#59646b'; g.lineWidth=.6
    g.beginPath(); g.moveTo(leftEdge,leftSide-1.1)
    g.bezierCurveTo(leftEdge+1,leftSide,-9,leftHem-.2,-5,leftHem-1.1)
    g.bezierCurveTo(-1,leftHem-1.1,1,rightHem-1.1,5,rightHem-1.1)
    g.quadraticCurveTo(12,rightHem-.1,rightEdge,rightSide-1.1); g.stroke()
    g.restore()
    // La manche sort sous la capuche. Les deux courbes du coude accompagnent
    // la main, et le revers reprend la lumière du pli voisin de la cape.
    g.beginPath(); g.moveTo(5,-78)
    g.bezierCurveTo(13,-81,17,-73,18,-65)
    g.quadraticCurveTo(19,-58,handX-1,handY-5)
    g.quadraticCurveTo(handX+1,handY-2,handX-4,handY+1)
    g.quadraticCurveTo(15,-49,12,-56)
    g.bezierCurveTo(8,-62,5,-69,5,-78); g.fillStyle=wool; g.fill()
    g.lineCap='round'; g.lineWidth=1.1; g.strokeStyle=stone?'#b3b4ac':color(.34)
    g.beginPath(); g.moveTo(16,-66); g.quadraticCurveTo(17,-58,handX-1,handY-5); g.stroke()
    g.lineWidth=1.6; g.strokeStyle=stone?'#737977':'#29343f'
    g.beginPath(); g.moveTo(12,-57); g.quadraticCurveTo(15,-59,17,-59); g.stroke()
    g.save(); g.translate(0,-74+.18*impact*weight); g.scale(1,1-.006*weight*(1+impact)); g.rotate(-.015*step); g.translate(0,74)
    fill(hood,wool)
    const crown=g.createLinearGradient(-14,-101,10,-78)
    crown.addColorStop(0,stone?'#d2d1c6':'#707a80'); crown.addColorStop(.55,stone?'#a1a39e':'#495661'); crown.addColorStop(1,stone?'#777d7c':'#2d3742')
    fill(base('M -16 -86 Q -16 -99 -4 -106 Q 5 -100 9 -85 Q 3 -79 -5 -77 Q -11 -76 -16 -80 Z'),crown)
    g.lineWidth=.85; g.strokeStyle=stone?'#a2a49d':'#788188'
    g.stroke(base('M -3 -105 Q 2 -100 2.5 -96 Q 3 -93 5 -91'))
    const pleat=g.createLinearGradient(-7,-87,-3,-73)
    pleat.addColorStop(0,stone?'#8a918d':'#3c4752')
    pleat.addColorStop(.55,stone?'#aab0a7':'#62707b')
    pleat.addColorStop(1,stone?'#797f7c':'#394550')
    fill(base('M -16 -85 Q -14 -79 -8 -80 Q -2 -81 3 -88 Q 1 -83 -4 -79 Q -10 -73 -14 -77 Q -16 -80 -16 -85 Z M -10 -74 Q -5 -74 0 -78 Q 4 -82 7 -82 Q 12 -84 15 -90 Q 13 -82 8 -80 Q 4 -80 0 -76 Q -5 -71 -10 -74 Z'),pleat)
    g.lineWidth=1.1; g.strokeStyle=stone?'#d2d1c6':'#82898b'
    g.stroke(base('M -17 -82 Q -19 -101 -3 -108'))
    g.restore()
    if(stone){g.strokeStyle='#444b4c'; g.lineWidth=1.5; g.stroke(fissures)}
    // La main, l’anse et la cage restent lisibles lorsque la flamme s’éteint.
    g.save(); g.translate(handX,handY); g.rotate(pendulum); g.translate(0,23)
    if(!stone){
      const halo=g.createRadialGradient(0,-7,0,0,-7,20)
      halo.addColorStop(0,color(.78*flicker)); halo.addColorStop(.34,color(.35*flicker)); halo.addColorStop(1,color(0))
      g.fillStyle=halo; g.fillRect(-21,-28,42,42)
    }
    g.strokeStyle=stone?'#535a5c':'#a7a391'; g.lineWidth=1.2
    g.stroke(base('M -4 -15 Q -4 -26 0 -23 Q 5 -21 4 -15'))
    fill(base('M -6 -14 L 0 -18 6 -14 4 1 0 3 -4 1 Z'),stone?'#4c5458':'#18232c')
    fill(pane,stone?'#626869':color(flicker))
    if(!stone){g.fillStyle='#fff5cd'; g.fillRect(-1.6,-10,2.2,8)}
    g.restore()
    g.save(); g.translate(handX,handY)
    fill(glove,stone?'#636966':'#28323c')
    g.strokeStyle=stone?'#afb2aa':'#596673'; g.lineWidth=.8
    g.stroke(base('M -4 -3 Q -2 -4 0 -2 M 2 -2 Q 0 -2 -.8 0 Q -.7 1.5 .4 1.8 M 2.7 .1 Q 1.5 0 1.2 1.3 M 2.5 2 Q 1.7 2.8 .8 2.6'))
    g.restore()
    g.restore()
    return (y+unit*Math.min(feet[0].y,feet[1].y))/floor.h
  }
  return { canvas, draw }
}
