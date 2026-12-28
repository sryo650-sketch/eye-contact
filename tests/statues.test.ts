import { describe, expect, it, vi } from 'vitest'
import { Leaderboard, type Solo, validDistance } from '../src/booth/leaderboard'
import { garden, poses, outfits, type Statue } from '../src/render/statue-model'
import { Statues } from '../src/render/statues'

const run = (score:number, distance?:number):Solo =>
  ({mode:'solo', id:String(score), tag:'EYE', score, level:3, distance})

function table() {
  let day = '28'
  const entries = new Map<string,string>()
  const board = new Leaderboard(() => ({
    getItem: key => entries.get(key) ?? null,
    setItem: (key,value) => { entries.set(key,value) },
    removeItem: key => { entries.delete(key) },
  }), () => day)
  const sign = (s:Solo) => {
    board.record(s)
    board.submit(s,s.tag,day)
  }
  const ranked = () => garden(3,board.read().top).filter(s=>s.rank)
  return {board, sign, ranked, tomorrow:()=>{ day='29' }}
}

describe('Joueurs pétrifiés', () => {
  it('conserve la distance brute en HARD et affiche les mètres parcourus', () => {
    const {board,sign,ranked}=table()
    sign({...run(1200,12.875),hard:true})
    expect(board.read().last).toEqual(board.read().top[0])
    expect(ranked()).toMatchObject([{tag:'EYE',rank:1,z:12.875/100,meters:212}])
    expect(garden(2,board.read().top).some(s=>s.tag)).toBe(false)
  })
  it('garde les anciens scores et écarte les distances invalides à la lecture', () => {
    const {board,sign,ranked}=table()
    const invalid=[undefined,null,'15',NaN,Infinity,-Infinity,-.01,100.001]
    invalid.forEach((v,i)=>{
      expect(validDistance(v)).toBe(false)
      sign(run(i,v as number))
      expect(board.read().last).not.toHaveProperty('distance')
    })
    expect(board.read().top).toHaveLength(invalid.length)
    expect(ranked()).toEqual([])
    sign(run(20,0)); sign(run(21,100))
    expect(ranked().map(s=>s.z)).toEqual([1,0])
  })
  it('retire le onzième, suit minuit et respecte l’effacement', () => {
    const {board,sign,ranked,tomorrow}=table()
    sign({...run(1,93),tag:'ABC'})
    expect(ranked()[0].tag).toBe('ABC')
    for(let i=2;i<=11;i++) sign(run(i,13))
    expect(ranked()).toHaveLength(10)
    expect(ranked().some(s=>s.tag==='ABC')).toBe(false)
    board.clear()
    expect(ranked()).toEqual([])
    sign(run(1,13)); tomorrow()
    expect(ranked()).toEqual([])
  })
  it('répartit dix ex æquo à leur profondeur sans occuper le passage', () => {
    const list=garden(3,Array.from({length:10},(_,i)=>run(i,45)))
    const group=list.filter(s=>s.rank)
    expect(new Set(group.map(s=>s.lane)).size).toBe(10)
    expect(group.every(s=>s.z===.45)).toBe(true)
    expect(list.every(s=>Math.abs(s.lane)>.27)).toBe(true)
    expect(list).toHaveLength(14)
  })
  it('place les anciennes de façon reproductible sans tirer dans le moteur', () => {
    const random=vi.spyOn(Math,'random')
    try {
      const sets=Array.from({length:100},(_,i)=>garden(i+1,[]))
      const again=sets.map((_,i)=>garden(i+1,[]))
      expect(random).not.toHaveBeenCalled()
      expect(sets).toEqual(again)
      sets.forEach((list,i)=>{
        expect(list).toHaveLength(Math.min(9,i+2))
        expect(list.every(s=>Math.abs(s.lane)>.27 && Math.abs(s.lane)<.97)).toBe(true)
      })
      expect(new Set(sets[7].map(s=>s.pose)).size).toBe(poses.length)
      expect(new Set(sets[7].map(s=>s.outfit)).size).toBe(outfits.length)
    } finally { random.mockRestore() }
  })
  it('ne peuple aucun couloir en duel',()=>{
    expect(garden(3,[run(1,20)],true)).toEqual([])
  })
  it('affine le niveau en cours et ferme les images évincées et les commandes livrées après un changement de mode',()=>{
    const jobs:{statue:Statue;detail:number}[]=[]
    const details:number[]=[]
    const close=vi.fn()
    class Queue {
      onmessage!: (e:unknown)=>void
      postMessage(job:{statue:Statue;detail:number}){ jobs.push(job); details.push(job.detail) }
      finish(){
        const {statue,detail}=jobs.shift()!
        this.onmessage({data:{id:statue.id,detail,images:[{close},{close},{close}]}})
      }
    }
    const queue=new Queue()
    vi.stubGlobal('Worker',class { constructor(){ return queue } })
    try {
      const cache=new Statues()
      cache.refresh([],1)
      while(jobs.length) queue.finish()
      // Cinq ébauches pour deux niveaux, puis les deux statues du niveau en cours affinées.
      expect(details).toEqual([320,320,320,320,320,512,512])
      expect(close).toHaveBeenCalledTimes(6)
      cache.refresh([],2)
      expect(close).toHaveBeenCalledTimes(12)
      cache.clear()
      queue.finish()
      expect(close).toHaveBeenCalledTimes(24)
      expect(jobs).toHaveLength(0)
    } finally { vi.unstubAllGlobals() }
  })
})
