import fragment from './globe.frag?raw'
import { vesselMap } from './vessels'
import type { EyePose } from './eye'

const vertex = 'attribute vec2 p; varying vec2 plane; void main(){plane=p;gl_Position=vec4(p,0.,1.);}'

export function webglGlobe(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, powerPreference: 'low-power' })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) ?? 'GLSL')
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) ?? 'WebGL')
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vesselMap())
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const uniform = (key: string) => gl.getUniformLocation(program, key)
  const rotation = uniform('rotation'), pupil = uniform('pupil'), cue = uniform('cue')
  const fear = uniform('fear'), pixel = uniform('pixel')
  const turn = uniform('turn'), wound = uniform('wound')
  let scale = 1, samples = 0, total = 0, last = 0
  return (pose: EyePose, width: number) => {
    const dt = pose.time - last
    last = pose.time
    if (dt >= 7 && dt < 100) {
      total += dt
      if (++samples >= 48) {
        if (total / samples > 20) scale = Math.max(.55, scale - .15)
        else if (total / samples < 17.4) scale = Math.min(1, scale + .05)
        samples = total = 0
      }
    }
    const size = Math.max(2, Math.round(Math.min(width * Math.min(devicePixelRatio, 1.5), 960) * scale))
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = canvas.height = size
      gl.viewport(0,0,size,size)
    }
    gl.uniform2f(rotation, pose.yaw, pose.pitch)
    gl.uniform3f(turn, pose.bearing, pose.orbit, pose.twist)
    gl.uniform1f(pupil, pose.pupil)
    gl.uniform1f(cue, pose.cue)
    gl.uniform1f(wound, pose.wound ?? 0)
    gl.uniform1f(fear, pose.blood)
    gl.uniform1f(pixel, 4 / size)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
