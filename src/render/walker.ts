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
  const hood=base('M -16 -79 Q -17 -90 -10 -98 L -15 -94 Q -12 -102 -5 -106 Q -2 -109 1 -106 L 4 -103 Q 15 -98 16 -84 Q 18 -77 14 -72 Q 4 -68 -5 -72 Q -13 -73 -16 -79 Z')
  const hoodLining=base('M -1 -77 Q 6 -81 10 -90 Q 13 -94 14 -87 Q 16 -77 12 -74 Q 6 -71 0 -73 Q 6 -76 8 -82 Q 2 -77 -1 -77 Z')
  const hoodPeak=base('M -15 -94 Q -11 -104 -3 -107 Q 1 -106 3 -102 Q -2 -100 -5 -96 Q -10 -89 -13 -86 Q -11 -92 -8 -98 Z')
  const hoodFold=base('M -15 -82 Q -10 -78 -3 -84 Q 3 -88 6 -94 Q 5 -86 -3 -80 Q -10 -74 -14 -78 Z M -6 -74 Q 4 -74 10 -81 Q 12 -84 13 -87 Q 14 -81 10 -77 Q 4 -71 -6 -74 Z')
  const pleats=[[-13,-16,3],[-7,-9,4],[-1,-3,3],[3,5,4],[10,14,3]]
  const sash=base('M -15.5 -50 Q -2 -47 16 -52 L 16.3 -45 Q 0 -40 -16 -44 Z')
  const sashTail=base('M -11 -46 Q -8 -47 -6 -45 L -9 -35 -10 -37 -13 -35 Z')
  const sashStitch=base('M -14 -48 Q -2 -45 15 -50 M -5 -44 Q 5 -44 13 -47')
  const mantle=base('M -8 -82 Q -16 -81 -18 -74 Q -18 -68 -22 -60 Q -18 -58 -13 -59 Q -7 -54 -1 -57 Q 6 -55 10 -58 Q 16 -57 21 -62 Q 17 -70 15 -75 Q 13 -81 6 -82 Z')
  const mantlePleats=base('M -11 -78 Q -12 -67 -20 -60 Q -14 -61 -9 -68 L -5 -76 Z M -5 -74 Q -4 -66 -9 -58 Q -1 -64 1 -73 Z M 5 -74 Q 8 -66 7 -58 Q 12 -63 10 -74 Z')
  const mantleStitch=base('M -21 -62 Q -17 -60 -13 -61 Q -7 -56 -1 -59 Q 6 -57 10 -60 Q 15 -59 19 -63')
  const peakStitch=base('M -2 -106 Q -6 -102 -9 -96 L -12 -89 M -12 -76 Q -6 -73 2 -80')
  const gloveRim=base('M 2 -3 Q 4 -2 3.6 0 L 3 2 Q 2 4 0 3')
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
    wool.addColorStop(0,stone?'#b6b4aa':'#514e4b')
    wool.addColorStop(.28,stone?'#909391':'#39383a')
    wool.addColorStop(.65,stone?'#666d70':'#212329')
    wool.addColorStop(1,stone?'#94918a':'#34353a')
    // La source suit le centre du verre dans le repère du vêtement.
    const glassX=handX-16.5*Math.sin(pendulum), glassY=handY+16.5*Math.cos(pendulum)
    const rim=g.createRadialGradient(glassX,glassY,1,glassX,glassY,45)
    rim.addColorStop(0,stone?'#b4b6af':index===0?'#abebef':'#ffd0a1')
    rim.addColorStop(.51,stone?'#a6aaa6':index===0?'#94bfc4':'#c6ad99')
    rim.addColorStop(1,stone?'#a4a8a3':'#a2a4a2')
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
    g.beginPath()
    g.moveTo(-3,-80)
    g.quadraticCurveTo(-15,-79,-15.5,-59)
    g.bezierCurveTo(-16,-42,leftEdge+2,-17,leftEdge,leftSide)
    // Les mèches effilochées suivent l’ourlet et la poussée existante du genou.
    for (const [x,fray] of [[-18,0],[-16,2],[-15,.1],[-13,3.8],[-11,.4],[-9,-4.6],[-8,1.4],[-6,.2],[-4,2.4],[-2,0],[1,.9],[3,.1],[6,2.8],[8,.3],[10,-5.7],[10.8,1.5],[12,0],[14,2.1],[16,.3],[18,1]]) {
      const y=x<0 ? leftHem+(middle-leftHem)*(x+18)/18 : middle+(rightHem-middle)*x/18
      g.lineTo(x+sway*.5,y+fray)
    }
    g.lineTo(rightEdge,rightSide)
    g.bezierCurveTo(rightEdge-2,-17,16,-44,15.5,-59)
    g.quadraticCurveTo(15,-77,5,-80); g.closePath()
    g.fillStyle=wool; g.fill(); g.clip()
    for (const [waist,ankle,width] of pleats) {
      const tip=ankle+sway*.7
      const fold=g.createLinearGradient(tip-width,-12,tip+width*.7,-12)
      fold.addColorStop(0,stone?'#6c7372':'#212126')
      fold.addColorStop(.62,stone?'#a3a6a0':'#48464a')
      fold.addColorStop(1,stone?'#808583':'#37363b')
      g.fillStyle=fold; g.beginPath(); g.moveTo(waist,-52)
      g.quadraticCurveTo(waist+1,-34,tip+width*.6,middle+4)
      g.lineTo(tip-width,middle+4); g.quadraticCurveTo(ankle-width,-27,waist,-52); g.fill()
    }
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
      g.fillStyle=stone?'#929892':side<0?'#514d4d':'#444347'; g.fill()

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
    if(!stone){
      const mist=g.createLinearGradient(0,middle-22,0,middle+2)
      mist.addColorStop(0,color(0)); mist.addColorStop(1,color(.19*flicker))
      g.fillStyle=mist; g.fillRect(-24,middle-22,50,28)
    }
    const weave=g.createLinearGradient(-16,-49,14,-43)
    weave.addColorStop(0,stone?'#797e7a':index===0?'#245860':'#71482f')
    weave.addColorStop(.43,stone?'#adb0a7':index===0?'#41868e':'#ac754e')
    weave.addColorStop(1,stone?'#686e6c':index===0?'#2a606a':'#794c32')
    fill(sash,weave); fill(sashTail,weave)
    g.lineWidth=.6; g.strokeStyle=stone?'#c2c2b9':index===0?'#67949a':'#c3946d'
    g.stroke(sashStitch)
    g.restore()
    // La lumière accroche les crêtes latérales et se perd dans l’ourlet effiloché.
    g.strokeStyle=rim; g.lineWidth=1.3; g.lineJoin='round'
    g.beginPath(); g.moveTo(-15.5,-59)
    g.bezierCurveTo(-16,-42,leftEdge+2,-17,leftEdge,leftSide)
    g.moveTo(rightEdge,rightSide); g.bezierCurveTo(rightEdge-2,-17,16,-44,15.5,-59); g.stroke()
    // La manche sort sous la capuche. Les deux courbes du coude accompagnent
    // la main, et le revers reprend la lumière du pli voisin de la cape.
    g.beginPath(); g.moveTo(5,-78)
    g.bezierCurveTo(13,-81,17,-73,18,-65)
    g.quadraticCurveTo(19,-58,handX-1,handY-5)
    g.quadraticCurveTo(handX+1,handY-2,handX-4,handY+1)
    g.quadraticCurveTo(15,-49,12,-56)
    g.bezierCurveTo(8,-62,5,-69,5,-78); g.fillStyle=wool; g.fill(); g.strokeStyle=rim; g.lineWidth=1.4; g.stroke()
    g.lineCap='round'; g.lineWidth=1.1; g.strokeStyle=stone?'#b3b4ac':color(.34)
    g.beginPath(); g.moveTo(16,-66); g.quadraticCurveTo(17,-58,handX-1,handY-5); g.stroke()
    g.lineWidth=1.6; g.strokeStyle=stone?'#737977':'#29343f'
    g.beginPath(); g.moveTo(12,-57); g.quadraticCurveTo(15,-59,17,-59); g.stroke()
    // Le col reste fixé aux épaules. Le bord libre suit le buste avec son propre retard.
    const trailing=1.45*clothWeight*Math.sin(phase-1.10)
    g.save()
    g.transform(1,0,trailing/28,1,82*trailing/28,0)
    const nap=g.createLinearGradient(-12,-79,8,-55)
    nap.addColorStop(0,stone?'#b2b4ac':'#66615b'); nap.addColorStop(.43,stone?'#8f9591':'#484441')
    nap.addColorStop(1,stone?'#656c6c':'#2b2b2d')
    fill(mantle,nap)
    fill(mantlePleats,stone?'#777d7a':'#333133')
    g.lineWidth=.7; g.strokeStyle=stone?'#b1b2a9':'#817c72'
    g.stroke(mantleStitch)
    g.strokeStyle=rim; g.lineWidth=1.35; g.stroke(mantle); g.restore()
    g.save(); g.translate(0,-74+.18*impact*weight); g.scale(1,1-.006*weight*(1+impact)); g.rotate(-.015*step); g.translate(0,74)
    const crown=g.createLinearGradient(-11,-98,11,-77)
    crown.addColorStop(0,stone?'#aeb2aa':'#5c5958'); crown.addColorStop(.54,stone?'#929793':'#403e40'); crown.addColorStop(1,stone?'#656d6a':'#22242a')
    fill(hood,crown)
    fill(hoodLining,stone?'#555c5b':'#0c0d10')
    const tipShade=g.createLinearGradient(-10,-103,-1,-95)
    tipShade.addColorStop(0,stone?'#bebfb6':'#76716a')
    tipShade.addColorStop(.59,stone?'#939891':'#555252')
    tipShade.addColorStop(1,stone?'#68706e':'#313034')
    fill(hoodPeak,tipShade)
    fill(hoodFold,stone?'#979d97':'#504c4b')
    g.lineWidth=.75; g.strokeStyle=stone?'#c2c4b9':'#817b74'
    g.stroke(peakStitch)
    g.strokeStyle=rim; g.lineWidth=1.35; g.stroke(hood); g.restore()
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
    if(!stone){
      g.strokeStyle=rim; g.lineWidth=1.1
      g.stroke(gloveRim)
    }
    g.strokeStyle=stone?'#afb2aa':'#596673'; g.lineWidth=.8
    g.stroke(base('M -4 -3 Q -2 -4 0 -2 M 2 -2 Q 0 -2 -.8 0 Q -.7 1.5 .4 1.8 M 2.7 .1 Q 1.5 0 1.2 1.3 M 2.5 2 Q 1.7 2.8 .8 2.6'))
    g.restore()
    g.restore()
    return (y+unit*Math.min(feet[0].y,feet[1].y))/floor.h
  }
  return { canvas, draw }
}
