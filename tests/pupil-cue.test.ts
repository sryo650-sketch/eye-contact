import { describe, expect, it } from 'vitest'
import { firstEye, nextEye, pupilCue, type Eye } from '../src/engine/eye'
import { advance, start } from '../src/engine/game'
import { pupilCueParams } from '../src/engine/settings'

describe('Indice de retournement', () => {
  it.each([[1, 650, 1], [5, 450, .6], [8, 300, .3], [18, 250, .3]])(
    'annonce le vrai retournement au niveau %i', (level, lead, strength) => {
      const closed = firstEye(() => .99, level)
      expect(pupilCueParams(level).cueLead).toBe(lead)
      expect(pupilCue({ ...closed, elapsed: closed.duration - lead - 1 }, level)).toBe(0)
      expect(pupilCue({ ...closed, elapsed: closed.duration - lead + 1 }, level)).toBeGreaterThan(0)
      expect(pupilCue({ ...closed, elapsed: closed.duration }, level)).toBeCloseTo(strength)
      const opening = nextEye(closed, level, () => 0)
      expect(opening.lid).toBe('opening')
      expect(pupilCue(opening, level)).toBe(0)
    })
  function plannedFake(level: number, decision: number): Eye {
    const draws = [.5, 0, decision]
    return firstEye(() => draws.shift()!, level)
  }
  it('garde les feintes silencieuses aux niveaux 3 et 4', () => {
    for (const level of [3, 4]) {
      const fake = plannedFake(level, 0)
      expect(fake.plan).toEqual({ fake: true, showCue: false })
      expect(pupilCue({ ...fake, elapsed: fake.duration - 1 }, level)).toBe(0)
    }
  })
  it('donne 550 ms entières avant un vrai pivot après un repos de 400 ms', () => {
    const draws = [.5, 0, 0, .9]
    const twitch = nextEye(plannedFake(3, 0), 3, () => draws.shift()!)
    expect(twitch.duration).toBe(250)
    expect(pupilCue({ ...twitch, elapsed: 100 }, 3)).toBe(0)
    expect(pupilCue({ ...twitch, elapsed: 101 }, 3)).toBeGreaterThan(0)
    const closed = nextEye(twitch, 3, () => 0)
    expect(closed.duration).toBe(400)
    expect(pupilCue(closed, 3)).toBe(pupilCue({ ...twitch, elapsed: 250 }, 3))
    expect(nextEye(closed, 3, () => 0).lid).toBe('opening')
  })
  it('annonce exactement 30 des 100 tirages stratifiés de feintes à partir du niveau 5', () => {
    for (const level of [5, 9]) {
      let signaled = 0
      for (let i = 0; i < 100; i++) {
        const closed = plannedFake(level, i / 100)
        signaled += Number(pupilCue({ ...closed, elapsed: closed.duration - 1 }, level) > 0)
        expect(nextEye(closed, level, () => 1).lid).toBe('fake')
      }
      expect(signaled).toBe(30)
    }
  })
  it('conserve le même indice quelle que soit la découpe des images, sans décaler la prise', () => {
    const initial = start('solo', () => 0)
    const keys = new Set([' '])
    const run = (g: typeof initial, dt: number) => advance(g, dt, keys, () => 0).game
    const a = run(initial, 1000)
    const b = run(run(initial, 550), 450)
    expect(a.eye).toEqual(b.eye)
    expect(pupilCue(a.eye, 1)).toBeGreaterThan(0)
    expect(a.nerve.movingMs).toBe(1000)
    expect(run(a, 200 + 690 + 205).stage).toBe('play')
    expect(run(a, 200 + 690 + 206).stage).toBe('scare')
  })
})
