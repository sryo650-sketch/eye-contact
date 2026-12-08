// Carte périodique mise en cache. Rouge : grain minéral, vert : humidité, bleu : veinules.
let texture: HTMLCanvasElement | undefined
export function stoneMaterial() {
  if(texture)return texture
  const size=512
  const tile=document.createElement('canvas')
  tile.width=tile.height=size
  const ctx=tile.getContext('2d')!
  const pixels=ctx.createImageData(size,size)
  let seed=28756
  const layers=[4,8,16,32,64,128,256,512].map(n=>{
    const values=Float32Array.from({length:n*n},()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296))
    return (x:number,y:number)=>{
      const u=x*n/size,v=y*n/size, ix=Math.floor(u),iy=Math.floor(v),mask=n-1
      const value=(a:number,b:number)=>values[(a&mask)+n*(b&mask)]
      const f=u-ix,g=v-iy, s=f*f*(3-2*f),t=g*g*(3-2*g)
      return (value(ix,iy)*(1-s)+value(ix+1,iy)*s)*(1-t)+(value(ix,iy+1)*(1-s)+value(ix+1,iy+1)*s)*t
    }
  })
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const [a,b,c,d,e,f,g,h]=layers.map(sample=>sample(x,y))
    const grain=.17*c+.19*d+.20*e+.18*f+.12*g+.14*h
    const i=(x+y*size)*4
    pixels.data[i]=255*grain
    pixels.data[i+1]=255*(.45*a+.32*b+.16*c+.07*d)
    pixels.data[i+2]=255*Math.min(1,Math.abs(.42*b+.30*c+.19*d+.09*e-.49)*34)
    pixels.data[i+3]=255
  }
  ctx.putImageData(pixels,0,0)
  return texture=tile
}
