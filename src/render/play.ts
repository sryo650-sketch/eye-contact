import type { Game } from '../engine/game'
import { meters } from '../engine/game'
import { BETWEEN, SCARE } from '../engine/settings'
import { playEyePose, fearPose, type EyeRenderer } from './eye'
import type { Floor } from './corridor'
import { drawCrypt } from './crypt'
import { chaseCamera, projectEye, type ChaseCamera } from './chase'
import { MistWake } from './mist-wake'
import { createWalker } from './walker'

export const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const petrificationMs = 400

export class PlayView {
  constructor(private renderer: EyeRenderer, private step: (pan: number) => void) {}
  private walkers: ReturnType<typeof createWalker>[] = []
  private positions: number[] = []
  private wake = new MistWake()
  private floor?: Floor
  private camera?: ChaseCamera
  private lampDepths: number[] = []
  private lastLevel = 1
  private returnStart = -Infinity
  private fearShown = false

  setup(g: Game, tactile = false) {
    byId('scare').querySelectorAll('.walker').forEach(canvas => canvas.remove())
    const solo = g.mode === 'solo'
    this.walkers = g.players.map((_, i) => createWalker(i, () => this.step(solo ? 0 : i === 0 ? -.35 : .35), g.hard))
    byId('field').replaceChildren(...this.walkers.map(w => w.canvas))
    this.positions = g.players.map(p => p.distance)
    this.lastLevel = g.level
    this.returnStart = -Infinity
    this.floor = undefined
    this.wake = new MistWake()
    this.fearShown = false
    byId('signal').hidden = byId('message').hidden = g.hard
    byId('foot').hidden = byId('sound').hidden = g.hard && !tactile
  }

  draw(g: Game, held: ReadonlySet<string>, tactile = false) {
    const solo = g.mode === 'solo'
    const canvas = byId<HTMLCanvasElement>('floor')
    byId('level').textContent = (solo ? 'Level ' : 'Round ') + g.level
    byId('points').textContent = solo ? meters(g) + ' m' : 'P1  ' + g.players[0].wins + '  –  ' + g.players[1].wins + '  P2'
    const mover = g.players.findIndex(p => held.has(p.key) && !p.blocked)
    const direction = solo || mover < 0 ? 0 : mover === 0 ? -.38 : .38
    const signal = byId('signal')
    signal.dataset.lid = g.eye.lid
    signal.textContent = g.eye.lid === 'open' ? 'Freeze' : g.eye.lid === 'opening' ? '…' : 'Move'
    const soloHint = tactile ? 'Hold the screen to move.' : 'Hold SPACE to move.'
    let hint = solo ? soloHint : 'P1 · ' + g.players[0].key.toUpperCase() + '     /     P2 · ' + g.players[1].key.toUpperCase()
    if (g.seen.length && !solo) hint = g.seen.map(i => 'P' + (i + 1)).join(' & ') + ' seen. Release your key to restart.'
    if (g.stage === 'between') {
      signal.textContent = solo ? 'Level cleared' : 'P' + (g.winner + 1) + ' wins round ' + g.level
      hint = solo ? 'It is getting faster…' : 'First to two rounds wins.'
    }
    byId('message').textContent = hint
    const time = performance.now()
    const scareAge = SCARE[g.mode] - g.pause
    const fear = g.stage === 'scare' && scareAge >= petrificationMs
    const startCry = fear && !this.fearShown
    byId('scare').hidden = !fear
    if (fear) {
      if (startCry) for (const i of g.seen) byId('scare').append(this.walkers[i].canvas)
      this.fearShown = true
      this.renderer.draw(byId('scare-eye'), fearPose(scareAge - petrificationMs, time))
      return startCry
    }
    if (this.fearShown) byId('field').replaceChildren(...this.walkers.map(w => w.canvas))
    this.fearShown = false
    g.players.forEach((p,i) => {
      const stone = g.stage === 'scare' && g.seen.includes(i)
      // En duel le moteur a déjà renvoyé le joueur à zéro. Garder à l’écran sa
      // dernière position visible pendant la pétrification, puis révéler le départ.
      if (!(stone && !solo)) this.positions[i] = p.distance
    })
    const camera = chaseCamera(this.positions)
    const dark = g.players.map((_,i) => g.stage === 'scare' && g.seen.includes(i))
    const depths = this.positions.map((z,i) => dark[i] ? -1 : z)
    if (!this.floor || depths.some((z,i) => z !== this.lampDepths[i]) || this.floor.w !== canvas.clientWidth || this.floor.h !== canvas.clientHeight
      || this.camera?.follow !== camera.follow || this.camera.back !== camera.back) {
      this.floor = drawCrypt(canvas,!solo,camera,this.positions,dark,g.hard)
      this.lampDepths = depths
      this.camera = camera
    }
    const floor = this.floor
    const frontFeet = g.players.map((p,i) => {
      const stone = g.stage === 'scare' && g.seen.includes(i)
      const moving = g.stage === 'play' && held.has(p.key) && !p.blocked
      return this.walkers[i].draw(floor,this.positions[i],!solo,stone?'stone':moving?'walking':'still',time,camera,g.level)
    })
    floor.drawMist?.(time,this.wake.sample(this.positions,time),frontFeet)
    const pause = !solo && g.players[g.winner]?.wins === 2 ? BETWEEN.victory : BETWEEN[g.mode]
    if (g.level !== this.lastLevel) {
      this.lastLevel = g.level
      this.returnStart = time
    }
    const returning = Math.max(0, 1 - (time-this.returnStart)/370)**2
    const retreat = g.stage === 'between' ? Math.min(1, (pause - g.pause) / 720) : 0
    const wound = Math.max(retreat,returning)
    const globe = projectEye(floor.w,floor.h,camera,wound)
    byId('scene').style.setProperty('--wound',String(wound))
    const eye = byId('game-eye')
    eye.style.top = globe.y + 'px'
    eye.style.transform = 'translate(-50%,-50%) scale(' + globe.diameter/eye.clientWidth + ')'
    eye.style.opacity = String(1-.84*wound)
    const pose = playEyePose(g.eye, direction, time, g.level, g.hard)
    this.renderer.draw(eye, { ...pose, wound })
    return false
  }
}
