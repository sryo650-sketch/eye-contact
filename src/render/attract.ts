import { svgEye } from './eye'

// Cette animation d'accueil a sa propre horloge, indépendante des niveaux.
export function attractView(host: HTMLElement, controls: HTMLElement, leaders: HTMLElement) {
  const eye = svgEye(host)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let since = 0
  function draw(now: number) {
    const phase = ((now - since) % 12000) / 1000
    controls.hidden = phase >= 6
    leaders.hidden = !controls.hidden
    if (reduced.matches || phase < 6 || phase > 10) {
      eye.draw(0, 0)
    } else {
      const t = (phase - 6) / 4
      eye.draw(0.30 * Math.sin(Math.PI * t) ** 2, 115 * Math.sin(2 * Math.PI * t))
    }
  }
  return { draw, reset(now: number) { since = now; draw(now) } }
}
