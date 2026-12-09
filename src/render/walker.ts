import { cloakShader, clothBounds } from './cloak'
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
  const hood=base('M -.4 -108.7 C 1.9 -108.4 7 -104 8 -100 C 9 -97 7.8 -94 9.2 -91 Q 9 -88 5 -86.8 Q .5 -84.5 -6 -87.5 Q -10 -89 -9 -93.8 C -8 -96 -9.5 -99 -7.3 -102 Q -5.7 -105.9 -3 -107.5 Z')
  const hangingTip=base('M -7.3 -101.7 Q -5.2 -106 -.4 -108.7 Q 2.9 -106.5 4.9 -104.4 C 4.2 -102.6 1.4 -100.2 .2 -97 Q -.9 -94.4 -2.7 -92.8 Q -3.1 -96.6 -4.8 -98.6 Z')
  const mantle=base('M -5 -91 Q -8 -89 -12.7 -88 Q -17.5 -87.6 -18.3 -84 Q -19.3 -80 -20.6 -77.4 Q -18.4 -77 -16.3 -78.3 Q -14.1 -78.9 -12.6 -77.5 Q -9 -74.8 -5.6 -75.4 Q -1 -76.7 2 -75.8 Q 7.6 -74.8 11 -77 Q 12.7 -78.1 15 -77.8 Q 17.8 -77.5 19.8 -79.8 Q 17.8 -82.8 16.8 -85.1 Q 15.6 -87.6 12.6 -88.3 L 4.7 -91 Z')
  const sash=base('M -14.2 -61.7 Q -3 -59.3 14.6 -62.5 L 15.1 -58.6 Q .2 -55.4 -14.8 -57.6 Z')
  const sashTail=base('M -9 -59 L -5 -59 Q -6.4 -53 -9.4 -50.8 L -9 -53.1 -11.2 -52 Z')
  const glove=base('M -5 -4 Q -2 -5 0 -3 L 2 -3 Q 4 -2 3.6 0 L 3 2 Q 2 4 0 3 Q -2 4 -3 2 L -5 0 Q -6 -2 -5 -4 Z')
  const fissures=base('M -10 -98 l 7 11 -4 5 9 10 M -3 -87 l 8 -4 M -16 -57 l 12 9 -5 11 7 12 -5 11 M -4 -48 l 9 -5 7 4 M 17 -27 l -7 4 -2 6')
  const pane=base('M -4 -13 L 4 -13 3 0 -3 0 Z')
  const boot=base('M -3.4 -.8 Q -3.6 -3 -2.6 -5 Q 0 -6.4 2.6 -5 Q 3.6 -3 3.4 -.8 Q 2 .3 0 .2 Q -2 .3 -3.4 -.8 Z')
  const sole=base('M -3.4 -1.6 Q 0 -.5 3.4 -1.6 L 3.4 -.6 Q 0 .6 -3.4 -.6 Z')
  function fill(path: Path2D, paint: string | CanvasGradient) { g.fillStyle=paint; g.fill(path) }
  const mask=document.createElement('canvas'), bounds=clothBounds
  mask.width=bounds.width*bounds.scale; mask.height=bounds.height*bounds.scale
  const cloth=mask.getContext('2d')!
  const lampGlove=base('M 2 -3 Q 4 -2 3.6 0 L 3 2 Q 2 4 0 3')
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
    const shader=cloakShader()
    const renderer=shader?'webgl':'canvas'
    if(canvas.dataset.cloth!==renderer)canvas.dataset.cloth=renderer
    cloth.setTransform(1,0,0,1,0,0); cloth.clearRect(0,0,mask.width,mask.height)
    cloth.setTransform(bounds.scale,0,0,bounds.scale,-bounds.x*bounds.scale,-bounds.y*bounds.scale)
    // En WebGL, le rouge désigne la pièce et l’alpha conserve son bord anticrénelé.
    // Le repli peint exactement ces mêmes chemins dans la même surface.
    function material(id:number,top:string,bottom:string,y1:number,y2:number) {
      if(shader)return 'rgb('+id*51+',0,0)'
      const grad=cloth.createLinearGradient(-5,y1,5,y2)
      grad.addColorStop(0,top);grad.addColorStop(1,bottom);return grad
    }
    const lampX=handX-16.5*Math.sin(pendulum),lampY=handY+16.5*Math.cos(pendulum)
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
    const leftEdge=-25+sway, rightEdge=25+sway
    const leftSide=leftHem*.7+middle*.3-1.8, rightSide=rightHem*.7+middle*.3-1.8
    cloth.beginPath()
    cloth.moveTo(0,-90)
    cloth.quadraticCurveTo(-10,-88,-12,-77)
    cloth.bezierCurveTo(-13,-58,leftEdge+6,-21,leftEdge,leftSide)
    // Les mèches effilochées suivent l’ourlet et la poussée existante du genou.
    for (const [x,fray] of [[-18,0],[-16,2],[-15,.1],[-13,4.1],[-11,.4],[-9,-4.6],[-8,1.4],[-6,.2],[-4,2.4],[-2,0],[1,.9],[3,.1],[6,2.8],[8,.3],[10,-5.7],[10.8,1.5],[12,0],[14,2.1],[16,.3],[18,1]]) {
      const y=x<0 ? leftHem+(middle-leftHem)*(x+18)/18 : middle+(rightHem-middle)*x/18
      cloth.lineTo(x*1.32+sway*.5,y+fray)
    }
    cloth.lineTo(rightEdge,rightSide)
    cloth.bezierCurveTo(rightEdge-6,-21,14,-58,12.5,-77)
    cloth.quadraticCurveTo(10,-88,0,-90); cloth.closePath()
    cloth.fillStyle=material(0,stone?'#a1a5a0':'#58585e',stone?'#676d6d':'#26262c',-88,2)
    cloth.fill()
    cloth.save(); cloth.clip()
    cloth.fillStyle=material(1,stone?'#969d96':index===0?'#427d86':'#a37555',
      stone?'#737977':index===0?'#284850':'#654636',-63,-54)
    cloth.fill(sash); cloth.fill(sashTail)
    cloth.restore()
    // La manche conserve les courbes du coude et l’attache du poing.
    cloth.beginPath(); cloth.moveTo(5,-78)
    cloth.bezierCurveTo(13,-81,17,-73,18,-65)
    cloth.quadraticCurveTo(19,-58,handX-1,handY-5)
    cloth.quadraticCurveTo(handX+1,handY-2,handX-4,handY+1)
    cloth.quadraticCurveTo(15,-49,12,-56)
    cloth.bezierCurveTo(8,-62,5,-69,5,-78)
    cloth.fillStyle=material(2,stone?'#969d96':'#51515a',stone?'#646b6b':'#303139',-77,-44)
    cloth.fill()
    const trailing=1.45*clothWeight*Math.sin(phase-1.10)
    cloth.save(); cloth.transform(1,0,trailing/15,1,90*trailing/15,0)
    cloth.fillStyle=material(3,stone?'#b4b8af':'#747880',stone?'#686f6f':'#333339',-90,-75)
    cloth.fill(mantle); cloth.restore()
    cloth.save(); cloth.translate(0,-74+.18*impact*weight); cloth.scale(1,1-.006*weight*(1+impact))
    cloth.rotate(-.015*step); cloth.translate(0,74)
    cloth.fillStyle=material(4,stone?'#b9bdb4':'#757b82',stone?'#737b78':'#39393e',-107,-86)
    cloth.fill(hood); cloth.clip(hood)
    cloth.fillStyle=material(5,stone?'#b0b6ac':'#70747a',stone?'#808882':'#4a494e',-107,-93)
    cloth.fill(hangingTip); cloth.restore()
    if(!shader && stone){
      cloth.save(); cloth.globalCompositeOperation='source-atop'
      cloth.strokeStyle='#444b4c'; cloth.lineWidth=1.5; cloth.stroke(fissures); cloth.restore()
    }
    const surface=shader?.draw(mask,{phase,weight:clothWeight,sway,hem:middle,trailing,
      lampX,lampY,player:index,intensity:flicker,stone}) ?? mask
    g.drawImage(surface,bounds.x,bounds.y,bounds.width,bounds.height)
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
      g.strokeStyle=color(.37*flicker); g.lineWidth=.7; g.stroke(lampGlove)
    }
    g.strokeStyle=stone?'#afb2aa':'#596673'; g.lineWidth=.8
    g.stroke(base('M -4 -3 Q -2 -4 0 -2 M 2 -2 Q 0 -2 -.8 0 Q -.7 1.5 .4 1.8 M 2.7 .1 Q 1.5 0 1.2 1.3 M 2.5 2 Q 1.7 2.8 .8 2.6'))
    g.restore()
    g.restore()
    return (y+unit*Math.min(feet[0].y,feet[1].y))/floor.h
  }
  return { canvas, draw }
}
