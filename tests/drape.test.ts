import { expect, it } from 'vitest'
import { SPEED } from '../src/engine/settings'
import { drape, fringe, hem, restElbow, restWrist, shoulder, sleevePoint } from '../src/render/drape'

type Pose = ReturnType<typeof drape>

// Même matrice que le masque de la cape, puis inclinaison autour du bassin.
function clothPoint(p:Pose, x:number, y:number) {
  const [a,b,c,d,e,f]=p.cape
  const u=a*x+c*y+e, v=b*x+d*y+f
  const worldY=p.bodyY-33+u*Math.sin(p.lean)+(v+33)*Math.cos(p.lean)
  return {u,v,worldY}
}

function measures() {
  const min=Array(8).fill(Infinity), max=Array(8).fill(-Infinity)
  function record(index:number, value:number) {
    min[index]=Math.min(min[index],value)
    max[index]=Math.max(max[index],value)
  }
  function sample(p:Pose) {
    const [sx,sy]=sleevePoint(p,shoulder.x,shoulder.y)
    const [ex,ey]=sleevePoint(p,restElbow.x,restElbow.y)
    record(0,Math.hypot(sx-ex,sy-ey))
    record(1,Math.hypot(p.wrist.x-ex,p.wrist.y-ey))
    // Mesurer avant les effilochures, dans le buste puis à l’écran.
    for(let i=0;i<3;i++){
      const top=clothPoint(p,[-12,0,12.5][i],shoulder.y)
      const bottom=clothPoint(p,(i-1)*23.8,hem)
      record(2+i,bottom.v-top.v)
      record(5+i,bottom.worldY-top.worldY)
    }
  }
  function check() {
    const labels=['bras','avant-bras','gauche','milieu','droite','gauche projetée','milieu projeté','droite projetée']
    labels.forEach((name,i)=>{
      expect(min[i],name).toBeGreaterThan(0)
      expect(max[i]/min[i]-1,name).toBeLessThanOrEqual(i<2 ? .01 : .03)
    })
  }
  return {sample,check}
}

it('garde le bras et l’avant-bras à 1 % et les trois hauteurs de cape à 3 % sur une foulée',()=>{
  const travel=measures()
  for(const start of [8,32,56,80]){
    for(let ms=0;ms<960;ms++)travel.sample(drape(start+ms*SPEED,true,200+ms,0,0))
  }
  travel.check()
})

it('tient les mêmes tolérances pendant les 260 ms de chaque arrêt, quelle que soit la phase',()=>{
  const stops=measures()
  let lowest=-Infinity
  for(let phase=0;phase<960;phase++){
    const distance=46.08+phase*SPEED
    for(let age=0;age<=260;age++){
      const pose=drape(distance,false,age,1,1)
      stops.sample(pose)
      for(const [x,dy] of fringe)lowest=Math.max(lowest,clothPoint(pose,x,hem+dy).worldY)
    }
  }
  stops.check()
  expect(lowest).toBeLessThan(0)
})

it('entraîne le poignet par la manche et laisse la cape finir son mouvement après le bras',()=>{
  const walking=drape(46.08,true,200,0,0)
  const halfway=drape(46.08,false,100,1,1)
  const rest=drape(46.08,false,260,1,1)
  expect(walking.elbow.x).not.toBeCloseTo(rest.elbow.x)
  expect(sleevePoint(walking,restWrist.x,restWrist.y)).toEqual([walking.wrist.x,walking.wrist.y])
  expect(halfway.wrist).toEqual(restWrist)
  expect(halfway.cape[2]).not.toBeCloseTo(0,5)
  expect(rest.cape[2]).toBeCloseTo(0)
  expect(rest.pendulum).toBeCloseTo(0)
})
