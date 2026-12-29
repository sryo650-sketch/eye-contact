import { describe, expect, it } from 'vitest'
import { advance, start, type Game } from '../src/engine/game'
import { eye, nextEye, openness, pupilCue } from '../src/engine/eye'
import { LIGHT, levelParams } from '../src/engine/settings'
import { Flame, lanternForce } from '../src/render/flame'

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
  it('donne 18 secondes de combustion et réserve 250 ms au retournement', () => {
    // Cinq regards de 1 310 ms avec le tirage médian.
    expect(start(mode,mid).light).toBe(18000)
    let g=run(start(mode,mid),17999 + 5*1310)
    expect(g).toMatchObject({stage:'play',light:1,out:false})
    g=run(g,1)
    expect(g).toMatchObject({light:0,out:true,eye:{lid:'opening',duration:250}})
    expect(run(g,249,true)).toMatchObject({stage:'play',players:[{distance:0}]})
    g=run(g,250)
    expect(g).toMatchObject({stage:'scare',seen:[0],pause:1700})
    expect(run(g,1700)).toMatchObject({stage:'result',out:true,light:0})
  })

  it('consume la lumière et arrête le mouvement à zéro dans toutes les autres phases', () => {
    const g=start(mode,mid)
    for (const lid of ['closed','opening','closing','fake','dark'] as const) {
      const out=run({...g,light:125,eye:eye(lid,500)},125,true)
      expect(out).toMatchObject({out:true,stage:'play',players:[{distance:2}]})
      expect(openness(out.eye)).toBe(openness({...eye(lid,500),elapsed:125}))
      expect(run(out,250,true)).toMatchObject({stage:'scare',players:[{distance:2}]})
    }
  })

  it('arrête et reprend la combustion à la fraction de milliseconde, même dans une seule image',()=>{
    const g={...start(mode,mid),light:100,eye:eye('opening',12.25)}
    const open=run(g,12.25)
    expect(open).toMatchObject({light:87.75,eye:{lid:'open',duration:1310,elapsed:0}})
    expect(run(open,200,true)).toMatchObject({light:87.75,out:false,stage:'play'})
    const closing=run(open,1310)
    expect(closing).toMatchObject({light:87.75,out:false,eye:{lid:'closing',elapsed:0}})
    const resumed=run(closing,1.5)
    expect(resumed.light).toBe(86.25)
    expect(run(g,12.25+1310+1.5)).toEqual(resumed)
  })

  it('ne peut pas éteindre la dernière fraction de seconde pendant un regard long',()=>{
    const g={...level(4,mid,mode),light:1.5,eye:eye('opening',1)}
    const open=run(g,1,false,()=>0)
    expect(open.eye).toMatchObject({lid:'open',longStare:true,duration:4000})
    const closing=run(open,4000)
    expect(closing).toMatchObject({stage:'play',light:.5,out:false,eye:{lid:'closing'}})
    expect(run(closing,.5)).toMatchObject({out:true,light:0})
  })

  it('ne suspend pas la combustion si le noir débouche sur du repos',()=>{
    const g={...level(3,mid,mode),light:900,eye:eye('dark',550)}
    expect(run(g,575,false,()=>.9)).toMatchObject({light:325,eye:{lid:'closed',elapsed:25}})
  })

  it('accorde la ligne à égalité, suspend le temps et remplit la lampe au départ suivant', () => {
    const g=start(mode,mid)
    g.players[0].distance=98
    const win=run({...g,light:125},125,true)
    expect(win).toMatchObject({stage:'between',out:false,light:0})
    expect(run(win,1499).light).toBe(0)
    expect(run(win,1500)).toMatchObject({stage:'play',light:18000,level:2})
    expect(run(win,1501).light).toBe(17999)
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
    expect(run(seen,seen.eye.duration)).toMatchObject({light:seen.light,out:false,eye:{lid:'closing'}})
    expect(run(dark,550+seen.eye.duration+9).light).toBe(seen.light-9)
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
    expect(current).toMatchObject({stage:'play',light:LIGHT,cuts:0,out:false})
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

it('fait faiblir la flamme dès le départ et vaciller seulement sous quatre secondes', () => {
  const force=(light:number,time:number)=>lanternForce(light,false,LIGHT,time)
  expect(force(LIGHT,0)).toBe(1)
  expect(force(LIGHT-50,0)).toBeLessThan(1)
  expect(force(4000,0)).toBe(force(4000,100))
  expect(force(3999,0)).not.toBe(force(3999,100))
  expect(force(2000,0)).not.toBe(force(2000,100))
  expect(lanternForce(0,true,LIGHT,100)).toBe(0)
})

it('anime la flamme sans modifier l’intensité quand la combustion est suspendue',()=>{
  const flame=new Flame(0)
  const burnTime=LIGHT-750
  const fuel=lanternForce(750,false,LIGHT,burnTime)
  const a=flame.update(21000,0,false,false,fuel,burnTime)
  const b=flame.update(21200,0,false,false,fuel,burnTime)
  expect(b.intensity).toBe(a.intensity)
  expect(b.seconds).toBeGreaterThan(a.seconds)
})
