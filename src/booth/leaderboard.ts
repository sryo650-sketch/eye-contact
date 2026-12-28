export interface Solo { mode: 'solo'; id: string; tag: string; score: number; level: number; nerve?: number; hard?: boolean; distance?: number }
export interface Duel { mode: 'duel'; id: string; rounds: [number, number] }
export type Result = Solo | Duel
interface Board { top: Solo[]; last: Result | null }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const empty = (): Board => ({ top: [], last: null })
const prefix = 'the-eye:day:'

export function localDay(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}

function isSolo(item: Partial<Solo> | null): item is Solo {
  return item?.mode === 'solo' && typeof item.id === 'string' && typeof item.tag === 'string'
    && Number.isSafeInteger(item.score) && Number.isSafeInteger(item.level)
}

export function validDistance(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
}

function checked(run: Solo): Solo {
  // Un score dont seule la distance est abîmée reste classé.
  if (!validDistance(run.distance)) delete run.distance
  return run
}

function decode(raw: string | null): Board {
  if (!raw) return empty()
  try {
    const { top, last } = JSON.parse(raw)
    const duel = last?.mode === 'duel' && Array.isArray(last.rounds) && last.rounds.length === 2
      && last.rounds.every(Number.isSafeInteger)
    return { top: Array.isArray(top) ? top.filter(isSolo).slice(0, 10).map(checked) : [],
      last: duel ? last : isSolo(last) ? checked(last) : null }
  } catch { return empty() }
}

export function rank(top: Solo[], score: number) {
  return 1 + top.filter(row => row.score >= score).length
}

export class Leaderboard {
  private cache = new Map<string, Board>()
  private localOnly = false
  constructor(private store: () => Store, private day = localDay) {}
  today() { return this.day() }
  read(day = this.today()): Board {
    if (!this.localOnly) {
      try { this.cache.set(day, decode(this.store().getItem(prefix + day))) }
      catch { this.localOnly = true }
    }
    return this.cache.get(day) ?? empty()
  }
  private write(day: string, board: Board) {
    this.cache.set(day, board)
    if (this.localOnly) return
    try {
      if (!board.last && !board.top.length) this.store().removeItem(prefix + day)
      else this.store().setItem(prefix + day, JSON.stringify(board))
    } catch { this.localOnly = true }
  }
  record(result: Result, day = this.today()) {
    this.write(day, { ...this.read(day), last: result })
  }
  submit(result: Solo, tag: string, day: string) {
    const board = this.read(day)
    if (!/^[A-Z]{3}$/.test(tag) || board.last?.id !== result.id) return false
    const signed = { ...result, tag }
    const top = [...board.top.filter(row => row.id !== result.id), signed]
      .sort((a, b) => b.score - a.score).slice(0, 10)
    this.write(day, { last: signed, top })
    return true
  }
  clear() { this.write(this.today(), empty()) }
}

export const liveBoard = () => new Leaderboard(() => window.localStorage)
