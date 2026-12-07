import { describe, expect, it } from 'vitest'
import { Leaderboard, localDay, rank, type Solo } from '../src/booth/leaderboard'

function setup() {
  let day = '2026-12-07'
  const entries = new Map<string, string>()
  const store = {
    getItem: (k: string) => entries.get(k) ?? null,
    setItem: (k: string, v: string) => { entries.set(k, v) },
    removeItem: (k: string) => { entries.delete(k) },
  }
  return { entries, store, board: new Leaderboard(() => store, () => day), tomorrow: () => { day = '2026-12-08' } }
}
const run = (score: number): Solo => ({ mode: 'solo', id: String(score), level: 1, score, tag: '' })
function submit(board: Leaderboard, score: number) {
  const result = run(score)
  board.record(result)
  return board.submit(result, 'EYE', board.today())
}

describe('Classement local du stand', () => {
  it('trie les scores et limite le classement aux dix premiers', () => {
    const { board, store } = setup()
    for (let n = 0; n < 12; n++) submit(board, (n * 7) % 12)
    const scores = board.read().top.map(s => s.score)
    expect(scores).toEqual([11,10,9,8,7,6,5,4,3,2])
    expect(rank(board.read().top, 2)).toBe(11)
    expect(new Leaderboard(() => store, board.today.bind(board)).read().top).toHaveLength(10)
  })
  it('conserve la dernière partie même hors classement ou en duel', () => {
    const { board } = setup()
    submit(board, 27)
    board.record(run(0))
    expect(board.read().last).toEqual(run(0))
    const duel = { mode: 'duel' as const, id: 'match', rounds: [1, 2] as [number, number] }
    board.record(duel)
    expect(board.read().last).toEqual(duel)
    expect(board.read().top[0].score).toBe(27)
  })
  it('valide trois lettres et enregistre la même partie une seule fois', () => {
    const { board } = setup()
    board.record(run(8))
    for (const tag of ['A', 'AB1', '<&>', 'ABCD']) expect(board.submit(run(8), tag, board.today())).toBe(false)
    expect(submit(board, 8)).toBe(true)
    expect(submit(board, 8)).toBe(true)
    expect(board.read().top).toHaveLength(1)
  })
  it('change de journée à minuit local, puis efface uniquement le jour courant', () => {
    const { board, tomorrow } = setup()
    expect(localDay(new Date(2026, 11, 8, 0, 0))).toBe('2026-12-08')
    submit(board, 8)
    tomorrow()
    expect(board.read()).toEqual({ last: null, top: [] })
    submit(board, 6)
    board.clear()
    expect(board.read()).toEqual({ last: null, top: [] })
    expect(board.read('2026-12-07').top[0].score).toBe(8)
    expect(board.submit(run(6), 'ABC', board.today())).toBe(false)
  })
  it('reste jouable quand le stockage est inaccessible ou saturé', () => {
    const unavailable = () => { throw new Error('Stockage indisponible') }
    const { store } = setup()
    for (const factory of [unavailable, () => ({ ...store, setItem: unavailable })]) {
      const board = new Leaderboard(factory)
      expect(submit(board, 12)).toBe(true)
      expect(board.read().top[0].score).toBe(12)
      board.clear()
      expect(board.read().top).toEqual([])
    }
  })
  it('tolère une valeur illisible dans le stockage', () => {
    const { board, entries } = setup()
    entries.set('the-eye:day:' + board.today(), '???')
    expect(board.read()).toEqual({ last: null, top: [] })
  })
})
