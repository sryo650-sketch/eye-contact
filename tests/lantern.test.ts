import { describe, expect, it } from 'vitest'
import { advance, start, type Game } from '../src/engine/game'
import { eye, nextEye, openness, pupilCue } from '../src/engine/eye'
import { levelParams } from '../src/engine/settings'
import { lanternForce } from '../src/render/flame'

const mid = () => .5
const run = (g:Game, ms:number, move=false, random=mid) =>
  advance(g,ms,new Set(move ? [g.players[0].key] : []),random).game

// Passer par la fin du niveau précédent pour obtenir les tirages de la partie réelle.
function level(n:number, random=mid, mode:'solo'|'hard'='solo') {
  const g = start(mode,random)
  if (n===1) return g
  g.stage='between'
  g.pause=1
  g.level=n-1
  return run(g,1,false,random)
}

describe.each(['solo','hard'] as const)('Lanterne en %s', mode => {
  it('donne 25 secondes à l’arrêt et réserve 250 ms au retournement', () => {
    let g=run(start(mode,mid),24999)
    expect(g).toMatchObject({stage:'play',light:1,out:false})
    g=run(g,1)
    expect(g).toMatchObject({light:0,out:true,eye:{lid:'opening',duration:250}})
    expect(run(g,249,true)).toMatchObject({stage:'play',players:[{distance:0}]})
    g=run(g,250)
    expect(g).toMatchObject({stage:'scare',seen:[0],pause:1700})
    expect(run(g,1700)).toMatchObject({stage:'result',out:true,light:0})
  })

  it('arrête le mouvement à zéro, même si le regard était déjà de face', () => {
    const g=start(mode,mid)
    for (const lid of ['closed','opening','open','closing','fake','dark'] as const) {
      const out=run({...g,light:125,eye:eye(lid,500)},125,true)
      expect(out).toMatchObject({out:true,stage:'play',players:[{distance:2}]})
      expect(openness(out.eye)).toBe(openness({...eye(lid,500),elapsed:125}))
      expect(run(out,250,true)).toMatchObject({stage:'scare',players:[{distance:2}]})
    }
  })

  it('accorde la ligne à égalité, suspend le temps et remplit la lampe au départ suivant', () => {
    const g=start(mode,mid)
    g.players[0].distance=98
    const win=run({...g,light:125},125,true)
    expect(win).toMatchObject({stage:'between',out:false,light:0})
    expect(run(win,1499).light).toBe(0)
    expect(run(win,1500)).toMatchObject({stage:'play',light:25000,level:2})
    expect(run(win,1501).light).toBe(24999)
    expect(run({...g,light:124},125,true).out).toBe(true)
  })

  it('exclut le noir du Nerve, autorise la marche et conserve la grâce au retour', () => {
    const g=level(3,mid,mode)
    const rest=run(g,1500+570+1430+250)
    expect(rest.eye).toMatchObject({lid:'closed',cut:true,duration:725})
    expect(pupilCue({...rest.eye,elapsed:724},3)).toBe(0)
    const dark=run(rest,725)
    expect(dark.eye).toMatchObject({lid:'dark',duration:550})
    const seen=run(dark,550,true)
    expect(seen).toMatchObject({stage:'play',eye:{lid:'open',elapsed:0,surge:true}})
    expect(seen.players[0].distance).toBeCloseTo(8.8)
    expect(seen.nerve).toEqual(dark.nerve)
    expect(seen.light).toBe(dark.light-550)
    expect(run(seen,285,true).stage).toBe('play')
    expect(run(seen,286,true).stage).toBe('scare')
    expect(run(seen,286).stage).toBe('play')
  })
})

it('ne change ni le temps ni les repos du duel, même à la troisième manche', () => {
  const g=start('duel',mid)
  g.stage='between'
  g.winner=0
  g.level=2
  g.pause=1
  const next=run(g,1)
  expect(next.level).toBe(3)
  let current=next
  for (let i=0;i<700;i++) {
    current=run(current,50)
    expect(current).toMatchObject({stage:'play',light:25000,cuts:0,out:false})
    expect(current.eye.lid).not.toBe('dark')
  }
})

it('répartit les coupures au seuil de 50 % et épargne toujours le premier repos', () => {
  for (let n=1;n<=20;n++) for (const draw of [.4999,.5]) {
    const g=level(n,()=>draw)
    expect(g.cuts).toBe(n<3?0:n%5===0?3:n===3||draw<.5?1:0)
    expect(g.eye.cut).toBeUndefined()
    expect(run(g,g.eye.duration).eye.lid).not.toBe('dark')
  }
})

it('conserve les bornes, le tirage à 72 % et le côté de repos sans regard', () => {
  const turn={side:'up' as const,tilt:.1}
  const rest={...eye('closed',450),cut:true as const,turn}
  const dark=nextEye(rest,5,()=>0)
  expect(dark.duration).toBe(480)
  expect(nextEye(rest,5,()=>1).duration).toBe(620)
  expect(nextEye(dark,5,()=>.7199)).toMatchObject({lid:'open',surge:true})
  expect(nextEye(dark,5,()=>.72)).toMatchObject({lid:'closed',turn,plan:{fake:false,showCue:true}})
})

it('ne réenchaîne jamais deux noirs et donne le même résultat entre deux grandes images', () => {
  const g=level(5)
  let current=g, last=-Infinity, count=0, t=0
  while (t<24000) {
    const before=current.eye.lid
    current=run(current,10)
    t+=10
    if (before==='dark' && current.eye.lid!=='dark') last=t
    if (before!=='dark' && current.eye.lid==='dark') {
      expect(t-last).toBeGreaterThanOrEqual(1000)
      count++
    }
  }
  expect(count).toBe(3)
  expect(current).toEqual(run(g,t))
  const dark={...g,eye:eye('dark',500)}
  const one=run(dark,5000)
  expect(one).toEqual(run(run(dark,500),4500))
  const away=run(dark,500,false,()=>.9)
  expect(away.eye.cut).toBeUndefined()
  expect(away.cuts).toBe(g.cuts)
  expect(levelParams(5).grace).toBe(195)
})

it('fait faiblir la flamme dès le départ et vaciller seulement sous cinq secondes', () => {
  const force=(light:number,time:number)=>lanternForce(light,false,25000,time)
  expect(force(25000,0)).toBe(1)
  expect(force(24950,0)).toBeLessThan(1)
  expect(force(5000,0)).toBe(force(5000,100))
  expect(force(2000,0)).not.toBe(force(2000,100))
  expect(lanternForce(0,true,25000,100)).toBe(0)
})
