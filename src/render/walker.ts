import type { Floor } from './corridor'
import { footfall, projectWorld, strideLength, type ChaseCamera } from './chase'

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
  const cloak=base('M -4 -80 Q -16 -79 -20 -60 L -27 -22 Q -32 -12 -32 -9 L -19 -13 -14 -9 -6 -15 5 -10 17 -16 25 -15 Q 18 -34 17 -58 Q 14 -75 6 -80 Z')
  const hood=base('M -15 -73 Q -21 -86 -13 -99 Q -10 -105 -3 -108 Q 11 -104 15 -94 L 18 -81 11 -72 1 -68 Z')
  const fissures=base('M -10 -98 l 7 11 -4 5 9 10 M -3 -87 l 8 -4 M -16 -57 l 12 9 -5 11 7 12 -5 11 M -4 -48 l 9 -5 7 4 M 17 -27 l -7 4 -2 6')
  const pane=base('M -4 -13 L 4 -13 3 0 -3 0 Z')
  function fill(path: Path2D, paint: string | CanvasGradient) { g.fillStyle=paint; g.fill(path) }
  let lastWalk = -Infinity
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
    if (moving) lastWalk=time
    const weight=stone ? 0 : Math.max(0,1-(time-lastWalk)/100)
    const phase=2*Math.PI*distance/strideLength
    const step=weight*Math.sin(phase)
    const lean=.045*weight + .019*step
    const flicker=.90+.08*Math.sin(time*.015+index)*Math.cos(time*.007)
    const handX=25+2*step
    const handY=-46-2*weight+1.6*step
    // Pendule court : la cage suit la main avec un retard de phase, autour de l’anse.
    const pendulum=.15*weight*Math.sin(phase-.65)
    const lamp=handX-22*Math.sin(pendulum)-handY*Math.sin(lean)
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
    g.fillStyle='#090d127a'; g.beginPath(); g.ellipse(-4,1,23,4,0,0,Math.PI*2); g.fill()
    // L’appui garde le même point du carrelage jusqu’au décollage. La hanche
    // et le genou sont à son aplomb ; la jambe libre se plie en passant devant.
    for (const leg of [0,1]) {
      const side=leg===0 ? -1 : 1
      const contact=footfall(distance,leg)
      const planted=projectWorld(floor.w,floor.h,lane,0,contact.depth,camera)
      const lift=contact.lift*weight
      const ankleX=side*8 + weight*((planted.x-x)/unit + side*8*(planted.scale/scale-1))
      const ankleY=weight*(planted.y-y)/unit - 15*lift
      const kneeX=ankleX+side*2.8*lift
      const kneeY=(-32+ankleY)/2 - 4*lift
      g.lineWidth=7; g.lineCap='round'; g.lineJoin='round'
      g.strokeStyle=stone?'#737977':leg===0?'#38444e':'#2e3944'
      g.beginPath(); g.moveTo(ankleX,-32); g.lineTo(kneeX,kneeY); g.lineTo(ankleX,ankleY-3); g.stroke()
      g.strokeStyle=stone?'#505654':'#18232b'; g.lineWidth=5.8
      g.beginPath(); g.moveTo(kneeX,kneeY+2); g.lineTo(ankleX,ankleY-2); g.stroke()
      g.fillStyle=stone?'#616766':'#121b23'
      g.beginPath(); g.ellipse(ankleX,ankleY-1,4.7,2.1,0,0,Math.PI*2); g.fill()
    }
    g.save(); g.translate(0,-weight*(1.6+1.3*Math.cos(2*phase))); g.scale(1,1-.045*weight); g.rotate(lean)
    const wool=g.createLinearGradient(-24,-75,18,-30)
    wool.addColorStop(0,stone?'#b6b4aa':'#666a6e')
    wool.addColorStop(.28,stone?'#909391':'#3c4652')
    wool.addColorStop(.65,stone?'#666d70':'#1c2633')
    wool.addColorStop(1,stone?'#94918a':'#303a43')
    fill(cloak,wool)
    fill(base('M -10 -73 Q -12 -38 -28 -15 L -19 -17 -11 -37 Z M 4 -66 Q 3 -32 -6 -15 L 5 -11 Z'),stone?'#616766':'#19232f')
    fill(base('M 11 -62 Q 18 -45 17 -22 L 23 -16 17 -41 Z'),stone?'#c2bfb5':color(.34))
    // Des plis convergent vers les épaules ; les fils du bord prennent la lumière de la lanterne.
    fill(base('M -8 -71 Q -5 -52 -20 -17 Q -11 -34 -8 -71 M 5 -67 Q 15 -39 10 -16 L 14 -19 Q 13 -46 5 -67'),stone?'#858b89':'#4c5661')
    fill(base('M -18 -58 Q -21 -33 -30 -13 L -26 -15 Q -20 -28 -18 -58'),stone?'#adb0a8':'#657079')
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
    fill(hood,wool)
    const crown=g.createLinearGradient(-14,-101,10,-78)
    crown.addColorStop(0,stone?'#d2d1c6':'#707a80'); crown.addColorStop(.55,stone?'#a1a39e':'#495661'); crown.addColorStop(1,stone?'#777d7c':'#2d3742')
    fill(base('M -16 -88 Q -17 -101 -4 -105 Q 5 -100 11 -80 Q -1 -85 -16 -77 Z'),crown)
    g.lineWidth=.85; g.strokeStyle=stone?'#a2a49d':'#788188'
    g.stroke(base('M -3 -105 Q 4 -98 5 -92 M -14 -79 Q -7 -83 1 -82'))
    fill(base('M -5 -84 L 11 -80 16 -85 12 -74 1 -70 -13 -75 Z'),stone?'#636867':'#131e29')
    g.lineWidth=1.1; g.strokeStyle=stone?'#d2d1c6':'#82898b'
    g.stroke(base('M -17 -82 Q -19 -101 -3 -108 M -19 -66 Q -24 -34 -30 -18'))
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
    g.fillStyle=stone?'#a1a39e':'#8c8173'
    g.beginPath(); g.ellipse(handX-1.6,handY-1,3.8,2.5,.55,0,Math.PI*2); g.fill()
    g.strokeStyle=stone?'#c2c2ba':'#b4a490'; g.lineWidth=1.5
    g.beginPath(); g.moveTo(handX-1,handY-2); g.quadraticCurveTo(handX+2,handY-1,handX+.8,handY+1); g.stroke()
    g.restore()
  }
  return { canvas, draw }
}
