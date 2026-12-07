import type { Leaderboard } from '../booth/leaderboard'

function cell(row: HTMLTableRowElement, text: string) {
  row.insertCell().textContent = text
}

export function showRanks(host: HTMLElement, board: Leaderboard, current = '') {
  const { top } = board.read()
  host.replaceChildren()
  if (!top.length) {
    const empty = document.createElement('p')
    empty.className = 'quiet empty'
    empty.textContent = 'No scores yet today.'
    host.append(empty)
    return
  }
  const table = document.createElement('table')
  table.setAttribute('aria-label', "Today's top 10")
  for (const [i, entry] of top.entries()) {
    const row = table.insertRow()
    if (entry.id === current) row.className = 'current'
    cell(row, String(i + 1).padStart(2, '0'))
    cell(row, entry.tag)
    cell(row, 'LVL ' + entry.level)
    cell(row, entry.score.toLocaleString('en-US') + ' pts')
  }
  host.append(table)
}
