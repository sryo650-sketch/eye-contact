export interface EyeRenderer {
  draw(open: number, direction: number): void
  jumpscare(progress: number): void
}

// Chaque instance a ses propres dégradés et son propre masque SVG.
export function svgEye(host: HTMLElement, scare = false): EyeRenderer {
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
  function draw(open: number, direction: number) {
    upper.setAttribute('y', String(-100 - open * 100))
    lower.setAttribute('y', String(open * 100))
    iris.setAttribute('transform', 'translate(' + direction * open + ' 0)')
    const radius = String(14 + (1 - open) * 14)
    pupil.setAttribute('rx', radius)
    pupil.setAttribute('ry', radius)
  }
  draw(scare ? 1 : 0, 0)
  return { draw, jumpscare(progress) {
    const k = Math.min(1, progress) ** 2
    pupil.setAttribute('rx', String(8 + 34 * k))
    pupil.setAttribute('ry', String(40 + 6 * k))
  } }
}
