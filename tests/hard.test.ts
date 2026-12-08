import { describe, expect, it, vi } from 'vitest'
import { advance, score, start } from '../src/engine/game'
import { Leaderboard, type Solo } from '../src/booth/leaderboard'
import { addHardBadge } from '../src/render/ranking'

const fixed = () => .5

describe('Solo HARD', () => {
  it('utilise H et le même cycle que le solo normal', () => {
    const hard = start('hard', fixed)
    expect(hard.eye).toEqual(start('solo', fixed).eye)
    expect(advance(hard, 500, new Set([' ']), fixed).game.players[0].distance).toBe(0)
    expect(advance(hard, 500, new Set(['h']), fixed).game.players[0].distance).toBe(8)
    expect(start('duel', fixed, undefined, ['d', 'arrowright']).players.map(p => p.key)).toEqual(['d', 'arrowright'])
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
