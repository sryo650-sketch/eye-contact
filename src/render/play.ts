import type { Game } from '../engine/game'
import { meters } from '../engine/game'
import { openness, pupilCue } from '../engine/eye'
import { SCARE } from '../engine/settings'
import { eyePose, fearPose, type EyeRenderer } from './eye'

export const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

export class PlayView {
  constructor(private renderer: EyeRenderer) {}
  private pawns: HTMLElement[] = []
  setup(g: Game) {
    const field = byId('field')
    field.replaceChildren()
    byId('signal').hidden = g.hard
    byId('message').hidden = g.hard
    byId('foot').hidden = g.hard
    byId('sound').hidden = g.hard
    this.pawns = g.players.map((p, i) => {
      const lane = document.createElement('div')
      lane.className = 'lane p' + (i + 1)
      lane.innerHTML = '<div class="lane-tag"></div><div class="track"><div class="finish"></div><div class="runway"><i class="pawn"></i></div></div>'
      lane.firstElementChild!.textContent = g.hard ? 'YOU' : g.mode === 'solo' ? 'YOU  /  SPACE' : 'P' + (i + 1) + '  /  ' + p.key.toUpperCase()
      field.append(lane)
      return lane.querySelector<HTMLElement>('.pawn')!
    })
  }
  draw(g: Game, held: ReadonlySet<string>) {
    const solo = g.mode === 'solo'
    byId('level').textContent = (solo ? 'Level ' : 'Round ') + g.level
    byId('points').textContent = solo ? meters(g) + ' m' : 'P1  ' + g.players[0].wins + '  –  ' + g.players[1].wins + '  P2'
    const mover = g.players.findIndex(p => held.has(p.key) && !p.blocked)
    const direction = solo || mover < 0 ? 0 : mover === 0 ? -.38 : .38
    const signal = byId('signal')
    signal.dataset.lid = g.eye.lid
    signal.textContent = g.eye.lid === 'open' ? 'Freeze' : g.eye.lid === 'opening' ? '…' : 'Move'
    let hint = solo ? 'Hold SPACE to move.' : 'Hold ' + g.players.map(p => p.key.toUpperCase()).join(' or ') + ' to move.'
    if (g.seen.length) hint = g.seen.map(i => 'P' + (i + 1)).join(' & ') + ' seen. Release your key to restart.'
    if (g.stage === 'between') {
      signal.textContent = solo ? 'Level cleared' : 'P' + (g.winner + 1) + ' wins round ' + g.level
      hint = solo ? 'It is getting faster…' : 'First to two rounds wins.'
    }
    byId('message').textContent = hint
    g.players.forEach((p, i) => { this.pawns[i].style.left = p.distance + '%' })
    byId('scare').hidden = g.stage !== 'scare'
    const time = performance.now()
    if (g.stage === 'scare') this.renderer.draw(byId('scare-eye'), fearPose(SCARE[g.mode] - g.pause, time))
    else this.renderer.draw(byId('game-eye'), eyePose(openness(g.eye), direction, pupilCue(g.eye, g.level), time, g.eye.turn, g.level))
  }
}
