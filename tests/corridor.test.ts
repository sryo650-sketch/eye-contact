import { describe, expect, it } from 'vitest'
import { idlePose, nextGesture } from '../src/render/attract'
import { chaseCamera, projectWorld, projectEye } from '../src/render/chase'
import { bootPlacement, clothAfterStop, footfall, phaseAt, strideLength } from '../src/render/gait'
import { SPEED } from '../src/engine/settings'

describe('Mise en scène du couloir', () => {
  it('suit le retardataire et conserve la taille du personnage suivi', () => {
    for (const m of [0,20,40,60,95,100]) {
      const cam=chaseCamera([100,m])
      const p=projectWorld(1920,1080,.48,0,m/100,cam)
      expect(cam.follow).toBeCloseTo(m/100-.16)
      expect(p.scale).toBeCloseTo(.8)
      expect(Math.abs(p.y-.84*1080)).toBeLessThanOrEqual(1.41)
    }
    expect(chaseCamera([0,100])).toEqual(chaseCamera([0,20]))
    expect(chaseCamera([20])).toMatchObject({ follow:.2, back:.4 })
  })
  it('limite la montée du meneur à 110 pixels en deux secondes en 1080p', () => {
    for(const lane of [-.48,.48]) {
      const cam=chaseCamera([0,32])
      const start=projectWorld(1920,1080,lane,0,0,cam)
      const end=projectWorld(1920,1080,lane,0,.32,cam)
      expect(start.y-end.y).toBeGreaterThan(0)
      expect(start.y-end.y).toBeLessThan(110)
      expect(start.x).toBeGreaterThan(150)
      expect(start.x).toBeLessThan(1770)
    }
  })
  it('garde le meneur lisible et le globe au-dessus du couloir à tout écart', () => {
    for (let rear=0;rear<=100;rear+=2) for (let front=rear;front<=100;front+=2) {
      const cam=chaseCamera([front,rear])
      const p=projectWorld(1920,1080,-.48,0,front/100,cam)
      const eye=projectEye(1920,1080,cam,0)
      expect(.26*p.scale).toBeGreaterThan(.09)
      expect(eye.y+eye.diameter/2).toBeLessThan(p.y-.28*1080*p.scale)
      expect(eye.y+eye.diameter/2).toBeLessThan(projectWorld(1920,1080,0,0,1,cam).y)
    }
  })
  it('alterne les appuis et ancre chaque semelle sur une dalle pendant sa demi-foulée', () => {
    for(const leg of [0,1]){
      const strike=(1.75+leg/2)*strideLength
      const first=footfall(strike,leg)
      expect(first.depth).toBeCloseTo((strike+strideLength/4)/100)
      for(const fraction of [.1,.25,.49]) {
        const foot=footfall(strike+strideLength*fraction,leg)
        expect(foot.depth).toBeCloseTo(first.depth)
        expect(foot.lift).toBe(0)
        expect(footfall(strike+strideLength*fraction,1-leg).lift).toBeGreaterThan(0)
      }
    }
  })
  it('part pieds joints et déroule le talon avant le décollage sur un cycle de 960 ms', () => {
    expect(strideLength/SPEED).toBeCloseTo(960)
    for (const leg of [0,1]) expect(footfall(0,leg).depth).toBeCloseTo(0)
    const contact=footfall((1.75+.48)*strideLength,0)
    expect(contact.heel).toBeGreaterThan(.9)
    expect(contact.lift).toBe(0)
    expect(footfall(2.5*strideLength,0).lift).toBeCloseTo(1)
  })
  it('laisse rebondir la cape et termine son amorti en 260 ms', () => {
    expect(clothAfterStop(0)).toBe(1)
    expect(clothAfterStop(120)).toBeLessThan(0)
    expect(Math.abs(clothAfterStop(240))).toBeLessThan(.01)
    expect(clothAfterStop(260)).toBeCloseTo(0)
    expect(clothAfterStop(1000)).toBeCloseTo(0)
  })
  it('range les bottes l’une après l’autre à toute phase, puis les garde au sol', () => {
    for (let distance=0;distance<=100;distance+=.5) {
      const support=phaseAt(distance)%1<.5 ? 0 : 1
      expect(bootPlacement(distance,support,false,130,1,true).depth).toBeCloseTo(footfall(distance,support).depth)
      expect(bootPlacement(distance,1-support,false,130,1,false).depth).toBeCloseTo(distance/100)
      for (const leg of [0,1]) {
        expect(bootPlacement(distance,leg,true,100,0,false).depth).toBeCloseTo(footfall(distance,leg).depth)
        const rest=bootPlacement(distance,leg,false,260,1,leg===support)
        expect(rest.depth).toBeCloseTo(distance/100)
        expect(rest.lift).toBeCloseTo(0)
        expect(rest.heel).toBe(0)
      }
    }
  })
  it('propose six séquences, exclut la précédente et fait varier leur durée', () => {
    const names=new Set<string>()
    for(let i=0;i<6;i++) {
      const first=nextGesture(undefined,()=>(i+.5)/6)
      names.add(first.name)
      for(let j=0;j<5;j++) expect(nextGesture(first.name,()=>(j+.5)/5).name).not.toBe(first.name)
      const choices=[(i+.5)/6,.99,.9,.5,.5]
      expect(nextGesture(undefined,()=>choices.shift()!).duration).toBeGreaterThan(first.duration)
      if(first.name==='rest') expect(idlePose(first,0,100)).toEqual(idlePose(first,.7,1300))
    }
    expect(names.size).toBe(6)
  })
})
