import { describe, expect, it } from 'vitest'
import { firstEye, nextEye, chooseTurn, type Turn } from '../src/engine/eye'
import { start, advance } from '../src/engine/game'
import { eyePose } from '../src/render/eye'

describe('Sens des retournements', () => {
  it('tire les quatre côtés avec des axes obliques et exclut le dernier sans retirer', () => {
    const sides = ['left', 'right', 'up', 'down']
    for (const [i, side] of sides.entries()) {
      const turn = chooseTurn(undefined, () => (i + .4) / 4)
      expect(turn.side).toBe(side)
      expect(Math.abs(turn.tilt) * 180 / Math.PI).toBeGreaterThanOrEqual(5)
      const others = [0, .5, 1].map(draw => chooseTurn(turn, () => draw).side)
      expect(others).toEqual(sides.filter(s => s !== side))
      const pose = eyePose(.5, 0, 0, 0, turn)
      const x = Math.sin(pose.orbit) * Math.cos(pose.bearing)
      const y = Math.sin(pose.orbit) * Math.sin(pose.bearing)
      expect([ -x, x, y, -y ][i]).toBeGreaterThan(.97)
    }
  })

  it('enchaîne vrais pivots et feintes sans répétition, même avec un hasard constant', () => {
    let e = firstEye(() => 0, 5)
    let last: Turn | undefined
    const events = new Set<string>()
    for (let i = 0; i < 50; i++) {
      e = nextEye(e, 5, () => i % 4 === 0 ? 0 : .8)
      if (e.lid === 'opening' || e.lid === 'fake') {
        expect(e.turn!.side).not.toBe(last?.side)
        last = e.turn
        events.add(e.lid)
      } else expect(e.turn).toEqual(last)
    }
    expect(events).toEqual(new Set(['opening', 'fake']))
  })

  it('conserve le dernier sens après une prise en duel et entre deux niveaux', () => {
    const random = () => 0
    const turn = chooseTurn(undefined, random)
    for (const mode of ['solo', 'duel'] as const) {
      const g = start(mode, random)
      g.eye.turn = turn
      g.stage = mode === 'duel' ? 'scare' : 'between'
      g.pause = 1
      const resumed = advance(g, 1, new Set(), random).game
      expect(resumed.eye.turn).toEqual(turn)
      const moved = advance(resumed, mode === 'duel' ? 300 + 2250 : 1200, new Set(), random).game
      expect(moved.eye.lid).toBe('opening')
      expect(moved.eye.turn!.side).not.toBe(turn.side)
    }
  })
})
