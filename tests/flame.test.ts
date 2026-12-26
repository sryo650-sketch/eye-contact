import { expect, it } from 'vitest'
import { Flame } from '../src/render/flame'

it('garde deux flammes verticales au repos, avec un souffle indépendant et de rares bouffées',()=>{
  const first=new Flame(0), second=new Flame(1)
  let low=Infinity,high=0,previous=.9,jump=0,difference=0
  let tilt=0,gusts=0,short=Infinity,tall=0
  for(let i=0;i<=3600;i++){
    const time=i*1000/60
    const a=first.update(time,25,false,false), b=second.update(time,25,false,false)
    low=Math.min(low,a.intensity,b.intensity)
    high=Math.max(high,a.intensity,b.intensity)
    if(i>0)jump=Math.max(jump,Math.abs(a.intensity-previous))
    previous=a.intensity
    difference+=Math.abs(a.height-b.height)
    tilt=Math.max(tilt,Math.abs(a.tip),Math.abs(b.tip))
    short=Math.min(short,a.height); tall=Math.max(tall,a.height)
    if(a.agitation>.8)gusts++
  }
  expect(high/low-1).toBeLessThanOrEqual(.15)
  expect(jump).toBeLessThan(.015)
  expect(difference/3601).toBeGreaterThan(.2)
  expect(tilt).toBe(0)
  expect(gusts).toBeGreaterThan(0)
  expect(gusts/3601).toBeLessThan(.15)
  expect(tall-short).toBeGreaterThan(1.5)
  expect(tall+1.5).toBeLessThan(13)
})

it('réagit avec retard à l’accélération de la cage et amortit le retour dans les deux sens',()=>{
  for(const direction of [-1,1]){
    const moving=new Flame(0)
    const lean=(ms:number)=>{
      const t=Math.min(300,ms)*.001
      return direction*moving.update(ms,direction*150*t*t/2,ms<=300,false).tip
    }
    const samples=Array.from({length:121},(_,i)=>lean(10*i))
    expect(samples[1]).toBeGreaterThan(0)
    expect(samples[1]).toBeLessThan(.01)
    expect(samples[30]).toBeGreaterThan(.3)
    expect(samples[31]).toBeGreaterThan(.2)
    expect(Math.max(...samples.map(Math.abs))).toBeLessThan(.6)
    expect(samples[50]).toBeLessThan(0)
    expect(Math.abs(samples[90])).toBeLessThan(.015)
    expect(Math.abs(samples[120])).toBeLessThan(.002)
  }
})

it.each([30,60,144])('dissipe 95 % du surcroît d’agitation en 600 ms à %i images/s',fps=>{
  const still=new Flame(0), moving=new Flame(0)
  let peak=0,remaining=0
  for(let i=0;i<=1.6*fps;i++){
    const ms=i*1000/fps
    const base=still.update(ms,0,false,false)
    const fire=moving.update(ms,0,i<=fps,false)
    expect(fire.intensity).toBe(base.intensity)
    remaining=fire.agitation-base.agitation
    if(i===fps)peak=remaining
  }
  expect(peak).toBeGreaterThan(.4)
  expect(remaining/peak).toBeCloseTo(.05,2)
})

it('éteint la lampe dès la pétrification et ne conserve aucune impulsion à la reprise',()=>{
  const flame=new Flame(1)
  flame.update(0,0,true,false)
  expect(flame.update(20,1,true,false).tip).toBeGreaterThan(0)
  const stone=flame.update(40,1,false,true)
  expect(stone.intensity).toBe(0)
  expect(stone.height).toBe(0)
  expect(flame.update(120,1,false,true)).toEqual(stone)
  expect(flame.update(140,1,false,false)).toEqual(new Flame(1).update(140,1,false,false))
})
