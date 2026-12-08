import { describe, expect, it } from 'vitest'
import { idlePose, nextGesture } from '../src/render/attract'
import { project } from '../src/render/corridor'

describe('Mise en scène du couloir', () => {
  it('place les deux voies sur les mêmes joints et les rapproche au loin', () => {
    const near=project(1920,1080,-.48,0,0)
    const left=project(1920,1080,-.48,0,.5)
    const right=project(1920,1080,.48,0,.5)
    const end=project(1920,1080,-.48,0,1)
    expect(left.y).toBe(right.y)
    expect(left.x+right.x).toBeCloseTo(1920)
    expect(near.x).toBeLessThan(left.x)
    expect(left.x).toBeLessThan(end.x)
    expect(end.y).toBeLessThan(left.y)
    expect(end.scale).toBeLessThan(near.scale)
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
