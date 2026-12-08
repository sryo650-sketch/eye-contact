import { afterEach, expect, it, vi } from 'vitest'
import { SPEED } from '../src/engine/settings'
import { chaseCamera } from '../src/render/chase'
import { createWalker } from '../src/render/walker'

afterEach(() => vi.unstubAllGlobals())

function fixture() {
  let time = 0
  let moving = true
  const strikes: number[] = [], contacts: number[] = []
  const airborne = [false,false]
  let leg = 0
  // L'ellipse sous chaque semelle s'élargit en l'air et reprend son rayon au sol.
  const noop = () => {}
  const ctx = new Proxy({
    ellipse(_x: number, _y: number, rx: number, ry: number) {
      if (ry !== 1.35) return
      const lifted = rx > 5.1
      if (moving && airborne[leg] && !lifted) contacts.push(time)
      airborne[leg] = moving && lifted
      leg = 1-leg
    },
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  }, { get: (target, key) => Reflect.get(target,key) ?? noop })
  vi.stubGlobal('document', { createElement: () => ({style:{}, dataset:{}, getContext: () => ctx}) })
  vi.stubGlobal('Path2D', class { moveTo() {} quadraticCurveTo() {} })
  const walker = createWalker(0, () => strikes.push(time))
  function draw(t: number, distance: number, walking = true) {
    time = t
    moving = walking
    walker.draw({ w:1920, h:1080, litSeams:new Path2D() }, distance, false,
      walking ? 'walking' : 'still', t, chaseCamera([distance]))
  }
  return { contacts, strikes, draw }
}

it('déclenche un seul son sur chaque appui dessiné pendant cinq secondes', () => {
  const { draw, contacts, strikes } = fixture()
  for (let frame=0; frame<=300; frame++) {
    const t = frame*1000/60
    draw(t, t*SPEED)
  }
  expect(strikes).toEqual(contacts)
  expect(strikes).toHaveLength(10)
  strikes.forEach((t,i) => expect(Math.abs(t-(240+i*480))).toBeLessThan(20))
})

it.each([239,240,241,500])('reste silencieux après le relâchement à %i ms', end => {
  const { draw, strikes } = fixture()
  for (let t=0; t<=end; t++) draw(t,t*SPEED)
  draw(end,end*SPEED)
  for (let t=end; t<=end+300; t+=5) draw(t,end*SPEED,false)
  expect(strikes).toEqual(end<240 ? [] : [240])
})
