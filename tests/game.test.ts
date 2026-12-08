import { describe, expect, it } from 'vitest'
import { advance, meters, release, score, start, type Game } from '../src/engine/game'
import { firstEye, nextEye, openness } from '../src/engine/eye'
import { Keyboard } from '../src/engine/keyboard'
import { levelParams } from '../src/engine/settings'

const min = () => 0
const max = () => 1
const run = (g: Game, ms: number, ...keys: string[]) => advance(g, ms, new Set(keys), min).game
const solo = () => start('solo', min)
const duel = () => start('duel', min)
const openAt = 1200 + 690

describe('Cycle et réglages du prototype', () => {
  it('enchaîne les quatre états sur une horloge simulée', () => {
    let g = run(solo(), 1199)
    expect(g.eye.lid).toBe('closed')
    g = run(g, 1)
    expect(g.eye.lid).toBe('opening')
    g = run(g, 345)
    expect(openness(g.eye)).toBeCloseTo(0.5 ** 1.6)
    g = run(g, 345)
    expect(openness(g.eye)).toBe(1)
    g = run(g, 1100)
    expect(g.eye.lid).toBe('closing')
    g = run(g, 250)
    expect(g.eye).toMatchObject({ lid: 'closed', duration: 2250, elapsed: 0 })
  })
  it('respecte les plages et les bornes de difficulté', () => {
    expect(firstEye(max).duration).toBe(1800)
    expect(levelParams(1)).toEqual({ sleep: [2250, 3420], warn: 690, stare: [1100, 1520], grace: 375, fakes: 0 })
    expect(levelParams(99)).toEqual({ sleep: [700, 1400], warn: 220, stare: [1100, 2600], grace: 90, fakes: 0.45 })
  })
  it('réduit la tolérance de 45 ms par niveau et atteint son plancher au niveau 8', () => {
    expect(Array.from({ length: 9 }, (_, i) => levelParams(i + 1).grace))
      .toEqual([375, 330, 285, 240, 195, 150, 105, 90, 90])
  })
  it('réserve le tressaillement au niveau 3 et aux tirages éligibles', () => {
    expect(nextEye(firstEye(min, 2), 2, min).lid).toBe('opening')
    expect(nextEye(firstEye(() => 0.12, 3), 3, min).lid).toBe('opening')
    const g = { ...solo(), level: 3, eye: firstEye(min, 3) }
    const fake = run(g, 1325, ' ')
    expect(fake.eye.lid).toBe('fake')
    expect(openness(fake.eye)).toBeCloseTo(0.5)
    const closed = run(fake, 125, ' ')
    expect(closed.eye).toMatchObject({ lid: 'closed', elapsed: 0, duration: 400 })
    expect(closed.players[0].distance).toBeCloseTo(23.2)
  })
})

describe('Déplacement, tolérance et niveaux', () => {
  it('avance uniquement touche tenue et conserve l’état source', () => {
    const initial = solo()
    const g = run(initial, 1000, ' ')
    expect(run(g, 100).players[0].distance).toBe(16)
    expect(initial.players[0].distance).toBe(0)
    expect(initial.eye.elapsed).toBe(0)
  })
  it('accorde toute la tolérance après ouverture complète', () => {
    const atGrace = run(solo(), openAt + 375, ' ')
    expect(atGrace.stage).toBe('play')
    expect(run(atGrace, 1).stage).toBe('play')
    const caught = run(atGrace, 1, ' ')
    expect(caught.stage).toBe('scare')
    expect(run(caught, 1699).stage).toBe('result')
  })
  it('détecte une nouvelle pression pendant le regard sans gain de mètres', () => {
    const watching = run(solo(), openAt + 380)
    const g = run(watching, 1, ' ')
    expect(g.stage).toBe('scare')
    expect(score(g)).toBe(0)
  })
  it('calcule les niveaux terminés et les mètres cumulés', () => {
    let g = solo()
    g.players[0].distance = 99
    g = run(g, 62.5, ' ')
    expect(g.stage).toBe('between')
    expect(meters(g)).toBe(100)
    g = run(g, 1500)
    expect(g.level).toBe(2)
    expect(g.players[0].distance).toBe(0)
    expect(score(run(g, 750, ' '))).toBe(1512)
  })
  it('ignore les répétitions et relâche les touches à la perte de focus', () => {
    const keys = new Keyboard()
    expect(keys.press('a', false)).toBe(true)
    expect(keys.press('a', false)).toBe(false)
    expect(keys.press('a', true)).toBe(false)
    keys.press('l', false)
    keys.clear()
    expect(keys.down.size).toBe(0)
    expect(keys.press('a', true)).toBe(false)
    keys.press('a', false)
    keys.release('a')
    expect(keys.down.size).toBe(0)
  })
})

describe('Duel', () => {
  it('fige les deux joueurs puis exige le relâchement du joueur pris', () => {
    let g = run(duel(), 1000, 'a', 'l')
    g = run(g, openAt + 376 - 1000, 'a')
    expect(g.seen).toEqual([0])
    expect(g.players.map(p => p.distance)).toEqual([0, 16])
    const frozen = run(g, 700, 'l')
    expect(frozen.players).toEqual(g.players)
    expect(frozen.eye).toEqual(g.eye)
    g = run(frozen, 399, 'a')
    expect(g.eye.lid).toBe('closing')
    expect(run(g, 100, 'a').players[0].distance).toBe(0)
    g = run(release(g, 'a'), 100, 'a')
    expect(g.players[0].distance).toBeCloseTo(1.6)
  })
  it('traite les deux touches vues dans la même image', () => {
    const g = run(duel(), openAt + 376, 'a', 'l')
    expect(g.seen).toEqual([0, 1])
    expect(g.players.every(p => p.blocked && p.distance === 0)).toBe(true)
  })
  it('accepte le relâchement pendant la peur sans progression anticipée', () => {
    const g = release(run(duel(), openAt + 376, 'a'), 'a')
    expect(run(g, 1099, 'a').players[0].distance).toBe(0)
    expect(run(g, 1199, 'a').players[0].distance).toBeCloseTo(1.6)
  })
  it.each([{ winners: [0, 0] }, { winners: [1, 0, 1] }])('termine uniquement à deux victoires ($winners)', ({ winners }) => {
    let g = duel()
    for (const [i, winner] of winners.entries()) {
      g.players[winner].distance = 99
      g = run(g, 62.5, g.players[winner].key)
      expect(g.stage).toBe('between')
      g = run(g, i === winners.length - 1 ? 1700 : 1800)
      expect(g.stage).toBe(i === winners.length - 1 ? 'result' : 'play')
    }
    expect(g.players[g.winner].wins).toBe(2)
  })
})
