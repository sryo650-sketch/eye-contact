import '../render/style.css'
import { liveBoard } from './leaderboard'
import { installFullscreen } from './fullscreen'
import { addHardBadge, showRanks } from '../render/ranking'

const board = liveBoard()
installFullscreen()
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
  let headline = 'Waiting for a game'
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
