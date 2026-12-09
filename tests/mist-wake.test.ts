import { describe, expect, it } from 'vitest'
import { MistWake, wakeCells } from '../src/render/mist-wake'

describe('sillage de la brume', () => {
  const meter = (cell:number) => cell*100/(wakeCells-1)
  const value = (pixels:Uint8Array, cell:number, lane=0) => pixels[4*cell+lane]

  it('ne marque aucune tranche avant son franchissement, dans les deux voies', () => {
    const wake=new MistWake()
    wake.sample([0,0],0)
    for(let i=1;i<wakeCells;i++){
      const positions=[i-.31, Math.max(0,i-26.63)]
      wake.sample(positions.map(meter),i*250)
      const pixels=wake.sample(positions.map(meter),i*250+200)
      for(const [lane,front] of positions.entries()){
        for(let cell=Math.floor(front)+1;cell<wakeCells;cell++)
          expect(value(pixels,cell,lane)).toBe(0)
        if(front>0)expect(value(pixels,Math.floor(front),lane)).toBeGreaterThan(0)
      }
    }
  })

  it('monte progressivement pendant 200 ms puis se referme à 1,65 s sans nouvel appui', () => {
    const wake=new MistWake()
    wake.sample([0,0],0)
    const position=[meter(51),0]
    const start=1000
    const sample=(age:number)=>value(wake.sample(position,start+age),51)
    expect(sample(0)).toBe(0)
    expect(sample(100)).toBe(128)
    expect(sample(200)).toBe(255)
    expect(sample(920)).toBeGreaterThan(120)
    expect(sample(1000)).toBeLessThan(128)
    expect(sample(1650)).toBe(0)
  })

  it('un retour au départ efface seulement la voie du joueur repris', () => {
    const wake=new MistWake()
    wake.sample([0,0],0)
    wake.sample([14,12],900)
    const reset=wake.sample([0,12],910)
    expect(value(reset,17)).toBe(0)
    expect(value(reset,0)).toBe(0)
    expect(value(reset,25,1)).toBeGreaterThan(0)
  })
})
