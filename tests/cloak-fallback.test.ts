import { afterEach, expect, it, vi } from 'vitest'
import { chaseCamera } from '../src/render/chase'

afterEach(()=>vi.unstubAllGlobals())

it.each([
  {index:0, hard:false, dye:'#32596b', light:/^rgba\(68,213,242,/},
  {index:1, hard:false, dye:'#7d4932', light:/^rgba\(255,160,79,/},
  {index:0, hard:true, dye:'#32596b', light:/^rgba\(77,224,107,/},
])('affiche la laine $dye, la lanterne et le gant puis les pétrifie en repli Canvas (HARD $hard)',async({index,hard,dye,light})=>{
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
  // Comme dans main.ts, la première demande de contexte précède l’entrée en jeu.
  const {prepareCloak}=await import('../src/render/cloak')
  prepareCloak()
  expect(getContext).toHaveBeenCalledWith('webgl',expect.any(Object))
  const {createWalker}=await import('../src/render/walker')
  const floor={w:1920,h:1080,litSeams:new Path2D()}
  const player=createWalker(index,()=>{},hard)
  const camera=chaseCamera(hard?[0]:[0,0])
  player.draw(floor,0,!hard,'walking',0,camera)
  expect(player.canvas.dataset.cloth).toBe('canvas')
  expect(stops).toHaveBeenCalledWith(0,dye)
  const pane=()=>fills.find(f=>f.path.startsWith('M -4 -13'))?.paint
  const glove=()=>fills.find(f=>f.path.startsWith('M -5 -4'))?.paint
  expect(pane()).toMatch(light)
  expect(stops).toHaveBeenCalledWith(.3,'#fff9de')
  expect(glove()).toBe('#382e28')
  fills.length=0
  expect(stroke.mock.results.some(call=>call.value===true)).toBe(false)
  stops.mockClear()
  player.draw(floor,0,!hard,'stone',17,camera)
  expect(blit).toHaveBeenCalledTimes(2)
  expect(stops).toHaveBeenCalledWith(0,'#a1a5a0')
  expect(pane()).toBe('#939996')
  expect(stops).not.toHaveBeenCalledWith(.3,'#fff9de')
  expect(glove()).toBe('#878d89')
  expect(stroke.mock.results.some(call=>call.value===true)).toBe(true)
  expect(getContext.mock.calls.filter(([kind])=>kind==='webgl')).toHaveLength(1)
})
