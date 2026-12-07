import { eyePose, type EyeRenderer } from './eye'

// Cette animation d'accueil a sa propre horloge, indépendante des niveaux.
export function attractView(host: HTMLElement, controls: HTMLElement, leaders: HTMLElement, eye: EyeRenderer) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let since = 0
  function draw(now: number) {
    const phase = ((now - since) % 12000) / 1000
    controls.hidden = phase >= 6
    leaders.hidden = !controls.hidden
    const facing = reduced.matches ? .92 : .5 + .5 * Math.cos(phase * Math.PI / 6)
    const gaze = reduced.matches ? -.12 : .32 * Math.sin(phase * Math.PI / 3 - .5)
    eye.draw(host, eyePose(facing, gaze, 0, reduced.matches ? 0 : now))
  }
  return { draw, reset(now: number) { since = now; draw(now) } }
}
