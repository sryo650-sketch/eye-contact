import './render/style.css'
import { advance, nervePercent, release, score, start, type Game, type Mode } from './engine/game'
import { Keyboard } from './engine/keyboard'
import type { Turn } from './engine/eye'
import { pupilCue } from './engine/eye'
import { vascularCue } from './render/eye'
import { Sound } from './audio/sound'
import { liveBoard, rank, type Solo } from './booth/leaderboard'
import { installStand } from './booth/stand'
import { installFullscreen } from './booth/fullscreen'
import { attractView } from './render/attract'
import { createEyeRenderer } from './render/eye'
import { byId, PlayView } from './render/play'
import { addHardBadge, nerveLabel, showRanks } from './render/ranking'

const keyboard = new Keyboard()
const sound = new Sound()
const board = liveBoard()
const eyeRenderer = createEyeRenderer()
const play = new PlayView(eyeRenderer, pan => sound.step(pan))
const attract = attractView(byId('cover-eye'), byId('attract-controls'), byId('attract-leaders'), eyeRenderer)
installFullscreen()
const dialog = byId<HTMLDialogElement>('reset')
const tag = byId<HTMLInputElement>('tag')
const form = byId<HTMLFormElement>('tag-form')
const now = () => performance.now()
const layouts = [['a', 'l'], ['d', 'arrowright']] as const
const layoutKey = 'the-eye:duel-layout'
let layout = 0
try { layout = localStorage.getItem(layoutKey) === '1' ? 1 : 0 } catch { /* Stockage facultatif. */ }
function showLayout() {
  document.querySelectorAll<HTMLElement>('[data-duel]').forEach(label => {
    label.textContent = layouts[layout][Number(label.dataset.duel)].toUpperCase()
  })
}
showLayout()
let game: Game | undefined
let previousTurn: Turn | undefined
let pending: Solo | undefined
let gameDay = board.today()
let lastFrame = now()
let shownDay = gameDay

function screen(id: string) {
  for (const name of ['title', 'game', 'results']) byId(name).hidden = name !== id
  byId('sound').hidden = false
  byId('foot').hidden = id === 'title'
  byId('scare').hidden = true
}

function clearKeys() {
  keyboard.clear()
  if (game) game = release(game)
}
function home() {
  if (dialog.open) dialog.close('cancel')
  sound.silence()
  previousTurn = game?.eye.turn ?? previousTurn
  game = undefined
  pending = undefined
  clearKeys()
  form.hidden = true
  tag.blur()
  enterStandScreen('title')
  screen('title')
  attract.reset(now())
  refreshRanks()
}

function begin(mode: Mode | 'hard') {
  sound.unlock()
  pending = undefined
  game = start(mode, Math.random, game?.eye.turn ?? previousTurn, layouts[layout])
  lastFrame = now()
  enterStandScreen('play')
  screen('game')
  play.setup(game)
  play.draw(game, keyboard.down)
}

function result(g: Game) {
  screen('results')
  gameDay = board.today()
  const id = crypto.randomUUID()
  byId('result-mode').textContent = g.mode + ' result'
  addHardBadge(byId('result-mode'), g.hard)
  form.hidden = true
  byId('result-keys').textContent = 'SPACE  Back to title'
  if (g.mode === 'solo') {
    const run: Solo = { mode: 'solo', id, tag: '', score: score(g), level: g.level, nerve: nervePercent(g), ...(g.hard && { hard: true }) }
    const position = rank(board.read().top, run.score)
    board.record(run, gameDay)
    byId('result-title').textContent = run.score.toLocaleString('en-US') + ' pts'
    byId('result-detail').textContent = 'Level ' + g.level + ' · Nerve ' + nerveLabel(run.nerve)
      + (position <= 10 ? ' · #' + position + ' today' : ' · Outside today’s top 10')
    if (position <= 10) {
      pending = run
      form.hidden = false
      tag.value = ''
      tag.focus()
      byId('result-keys').textContent = ''
    }
  } else {
    const rounds: [number, number] = [g.players[0].wins, g.players[1].wins]
    board.record({ mode: 'duel', id, rounds }, gameDay)
    byId('result-title').textContent = 'P' + (g.winner + 1) + ' wins'
    byId('result-detail').textContent = 'Rounds  ' + rounds.join(' – ')
    byId('result-keys').textContent = 'SPACE  Back to title  /  ' + layouts[layout].join(' + ').toUpperCase() + '  Rematch'
  }
  enterStandScreen(pending ? 'tag' : 'result')
  showRanks(byId('result-board'), board)
}

function tick(t: number) {
  if (!game || game.stage === 'result' || dialog.open || document.hidden) { lastFrame = t; return }
  // Comme la maquette, une image tardive ne fait pas bondir les joueurs.
  const dt = Math.min(50, Math.max(0, t - lastFrame))
  lastFrame = t
  const next = advance(game, dt, keyboard.down, Math.random)
  game = next.game
  sound.update(game, vascularCue(pupilCue(game.eye, game.level), game.level).pulse)
  if (game.stage === 'result') result(game)
  else if (play.draw(game, keyboard.down)) sound.scare()
}
function frame() {
  const t = now()
  if (!game && !dialog.open && !document.hidden) attract.draw(t)
  else tick(t)
  requestAnimationFrame(frame)
}

function toggleSound() {
  sound.unlock()
  sound.toggle()
  byId('sound').querySelector('span')!.textContent = sound.muted ? 'Sound off' : 'Sound on'
  byId('sound').setAttribute('aria-pressed', String(sound.muted))
}

function keyName(e: KeyboardEvent) { return e.code === 'Space' ? ' ' : e.key.toLowerCase() }
window.addEventListener('keydown', e => {
  if (e.defaultPrevented) return
  const key = keyName(e)
  if (e.repeat) { e.preventDefault(); return }
  if (dialog.open) return
  tick(now())
  if (!game && e.ctrlKey && e.shiftKey && key === 'k') {
    e.preventDefault()
    clearKeys()
    layout = 1 - layout
    try { localStorage.setItem(layoutKey, String(layout)) } catch { /* Variante en mémoire. */ }
    showLayout()
    return
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.target === tag) return
  if (key === 'm') { toggleSound(); return }
  if (key === ' ' && e.target instanceof HTMLButtonElement) return
  if (!keyboard.press(key, e.repeat)) return
  if (key === ' ') e.preventDefault()
  const duel = layouts[layout].every(k => keyboard.down.has(k))
  if (!game) {
    if (key === ' ') begin('solo')
    else if (key === 'h') begin('hard')
    else if (duel) begin('duel')
  } else if (game.stage === 'result' && !pending) {
    if (key === ' ') home()
    else if (duel && game.mode === 'duel') begin('duel')
  }
})
window.addEventListener('keyup', e => {
  if (e.repeat) return
  tick(now())
  keyboard.release(keyName(e))
  if (game) game = release(game, keyName(e))
})
function leavePlay() {
  if (game && game.stage !== 'result') home()
  else clearKeys()
}
window.addEventListener('blur', leavePlay)
document.addEventListener('visibilitychange', () => { if (document.hidden) leavePlay(); lastFrame = now(); checkDay() })
byId('solo').onclick = () => begin('solo')
byId('duel').onclick = () => begin('duel')
byId('sound').onclick = () => { toggleSound(); byId('sound').blur() }
const enterStandScreen = installStand(dialog, byId('idle-warning'), {
  holdingMove: () => game?.players.some(p => keyboard.down.has(p.key) && !p.blocked) ?? false,
  home, clearBoard: () => board.clear(),
  releaseKeys: () => { clearKeys(); lastFrame = now() },
})
tag.addEventListener('input', () => {
  tag.value = tag.value.replace(/[^a-z]/gi, '').toUpperCase()
})
form.addEventListener('submit', e => {
  e.preventDefault()
  if (!pending || tag.value.length !== 3) return
  enterStandScreen('result')
  board.submit(pending, tag.value, gameDay)
  showRanks(byId('result-board'), board, pending.id)
  pending = undefined
  form.hidden = true
  tag.blur()
  byId('result-keys').textContent = 'SPACE  Back to title'
})

function refreshRanks() {
  if (!game) showRanks(byId('home-board'), board, '', 3)
  else if (game.stage === 'result') showRanks(byId('result-board'), board)
}
function checkDay() {
  const day = board.today()
  if (shownDay !== day) {
    shownDay = day
    if (game?.stage === 'result') home()
    else refreshRanks()
  }
}
window.addEventListener('storage', refreshRanks)
setInterval(checkDay, 1000)
home()
requestAnimationFrame(frame)
