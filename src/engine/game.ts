import { eye, openness, firstEye, nextEye, range, type Eye, type Random, type Turn } from './eye'
import { AFTER_SCARE, BETWEEN, LIGHT, LONG_STARE, SCARE, SNATCH, SPEED, TRACK, levelParams } from './settings'

export type Mode = 'solo' | 'duel'
export type Cue = 'opening' | 'open' | 'closing' | 'scare' | 'level'
interface Player { key: string; distance: number; wins: number; blocked: boolean }
export interface Game {
  mode: Mode
  hard: boolean
  cuts: number
  light: number
  out: boolean
  rests: number
  stage: 'play' | 'scare' | 'between' | 'result'
  level: number
  players: Player[]
  openingsThisRound: number
  normalStaresDue: number
  eye: Eye
  pause: number
  winner: number
  seen: number[]
  nerve: {
    safeMs: number
    movingMs: number
    clearedSafeMs: number
    clearedMovingMs: number
    clearedPoints: number
  }
}

// Coupures prévues à l'entrée d'un niveau. La première est garantie au niveau 3.
function cutsFor(level: number, random: Random) {
  if (level < 3) return 0
  if (level % 5 === 0) return 3
  return level === 3 || random() < .5 ? 1 : 0
}

export function start(selection: Mode | 'hard', random: Random, previousTurn?: Turn, duelKeys: readonly [string, string] = ['a', 'l']): Game {
  const hard = selection === 'hard'
  const mode = hard ? 'solo' : selection
  const keys = mode === 'duel' ? duelKeys : [hard ? 'h' : ' ']
  return { mode, hard, stage: 'play', light: LIGHT, out: false, cuts: 0, rests: 0,
    level: 1, eye: firstEye(random, 1, previousTurn), pause: 0,
    openingsThisRound: 0, normalStaresDue: 0,
    players: keys.map(key => ({ key, distance: 0, wins: 0, blocked: false })),
    winner: -1, seen: [],
    nerve: { safeMs: 0, movingMs: 0, clearedSafeMs: 0, clearedMovingMs: 0, clearedPoints: 0 } }
}

export function meters(g: Game) { return (g.level - 1) * TRACK + Math.floor(g.players[0].distance) }
function ratio(movingMs: number, safeMs: number) {
  return safeMs > 0 ? movingMs / safeMs : 0
}

export function nervePercent(g: Game) {
  const n = g.nerve
  return Math.round(100 * ratio(n.clearedMovingMs + n.movingMs, n.clearedSafeMs + n.safeMs))
}

export function score(g: Game) {
  const levelPoints = Math.round(g.nerve.clearedPoints * (g.hard ? 1.5 : 1))
  return levelPoints + (g.stage === 'between' ? 0 : Math.floor(g.players[0].distance))
}

function moveHeld(g: Game, p: Player, down: ReadonlySet<string>) {
  return down.has(p.key) || (g.hard && down.has(' '))
}

export function isMoving(g: Game, p: Player, down: ReadonlySet<string>) {
  return !g.out && !p.blocked && moveHeld(g, p, down)
}

export function release(g: Game, key?: string, down?: ReadonlySet<string>): Game {
  if (g.hard && key !== undefined) {
    // H et Espace ne libèrent la commande qu'au dernier relâchement.
    if (down && moveHeld(g, g.players[0], down)) return g
    if (key === ' ') key = 'h'
  }
  return { ...g, players: g.players.map(p => key === undefined || p.key === key ? { ...p, blocked: false } : p) }
}

function endPause(g: Game, random: Random) {
  if (g.stage === 'scare') {
    g.stage = g.mode === 'solo' ? 'result' : 'play'
    g.eye = { ...eye('closing', AFTER_SCARE), turn: g.eye.turn }
  } else if (g.mode === 'duel' && g.players[g.winner].wins >= 2) {
    g.stage = 'result'
  } else {
    g.level++
    g.cuts = g.mode === 'solo' ? cutsFor(g.level, random) : 0
    g.rests = 0
    g.light = LIGHT
    g.openingsThisRound = 0
    g.stage = 'play'
    g.eye = firstEye(random, g.level, g.eye.turn)
    g.seen = []
    for (const p of g.players) { p.distance = 0; p.blocked = false }
  }
}

function catchPlayers(g: Game, moving: Player[]) {
  g.stage = 'scare'
  g.pause = SCARE[g.mode]
  g.seen = moving.map(p => g.players.indexOf(p))
  if (g.mode === 'duel') {
    for (const p of moving) { p.distance = 0; p.blocked = true }
  }
}

function win(g: Game, index: number) {
  if (g.mode === 'solo') {
    const n = g.nerve
    n.clearedPoints += 1000 + Math.round(500 * ratio(n.movingMs, n.safeMs))
    n.clearedMovingMs += n.movingMs
    n.clearedSafeMs += n.safeMs
    n.movingMs = 0
    n.safeMs = 0
  }
  const p = g.players[index]
  p.distance = TRACK
  p.wins++
  g.winner = index
  g.stage = 'between'
  g.pause = g.mode === 'duel' && p.wins === 2 ? BETWEEN.victory : BETWEEN[g.mode]
}

// Le temps écoulé et le hasard sont fournis par l'appelant. Chaque segment
// s'arrête à la prochaine frontière de règle, même entre deux images.
export function advance(previous: Game, delta: number, down: ReadonlySet<string>, random: Random) {
  const g: Game = { ...previous, players: previous.players.map(p => ({ ...p })), eye: { ...previous.eye }, nerve: { ...previous.nerve } }
  const cues: Cue[] = []
  let left = delta
  while (left > 0 && g.stage !== 'result') {
    if (g.stage !== 'play') {
      const dt = Math.min(left, g.pause)
      g.pause -= dt
      left -= dt
      if (g.pause === 0) endPause(g, random)
      continue
    }

    const moving = g.players.filter(p => isMoving(g, p, down))
    let dt = Math.min(left, g.eye.duration - g.eye.elapsed)
    if (g.eye.lid === 'open' && moving.length) {
      const safe = levelParams(g.level).grace - g.eye.elapsed
      if (safe <= 0) {
        catchPlayers(g, moving)
        cues.push('scare')
        continue
      }
      dt = Math.min(dt, safe)
    }
    const finishIn = moving.map(p => (TRACK - p.distance) / SPEED)
    const first = Math.min(...finishIn)
    dt = Math.min(dt, first)
    // Le segment se termine au changement de paupière, même en cours d’image.
    const burning = g.mode === 'solo' && !g.out && g.eye.lid !== 'open'
    if (burning) dt = Math.min(dt, g.light)
    if (g.mode === 'solo' && (g.eye.lid === 'closed' || g.eye.lid === 'fake')) {
      g.nerve.safeMs += dt
      if (moving.length) g.nerve.movingMs += dt
    }
    for (const p of moving) p.distance += SPEED * dt
    left -= dt
    g.eye.elapsed += dt
    if (burning) g.light -= dt
    if (dt === first) {
      win(g, g.players.indexOf(moving[finishIn.indexOf(first)]))
      cues.push('level')
    } else if (burning && g.light <= 0) {
      // Plus de lumière : l'œil se retourne et prend le joueur, même immobile.
      g.out = true
      g.eye = { ...eye('opening', SNATCH), turn: g.eye.turn, from: openness(g.eye) }
    } else if (g.out && g.eye.elapsed >= g.eye.duration) {
      g.eye = { ...eye('open', 1000), turn: g.eye.turn }
      catchPlayers(g, g.players)
      cues.push('scare')
    } else if (g.eye.elapsed >= g.eye.duration) {
      const eligible = g.mode === 'duel'
        ? g.openingsThisRound + 1 >= LONG_STARE.firstDuelOpening
        : g.level >= LONG_STARE.minLevel
      const wasDark = g.eye.lid === 'dark'
      g.eye = nextEye(g.eye, g.level, random, eligible && g.normalStaresDue === 0)
      if (g.eye.lid === 'open') {
        g.openingsThisRound++
        g.normalStaresDue = g.eye.longStare ? LONG_STARE.normalOpeningsBetween : Math.max(0, g.normalStaresDue - 1)
      }
      if (g.eye.lid === 'closed' && g.cuts > 0 && !wasDark) {
        // Couper pendant la marche, sans prévenir par les veines.
        if (++g.rests === 1 || random() < .6) {
          g.cuts--
          g.eye = { ...g.eye, duration: range([450, 1000], random), cut: true, plan: { fake: false, showCue: false } }
        }
      }
      const lid = g.eye.lid
      if (lid === 'opening' || lid === 'open' || lid === 'closing') cues.push(lid)
    }
  }
  return { game: g, cues }
}
