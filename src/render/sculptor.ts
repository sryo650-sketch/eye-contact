import fragment from './statue.frag?raw'

import { poses, outfits, view, type Statue } from './statue-model'

// Chaque définition est sculptée en deux lumières, puis gardée en image.
const pause = () => new Promise(resolve => setTimeout(resolve, 1))
export async function sculptor() {
  let raw = 320
  const canvas = new OffscreenCanvas(raw, raw)
  const gl = canvas.getContext('webgl', { powerPreference: 'low-power', alpha: true, antialias: false, depth: false, preserveDrawingBuffer: true, premultipliedAlpha: true })
  if (!gl) return null
  canvas.addEventListener('webglcontextlost', () => self.postMessage(null))
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 plane;void main(){plane=p*.5+.5;gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source); gl.compileShader(shader)
    gl.attachShader(program, shader); gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await pause()
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW)
  gl.viewport(0, 0, raw, raw)
  const p = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  const loc = (n: string) => gl.getUniformLocation(program, n)
  gl.uniform4f(loc('frame'), view.x, view.y, view.w, view.h)
  gl.enable(gl.SCISSOR_TEST)
  const pixel = new Uint8Array(4)
  const air = new OffscreenCanvas(raw,raw)
  const pen = air.getContext('2d')!
  return async ({pose,turn,side,seed,outfit}:Statue, detail:number) => {
    if (raw !== detail) {
      raw = canvas.width = canvas.height = air.width = air.height = detail
      gl.viewport(0,0,raw,raw)
    }
    // Même nombre de pixels par bande à toutes les définitions.
    const band = 5120/raw
    gl.uniform1f(loc('pixel'), 1.15*view.w/raw)
    const s = poses[pose]
    gl.uniform3fv(loc('J'), s.joints.flat())
    gl.uniform4f(loc('form'), s.low, s.cut, Number(!!s.broken), seed)
    gl.uniform3fv(loc('wear'), outfits[outfit])
    gl.uniform4f(loc('light'), Number(outfits[outfit][1] === 4), ...(s.drop ?? [0, -1, 0]))
    const yaw = s.yaws[turn % s.yaws.length] + .7 * Math.sin(seed * 5)
    const images:ImageBitmap[] = []
    for (const gaze of [0,1]) {
      gl.uniform4f(loc('view'), Math.cos(yaw), Math.sin(yaw), gaze, side)
      // Fractionner aussi la charge GPU. Un worker seul ne suffit pas à libérer la carte.
      for (let y=0;y<raw;y+=band) {
        if (gl.isContextLost()) throw Error('Sculpture interrompue')
        gl.scissor(0,y,raw,band)
        gl.drawArrays(gl.TRIANGLES,0,3)
        // Attendre cette bande dans le worker, sans saturer la file de la carte.
        gl.readPixels(0,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        await pause()
      }
      images.push(canvas.transferToImageBitmap())
    }
    pen.globalCompositeOperation = 'source-over'
    pen.drawImage(images[0],0,0)
    pen.globalCompositeOperation = 'source-in'
    pen.fillStyle='#2f3f48'; pen.fillRect(0,0,raw,raw)
    images.push(air.transferToImageBitmap())
    return images
  }
}
