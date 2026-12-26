import '../render/style.css'
import './board.css'
import { drawCrypt } from '../render/crypt'
import { liveBoard } from './leaderboard'
import { installFullscreen } from './fullscreen'
import { addHardBadge, showRanks } from '../render/ranking'

const board = liveBoard()
installFullscreen()
// Comme sur l’écran de score, figer la brume à l’instant zéro.
const floor = document.querySelector<HTMLCanvasElement>('#cover-floor')!
function drawBackground() {
  drawCrypt(floor, false).drawMist?.(0)
}
drawBackground()
window.addEventListener('resize', drawBackground)

let previous = ''
let shownDay = ''
function refresh() {
  const day = board.today()
  shownDay = day
  const data = board.read(day)
  const version = JSON.stringify([day, data])
  if (version === previous) return
  previous = version
  document.querySelector('time')!.textContent = day
  showRanks(document.querySelector('#ranking')!, board)
  const last = data.last
  let headline = 'Be the first to play'
  let detail = ''
  if (last?.mode === 'solo') {
    headline = last.score.toLocaleString('en-US') + ' pts'
    detail = (last.tag || 'SOLO') + '  /  LEVEL ' + last.level
  } else if (last?.mode === 'duel') {
    headline = 'P' + (last.rounds[0] > last.rounds[1] ? 1 : 2) + ' wins'
    detail = 'DUEL  /  ' + last.rounds.join(' – ')
  }
  document.querySelector('#last')!.textContent = headline
  const caption = document.querySelector('#detail')!
  caption.textContent = detail
  if (last?.mode === 'solo') addHardBadge(caption, last.hard)
}
refresh()
window.addEventListener('storage', refresh)
window.addEventListener('focus', refresh)
setInterval(() => { if (board.today() !== shownDay) refresh() }, 1000)
