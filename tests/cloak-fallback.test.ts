import { afterEach, expect, it, vi } from 'vitest'
import { chaseCamera } from '../src/render/chase'

afterEach(()=>vi.unstubAllGlobals())

it.each([
  {index:0, dye:'#32596b', light:/^rgba\(68,213,242,/},
  {index:1, dye:'#7d4932', light:/^rgba\(255,160,79,/},
])('affiche la laine $dye, la lanterne et le gant puis les pétrifie en repli Canvas',async({index,dye,light})=>{
  const blit=vi.fn(), stops=vi.fn()
  const stroke=vi.fn(function(this:{globalCompositeOperation:string},path?:{data:string}){
    return this.globalCompositeOperation==='source-atop' && path?.data.startsWith('M -10 -98')
  })
  const fills: {path:string,paint:string}[]=[]
  const ctx=new Proxy({
    fill(this:{fillStyle:string},path?:{data:string}){
      if(path)fills.push({path:path.data,paint:this.fillStyle})
    },
    drawImage:blit, stroke,
    createRadialGradient:()=>({addColorStop:stops}), createLinearGradient:()=>({addColorStop:stops}),
  },{get:(target,key)=>Reflect.get(target,key) ?? (()=>{})})
  const getContext=vi.fn((kind:string)=>kind==='2d'?ctx:null)
  vi.stubGlobal('document',{createElement:()=>({style:{},dataset:{},getContext})})
  vi.stubGlobal('Path2D',class { constructor(readonly data=''){} })
  vi.resetModules()
  const {createWalker}=await import('../src/render/walker')
  const floor={w:1920,h:1080,litSeams:new Path2D()}
  const player=createWalker(index,()=>{})
  player.draw(floor,0,true,'walking',0,chaseCamera([0,0]))
  expect(player.canvas.dataset.cloth).toBe('canvas')
  expect(stops).toHaveBeenCalledWith(0,dye)
  const pane=()=>fills.find(f=>f.path.startsWith('M -4 -13'))?.paint
  const glove=()=>fills.find(f=>f.path.startsWith('M -5 -4'))?.paint
  expect(pane()).toMatch(light)
  expect(glove()).toBe('#382e28')
  fills.length=0
  expect(stroke.mock.results.some(call=>call.value===true)).toBe(false)
  player.draw(floor,0,true,'stone',17,chaseCamera([0,0]))
  expect(blit).toHaveBeenCalledTimes(2)
  expect(stops).toHaveBeenCalledWith(0,'#a1a5a0')
  expect(pane()).toBe('#939996')
  expect(glove()).toBe('#878d89')
  expect(stroke.mock.results.some(call=>call.value===true)).toBe(true)
  expect(getContext.mock.calls.filter(([kind])=>kind==='webgl')).toHaveLength(1)
})
