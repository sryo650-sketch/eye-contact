import { projectTrack, walkerHeight, type Floor } from './corridor'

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
  function boot(x: number, stride: number) {
    g.save()
    g.translate(x,0); g.rotate(stride*.24)
    g.lineWidth=7; g.lineCap='round'; g.strokeStyle='#171d25'
    g.beginPath(); g.moveTo(0,-29); g.lineTo(stride*8,-13); g.lineTo(stride*13,-3-Math.max(0,stride)*4); g.stroke()
    g.fillStyle='#0c1118'; g.beginPath(); g.ellipse(stride*13-1,-3-Math.max(0,stride)*4,6,2.4,-.14,0,Math.PI*2); g.fill()
    g.restore()
  }
  function draw(floor: Floor, distance: number, duel: boolean, stance: Stance, time: number) {
    const z=distance/100
    const {x,y,scale}=projectTrack(floor.w,floor.h,duel ? (index===0 ? -.48 : .48) : 0,0,z)
    const h=walkerHeight(floor.w,floor.h,scale)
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
    const step=moving ? Math.sin(distance*1.1 + index) : 0
    const lean=moving ? .23 : 0
    const flicker=.90+.08*Math.sin(time*.015+index)*Math.cos(time*.007)
    const lamp=26+step*8+(moving?10:0)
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
    boot(moving?-11:-7,step); boot(moving?10:7,-step)
    g.save(); g.translate(0,moving ? 1+Math.abs(step)*2 : 0); g.scale(1,moving?.87:1); g.rotate(lean)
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
    g.restore()
    // La main, l’anse et la cage restent lisibles lorsque la flamme s’éteint.
    const handY=-43+(moving?-8+step*4:0)
    g.lineJoin='round'; g.lineWidth=6; g.strokeStyle=stone?'#969893':'#394552'
    g.beginPath(); g.moveTo(moving?23:11,moving?-54:-65); g.lineTo(lamp-8,handY+2); g.lineTo(lamp,handY); g.stroke()
    g.save(); g.translate(lamp,handY+22); g.rotate(step*.09)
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
  }
  return { canvas, draw }
}
