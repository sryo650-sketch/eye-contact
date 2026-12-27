import { projectWorld, type ChaseCamera } from './chase'
import { project } from './corridor'
import { stoneMaterial } from './crypt-material'
import { mistBanks } from './mist-banks'
import { wakeCells } from './mist-wake'
import { hardLight } from './flame'
import vertex from './ground-mist.vert?raw'
import fragment from './ground-mist.frag?raw'

// Nappe indépendante : les dalles en cache peuvent rester immobiles pendant sa dérive.
export function groundMist(host: HTMLCanvasElement) {
  const layer=document.createElement('canvas')
  const gl=layer.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,powerPreference:'low-power'})
  if(!gl)return
  const program=gl.createProgram()!
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,source);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader) ?? 'GLSL')
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program) ?? 'GLSL')
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  const mesh=mistBanks()
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
  for(const [name,count,offset] of [['corner',2,0],['bank',4,2],['variation',2,6]] as const) {
    const attr=gl.getAttribLocation(program,name)
    gl.enableVertexAttribArray(attr)
    gl.vertexAttribPointer(attr,count,gl.FLOAT,false,32,offset*4)
  }
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,stoneMaterial())
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const loc=(name:string)=>gl.getUniformLocation(program,name)
  const camera=loc('camera'),horizon=loc('horizon'),lamps=loc('lamps'),lit=loc('lit'),time=loc('time')
  const lanes=loc('lanes'),finishBand=loc('finishBand'),front=loc('frontFeet')
  const glow=loc('glowTint')
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,wakeCells,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.uniform1i(loc('wake'),1)
  layer.className='ground-mist'
  layer.setAttribute('aria-hidden','true')
  host.after(layer)
  return {
    place(w:number,h:number,cam:ChaseCamera|undefined,x1:number,z1:number,x2:number,z2:number,dark:readonly boolean[],duel:boolean,hard:boolean,fuel:number) {
      // La nappe ne contient que des formes diffuses. Garder la pierre en pleine résolution.
      const W=Math.min(640,w),H=Math.max(1,Math.round(h*.58*W/w))
      if(layer.width!==W || layer.height!==H){layer.width=W;layer.height=H}
      gl.viewport(0,0,W,H)
      gl.uniform3f(camera,cam?.follow ?? 0,cam?.back ?? .4,(cam?.bob ?? 0)/h)
      gl.uniform2f(horizon,cam ? .5 : .47,cam ? .425 : .47)
      // Préserver le repère et les dalles voisines, quelle que soit la distance de la caméra.
      const floorY=(z:number)=>(cam ? projectWorld(w,h,0,0,z,cam) : project(w,h,0,0,z)).y/h
      gl.uniform3f(finishBand,floorY(1.04),floorY(.96),.58/H)
      gl.uniform2f(lanes,duel ? -.48 : 0,.48)
      gl.uniform4f(lamps,x1,z1,x2,z2)
      gl.uniform3fv(glow,hard ? hardLight : [.29,.80,.89])
      gl.uniform2f(lit,Number(!dark[0])*fuel,Number(!dark[1]))
    },
    draw(now:number,wake?:Uint8Array<ArrayBuffer>,frontFeet?:readonly number[]) {
      gl.uniform2f(front,frontFeet?.[0] ?? 2,frontFeet?.[1] ?? 2)
      if(wake)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,wakeCells,1,gl.RGBA,gl.UNSIGNED_BYTE,wake)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(time,now/1000)
      gl.drawArrays(gl.TRIANGLES,0,mesh.length/8)
    }
  }
}
