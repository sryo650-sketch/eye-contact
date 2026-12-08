import { describe, expect, it } from 'vitest'
import { MistWake, wakeCells } from '../src/render/mist-wake'

describe('sillage de la brume', () => {
  const offset = (m:number, lane=0) => 4*Math.round(m*(wakeCells-1)/100)+lane
  it('suit la voie parcourue puis se referme à l’arrêt', () => {
    const wake = new MistWake()
    wake.sample([0,0],500)
    const fresh = wake.sample([16,0],1500)
    expect(fresh[offset(16)]).toBeGreaterThan(245)
    expect(fresh[offset(16,1)]).toBe(0)
    const fading = wake.sample([16,8],2400)
    expect(fading[offset(16)]).toBeGreaterThan(0)
    expect(fading[offset(16)]).toBeLessThan(128)
    expect(fading[offset(8,1)]).toBeGreaterThan(245)
    expect(wake.sample([16,8],3151)[offset(16)]).toBe(0)
  })
  it('un retour au départ efface seulement la voie du joueur repris', () => {
    const wake = new MistWake()
    wake.sample([0,0],0)
    wake.sample([14,12],900)
    const reset = wake.sample([0,12],910)
    expect(reset[offset(7)]).toBe(0)
    expect(reset[offset(0)]).toBe(0)
    expect(reset[offset(10,1)]).toBeGreaterThan(0)
  })
})
