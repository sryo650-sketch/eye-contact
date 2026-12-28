import type { ChaseCamera } from './chase'
import { drawCorridor, type Floor } from './corridor'
import { cryptMesh } from './crypt-mesh'
import { stoneMaterial } from './crypt-material'
import { groundMist } from './ground-mist'
import { hardLight } from './flame'
import fragment from './crypt.frag?raw'

const vertex = `
attribute vec3 point;
attribute vec2 coord;
attribute vec2 surface;
uniform vec3 camera;
uniform vec2 horizon;
varying vec3 world;
varying vec2 uv;
varying float shade;
varying float material;
void main(){
  world=point; uv=coord; shade=surface.x; material=surface.y;
  float w=camera.y+point.z-camera.x;
  gl_Position=vec4(1.32*point.x*camera.y,2.*(point.y-horizon.y)*camera.y+(horizon.x-camera.z)*w,w*.997-.035,w);
}`

function renderer(canvas: HTMLCanvasElement) {
  // Le canvas de présentation conserve le moteur 2D de repli si WebGL est indisponible.
  const scene=document.createElement('canvas')
  const gl=scene.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'})
  if(!gl)return null
  const program=gl.createProgram()!
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader=gl.createShader(kind)!
    gl.shaderSource(shader,source);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return null
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
  gl.useProgram(program)
  const mesh=cryptMesh()
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
  for(const [name,count,offset] of [['point',3,0],['coord',2,3],['surface',2,5]] as const) {
    const i=gl.getAttribLocation(program,name)
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,count,gl.FLOAT,false,28,offset*4)
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,stoneMaterial())
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.enable(gl.DEPTH_TEST)
  const loc=(name:string)=>gl.getUniformLocation(program,name)
  const camera=loc('camera'), horizon=loc('horizon'), size=loc('size'), lamps=loc('lamps'), duel=loc('duel')
  const reflection=loc('reflectionTint'), beam=loc('gaze'), targets=loc('targets')
  const dust=document.createElement('canvas')
  dust.width=480;dust.height=270;dust.className='crypt-dust'
  const pen=dust.getContext('2d')!
  let seed=145
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const motes=Array.from({length:108},()=>[rand()*2-1,rand()*1.25,rand()*2.9,rand()])
  scene.className='crypt-surface';scene.setAttribute('aria-hidden','true')
  canvas.after(scene,dust)
  const mist=groundMist(dust)
  scene.addEventListener('webglcontextlost',()=>{
    scene.hidden=true;dust.hidden=true
    const statues=canvas.parentElement?.querySelector<HTMLCanvasElement>('#statues')
    if(statues)statues.hidden=true
  })
  const litSeams=new Path2D()
  return (w:number,h:number,two:boolean,cam?:ChaseCamera,distances:readonly number[]=[],dark:readonly boolean[]=[],hard=false,fuel=1,gaze=0,sweep=0):Floor=>{
    if(gl.isContextLost())return drawCorridor(canvas,two,cam)
    const scale=Math.min(1,1920/w)
    const W=Math.max(1,Math.round(w*scale)), H=Math.max(1,Math.round(h*scale))
    if(scene.width!==W || scene.height!==H){scene.width=W;scene.height=H}
    const follow=cam?.follow ?? 0, back=cam?.back ?? .4, bob=cam?.bob ?? 0
    gl.viewport(0,0,W,H);gl.clearColor(.09,.115,.13,1)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform3f(camera,follow,back,2*bob/h)
    gl.uniform2f(horizon,cam?0:.06,cam ? .425 : .47)
    gl.uniform2f(size,W,H);gl.uniform1f(duel,Number(two))
    const offset=.277*25/108*h/(.66*w)
    const depth=(i:number)=>distances[i]!==undefined && !dark[i]?distances[i]/100:-4
    gl.uniform4f(lamps,(two?-.48:0)+offset,depth(0),.48+offset,depth(1))
    gl.uniform2f(beam,gaze,sweep)
    if(two){
      const a=back/(back+distances[0]/100-follow), b=back/(back+distances[1]/100-follow)
      gl.uniform4f(targets,.5-.66*.48*a,.5-.425*a,.5+.66*.48*b,.5-.425*b)
    }
    gl.uniform3fv(reflection,(hard ? hardLight : [.14,.79,1]).map(v=>v*fuel))
    mist?.place(w,h,cam,(two?-.48:0)+offset,distances[0]===undefined?-4:distances[0]/100,
      .48+offset,distances[1]===undefined?-4:distances[1]/100,dark,two,hard,fuel)
    gl.drawArrays(gl.TRIANGLES,0,mesh.length/7)
    pen.clearRect(0,0,480,270)
    for(const [x,y,z,s] of motes) {
      if(z<follow-.05)continue
      const k=back/(back+z-follow)
      pen.fillStyle='rgba(190,205,202,'+(.15+.29*s)+')'
      pen.fillRect(480*(.5+.66*x*k),270*((cam ? .5 : .47)+((cam ? .425 : .47)-y)*k+bob/h),.35+.60*k,.5+.55*k)
    }
    return {w,h,get webgl(){return !scene.hidden},litSeams,drawMist:mist?.draw}
  }
}
const scenes=new WeakMap<HTMLCanvasElement,ReturnType<typeof renderer>>()
export function drawCrypt(canvas:HTMLCanvasElement,duel:boolean,camera?:ChaseCamera,distances?:readonly number[],dark?:readonly boolean[],hard=false,fuel=1,gaze=0,sweep=0) {
  if(!scenes.has(canvas)){
    try { scenes.set(canvas,renderer(canvas)) }
    catch { scenes.set(canvas,null) }
  }
  const draw=scenes.get(canvas)
  return draw ? draw(canvas.clientWidth,canvas.clientHeight,duel,camera,distances,dark,hard,fuel,gaze,sweep) : drawCorridor(canvas,duel,camera)
}
