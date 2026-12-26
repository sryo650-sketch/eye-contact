import { webglGlobe } from './globe'
import { openness, pupilCue, type Eye, type Turn } from '../engine/eye'
import { pupilCueParams } from '../engine/settings'

export interface EyePose {
  facing: number
  yaw: number
  pitch: number
  orbit: number
  bearing: number
  twist: number
  pupil: number
  cue: number
  shiver: number
  wound?: number
  blood: number
  time: number
}
export interface EyeRenderer { draw(host: HTMLElement, pose: EyePose): void }

export function vascularCue(cue: number, level: number) {
  const { cueLead, cueStrength } = pupilCueParams(level)
  // Retrouver la progression temporelle à partir de l'enveloppe du moteur.
  const t = 1 - Math.sqrt(Math.max(0, 1 - cue / cueStrength))
  const phase = 2 * Math.PI * cueLead / 1000 * (2 * t + 3 * t * t)
  const fade = Math.min(1, (1 - t) / .08)
  const pulse = cue * fade * (.40 + .60 * Math.sin(phase / 2) ** 2)
  const shiver = cue * fade * Math.sin(phase * 2) * (1.8 * Math.PI / 180)
  return { pulse, shiver }
}

export function eyePose(facing: number, gaze: number, cue: number, time: number, turn?: Turn, level = 1): EyePose {
  const away = 1 - facing
  const breath = Math.sin(time / 1250)
  const lock = Math.max(0, (facing - .91) / .09)
  const { pulse, shiver } = vascularCue(cue, level)
  const vertical = turn?.side === 'up' || turn?.side === 'down'
  const reverse = turn?.side === 'left' || turn?.side === 'down'
  const bearing = (vertical ? Math.PI / 2 : 0) + (turn?.tilt ?? 0)
  return { facing, time, cue: pulse, shiver, blood: 0,
    orbit: away * Math.PI * (reverse ? -1 : 1), bearing,
    // Contre-rotation autour de l'axe optique : même dos et même face
    // pour les quatre chemins, jusque dans l'orientation des vaisseaux.
    twist: bearing * (2 * away - 1),
    yaw: away * (-.12 + .075 * breath) + gaze * facing,
    pitch: away * .09 * Math.sin(time / 1800) + shiver,
    pupil: .61 - .17 * facing - .23 * lock + .025 * breath }
}

export function playEyePose(e: Eye, gaze: number, time: number, level: number, hard = false) {
  // En HARD, garder le pivot et la respiration, sans annoncer le tirage du moteur.
  const cue = hard ? 0 : pupilCue(e, level)
  const pose = eyePose(openness(e), gaze, cue, time, e.turn, level)
  // Revenir au regard ordinaire avant que le globe commence son vrai pivot.
  const scanStart = 2600, scanEnd = e.duration - 160
  if (e.lid === 'open' && e.longStare && e.elapsed > scanStart && e.elapsed < scanEnd) {
    const phase = Math.PI * (e.elapsed - scanStart) / (scanEnd - scanStart)
    const envelope = Math.sin(phase)
    pose.yaw += .19 * Math.sin(2*phase) * envelope
    pose.pupil -= .048 * envelope**2
  }
  return pose
}

export function fearPose(elapsed: number, time: number): EyePose {
  const dilation = Math.min(1, Math.max(0, (elapsed - 145) / 360))
  return { facing: 1, yaw: 0, pitch: 0, orbit: 0, bearing: 0, twist: 0, pupil: .055 + .79 * dilation * dilation,
    blood: Math.min(1, elapsed / 730), cue: 0, shiver: 0, time }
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
    <path class="pulse-veins" clip-path="url(#${id}-clip)" fill="none" stroke="#98404b" opacity="0"
      d="M-199 3q38 -7 68 -22q12 -4 23 -2 M-195 -7q32 5 54 20q15 7 31 2 M199 -4q-45 8 -76 24q-13 4 -24 0 M194 9q-36 -6 -56 -19"/>
    <path d="${shape}" stroke="#51222a" stroke-width="5" fill="none"/></svg>`
  const upper = host.querySelector('.upper')!
  const lower = host.querySelector('.lower')!
  const iris = host.querySelector('.iris')!
  const pupil = host.querySelector('.pupil')!
  const veins = host.querySelector('.pulse-veins')!
  return (pose: EyePose) => {
    const open = pose.facing
    upper.setAttribute('y', String(-100 - open * 100))
    lower.setAttribute('y', String(open * 100))
    const side = Math.sin(pose.orbit)
    const x = Math.sin(pose.yaw) * open + side * Math.cos(pose.bearing)
    const y = side * Math.sin(pose.bearing)
    iris.setAttribute('transform', 'translate(' + 64 * x + ' ' + -40 * y + ')')
    veins.setAttribute('opacity', String(pose.cue))
    veins.setAttribute('stroke-width', String(1.4 + pose.cue))
    host.style.rotate = pose.shiver ? pose.shiver + 'rad' : ''
    const radius = String(pose.pupil * (scare ? 70 : 62))
    pupil.setAttribute('rx', radius)
    pupil.setAttribute('ry', radius)
  }
}
