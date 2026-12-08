import type { Floor } from './corridor'
import { projectWorld, type ChaseCamera } from './chase'
import { clothAfterStop, footfall, phaseAt } from './gait'

export type Stance = 'walking' | 'still' | 'stone'
export function createWalker(index: number) {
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
  function fill(path: Path2D, paint: string | CanvasGradient) { g.fillStyle=paint; g.fill(path) }
  let active = false, changeTime = -Infinity, startWeight = 0, weight = 0
  let startCloth = 0, clothWeight = 0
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
    const clothRise=clothWeight*(1.6+1.1*Math.cos(2*phase-.85))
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
    g.fillStyle='#090d125c'; g.beginPath(); g.ellipse(0,1,22,4,0,0,Math.PI*2); g.fill()
    // L’avant de la botte reste sur la dalle pendant que le talon se lève.
    // La cuisse et le mollet se replient autour du genou pendant le passage.
    for (const leg of [0,1]) {
      const side=leg===0 ? -1 : 1
      const contact=footfall(distance,leg)
      const planted=projectWorld(floor.w,floor.h,lane,0,contact.depth,camera)
      const lift=contact.lift*weight
      const heel=contact.heel*weight, footScale=planted.scale/scale
      const toeX=(planted.x-x)/unit+side*7.4*footScale
      const toeY=(planted.y-y)/unit-10*lift
      const ankleX=toeX+side*(.8+1.5*heel)
      const ankleY=toeY+1-4*heel
      const hipX=side*7+shift, hipY=-34+bodyY
      const kneeX=(hipX+ankleX)/2+side*(3.4+5.4*lift)
      const kneeY=(hipY+ankleY)/2-4.8-4*lift
      g.lineCap='round'; g.lineJoin='round'
      g.fillStyle='#0b101860'; g.beginPath()
      g.ellipse(toeX,(planted.y-y)/unit+1,5.3*footScale,1.6*footScale,0,0,Math.PI*2); g.fill()
      g.strokeStyle=stone?'#828783':'#46515b'; g.lineWidth=9
      g.beginPath(); g.moveTo(hipX,hipY); g.lineTo(kneeX,kneeY); g.stroke()
      g.beginPath(); g.moveTo(kneeX-3.5,kneeY-1)
      g.quadraticCurveTo(kneeX-4,kneeY+5,ankleX-2.7,ankleY)
      g.lineTo(ankleX+3,ankleY); g.quadraticCurveTo(kneeX+5,kneeY+5,kneeX+3.4,kneeY-1)
      g.fillStyle=stone?'#626867':'#35414c'; g.fill()
      g.strokeStyle=stone?'#9b9e97':'#52606a'; g.lineWidth=1.3
      g.beginPath(); g.moveTo(kneeX+side*2,kneeY); g.lineTo(kneeX+side,kneeY+3); g.stroke()
      g.save(); g.translate(toeX,toeY); g.scale(footScale,footScale)
      g.rotate(side*.09*heel)
      g.beginPath(); g.moveTo(-4.3,0); g.quadraticCurveTo(-5,-3,-2,-4-4*heel)
      g.quadraticCurveTo(2,-6-4*heel,4,-3-3*heel); g.quadraticCurveTo(6,1,2.5,2)
      g.quadraticCurveTo(-2,2.8,-4.3,0); g.fillStyle=stone?'#535a5a':'#18232d'; g.fill()
      g.restore()
    }
    g.save(); g.translate(shift,bodyY-33); g.rotate(lean); g.translate(0,33)
    const wool=g.createLinearGradient(-24,-75,18,-30)
    wool.addColorStop(0,stone?'#b6b4aa':'#666a6e')
    wool.addColorStop(.28,stone?'#909391':'#3c4652')
    wool.addColorStop(.65,stone?'#666d70':'#1c2633')
    wool.addColorStop(1,stone?'#94918a':'#303a43')
    g.save(); g.translate(0,-76)
    g.transform(1,.044*clothSwing,.105*clothSwing,1-clothRise/57,0,0)
    g.translate(0,76)
    const gathering=4.8*clothWeight*Math.cos(phase-.65)
    g.beginPath(); g.moveTo(-4,-80)
    g.quadraticCurveTo(-16,-79,-20,-60); g.quadraticCurveTo(-22,-39,-29,-21)
    g.bezierCurveTo(-23,-17,-17,-26-gathering,-13,-25-gathering)
    g.quadraticCurveTo(-8,-21-gathering,-5,-22); g.quadraticCurveTo(0,-29,5,-24)
    g.quadraticCurveTo(10,-19+gathering,15,-25+gathering)
    g.quadraticCurveTo(20,-26+gathering,23,-21); g.quadraticCurveTo(18,-42,17,-58)
    g.quadraticCurveTo(14,-75,6,-80); g.closePath()
    g.fillStyle=wool; g.fill(); g.clip()
    // Les épaules retiennent l’étoffe. Le pli qui coiffe la jambe avant s’ouvre.
    for (const side of [-1,1]) {
      const edge=side*(15+3.3*clothSwing*side)
      g.beginPath(); g.moveTo(side*6,-72); g.quadraticCurveTo(side*8,-48,edge,-28+side*gathering)
      g.quadraticCurveTo(edge+side*1.6,-23+side*gathering,edge+side*2.8,-18+side*gathering)
      g.quadraticCurveTo(side*13,-44,side*6,-72)
      g.fillStyle=stone?'#a1a39c':side<0?'#53606c':'#414d59'; g.fill()
    }
    fill(base('M -17 -62 Q -20 -37 -27 -23 Q -23 -25 -22 -29 Q -18 -43 -17 -62'),stone?'#b4b6ae':'#6a747b')
    fill(base('M 3 -61 Q 5 -35 -6 -20 Q -2 -24 1 -21 Q 8 -40 3 -61'),stone?'#747c79':'#222c37')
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
  }
  return { canvas, draw }
}
