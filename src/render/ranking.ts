import type { Leaderboard } from '../booth/leaderboard'

function cell(row: HTMLTableRowElement, text: string) {
  row.insertCell().textContent = text
}

export function addHardBadge(host: Element, hard?: boolean) {
  if (hard !== true) return
  const badge = document.createElement('span')
  badge.className = 'hard-badge'
  badge.textContent = 'HARD'
  host.append(' ', badge)
}

export function nerveLabel(nerve?: number) {
  return typeof nerve === 'number' && Number.isInteger(nerve) && nerve >= 0 && nerve <= 100 ? nerve + '%' : '—'
}

export function showRanks(host: HTMLElement, board: Leaderboard, current = '', limit = 10) {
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
  table.setAttribute('aria-label', "Today's top " + limit)
  const header = table.createTHead().insertRow()
  for (const label of ['Rank', 'Tag', 'Level', 'Nerve', 'Score']) {
    const th = document.createElement('th')
    th.scope = 'col'
    th.textContent = label
    header.append(th)
  }
  const body = table.createTBody()
  for (const [i, entry] of top.slice(0, limit).entries()) {
    const row = body.insertRow()
    if (entry.id === current) row.className = 'current'
    cell(row, String(i + 1).padStart(2, '0'))
    cell(row, entry.tag)
    addHardBadge(row.cells[1], entry.hard)
    cell(row, String(entry.level))
    cell(row, nerveLabel(entry.nerve))
    cell(row, entry.score.toLocaleString('en-US') + ' pts')
  }
  host.append(table)
}
