import { projectWorld, type ChaseCamera } from './chase'

// Coordonnées de la nef : largeur en demi-voies, hauteur au-dessus du sol,
// profondeur de 0 (entrée) à 1 (ligne d’arrivée). Même caméra dans les deux modes.
export function project(w: number, h: number, side: number, elevation: number, depth: number) {
  const scale = 1 / (1 + 2.5 * depth)
  return { x: w * (.5 + .66 * side * scale), y: h * (.47 + (.47 - elevation) * scale), scale }
}

type Point = { x: number; y: number }
export interface Floor { webgl?: boolean; w: number; h: number; litSeams: Path2D; drawMist?(now:number,wake?:Uint8Array<ArrayBuffer>,frontFeet?:readonly number[]): void }

// Grain de pierre déterministe, calculé une fois et échantillonné à trois échelles.
let patina: HTMLCanvasElement | undefined
function stoneSurface() {
  if (patina) return patina
  patina=document.createElement('canvas')
  patina.width=patina.height=256
  const ctx=patina.getContext('2d')!
  const pixels=ctx.createImageData(256,256)
  let seed=547
  for(let i=0;i<pixels.data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const gray=seed>>>24
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=gray
    pixels.data[i+3]=255
  }
  ctx.putImageData(pixels,0,0)
  return patina
}

export function drawCorridor(canvas: HTMLCanvasElement, duel: boolean, camera?: ChaseCamera): Floor {
  const w = canvas.clientWidth, h = canvas.clientHeight
  const dpr = camera ? Math.min(1, 1280/w) : Math.min(devicePixelRatio, 1.5)
  const width = Math.max(1, Math.round(w*dpr)), height = Math.max(1, Math.round(h*dpr))
  if (canvas.width !== width || canvas.height !== height) { canvas.width=width; canvas.height=height }
  const g = canvas.getContext('2d')!
  g.setTransform(width/w,0,0,height/h,0,0)
  const p = (x: number, y: number, z: number) => camera ? projectWorld(w,h,x,y,z,camera) : project(w,h,x,y,z)
  const nearZ = camera ? camera.follow - .4*camera.back : -.18
  function shape(points: Point[], fill: string | CanvasGradient | CanvasPattern) {
    g.beginPath()
    points.forEach(({x, y}, i) => i ? g.lineTo(x, y) : g.moveTo(x, y))
    g.closePath()
    g.fillStyle = fill
    g.fill()
  }
  const mist = g.createRadialGradient(w*.49,h*.46,0,w*.5,h*.52,w*.7)
  mist.addColorStop(0,'#61615e')
  mist.addColorStop(.21,'#373f45')
  mist.addColorStop(.53,'#242b32')
  mist.addColorStop(1,'#0c1017')
  g.fillStyle = mist
  g.fillRect(0,0,w,h)
  const stone = g.createPattern(stoneSurface(),'repeat')!
  function texture(points: Point[], origin: Point, scale: number) {
    const grain = .85*h/1080*scale
    stone.setTransform(new DOMMatrix().translate(origin.x,origin.y).scale(grain,grain*.62))
    g.globalAlpha = .067
    shape(points,stone)
    g.globalAlpha = 1
  }
  const seams = new Path2D()
  function joint(a: Point, b: Point, shade: number, width: number) {
    seams.moveTo(a.x,a.y)
    seams.lineTo(b.x,b.y)
    g.beginPath()
    g.moveTo(a.x,a.y)
    g.lineTo(b.x,b.y)
    g.strokeStyle = 'rgba(147,154,154,' + shade + ')'
    g.lineWidth = width
    g.stroke()
  }
  // Arcs brisés à plusieurs voussures. L'épaisseur des piédroits suit la profondeur.
  const contour = [[-1,0],[-1,.72],[-.96,.89],[-.82,1.05],[-.55,1.20],
    [-.24,1.33],[0,1.45],[.24,1.33],[.55,1.20],[.82,1.05],[.96,.89],[1,.72],[1,0]]
  const vault=g.createRadialGradient(w*.49,h*.46,0,w*.5,h*.46,w*.14)
  vault.addColorStop(0,'#090d12'); vault.addColorStop(.65,'#171f26'); vault.addColorStop(1,'#2c3338')
  shape(contour.map(([x,y])=>p(x,y,2.4)),vault)
  for (const z of [2.4,1.55,1.03,.72,.48,.29,.12,-.035]) {
    if (camera && z < nearZ-.06) continue
    const near = p(0,0,z).scale
    const ring = (u: number, e: number, inset: number, depth: number) =>
      p(u * (1 + inset), e*(1+inset*.65), depth)
    g.save()
    if(!camera && z>.7) g.filter='blur('+Math.min(3,z*1.5)+'px)'
    for (let i=1;i<contour.length;i++) {
      const [a,b] = contour[i-1], [c,d] = contour[i]
      const v = (s: number, t: number, inset: number, depth=z) => ring(s,t,inset,depth)
      const lum = Math.round(32 + 11*(1-near) + (i<7 ? 8 : 0))
      shape([v(a,b,0),v(c,d,0),v(c,d,0,z+.045),v(a,b,0,z+.045)], '#161d24')
      shape([v(a,b,0),v(c,d,0),v(c,d,.10),v(a,b,.10)], 'rgb('+lum+','+(lum+5)+','+(lum+9)+')')
      if (camera) texture([v(a,b,0),v(c,d,0),v(c,d,.10),v(a,b,.10)],p(0,0,z),near)
      shape([v(a,b,.018),v(c,d,.018),v(c,d,.031),v(a,b,.031)], 'rgba(153,157,150,'+(.18*near)+')')
      const mid = i%2===0 ? .48 : .56
      const u=a+(c-a)*mid, e=b+(d-b)*mid
      shape([v(u,e,0),v(u,e,.10),v(u+.002,e-.005,.10),v(u+.002,e-.005,0)],'rgba(8,13,16,.55)')
      shape([v(a,b,.072),v(c,d,.072),v(c,d,.087),v(a,b,.087)], '#20272d')
    }
    for (const side of [-1,1]) {
      // Assises horizontales et socles taillés sur la face du mur.
      for(let j=1;j<=6;j++) {
        const a=p(side,j*.11,z), b=p(side,j*.11,z+.13)
        g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y)
        g.strokeStyle='rgba(15,21,24,' + (.45*near) + ')'; g.stroke()
      }
      shape([p(side*.94,0,z),p(side*1.11,0,z),p(side*1.11,.085,z),p(side*.94,.085,z)],'#333940')
      shape([p(side*.94,.085,z),p(side*1.11,.085,z),p(side*1.11,.093,z+.025),p(side*.94,.093,z+.025)],'#485052')
    }
    g.restore()
  }
  const ground = g.createLinearGradient(0,h*.5,0,h)
  ground.addColorStop(0,'#353a3b'); ground.addColorStop(.4,'#2d3237'); ground.addColorStop(1,'#161c24')
  shape([p(-1,0,nearZ),p(1,0,nearZ),p(1,0,2.4),p(-1,0,2.4)],ground)
  // Les dalles sont scellées au décor. Le joint fendu au milieu traverse les deux voies.
  for(let row=21;row>=-2;row--) {
    const end=(row+1)/10
    if (camera && end <= nearZ) continue
    const z=camera ? Math.max(nearZ,row/10) : row/10
    const scale=p(0,0,z).scale
    for(let col=0;col<6;col++) {
      const a=col/3-1, b=(col+1)/3-1
      const hash=Math.sin(row*17+col*43)*.5+.5
      shape([p(a,0,z),p(b,0,z),p(b,0,end),p(a,0,end)],'rgba(160,166,159,'+(.012+hash*.045)*Math.min(scale,1)+')')
      joint(p(a,0,z),p(a,0,end),.13*Math.min(scale,1),.6+scale*.65)
    }
    if (camera) texture([p(-1,0,z),p(1,0,z),p(1,0,end),p(-1,0,end)],p(0,0,end),scale)
    joint(p(-1,0,z),p(1,0,z),.32*Math.min(1,scale**1.5),.7+scale)
    if(row===2 || row===5 || row===8) joint(p(-1,0,z+.009),p(1,0,z+.009),.32*scale,1+scale)
  }
  const fissure=[[-1,.502],[-.74,.493],[-.57,.515],[-.38,.483],[-.28,.496],[-.13,.46],[.06,.512],[.19,.483],[.44,.514],[.62,.49],[.77,.51],[1,.501]]
  for(let i=1;i<fissure.length && nearZ<.52;i++) {
    const [a,z]=fissure[i-1], [b,e]=fissure[i]
    joint(p(a,0,z),p(b,0,e),.43,2)
  }
  if (nearZ<.46) joint(p(-.13,0,.46),p(-.20,0,.425),.35,1.6)
  if(duel) {
    for(const x of [-.012,.012]) joint(p(x,0,nearZ),p(x,0,1),.44,1.6)
  }
  // La brume est peinte une seule fois et garde sa teinte dans tous les états.
  const fog=g.createRadialGradient(w/2,h*.46,0,w/2,h*.46,w*.45)
  fog.addColorStop(0,'rgba(120,126,126,.38)'); fog.addColorStop(.5,'rgba(102,110,113,.12)'); fog.addColorStop(1,'rgba(80,87,95,0)')
  const pattern=stone
  g.save()
  g.globalCompositeOperation='soft-light'
  for(const [sx,sy,alpha] of camera ? [] : [[.85,.85,.075],[4,2,.07],[29,11,.085]]) {
    pattern.setTransform(new DOMMatrix().scale(sx*h/1080,sy*h/1080))
    g.globalAlpha=alpha
    g.fillStyle=pattern; g.fillRect(0,0,w,h)
  }
  g.restore()
  g.fillStyle=fog; g.fillRect(0,0,w,h)
  const sideLight=g.createLinearGradient(0,0,w,h*.4)
  sideLight.addColorStop(0,'rgba(118,134,144,.06)'); sideLight.addColorStop(.53,'#0c101500'); sideLight.addColorStop(1,'#080c135c')
  g.fillStyle=sideLight; g.fillRect(0,0,w,h)
  const falloff=g.createRadialGradient(w*.47,h*.51,h*.19,w*.50,h*.54,Math.max(w*.6,h*.79))
  falloff.addColorStop(0,'#080d1400'); falloff.addColorStop(.55,'#070d152e'); falloff.addColorStop(1,'#03060bc9')
  g.fillStyle=falloff; g.fillRect(0,0,w,h)
  const finish=p(1,0,1), left=p(-1,0,1)
  const glow=g.createLinearGradient(0,finish.y-h*.018,0,finish.y+h*.025)
  glow.addColorStop(0,'#eb795300'); glow.addColorStop(.42,'#e58c595c'); glow.addColorStop(1,'#c0644000')
  shape([p(-1,0,.75),p(1,0,.75),p(1,0,1.36),p(-1,0,1.36)],glow)
  g.fillStyle='#ffcb9c'; g.fillRect(left.x,finish.y,finish.x-left.x,Math.max(1,h*.0026))
  // Étirer le repère vertical pour appliquer ensuite une lumière elliptique
  // aux joints, avec une extinction progressive jusque sur les bords du halo.
  const litSeams = new Path2D()
  litSeams.addPath(seams,new DOMMatrix().scale(1,4))
  return { w,h,litSeams }
}
