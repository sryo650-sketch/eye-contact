import { describe, expect, it } from 'vitest'
import { eyePose, fearPose, vascularCue } from '../src/render/eye'

describe('Pose du globe', () => {
  it('pivote du dos vers la face et dirige le regard des deux côtés', () => {
    const back = eyePose(0, 0, 0, 0)
    const side = eyePose(.5, 0, 0, 0)
    expect(back.orbit).toBe(Math.PI)
    expect(side.orbit).toBeCloseTo(back.orbit / 2)
    expect(eyePose(1, -.38, 0, 0).yaw).toBeCloseTo(-.38)
    expect(eyePose(1, .38, 0, 0).yaw).toBeCloseTo(.38)
  })
  it('porte l’indice sur les vaisseaux et borne le frisson à 1,8 degré', () => {
    const back = eyePose(0, 0, 0, 0)
    const cue = eyePose(0, 0, .8, 0)
    expect(cue.yaw).toBe(back.yaw)
    expect(cue.pupil).toBe(back.pupil)
    expect(cue.cue).toBeGreaterThan(0)
    expect(vascularCue(0, 1)).toEqual({ pulse: 0, shiver: 0 })
    for (let i=0; i<=100; i++) {
      expect(Math.abs(vascularCue(i/100, 1).shiver)).toBeLessThanOrEqual(1.8 * Math.PI / 180)
    }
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
  it('rapproche les crêtes de pulsation au cours de la même fenêtre sûre', () => {
    const peaks: number[] = []
    let before = 0, previous = 0
    for (let ms = 1; ms < 650; ms++) {
      const progress = ms / 650
      const envelope = progress * (2 - progress)
      const current = vascularCue(envelope, 1).pulse
      if (previous > before && previous > current) peaks.push(ms - 1)
      before = previous
      previous = current
    }
    expect(peaks.length).toBeGreaterThanOrEqual(3)
    expect(peaks[2] - peaks[1]).toBeLessThan(peaks[1] - peaks[0])
  })
})
