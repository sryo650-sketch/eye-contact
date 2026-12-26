import { expect, it } from 'vitest'
import { SPEED } from '../src/engine/settings'
import { Cape, columns, rows, stepMs } from '../src/render/cape'
import { shoulder } from '../src/render/drape'

// Coordonnées horizontales dans le repère du sol. Reprendre aussi la
// rotation locale de la capuche et le cisaillement de la pèlerine.
function sample(c:Cape,ms:number) {
  const {shift,lean,bodyY,impact,step,trailing,weight}=c.pose
  const x=(u:number,v:number)=>shift+u*Math.cos(lean)-(v+33)*Math.sin(lean)
  function hood(u:number,v:number) {
    const r=-.015*step, scale=1-.006*weight*(1+impact)
    return x(u*Math.cos(r)-(v+74)*Math.sin(r),
      (u*Math.sin(r)+(v+74)*Math.cos(r))*scale-74)-u
  }
  const hem=Array.from(c.points.slice((rows-1)*columns*3))
  return {ms,hip:shift,bodyY,shoulders:x(0,shoulder.y),
    left:x(-20+trailing*10.8/15,-79.2)+20,right:x(19.8+trailing*10.2/15,-79.8)-19.8,
    hood:hood(0,-97),tip:hood(-.4,-108.7),hem}
}

function trajectory() {
  const c=new Cape()
  const samples:ReturnType<typeof sample>[]=[]
  for(let i=0;i*stepMs<5*960;i++){
    const ms=i*stepMs
    c.update(ms,ms*SPEED,'walking')
    if(ms>=960)samples.push(sample(c,ms))
  }
  // Pour chaque foulée, moyenne des excursions crête à crête des onze fils.
  const strides=Array.from({length:4},(_,i)=>{
    const rows=samples.filter(s=>Math.floor(s.ms/960)===i+1)
    const span=(axis:number)=>{
      let sum=0
      for(let j=axis;j<columns*3;j+=3){
        const values=rows.map(s=>s.hem[j])
        sum+=Math.max(...values)-Math.min(...values)
      }
      return sum/columns
    }
    return {x:span(0),y:span(1),z:span(2)}
  })
  const peaks={hip:0,shoulders:0,left:0,right:0,hood:0,tip:0}
  for(const s of samples)for(const key of Object.keys(peaks) as (keyof typeof peaks)[]){
    peaks[key]=Math.max(peaks[key],Math.abs(s[key]))
  }
  const trace=samples.filter((_,i)=>i%6===0).map(({hem,...s})=>({...s,centerHemX:hem[3*Math.floor(columns/2)]}))
  return {peaks,strides,trace}
}

it('stabilise le haut du corps tout en conservant le débattement de l’ourlet sur quatre foulées',()=>{
  const data=trajectory()
  if(import.meta.env.VITE_CAPE_REPORT)console.log('BALANCE_REPORT='+JSON.stringify(data))
  for(const [part,peak] of Object.entries(data.peaks)){
    expect(peak,part).toBeLessThanOrEqual(part==='hip' ? 1 : .6)
  }
  // Excursions moyennes relevées au même pas sur 13bea49, avant correction.
  const baseline=[
    {x:6.796,y:2.466,z:1.980}, {x:7.646,y:2.442,z:2.250},
    {x:6.784,y:2.427,z:2.196}, {x:7.315,y:2.494,z:1.893},
  ]
  data.strides.forEach((s,i)=>{
    for(const axis of ['x','y','z'] as const){
      expect(s[axis],axis+' foulée '+(i+1)).toBeGreaterThanOrEqual(baseline[i][axis]*2/3)
    }
  })
})
