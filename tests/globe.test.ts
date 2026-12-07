import { describe, expect, it } from 'vitest'
import { eyePose, fearPose } from '../src/render/eye'

describe('Pose du globe', () => {
  it('pivote du dos vers la face et dirige le regard des deux côtés', () => {
    const back = eyePose(0, 0, 0, 0)
    const side = eyePose(.5, 0, 0, 0)
    expect(back.yaw).toBeGreaterThan(2.9)
    expect(side.yaw).toBeCloseTo(back.yaw / 2)
    expect(eyePose(1, -.38, 0, 0).yaw).toBeCloseTo(-.38)
    expect(eyePose(1, .38, 0, 0).yaw).toBeCloseTo(.38)
  })
  it('dilate la pupille pendant l’indice en gardant le globe retourné', () => {
    const back = eyePose(0, 0, 0, 0)
    const cue = eyePose(0, 0, 1, 0)
    expect(cue.yaw).toBe(back.yaw)
    expect(cue.pupil).toBeGreaterThan(back.pupil)
    expect(eyePose(1, 0, 0, 0).pupil).toBeLessThan(back.pupil)
    expect(eyePose(0, 0, 0, 1250).pupil).toBeGreaterThan(back.pupil)
  })
  it('commence la peur en tête d’épingle puis dilate la pupille et étend les vaisseaux', () => {
    const first = fearPose(0, 0)
    const middle = fearPose(300, 300)
    const final = fearPose(800, 800)
    expect(first.pupil).toBeLessThan(.06)
    expect(middle.pupil).toBeGreaterThan(first.pupil)
    expect(final.pupil).toBeGreaterThan(.8)
    expect(first.blood).toBe(0)
    expect(middle.blood).toBeGreaterThan(0)
    expect(middle.blood).toBeLessThan(final.blood)
    expect(final.blood).toBe(1)
  })
})
