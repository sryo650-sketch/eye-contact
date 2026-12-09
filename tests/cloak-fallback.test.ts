import { afterEach, expect, it, vi } from 'vitest'
import { chaseCamera } from '../src/render/chase'

afterEach(()=>vi.unstubAllGlobals())

it('affiche la cape, la ceinture et la pierre en Canvas quand WebGL est indisponible',async()=>{
  const blit=vi.fn(), stops=vi.fn()
  const stroke=vi.fn(function(this:{globalCompositeOperation:string},path?:{data:string}){
    return this.globalCompositeOperation==='source-atop' && path?.data.startsWith('M -10 -98')
  })
  const ctx=new Proxy({
    drawImage:blit, stroke,
    createRadialGradient:()=>({addColorStop:stops}), createLinearGradient:()=>({addColorStop:stops}),
  },{get:(target,key)=>Reflect.get(target,key) ?? (()=>{})})
  const getContext=vi.fn((kind:string)=>kind==='2d'?ctx:null)
  vi.stubGlobal('document',{createElement:()=>({style:{},dataset:{},getContext})})
  vi.stubGlobal('Path2D',class { constructor(readonly data=''){} })
  vi.resetModules()
  const {createWalker}=await import('../src/render/walker')
  const floor={w:1920,h:1080,litSeams:new Path2D()}
  const player=createWalker(1,()=>{})
  player.draw(floor,0,true,'walking',0,chaseCamera([0,0]))
  expect(player.canvas.dataset.cloth).toBe('canvas')
  expect(stops).toHaveBeenCalledWith(0,'#a37555')
  expect(stroke.mock.results.some(call=>call.value===true)).toBe(false)
  player.draw(floor,0,true,'stone',17,chaseCamera([0,0]))
  expect(blit).toHaveBeenCalledTimes(2)
  expect(stops).toHaveBeenCalledWith(0,'#969d96')
  expect(stroke.mock.results.some(call=>call.value===true)).toBe(true)
  expect(getContext.mock.calls.filter(([kind])=>kind==='webgl')).toHaveLength(1)
})
