import { bootPainter } from './boots'
import { Cape, simulateCape, sleeveExit } from './cape'
import { CapeMesh } from './cape-mesh'
import { cloakShader, clothBounds } from './cloak'
import type { Floor } from './corridor'
import { projectWorld, type ChaseCamera } from './chase'
import { Flame, hardLight, paintFlame } from './flame'
import { bootPlacement, phaseAt } from './gait'
import { drape, fringe, hem, shoulder, sleevePoint } from './drape'

export type Stance = 'walking' | 'still' | 'stone'
export function createWalker(index: number, onContact: () => void, hard=false) {
  const canvas=document.createElement('canvas')
  canvas.className='walker'
  canvas.width=480
  canvas.height=360
  const g=canvas.getContext('2d')!
  const lampTint:[number,number,number]=hard ? hardLight : index===0 ? [.25,.79,.90] : [1,.55,.24]
  const tint=hard ? hardLight.map(c=>Math.round(c*255)).join(',') : index===0 ? '68,213,242' : '255,160,79'
  const wool=index===0
    ? {top:'#32596b',bottom:'#162b35',sleeve:'#203e4b',mantle:'#49798d',hood:'#53849a',tip:'#365e72'}
    : {top:'#7d4932',bottom:'#38221b',sleeve:'#573427',mantle:'#a56644',hood:'#b8754e',tip:'#865038'}
  const color=(alpha: number) => 'rgba('+tint+','+alpha+')'
  const base=(path: string) => new Path2D(path)
  const hood=base('M -.4 -108.7 C 1.9 -108.4 7 -104 8 -100 C 9 -97 7.8 -94 9.2 -91 Q 9 -88 5 -86.8 Q .5 -84.5 -6 -87.5 Q -10 -89 -9 -93.8 C -8 -96 -9.5 -99 -7.3 -102 Q -5.7 -105.9 -3 -107.5 Z')
  const hangingTip=base('M -7.3 -101.7 Q -5.2 -106 -.4 -108.7 Q 2.9 -106.5 4.9 -104.4 C 4.2 -102.6 1.4 -100.2 .2 -97 Q -.9 -94.4 -2.7 -92.8 Q -3.1 -96.6 -4.8 -98.6 Z')
  const mantle=base('M -5 -91 Q -9 -89 -13.1 -88 C -18 -87.1 -18.7 -83.5 -20 -79.2 Q -18.3 -77.4 -15.8 -77.6 Q -14 -77.9 -12.6 -77.1 Q -9 -74.8 -5.6 -75.4 Q -1 -76.7 2 -75.8 Q 7.6 -74.8 11 -77 Q 12.7 -78.1 15 -77.8 Q 17.8 -77.5 19.8 -79.8 Q 17.8 -82.8 16.8 -85.1 Q 15.6 -87.6 12.6 -88.3 L 4.7 -91 Z')
  const handle=base('M -4 -15 Q -4 -26 0 -23 Q 5 -21 4 -15')
  const frame=base('M -6 -14 L 0 -18 6 -14 4 1 0 3 -4 1 Z')
  const glove=base('M -5 -4 Q -2 -5 0 -3 L 2 -3 Q 4 -2 3.6 0 L 3 2 Q 2 4 0 3 Q -2 4 -3 2 L -5 0 Q -6 -2 -5 -4 Z')
  const fissures=base('M -10 -98 l 7 11 -4 5 9 10 M -3 -87 l 8 -4 M -16 -57 l 12 9 -5 11 7 12 -5 11 M -4 -48 l 9 -5 7 4 M 17 -27 l -7 4 -2 6')
  const pane=base('M -4 -13 L 4 -13 3 0 -3 0 Z')
  const paintBoot=bootPainter(g)
  const flame=new Flame(index)
  const mask=document.createElement('canvas'), bounds=clothBounds
  mask.width=bounds.width*bounds.scale; mask.height=bounds.height*bounds.scale
  const cloth=mask.getContext('2d')!
  const cape=simulateCape ? new Cape() : undefined
  const mesh=cape ? new CapeMesh() : undefined
  let lastPose:ReturnType<typeof drape>|undefined
  let active = false, changeTime = -Infinity, startWeight = 0, weight = 0
  let startCloth = 0, clothWeight = 0
  const extension=[0,0], startFeet=[0,0]
  const airborne = [false, false]
  let supportingLeg=0
  function draw(floor: Floor, distance: number, duel: boolean, stance: Stance, time: number, camera: ChaseCamera, level=1, fuel=1, gaze=0, burnTime=time) {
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
    cape?.update(time,distance,stance,level)
    const pose=cape?.pose ?? (stone && lastPose ? lastPose : drape(distance,moving,age,startWeight,startCloth))
    lastPose=pose
    weight=pose.weight
    clothWeight=pose.clothWeight
    const {step,impact,shift,lean,bodyY,trailing,pendulum,wrist:{x:handX,y:handY}}=pose
    const lampX=handX-16.5*Math.sin(pendulum),lampY=handY+16.5*Math.cos(pendulum)
    const cageX=shift+lampX*Math.cos(lean)-(lampY+33)*Math.sin(lean)
    const fire=flame.update(time,cageX,moving,stone,fuel,burnTime)
    const flicker=fire.intensity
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
      const foot=bootPlacement(distance,leg,moving,cape && !moving ? 260 : age,startFeet[leg],supportingLeg===leg)
      extension[leg]=stone ? 0 : foot.extension
      // Le pas du jeu couvre 7,68 m. Ramener son écart apparent à l’échelle
      // d’une botte sous la cape, avec le même point pour la semelle et son ombre.
      const depth=distance/100
      const floorPoint=projectWorld(floor.w,floor.h,lane,0,depth+(foot.depth-depth)*(stone ? 0 : .14),camera)
      const size=floorPoint.scale/scale
      const groundY=(floorPoint.y-y)/unit
      // Les semelles restent parallèles sous le bassin, même dans une voie latérale.
      const toeX=(leg===0 ? -1 : 1)*5.1*size
      const lift=stone ? 0 : foot.lift
      if (moving && airborne[leg] && lift === 0) onContact()
      airborne[leg] = moving && lift > 0
      return {x:toeX,groundY,size,lift,heel:stone ? 0 : foot.heel,y:groundY-1.6*size*lift}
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
      g.save(); g.translate(foot.x,foot.y); g.scale(foot.size,foot.size)
      const intensity=.8*flicker/(1+((lamp-foot.x)/25)**2)
      paintBoot(stone,foot.heel,color(intensity))
      g.restore()
    }
    g.save(); g.translate(shift,bodyY-33); g.rotate(lean); g.translate(0,33)
    const shader=cloakShader()
    const renderer=shader?'webgl':'canvas'
    if(canvas.dataset.cloth!==renderer)canvas.dataset.cloth=renderer
    cloth.setTransform(1,0,0,1,0,0); cloth.clearRect(0,0,mask.width,mask.height)
    cloth.setTransform(bounds.scale,0,0,bounds.scale,-bounds.x*bounds.scale,-bounds.y*bounds.scale)
    // Le rouge identifie les pans de tissu, le vert la lanterne et le bleu le gant.
    // Le repli peint exactement ces mêmes chemins dans la même surface.
    function material(id:number,top:string,bottom:string,y1:number,y2:number) {
      if(shader)return 'rgb('+id*51+',0,0)'
      const grad=cloth.createLinearGradient(-5,y1,5,y2)
      grad.addColorStop(0,top);grad.addColorStop(1,bottom);return grad
    }
    // Le bord du drap recouvre la manche. Sur le masque GPU, le bas
    // du canal bleu code l’ombre de contact, en dessous du seuil du gant.
    const sleeve=(x:number,y:number)=>sleevePoint(pose,x,y)
    cloth.beginPath(); cloth.moveTo(...sleeve(5,-78))
    cloth.bezierCurveTo(...sleeve(13,-81),...sleeve(17,-73),...sleeve(18,-65))
    cloth.quadraticCurveTo(...sleeve(19,-58),...sleeve(24,-51))
    cloth.quadraticCurveTo(...sleeve(26,-48),...sleeve(21,-45))
    cloth.quadraticCurveTo(...sleeve(15,-49),...sleeve(12,-56))
    cloth.bezierCurveTo(...sleeve(8,-62),...sleeve(5,-69),...sleeve(5,-78))
    const exit=sleeveExit(pose)
    const shade=cloth.createLinearGradient(exit.x,exit.y,exit.x+4,exit.y+2.2)
    if(shader){
      shade.addColorStop(0,'rgb(102,0,112)')
      shade.addColorStop(1,'rgb(102,0,0)')
    }else{
      cloth.fillStyle=material(2,stone?'#969d96':wool.top,stone?'#646b6b':wool.sleeve,-77,-44)
      cloth.fill()
      shade.addColorStop(0,'rgba(6,9,13,.55)')
      shade.addColorStop(1,'rgba(6,9,13,0)')
    }
    cloth.fillStyle=shade
    cloth.fill()

    if(cape && mesh){
      mesh.update(cape.points,pose)
      mesh.path(cloth)
    }else{
      // Le patron pend des épaules. Le cisaillement déplace chaque fil en x,
      // sans modifier sa hauteur ni décaler les deux côtés de l’ourlet.
      cloth.save(); cloth.transform(...pose.cape)
      cloth.beginPath()
      cloth.moveTo(0,-90)
      cloth.quadraticCurveTo(-10,-88,-12,shoulder.y)
      cloth.bezierCurveTo(-13,-58,-19,-21,-25,hem+fringe[0][1])
      for(const [x,fray] of fringe)cloth.lineTo(x,hem+fray)
      cloth.bezierCurveTo(19,-21,15,-39,16.3,-45)
      cloth.restore()
      // Au-dessus du pan libre, retrouver la même sortie sur le bras
      // que dans le patron simulé, sans appliquer le retard de l’ourlet.
      const {x,y}=pose.elbow
      cloth.quadraticCurveTo(exit.x-1,exit.y+3,exit.x,exit.y)
      cloth.bezierCurveTo(exit.x+1.1,exit.y-2.5,x+3.9,y+3,x+3.7,y)
      cloth.bezierCurveTo(x+3.35,y-5,17.5,-73,15.9,shoulder.y)
      cloth.quadraticCurveTo(13,-88,0,-90); cloth.closePath()
    }
    cloth.fillStyle=material(0,stone?'#a1a5a0':wool.top,stone?'#676d6d':wool.bottom,-88,2)
    cloth.fill()
    cloth.save(); cloth.transform(1,0,trailing/15,1,90*trailing/15,0)
    cloth.fillStyle=material(3,stone?'#b4b8af':wool.mantle,stone?'#686f6f':wool.sleeve,-90,-75)
    cloth.fill(mantle); cloth.restore()
    cloth.save(); cloth.translate(0,-74+.18*impact*weight); cloth.scale(1,1-.006*weight*(1+impact))
    cloth.rotate(-.015*step); cloth.translate(0,74)
    cloth.fillStyle=material(4,stone?'#b9bdb4':wool.hood,stone?'#737b78':wool.bottom,-107,-86)
    cloth.fill(hood); cloth.clip(hood)
    cloth.fillStyle=material(5,stone?'#b0b6ac':wool.tip,stone?'#808882':wool.bottom,-107,-93)
    cloth.fill(hangingTip); cloth.restore()
    if(!shader && stone){
      cloth.save(); cloth.globalCompositeOperation='source-atop'
      cloth.strokeStyle='#444b4c'; cloth.lineWidth=1.5; cloth.stroke(fissures); cloth.restore()
    }
    // Le gant reste fixé au poignet. L’anse et la cage tournent ensemble autour du poing.
    cloth.save(); cloth.translate(handX,handY)
    cloth.save(); cloth.rotate(pendulum); cloth.translate(0,23)
    if(!shader && !stone){
      const halo=cloth.createRadialGradient(0,-7,0,0,-7,20)
      halo.addColorStop(0,color(.78*flicker)); halo.addColorStop(.34,color(.35*flicker)); halo.addColorStop(1,color(0))
      cloth.fillStyle=halo; cloth.fillRect(-21,-28,42,42)
    }
    cloth.strokeStyle=shader?'#ffff00':stone?'#777d7a':'#a7a391'
    cloth.lineWidth=1.2; cloth.stroke(handle)
    cloth.fillStyle=shader?'#ffff00':stone?'#666d6e':'#18232c'
    cloth.fill(frame)
    if(!shader){
      cloth.fillStyle=stone?'#939996':color(.75*flicker)
      cloth.fill(pane)
      if(!stone){
        cloth.clip(pane)
        cloth.translate(0,-1.5)
        cloth.fillStyle='#332923'
        cloth.fillRect(-.25,-.2,.5,1.66)
        cloth.rotate(-pendulum-lean)
        paintFlame(cloth,fire,color(.58))
      }
    }
    cloth.restore()
    cloth.rotate(pose.forearm)
    cloth.fillStyle=shader?'#6600ff':stone?'#878d89':'#382e28'
    cloth.fill(glove)
    if(!shader && !stone){
      cloth.clip(glove)
      const reflection=cloth.createLinearGradient(0,0,0,4)
      reflection.addColorStop(0,color(0)); reflection.addColorStop(1,color(.38*flicker))
      cloth.fillStyle=reflection; cloth.fillRect(-6,0,11,4)
    }
    cloth.restore()
    const surface=shader?.draw(mask,pose,{lampX,lampY,player:index,tint:lampTint,stone,gaze,...fire},mesh) ?? mask
    g.drawImage(surface,bounds.x,bounds.y,bounds.width,bounds.height)
    g.restore()
    return (y+unit*Math.min(feet[0].y,feet[1].y))/floor.h
  }
  return { canvas, draw }
}
