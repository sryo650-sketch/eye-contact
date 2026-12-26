import { expect, it } from 'vitest'
import { Flame } from '../src/render/flame'

it('anime deux flammes indépendantes au repos, avec un flux doux et borné',()=>{
  const first=new Flame(0), second=new Flame(1)
  let low=Infinity,high=0,previous=.9,jump=0,difference=0
  let left=0,right=0,short=Infinity,tall=0
  for(let i=0;i<=3600;i++){
    const time=i*1000/60
    const a=first.update(time,25,false,false), b=second.update(time,25,false,false)
    low=Math.min(low,a.intensity,b.intensity)
    high=Math.max(high,a.intensity,b.intensity)
    if(i>0)jump=Math.max(jump,Math.abs(a.intensity-previous))
    previous=a.intensity
    difference+=Math.abs(a.tip-b.tip)
    left=Math.min(left,a.tip); right=Math.max(right,a.tip)
    short=Math.min(short,a.height); tall=Math.max(tall,a.height)
  }
  expect(high/low-1).toBeLessThanOrEqual(.15)
  expect(jump).toBeLessThan(.015)
  expect(difference/3601).toBeGreaterThan(.5)
  expect(left).toBeLessThan(-1)
  expect(right).toBeGreaterThan(1)
  expect(tall-short).toBeGreaterThan(2)
  expect(tall+1.46).toBeLessThan(13)
})

it('retarde l’inclinaison opposée à la cage, se redresse et s’éteint à la prise',()=>{
  for(const direction of [-1,1]){
    const still=new Flame(0), moving=new Flame(0)
    let first=0,peak=0
    for(let ms=0;ms<=900;ms+=10){
      const base=still.update(ms,0,false,false)
      const fire=moving.update(ms,direction*Math.min(300,ms)*.04,ms<=300,false)
      const offset=direction*(base.tip-fire.tip)
      expect(fire.intensity).toBe(base.intensity)
      if(ms===10)first=offset
      if(ms===300)peak=offset
      if(ms===310)expect(offset).toBeGreaterThan(.2)
      if(ms===900)expect(Math.abs(offset)).toBeLessThan(.002)
    }
    expect(first).toBeGreaterThan(0)
    expect(peak).toBeGreaterThan(first)
    const stone=moving.update(920,0,false,true)
    expect(stone.intensity).toBe(0)
    expect(stone.height).toBe(0)
    expect(moving.update(1100,0,false,true)).toEqual(stone)
  }
})
