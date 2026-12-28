import './render/style.css'
import { prepareCloak } from './render/cloak'
import { advance, isMoving, nervePercent, release, score, start, type Game, type Mode } from './engine/game'
import { Keyboard, startMode } from './engine/keyboard'
import type { Turn } from './engine/eye'
import { pupilCue } from './engine/eye'
import { vascularCue } from './render/eye'
import { Sound } from './audio/sound'
import { liveBoard, rank, type Solo } from './booth/leaderboard'
import { installStand } from './booth/stand'
import { installContact, SoloContact } from './booth/contact'
import { installFullscreen } from './booth/fullscreen'
import { attractView } from './render/attract'
import { createEyeRenderer } from './render/eye'
import { byId, PlayView } from './render/play'
import { addHardBadge, nerveLabel, showRanks } from './render/ranking'

const keyboard = new Keyboard()
const contact = new SoloContact()
const held = () => contact.held(keyboard.down)
let tactile = false
const sound = new Sound()
const board = liveBoard()
const eyeRenderer = createEyeRenderer()
prepareCloak()
const play = new PlayView(eyeRenderer, pan => { if (game?.eye.lid !== 'dark') sound.step(pan) })
const attract = attractView(byId('cover-eye'), eyeRenderer)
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
let hiddenSince = 0
let hiddenDuration = 0
let shownDay = gameDay
const backdrop = byId('backdrop')
const cover = backdrop.parentElement!
const foot = byId('foot')
const hardButton = byId('hard')
const duelCopy = byId('duel').querySelector('.mode-copy')!
const roundsHint = duelCopy.textContent

function modality(touch: boolean) {
  if (tactile === touch) return
  tactile = touch
  document.documentElement.classList.toggle('touch', touch)
  if (!touch) duelCopy.textContent = roundsHint
  if (game?.hard && game.stage !== 'result') {
    byId('sound').hidden = foot.hidden = !touch
  }
}

function screen(id: string) {
  for (const name of ['title', 'game', 'results']) byId(name).hidden = name !== id
  byId('sound').hidden = false
  // Le retour reste avec le score même si les dix lignes dépassent l’écran.
  if (id === 'results') byId('results').append(foot)
  else byId('results').after(foot)
  foot.hidden = id === 'title'
  byId('rematch').hidden = id !== 'results' || game?.mode !== 'duel'
  byId('scare').hidden = true
}

function clearKeys() {
  contact.clear()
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
  cover.prepend(backdrop)
  duelCopy.textContent = roundsHint
  attract.reset(now())
  refreshRanks()
}

function begin(mode: Mode | 'hard') {
  sound.unlock()
  pending = undefined
  game = start(mode, Math.random, game?.eye.turn ?? previousTurn, layouts[layout])
  lastFrame = now()
  hiddenDuration = 0
  enterStandScreen('play')
  if (game.mode === 'solo' && document.querySelector('.crypt-surface')) play.statues.refresh(board.read().top, 1)
  else play.statues.clear()
  screen('game')
  play.setup(game, tactile)
  play.draw(game, held(), lastFrame, tactile)
}

function result(g: Game) {
  contact.clear()
  screen('results')
  // Réutiliser les surfaces de l’accueil, sans l’œil ni les personnages.
  byId('results').prepend(backdrop)
  attract.drawBackground(0)
  gameDay = board.today()
  const id = crypto.randomUUID()
  byId('result-mode').textContent = g.mode + ' result'
  addHardBadge(byId('result-mode'), g.hard)
  form.hidden = true
  if (g.mode === 'solo') {
    const run: Solo = { mode: 'solo', id, tag: '', score: score(g), level: g.level, distance: g.players[0].distance, nerve: nervePercent(g), ...(g.hard && { hard: true }) }
    const position = rank(board.read().top, run.score)
    board.record(run, gameDay)
    byId('result-title').textContent = run.score.toLocaleString('en-US') + ' pts'
    byId('result-detail').textContent = (g.out ? 'Your light went out · ' : '') + 'Level ' + g.level + ' · Nerve ' + nerveLabel(run.nerve)
      + (position <= 10 ? ' · #' + position + ' today' : ' · Outside today’s top 10')
    if (position <= 10) {
      pending = run
      form.hidden = false
      tag.value = ''
      if (!tactile) tag.focus()
    }
  } else {
    const rounds: [number, number] = [g.players[0].wins, g.players[1].wins]
    board.record({ mode: 'duel', id, rounds }, gameDay)
    byId('result-title').textContent = 'P' + (g.winner + 1) + ' wins'
    byId('result-detail').textContent = 'Rounds  ' + rounds.join(' – ')
  }
  enterStandScreen(pending ? 'tag' : 'result')
  showRanks(byId('result-board'), board)
}

function tick(t: number) {
  if (!game || game.stage === 'result' || dialog.open || document.hidden) { lastFrame = t; return }
  // Comme la maquette, une image tardive ne fait pas bondir les joueurs.
  const dt = Math.min(50, Math.max(0, t - lastFrame))
  lastFrame = t
  const lid = game.eye.lid
  const next = advance(game, dt, held(), Math.random)
  game = next.game
  if (game.stage === 'play' && game.eye.lid === 'dark' && lid !== 'dark') sound.cut(game.hard)
  if (lid === 'dark' && game.eye.lid !== 'dark') sound.lights(!!game.eye.surge)
  sound.update(game, vascularCue(pupilCue(game.eye, game.level), game.level).pulse)
  if (game.stage === 'result') result(game)
  else if (play.draw(game, held(), t - hiddenDuration, tactile)) sound.scare()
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
  if (e.target !== tag) modality(false)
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
  // Le focus sur HARD ne doit pas transformer Entrée ou Espace en clic de lancement.
  if (!game && e.target === hardButton && key === 'enter') { e.preventDefault(); return }
  if (key === ' ' && e.target instanceof HTMLButtonElement) {
    const hardPlay = game?.hard && game.stage !== 'result'
    if (!hardPlay && e.target !== hardButton) return
  }
  if (!keyboard.press(key, e.repeat)) return
  if (key === ' ') e.preventDefault()
  const duel = layouts[layout].every(k => keyboard.down.has(k))
  if (!game) {
    const mode = startMode(key, layouts[layout])
    if (mode) begin(mode)
  } else if (game.stage === 'result' && !pending) {
    if (key === ' ') home()
    else if (duel && game.mode === 'duel') begin('duel')
  }
})
window.addEventListener('keyup', e => {
  if (e.repeat) return
  tick(now())
  const key = keyName(e)
  keyboard.release(key)
  if (game) game = release(game, key, keyboard.down)
})
installContact(byId('game'), contact, {
  modality,
  movementKey: () => !dialog.open && game?.mode === 'solo' && (game.stage === 'play' || game.stage === 'between')
    ? game.players[0].key : undefined,
  tick: () => tick(now()),
})
window.addEventListener('resize', () => {
  if (game?.stage === 'result') attract.drawBackground(0)
})
window.addEventListener('blur', clearKeys)
document.addEventListener('visibilitychange', () => {
  // Seules les horloges du jeu s'arrêtent. Le stand mesure toujours le temps réel.
  lastFrame = now()
  if (document.hidden) {
    clearKeys()
    hiddenSince = lastFrame
  } else {
    hiddenDuration += lastFrame - hiddenSince
  }
  if (!byId('scare').hidden) {
    for (const animation of byId('scare').getAnimations({ subtree: true })) {
      if (document.hidden && animation.playState === 'running') animation.pause()
      else if (!document.hidden && animation.playState === 'paused') animation.play()
    }
  }
  checkDay()
})
byId('solo').onclick = () => begin('solo')
hardButton.onclick = () => begin('hard')
byId('duel').onclick = () => {
  if (tactile) {
    duelCopy.textContent = 'Duel needs a keyboard.'
    byId('duel').blur()
  } else begin('duel')
}
foot.querySelector('button')!.onclick = home
byId('sound').onclick = () => { toggleSound(); byId('sound').blur() }
const enterStandScreen = installStand(dialog, byId('idle-warning'), {
  tactile: () => tactile,
  holdingMove: () => {
    const current = game
    return current?.players.some(p => isMoving(current, p, held())) ?? false
  },
  home, clearBoard: () => board.clear(),
  releaseKeys: () => { clearKeys(); lastFrame = now() },
})
// Si le délai du stand a expiré en arrière-plan, couper le vent avant la reprise audio.
document.addEventListener('visibilitychange', () => sound.setHidden(document.hidden))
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
})

function refreshRanks() {
  if ((!game || game.mode === 'solo') && document.querySelector('.crypt-surface')) play.statues.refresh(board.read().top, game?.level ?? 1)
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
