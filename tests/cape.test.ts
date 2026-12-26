import { afterAll, expect, it } from 'vitest'
import { SPEED } from '../src/engine/settings'
import { Cape, columns, leftArm, rows, stepMs } from '../src/render/cape'
import { CapeMesh, vertexSize } from '../src/render/cape-mesh'
import { restElbow, shoulder } from '../src/render/drape'

const rowSize=3*columns
const hem=(rows-1)*rowSize
const report:Record<string,unknown>={columns,rows,stepMs}
afterAll(()=>{
  if(import.meta.env.VITE_CAPE_REPORT)console.log('CAPE_REPORT='+JSON.stringify(report))
})

// Longueur du fil dans le tissu, y compris les plis en profondeur.
function length3D(points:Float64Array, start:number, stride:number, count:number) {
  let length=0
  for(let k=1;k<count;k++){
    const j=start+k*stride, i=j-stride
    length+=Math.hypot(points[i]-points[j],points[i+1]-points[j+1],points[i+2]-points[j+2])
  }
  return length
}

type Joint=ReturnType<typeof leftArm>['elbow']

// Distance à un segment en 3D, y compris pour un avant-bras incliné en Z.
function gap(x:number,y:number,z:number,a:Joint,b:Joint,radius:number) {
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
  const length2=dx*dx+dy*dy+dz*dz
  const along=((x-a.x)*dx+(y-a.y)*dy+(z-a.z)*dz)
  const t=length2 ? Math.min(1,Math.max(0,along/length2)) : 0
  return Math.hypot(x-a.x-t*dx,y-a.y-t*dy,z-a.z-t*dz)-radius
}

function measures() {
  const rest=new Cape().rest
  const threads=Array.from({length:columns+rows},(_,i)=>{
    const vertical=i<columns
    const start=vertical ? i*3 : (i-columns)*rowSize
    const stride=vertical ? rowSize : 3, count=vertical ? rows : columns
    return {start,stride,count,rest:length3D(rest,start,stride,count),min:Infinity,max:-Infinity}
  })
  let floor=Infinity, body=Infinity, samples=0
  let armGap=Infinity, elbowGap=Infinity, armContacts=0, elbowContacts=0
  const left=['épaule','bras','coude','avant-bras'].map(name=>({name,minGap:Infinity,contacts:0}))
  function record(index:number,distance:number) {
    const part=left[index]
    part.minGap=Math.min(part.minGap,distance)
    if(Math.abs(distance)<1e-8)part.contacts++
  }
  function sample(c:Cape) {
    samples++
    const {lean,shift,bodyY,elbow}=c.pose
    const {shoulder:a,elbow:b,wrist:d}=leftArm(c.pose.step)
    const cos=Math.cos(lean), sin=Math.sin(lean)
    const dx=elbow.x-shoulder.x, dy=elbow.y-shoulder.y
    for(let i=0;i<rows*columns;i++){
      floor=Math.min(floor,-c.points[3*i+1])
      body=Math.min(body,c.clearance(i))
      // Distance euclidienne aux volumes, indépendante du calcul de
      // profondeur du solveur. Compter aussi les appuis effectifs du drap.
      const x=c.points[3*i]-shift, y=c.points[3*i+1]-bodyY+33, z=c.points[3*i+2]
      const localX=x*cos+y*sin,localY=y*cos-x*sin-33
      record(0,gap(localX,localY,z,a,a,5.2))
      record(1,gap(localX,localY,z,a,b,4.4))
      record(2,gap(localX,localY,z,b,b,4.7))
      record(3,gap(localX,localY,z,b,d,3.8))
      const u=localX-shoulder.x, v=localY-shoulder.y
      const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy)))
      const arm=Math.hypot(u-dx*t,v-dy*t,z-.8)-4.5
      const joint=Math.hypot(u-dx,v-dy,z-1.3)-5
      armGap=Math.min(armGap,arm)
      elbowGap=Math.min(elbowGap,joint)
      if(Math.abs(arm)<1e-8)armContacts++
      if(Math.abs(joint)<1e-8)elbowContacts++
    }
    for(const thread of threads){
      const length=length3D(c.points,thread.start,thread.stride,thread.count)
      thread.min=Math.min(thread.min,length)
      thread.max=Math.max(thread.max,length)
    }
  }
  function check() {
    expect(floor,'marge au sol').toBeGreaterThanOrEqual(0)
    expect(body,'marge au corps et aux jambes').toBeGreaterThanOrEqual(0)
    expect(armGap,'marge au bras').toBeGreaterThanOrEqual(-1e-8)
    expect(elbowGap,'marge au coude').toBeGreaterThanOrEqual(-1e-8)
    for(const part of left)expect(part.minGap,'à gauche, '+part.name).toBeGreaterThanOrEqual(-1e-8)
    const lengths=threads.map(({rest,min,max},i)=>{
      const label=i<columns ? 'colonne '+i : 'ligne '+(i-columns)
      const variationPct=100*(max/min-1)
      const deviationPct=100*Math.max(Math.abs(min/rest-1),Math.abs(max/rest-1))
      expect(min).toBeGreaterThan(0)
      expect(variationPct,'variation de la '+label).toBeLessThan(3)
      expect(deviationPct,'écart au repos de la '+label).toBeLessThan(3)
      return {rest,min,max,variationPct,deviationPct}
    })
    return {samples,minFloorClearance:floor,minBodyClearance:body,armGap,elbowGap,armContacts,elbowContacts,left,
      lengths:lengths.slice(0,columns),widths:lengths.slice(columns)}
  }
  return {sample,check}
}

function difference(a:Float64Array,b:Float64Array,start=0) {
  let max=0
  for(let i=start;i<a.length;i++)max=Math.max(max,Math.abs(a[i]-b[i]))
  return max
}

function walk(ticks=120) {
  const c=new Cape()
  for(let i=0;i<=ticks;i++)c.update(i*stepMs,i*stepMs*SPEED,'walking')
  return c
}

it('tient les longueurs 3D et les collisions à chaque pas de dix minutes de marche', {timeout:120_000},()=>{
  const c=new Cape(), m=measures()
  expect(c.points.length).toBe(rows*rowSize)
  expect(c.rest.length).toBe(rows*rowSize)
  const durationMs=600_000, ticks=Math.round(durationMs/stepMs)
  let lastSecond=c.points.slice(), maxDepth=0
  const kneeContacts=[0,0]
  for(let i=0;i<=ticks;i++){
    const time=i*stepMs
    c.update(time,time*SPEED,'walking')
    m.sample(c)
    for(let j=5*columns;j<7*columns;j++){
      if(c.clearance(j)===0)kneeContacts[Number(c.points[3*j]>c.pose.shift)]++
    }
    if(i===ticks-Math.round(1000/stepMs))lastSecond=c.points.slice()
    for(let j=hem+2;j<c.points.length;j+=3)maxDepth=Math.max(maxDepth,c.points[j]-c.rest[j])
  }
  expect(maxDepth,'ourlet poussé vers la caméra').toBeGreaterThan(0)
  expect(difference(lastSecond,c.points,hem),'ourlet encore mobile à dix minutes').toBeGreaterThan(0)
  expect(Math.min(...kneeContacts)).toBeGreaterThan(durationMs/960)
  const stats=m.check()
  expect(stats.armContacts,'le bras porte le pan droit').toBeGreaterThan(0)
  expect(stats.elbowContacts,'le coude repousse le tissu').toBeGreaterThan(0)
  for(const part of stats.left)expect(part.contacts,part.name+' gauche').toBeGreaterThan(0)
  report.walk={durationMs,distanceM:durationMs*SPEED,maxHemDepthGain:maxDepth,kneeContacts,...stats}
})

it('garde le bras gauche détendu et le balance en sens opposé au bras droit',()=>{
  const c=new Cape(), rest=leftArm(0)
  for(let tick=0;tick<=120;tick++){
    const t=tick*stepMs
    c.update(t,t*SPEED,'walking')
    const {shoulder:a,elbow:b,wrist:d}=leftArm(c.pose.step)
    expect(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)).toBeCloseTo(17,8)
    expect(Math.hypot(b.x-d.x,b.y-d.y,b.z-d.z)).toBeCloseTo(16.8,8)
    expect((b.x-rest.elbow.x)*(c.pose.elbow.x-restElbow.x)).toBeLessThanOrEqual(0)
    expect(Math.abs(d.x-rest.wrist.x)).toBeLessThan(1)
  }
})

it('laisse l’ourlet finir sa course et se poser en 600 ms quelle que soit la phase du pas',()=>{
  const m=measures()
  const stops=Array.from({length:8},(_,phase)=>{
    const ticks=Math.round((1000+120*phase)/stepMs)
    const c=walk(ticks), time=ticks*stepMs, distance=time*SPEED
    c.update(time,distance,'still')
    const initial=c.points.slice()
    const body=c.pose
    let settledMs=Infinity, motion=0
    let final:Float64Array|undefined
    for(let i=0;i<=Math.round(900/stepMs);i++){
      const age=i*stepMs
      c.update(time+age,distance,'still')
      if(c.pose!==body)throw Error('Le buste se déplace après le relâchement')
      m.sample(c)
      if(c.settled && !final){
        settledMs=age
        final=c.points.slice()
      }
      if(final && difference(c.points,final)!==0)throw Error('Mouvement après stabilisation')
      if(!c.settled)motion=Math.max(motion,difference(c.points,initial,hem))
    }
    expect(motion,'élan de l’ourlet après relâchement').toBeGreaterThan(0)
    expect(settledMs).toBeLessThanOrEqual(600)
    return {timeMs:time,distanceM:distance,settledMs,maxHemMotion:motion}
  })
  report.stops={stops,...m.check()}
})

it('garde le haut aux épaules, les fibres sur les mêmes sommets et les triangles à l’endroit',()=>{
  const c=new Cape(), mesh=new CapeMesh(), v=mesh.vertices
  const pattern=v.slice()
  let maxError=0,minArea=Infinity
  for(let tick=0;tick<720;tick++){
    const time=tick*stepMs
    c.update(time,time*SPEED,'walking')
    const {lean,shift,bodyY}=c.pose
    for(let i=0;i<rowSize;i+=3){
      const x=shift+c.rest[i]*Math.cos(lean)-(shoulder.y+33)*Math.sin(lean)
      const y=bodyY-33+c.rest[i]*Math.sin(lean)+(shoulder.y+33)*Math.cos(lean)
      maxError=Math.max(maxError,Math.hypot(c.points[i]-x,c.points[i+1]-y,c.points[i+2]-c.rest[i+2]))
    }
    mesh.update(c.points,c.pose)
    for(let i=0;i<v.length;i+=vertexSize){
      if(v[i+3]!==pattern[i+3] || v[i+4]!==pattern[i+4])throw Error('Glissement des fibres')
    }
    const indices=mesh.indices
    for(let j=0;j<indices.length;j+=3){
      const a=indices[j]*vertexSize,b=indices[j+1]*vertexSize,d=indices[j+2]*vertexSize
      const area=((v[b]-v[a])*(v[d+1]-v[a+1])-(v[b+1]-v[a+1])*(v[d]-v[a]))/2
      minArea=Math.min(minArea,area)
    }
  }
  expect(maxError).toBeLessThan(1e-8)
  expect(minArea).toBeGreaterThan(0)
  report.mesh={maxError,minArea,frames:720,triangles:mesh.indices.length/3}
})

it('reproduit les mêmes positions à 30, 60 et 144 images/s, y compris aux arrêts et reprises',()=>{
  const m=measures()
  function run(fps:number) {
    const c=new Cape(), snapshots:Float64Array[]=[]
    for(let i=0;i<=5*fps;i++){
      const t=i*1000/fps
      const still=(t>=1000 && t<1500) || (t>=3000 && t<4000)
      const movingMs=t-Math.min(500,Math.max(0,t-1000))-Math.min(1000,Math.max(0,t-3000))
      c.update(t,movingMs*SPEED,still?'still':'walking')
      m.sample(c)
      // Une image commune à ces trois cadences tous les 1/6 de seconde.
      if(i%(fps/6)===0)snapshots.push(c.points.slice())
    }
    return snapshots
  }
  const reference=run(60)
  const comparisons=[30,144].map(fps=>{
    const other=run(fps)
    const maxDelta=Math.max(...other.map((positions,i)=>difference(positions,reference[i])))
    expect(maxDelta,'écart avec 60 images/s à '+fps+' images/s').toBe(0)
    return {fps,maxDelta}
  })
  report.cadence={referenceFps:60,commonFrames:reference.length,comparisons,...m.check()}
})

it('fige exactement la forme en cours à la pétrification',()=>{
  const c=walk(), pose=c.points.slice(), time=120*stepMs
  expect(difference(pose,c.rest,hem)).toBeGreaterThan(0)
  for(const age of [0,17,200,800,2000]){
    c.update(time+age,time*SPEED,'stone')
    expect(difference(c.points,pose)).toBe(0)
  }
})

it('repart comme une cape neuve après la remise à zéro du duel ou le changement de niveau',()=>{
  for(const level of [1,2]){
    const c=walk(), fresh=new Cape()
    if(level===1)c.update(120*stepMs,120*stepMs*SPEED,'stone')
    // Au changement de niveau, garder la distance pour tester ce seul signal.
    const start=level===1 ? 0 : 120*stepMs*SPEED
    for(let i=0;i<=30;i++){
      const t=1100+i*stepMs, distance=start+i*stepMs*SPEED
      const stance=i===0?'still':'walking'
      c.update(t,distance,stance,level)
      fresh.update(t,distance,stance,level)
      expect(difference(c.points,fresh.points)).toBe(0)
    }
  }
})

it('limite une image tardive à 50 ms de jeu et reprend sans sursaut',()=>{
  const normal=walk(), late=walk()
  for(let i=0;i<=60;i++){
    const dt=i*stepMs, distance=(1050+dt)*SPEED
    normal.update(1050+dt,distance,'walking')
    late.update(3000+dt,distance,'walking')
    expect(difference(normal.points,late.points),'image '+i+' après la pause').toBe(0)
  }
})
