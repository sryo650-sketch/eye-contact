import { describe, expect, it, vi } from 'vitest'
import { advance, release, score, start } from '../src/engine/game'
import { Keyboard, startMode } from '../src/engine/keyboard'
import { eye, nextEye } from '../src/engine/eye'
import { pupilCueParams } from '../src/engine/settings'
import { playEyePose } from '../src/render/eye'
import { Leaderboard, type Solo } from '../src/booth/leaderboard'
import { addHardBadge } from '../src/render/ranking'

const fixed = () => .5

describe('Solo HARD', () => {
  it('masque les vrais et faux indices à tous les paliers, sans modifier la pose du globe', () => {
    // Au-delà du niveau 9, durée et force de l'indice ont atteint leur plancher.
    for (const level of [1,2,3,4,5,6,7,8,9,10,100]) {
      const { cueLead } = pupilCueParams(level)
      for (const fake of [false, true]) {
        const closed = { ...eye('closed', 1500), plan: { fake, showCue: true } }
        let pulse = 0, shiver = 0
        for (let remaining = cueLead; remaining >= 0; remaining -= 10) {
          const e = { ...closed, elapsed: closed.duration - remaining }
          const hard = playEyePose(e, 0, e.elapsed, level, true)
          const solo = playEyePose(e, 0, e.elapsed, level)
          const quiet = playEyePose({ ...e, plan: undefined }, 0, e.elapsed, level)
          expect(hard).toEqual(quiet)
          expect(hard.cue).toBe(0)
          expect(hard.shiver).toBe(0)
          pulse = Math.max(pulse, solo.cue)
          shiver = Math.max(shiver, Math.abs(solo.shiver))
        }
        expect(pulse).toBeGreaterThan(0)
        expect(shiver).toBeGreaterThan(0)
      }
    }
  })

  it('masque aussi un avertissement qui commence pendant le retour d’une feinte', () => {
    const draws = [.5, 0, 0, .9] // Repos de 400 ms puis vrai pivot.
    const fake = nextEye({ ...eye('closed', 900), plan: { fake: true, showCue: false } }, 3, () => draws.shift()!)
    fake.elapsed = fake.duration - 50
    const hard = playEyePose(fake, 0, 1000, 3, true)
    expect(hard).toEqual(playEyePose({ ...fake, afterFake: undefined }, 0, 1000, 3))
    expect(hard.facing).toBeGreaterThan(0)
    expect(playEyePose(fake, 0, 1000, 3).cue).toBeGreaterThan(0)
  })
  it('réserve le raccourci HARD à H et garde Espace pour le solo à l’accueil', () => {
    const duel = ['a', 'l'] as const
    expect(startMode('h', duel)).toBe('hard')
    expect(startMode(' ', duel)).toBe('solo')
    expect(startMode('a', duel)).toBe('duel')
    expect(startMode('l', duel)).toBe('duel')
    expect(startMode('x', duel)).toBeUndefined()
    expect(advance(start('solo', fixed), 500, new Set(['h']), fixed).game.players[0].distance).toBe(0)
    expect(start('duel', fixed, undefined, ['d', 'arrowright']).players.map(p => p.key)).toEqual(['d', 'arrowright'])
  })
  it('avance à la même vitesse avec H, Espace ou les deux, sur le cycle du solo', () => {
    const hard = start('hard', fixed)
    expect(hard.eye).toEqual(start('solo', fixed).eye)
    const reference = advance(hard, 500, new Set(['h']), fixed)
    expect(reference.game.players[0].distance).toBe(8)
    expect(advance(hard, 500, new Set([' ']), fixed)).toEqual(reference)
    expect(advance(hard, 500, new Set(['h', ' ']), fixed)).toEqual(reference)
  })
  it.each([['h', ' '], [' ', 'h']])('continue après avoir relâché %j et s’arrête au dernier relâchement', (first, last) => {
    const keys = new Keyboard()
    keys.press('h', false)
    keys.press(' ', false)
    let g = advance(start('hard', fixed), 250, keys.down, fixed).game
    keys.release(first)
    g = advance(release(g, first, keys.down), 250, keys.down, fixed).game
    expect(g.players[0].distance).toBe(8)
    keys.release(last)
    g = advance(release(g, last, keys.down), 250, keys.down, fixed).game
    expect(g.players[0].distance).toBe(8)
  })
  it.each([['h', ' '], [' ', 'h']])('reste bloqué après avoir relâché %j tant que l’autre touche est tenue', (first, last) => {
    const g = start('hard', fixed)
    g.players[0].blocked = true
    const down = new Set([last])
    const blocked = advance(release(g, first, down), 250, down, fixed).game
    expect(blocked.players[0]).toMatchObject({ blocked: true, distance: 0 })
    down.clear()
    const ready = release(blocked, last, down)
    expect(ready.players[0].blocked).toBe(false)
    down.add(first)
    expect(advance(ready, 250, down, fixed).game.players[0].distance).toBe(4)
  })
  it('multiplie les niveaux et leurs bonus, arrondit une seule fois puis ajoute les mètres entiers', () => {
    let g = start('hard', fixed)
    for (let level = 1; level <= 2; level++) {
      g = advance(g, 125, new Set(), fixed).game
      g.players[0].distance = 99
      g = advance(g, 62.5, new Set(['h']), fixed).game
      expect(g.nerve.clearedPoints).toBe(1167 * level)
      expect(score(g)).toBe(Math.round(1167 * level * 1.5))
      g = advance(g, g.pause, new Set(), fixed).game
    }
    g = advance(g, 300, new Set(['h']), fixed).game
    expect(score(g)).toBe(3501 + 4)
  })
  it('recharge les deux modes dans le même classement et garde le badge de la dernière partie', () => {
    const data = new Map<string, string>()
    const connect = () => new Leaderboard(() => ({
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => { data.set(key, value) },
      removeItem: key => { data.delete(key) },
    }), () => '2026-12-07')
    const board = connect()
    const old: Solo = { mode: 'solo', id: 'ancien', tag: '', score: 100, level: 1 }
    for (const run of [old, { ...old, id: 'nouveau', hard: true, score: 150 }]) {
      board.record(run)
      expect(board.submit(run, 'ABC', board.today())).toBe(true)
    }
    const saved = connect().read()
    expect(saved.top.map(r => [r.id, r.hard])).toEqual([['nouveau', true], ['ancien', undefined]])
    expect(saved.last).toMatchObject({ hard: true })
  })
  it('affiche le badge uniquement sur un résultat HARD', () => {
    const append = vi.fn()
    const badge = { textContent: '', className: '' }
    vi.stubGlobal('document', { createElement: () => badge })
    try {
      const host = { append } as unknown as Element
      addHardBadge(host)
      addHardBadge(host, false)
      expect(append).not.toHaveBeenCalled()
      addHardBadge(host, true)
      expect(append).toHaveBeenCalledWith(' ', { className: 'hard-badge', textContent: 'HARD' })
    } finally { vi.unstubAllGlobals() }
  })
})
