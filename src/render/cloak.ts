import { hem, restElbow, restWrist, shoulder, type drape } from './drape'
import { vertexSize, type CapeMesh } from './cape-mesh'
import type { Flame } from './flame'
import fragment from './cloak.frag?raw'

// Repère du buste, en unités de dessin. Les deux joueurs utilisent la même surface GPU.
// À droite, réserver la place du halo jusqu'au bout du balancement.
export const clothBounds={x:-32,y:-112,width:84,height:136,scale:2.5}
type Light = ReturnType<Flame['update']> & {
  gaze:number; lampX:number; lampY:number; player:number; stone:boolean; tint:[number,number,number]
}

function compile() {
  const {width,height,scale}=clothBounds
  const surface=document.createElement('canvas')
  surface.className='cloth-surface'
  surface.width=width*scale; surface.height=height*scale
  const gl=surface.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,
    premultipliedAlpha:true,powerPreference:'low-power'})
  if(!gl)return null
  gl.getExtension('KHR_parallel_shader_compile')
  const program=gl.createProgram()!
  const vertex=`
    attribute vec3 p;
    attribute vec4 normal;
    attribute vec2 yarn;
    uniform vec4 bounds;
    uniform float pass;
    varying vec2 uv;
    varying vec3 thread;
    varying vec4 woolNormal;
    void main(){
      uv=pass>1.5 ? (p.xy-bounds.xy)/bounds.zw : vec2(.5+.5*p.x,.5-.5*p.y);
      gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      thread=vec3(yarn,p.z);
      woolNormal=normal;
    }`
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,source);gl.compileShader(shader)
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  gl.flush()
  return {surface, gl, program}
}

// Lancer l'édition de liens pendant que la crypte se prépare.
let pending:ReturnType<typeof compile>
export function prepareCloak() {
  try { pending = compile() } catch { pending = null }
}
function setup() {
  const built = pending
  if (!built) return null
  const {surface, gl, program} = built
  const {x,y,width,height,scale}=clothBounds
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
  gl.useProgram(program)
  const triangle=gl.createBuffer(), vertices=gl.createBuffer(), indices=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,triangle)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const p=gl.getAttribLocation(program,'p')
  const yarn=gl.getAttribLocation(program,'yarn'), normal=gl.getAttribLocation(program,'normal')
  gl.enableVertexAttribArray(p)
  let uploaded=false
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,surface.width,surface.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE)
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST)
  const uniform=(name:string)=>gl.getUniformLocation(program,name)
  const pass=uniform('pass')
  gl.uniform4f(uniform('bounds'),x,y,width,height)
  const gait=uniform('gait'),lamp=uniform('lamp'),hand=uniform('hand')
  gl.uniform4f(uniform('pattern'),restElbow.x,restElbow.y,restWrist.x,restWrist.y)
  gl.uniform2f(uniform('seams'),shoulder.y,hem)
  const arm=uniform('arm'),flameShape=uniform('flameShape'),flameTint=uniform('flameTint')
  const gaze=uniform('gaze')
  const stone=uniform('stone'),trailing=uniform('trailing')
  return {
    available:()=>!gl.isContextLost(),
    draw(mask:HTMLCanvasElement,pose:ReturnType<typeof drape>,light:Light,mesh?:CapeMesh){
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,mask)
      gl.uniform3f(gait,pose.phase,pose.clothWeight,pose.cape[2])
      gl.uniform4f(lamp,light.lampX,light.lampY,light.player,light.intensity)
      gl.uniform4f(flameShape,light.tip,light.height,light.seconds,light.agitation)
      gl.uniform3fv(flameTint,light.tint)
      gl.uniform4f(hand,pose.wrist.x,pose.wrist.y,pose.pendulum,pose.pendulum+pose.lean)
      gl.uniform4f(arm,pose.elbow.x,pose.elbow.y,pose.upper,pose.forearm)
      gl.uniform1f(gaze,light.gaze)
      gl.uniform1f(stone,Number(light.stone));gl.uniform1f(trailing,pose.trailing)
      // Habiller le masque commun, puis interpoler les fibres et les normales
      // sur les triangles de la cape, uniquement là où le tissu est visible.
      gl.uniform1f(pass,mesh ? 1 : 0)
      gl.bindBuffer(gl.ARRAY_BUFFER,triangle)
      gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
      gl.drawArrays(gl.TRIANGLES,0,3)
      if(mesh){
        if(!uploaded){
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
          uploaded=true
        }
        gl.uniform1f(pass,2)
        gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
        gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STREAM_DRAW)
        gl.enableVertexAttribArray(yarn);gl.enableVertexAttribArray(normal)
        const stride=vertexSize*Float32Array.BYTES_PER_ELEMENT
        gl.vertexAttribPointer(p,3,gl.FLOAT,false,stride,0)
        gl.vertexAttribPointer(yarn,2,gl.FLOAT,false,stride,12)
        gl.vertexAttribPointer(normal,4,gl.FLOAT,false,stride,20)
        gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0)
        gl.disableVertexAttribArray(yarn);gl.disableVertexAttribArray(normal)
      }
      return surface
    }
  }
}

let shared:ReturnType<typeof setup>|undefined
export function cloakShader(){
  if(shared===undefined){
    try{shared=setup()}catch{shared=null}
  }
  return shared?.available()?shared:null
}
