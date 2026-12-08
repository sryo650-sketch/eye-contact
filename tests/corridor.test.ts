import { describe, expect, it } from 'vitest'
import { idlePose, nextGesture } from '../src/render/attract'
import { chaseCamera, projectWorld, projectEye, footfall, strideLength } from '../src/render/chase'

describe('Mise en scène du couloir', () => {
  it('suit le retardataire et conserve la taille du personnage suivi', () => {
    for (const m of [0,20,40,60,95,100]) {
      const cam=chaseCamera([100,m])
      const p=projectWorld(1920,1080,.48,0,m/100,cam)
      expect(cam.follow).toBe(m/100)
      expect(p.scale).toBeCloseTo(1)
      expect(Math.abs(p.y-.925*1080)).toBeLessThanOrEqual(1.41)
    }
    expect(chaseCamera([0,100]).back).toBeGreaterThan(chaseCamera([0,20]).back)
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
      const strike=2*strideLength+leg*strideLength/2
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
