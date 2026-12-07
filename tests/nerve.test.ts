import { describe, expect, it } from 'vitest'
import { advance, nervePercent, score, start, type Game } from '../src/engine/game'
import { nerveLabel } from '../src/render/ranking'
import { firstEye } from '../src/engine/eye'

const min = () => 0
const solo = () => start('solo', min)
const run = (g: Game, ms: number, move = false) => advance(g, ms, new Set(move ? [' '] : []), min).game

describe('Score Nerve', () => {
  it.each([[0, 0], [300, 25], [1200, 100]])('mesure %i ms de mouvement sur 1200 ms sûres', (moving, expected) => {
    const g = run(run(solo(), 1200 - moving), moving, true)
    expect(nervePercent(g)).toBe(expected)
    expect(g.nerve.safeMs).toBe(1200)
    expect(g.nerve.movingMs).toBe(moving)
  })

  it('exclut ouverture, tolérance, regard et fermeture même si le joueur avance', () => {
    const g = run(solo(), 600, true)
    const open = run(run(g, 600), 690 + 205, true)
    const closing = run(open, 1100 - 205)
    const next = run(closing, 250, true)
    expect(next.eye.lid).toBe('closed')
    expect(next.nerve.safeMs).toBe(1200)
    expect(next.nerve.movingMs).toBe(600)
    expect(g.nerve.safeMs).toBe(600)
  })

  it('compte le tressaillement au numérateur et au dénominateur', () => {
    const g = run({ ...solo(), level: 3, eye: firstEye(min, 3) }, 1200)
    expect(g.eye.lid).toBe('fake')
    const next = run(run(g, 100), 150, true)
    expect(next.nerve).toMatchObject({ safeMs: 1450, movingMs: 150 })
    expect(nervePercent(next)).toBe(10)
  })

  it('arrondit chaque bonus séparément et pondère le Nerve affiché jusqu’à la prise', () => {
    let g = solo()
    for (let level = 1; level <= 2; level++) {
      g = run(g, 125)
      g.players[0].distance = 99
      g = run(g, 62.5, true)
      expect(score(g)).toBe(level * 1167)
      expect(nervePercent(g)).toBe(33)
      g = run(g, g.pause)
    }
    // La première feinte est déjà planifiée ; choisir le repos qui la suit.
    const draws = [.5, 0, 1, 1]
    g = advance(g, 1200, new Set([' ']), () => draws.shift()!).game
    const still = new Set<string>()
    g = advance(g, 250 + 1200 + 570 + 200, still, () => 1).game
    expect(g.eye.lid).toBe('open')
    g = run(g, 1701, true)
    expect(g.stage).toBe('result')
    expect(score(g)).toBe(2 * 1167 + 19)
    expect(nervePercent(g)).toBe(Math.round(100 * (125 + 1200) / (375 + 1200 + 250 + 1200)))
  })

  it('distingue un score E1 sans mesure du Nerve nul ou maximal', () => {
    expect(nerveLabel(undefined)).toBe('—')
    expect(nerveLabel(0)).toBe('0%')
    expect(nerveLabel(84)).toBe('84%')
    expect(nerveLabel(100)).toBe('100%')
  })
})
