import { webglGlobe } from './globe'

export interface EyePose {
  facing: number
  yaw: number
  pitch: number
  pupil: number
  cue: number
  blood: number
  time: number
}
export interface EyeRenderer { draw(host: HTMLElement, pose: EyePose): void }

export function eyePose(facing: number, gaze: number, cue: number, time: number): EyePose {
  const away = 1 - facing
  const breath = Math.sin(time / 1250)
  const lock = Math.max(0, (facing - .91) / .09)
  return { facing, time, cue, blood: 0,
    yaw: away * (Math.PI - .12 + .075 * breath) + gaze * facing,
    pitch: away * .09 * Math.sin(time / 1800),
    pupil: .61 - .17 * facing - .23 * lock + .025 * breath + .21 * cue }
}

export function fearPose(elapsed: number, time: number): EyePose {
  const dilation = Math.min(1, Math.max(0, (elapsed - 145) / 360))
  return { facing: 1, yaw: 0, pitch: 0, pupil: .055 + .79 * dilation * dilation,
    blood: Math.min(1, elapsed / 730), cue: 0, time }
}

// Un seul contexte et une seule texture suivent le globe entre les trois écrans.
export function createEyeRenderer(): EyeRenderer {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  let paint: ReturnType<typeof webglGlobe> = null
  try { paint = webglGlobe(canvas) } catch { /* Compilation ou contexte indisponible. */ }
  canvas.addEventListener('webglcontextlost', () => { paint = null })
  const fallbacks = new WeakMap<HTMLElement, ReturnType<typeof svgEye>>()
  return { draw(host, pose) {
    if (paint) {
      if (canvas.parentElement !== host) host.replaceChildren(canvas)
      paint(pose, host.clientWidth)
    } else {
      let render = fallbacks.get(host)
      if (!render) {
        render = svgEye(host, host.id === 'scare-eye')
        fallbacks.set(host, render)
      }
      render(pose)
    }
  } }
}

// Chaque instance a ses propres dégradés et son propre masque SVG.
function svgEye(host: HTMLElement, scare: boolean) {
  const id = host.id
  const rim = scare ? 110 : 95
  const shape = 'M-200 0 Q0 -' + rim + ' 200 0 Q0 ' + rim + ' -200 0Z'
  host.innerHTML = `<svg viewBox="-211 -76 422 152" aria-hidden="true">
    <defs>
      <radialGradient id="${id}-white"><stop stop-color="#fff5e9"/><stop offset=".72" stop-color="#e7cabc"/><stop offset="1" stop-color="#ad766d"/></radialGradient>
      <radialGradient id="${id}-iris"><stop stop-color="#ffdc67"/><stop offset=".46" stop-color="#ff304c"/><stop offset="1" stop-color="#39000a"/></radialGradient>
      <clipPath id="${id}-clip"><path d="${shape}"/></clipPath>
    </defs>
    <g clip-path="url(#${id}-clip)"><rect x="-210" y="-80" width="420" height="160" fill="url(#${id}-white)"/>
    <g stroke="#b53a4c" stroke-width="1.4" fill="none" opacity=".58"><path d="M-199 3q38 -7 68 -22q12 -4 23 -2 M-195 -7q32 5 54 20q15 7 31 2 M199 -4q-45 8 -76 24q-13 4 -24 0 M194 9q-36 -6 -56 -19"/></g>
    <g class="iris"><circle r="${scare ? 70 : 62}" fill="url(#${id}-iris)"/><ellipse class="pupil" rx="14" ry="14" fill="#060508"/><circle cx="-18" cy="-20" r="9" fill="#fff" opacity=".85"/></g>
    <g fill="#201117"><rect class="upper" x="-205" y="-100" width="410" height="100"/><rect class="lower" x="-205" y="0" width="410" height="100"/></g></g>
    <path d="${shape}" stroke="#51222a" stroke-width="5" fill="none"/></svg>`
  const upper = host.querySelector('.upper')!
  const lower = host.querySelector('.lower')!
  const iris = host.querySelector('.iris')!
  const pupil = host.querySelector('.pupil')!
  return (pose: EyePose) => {
    const open = Math.max(pose.facing, .19 * pose.cue)
    upper.setAttribute('y', String(-100 - open * 100))
    lower.setAttribute('y', String(open * 100))
    iris.setAttribute('transform', 'translate(' + Math.sin(pose.yaw) * 64 * open + ' 0)')
    const radius = String(pose.pupil * (scare ? 70 : 62))
    pupil.setAttribute('rx', radius)
    pupil.setAttribute('ry', radius)
  }
}
