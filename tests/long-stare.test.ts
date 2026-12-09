import { describe, expect, it } from 'vitest'
import { eye, nextEye, openness, pupilCue } from '../src/engine/eye'
import { advance, nervePercent, score, start, type Game } from '../src/engine/game'
import { CLOSING, levelParams } from '../src/engine/settings'
import { playEyePose } from '../src/render/eye'

const still = new Set<string>()
// Franchir une vraie transition du moteur, le tirage zéro choisit le long regard si autorisé.
const open = (g:Game) => advance({...g, eye:eye('opening',1)},1,still,()=>0).game

describe('long regard', () => {
  it.each(['solo','hard'] as const)('devient possible au niveau 4 en %s', mode => {
    const game=start(mode,()=>0)
    for(const level of [1,2,3]) expect(open({...game,level}).eye.longStare).toBeUndefined()
    expect(open({...game,level:4}).eye.longStare).toBe(true)
  })

  it('réserve exactement un huitième des tirages admissibles et borne les deux durées', () => {
    let count=0
    for(let i=0;i<8000;i++){
      const draws=[(i+.5)/8000,i%2]
      const e=nextEye(eye('opening',1),4,()=>draws.shift()!,true)
      if(e.longStare)count++
      expect(e.duration).toBe((e.longStare ? [4000,5000] : levelParams(4).stare)[i%2])
    }
    expect(count).toBe(1000)
  })

  it('compte trois ouvertures normales même à cheval sur deux niveaux', () => {
    const first=open({...start('solo',()=>0),level:4})
    const nextLevel=advance({...first,stage:'between',pause:1},1,still,()=>.9).game
    let game=nextLevel
    for(let cycle=0;cycle<2;cycle++){
      for(let i=0;i<3;i++){
        game=open(game)
        expect(game.eye.longStare).toBeUndefined()
      }
      game=open(game)
      expect(game.eye.longStare).toBe(true)
    }
  })

  it('compte les ouvertures de la manche de duel, conserve le délai après une prise et repart à zéro à la manche suivante', () => {
    let game=start('duel',()=>0)
    for(let i=0;i<2;i++){
      game=open(game)
      expect(game.eye.longStare).toBeUndefined()
    }
    const long=open(game)
    expect(long.eye.longStare).toBe(true)
    const caught=advance(long,400,new Set(['a']),()=>0).game
    expect(caught.stage).toBe('scare')
    game=advance(caught,caught.pause,still,()=>0).game
    for(let i=0;i<3;i++){
      game=open(game)
      expect(game.eye.longStare).toBeUndefined()
    }
    game.players[1].distance=99.99
    const won=advance(game,1,new Set(['l']),()=>0).game
    expect(won.stage).toBe('between')
    game=advance(won,won.pause,still,()=>0).game
    expect(game.openingsThisRound).toBe(0)
    for(const longExpected of [false,false,true]){
      game=open(game)
      expect(Boolean(game.eye.longStare)).toBe(longExpected)
    }
  })

  it('garde le même Nerve et le même score pendant tout le temps observé', () => {
    const base=advance(start('hard',()=>.9),600,new Set(['h']),()=>.9).game
    const game=open({...base,level:4})
    const closed=advance(game,game.eye.duration+CLOSING,still,()=>.9).game
    expect(closed.eye.lid).toBe('closed')
    expect(closed.nerve).toEqual(base.nerve)
    expect(nervePercent(closed)).toBe(nervePercent(base))
    expect(score(closed)).toBe(score(base))
  })

  it('balaye à œil entièrement ouvert, sans indice vasculaire, puis retrouve la pose et la fermeture ordinaires', () => {
    const long=open({...start('solo',()=>0),level:4}).eye
    const ordinary={...long,longStare:undefined}
    const yaw=[]
    let narrowing=0
    for(let elapsed=0;elapsed<=long.duration;elapsed+=10){
      const e={...long,elapsed},pose=playEyePose(e,0,elapsed,4)
      const normal=playEyePose({...ordinary,elapsed},0,elapsed,4)
      expect(openness(e)).toBe(1)
      expect(pupilCue(e,4)).toBe(0)
      expect({...pose,yaw:normal.yaw,pupil:normal.pupil}).toEqual(normal)
      if(elapsed<=2600 || elapsed>=long.duration-160)expect(pose).toEqual(normal)
      yaw.push(pose.yaw)
      narrowing=Math.max(narrowing,normal.pupil-pose.pupil)
    }
    expect(Math.max(...yaw)).toBeGreaterThan(.1)
    expect(Math.min(...yaw)).toBeLessThan(-.1)
    expect(narrowing).toBeCloseTo(.048,3)
    expect(nextEye(long,4,()=>0)).toEqual(nextEye(ordinary,4,()=>0))
  })
})
