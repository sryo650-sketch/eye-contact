import { hem, restElbow, restWrist, shoulder, type drape } from './drape'
import fragment from './cloak.frag?raw'

// Repère du buste, en unités de dessin. Les deux joueurs utilisent la même surface GPU.
// À droite, réserver la place du halo jusqu'au bout du balancement.
export const clothBounds={x:-32,y:-112,width:84,height:136,scale:2.5}
interface Light {
  lampX:number; lampY:number; player:number; intensity:number; stone:boolean
}

function setup() {
  const {x,y,width,height,scale}=clothBounds
  const surface=document.createElement('canvas')
  surface.className='cloth-surface'
  surface.width=width*scale; surface.height=height*scale
  const gl=surface.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,
    premultipliedAlpha:true,powerPreference:'low-power'})
  if(!gl)return null
  const program=gl.createProgram()!
  const vertex='attribute vec2 p; varying vec2 uv; void main(){uv=vec2(.5+.5*p.x,.5-.5*p.y);gl_Position=vec4(p,0.,1.);}'
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,source);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader) ?? 'GLSL')
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program) ?? 'GLSL')
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const p=gl.getAttribLocation(program,'p')
  gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,surface.width,surface.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE)
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST)
  const uniform=(name:string)=>gl.getUniformLocation(program,name)
  gl.uniform4f(uniform('bounds'),x,y,width,height)
  const gait=uniform('gait'),lamp=uniform('lamp'),hand=uniform('hand')
  gl.uniform4f(uniform('pattern'),restElbow.x,restElbow.y,restWrist.x,restWrist.y)
  gl.uniform2f(uniform('seams'),shoulder.y,hem)
  const arm=uniform('arm')
  const stone=uniform('stone'),trailing=uniform('trailing')
  return {
    available:()=>!gl.isContextLost(),
    draw(mask:HTMLCanvasElement,pose:ReturnType<typeof drape>,light:Light){
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,mask)
      gl.uniform3f(gait,pose.phase,pose.clothWeight,pose.cape[2])
      gl.uniform4f(lamp,light.lampX,light.lampY,light.player,light.intensity)
      gl.uniform3f(hand,pose.wrist.x,pose.wrist.y,pose.pendulum)
      gl.uniform4f(arm,pose.elbow.x,pose.elbow.y,pose.upper,pose.forearm)
      gl.uniform1f(stone,Number(light.stone));gl.uniform1f(trailing,pose.trailing)
      gl.drawArrays(gl.TRIANGLES,0,3)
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
