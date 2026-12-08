import { SPEED, TRACK } from '../engine/settings'

// Une foulée visuelle dure 960 ms à la vitesse de course. Les contacts sont en
// coordonnées du couloir : une semelle en appui avance seulement à l’écran.
export const strideLength = 960 * SPEED
const smooth = (t: number) => t*t*(3-2*t)
export const phaseAt = (distance: number) => distance / strideLength + .25

export function footfall(distance: number, leg: number) {
  const phase = (phaseAt(distance) + leg*.5) % 1
  let swing = Math.max(0, 2*phase-1)
  let anchor = distance + (.25-phase)*strideLength
  const next = anchor + strideLength
  // Au départ les pieds sont côte à côte. Le premier pied libre fait un demi-pas.
  const firstSwing = anchor < -strideLength*.25
  if (firstSwing) {
    anchor = 0
    swing = Math.min(1, distance / (.25*strideLength))
  }
  const heel = phase < .5 ? smooth(Math.max(0,(phase-.32)/.18)) : 1-smooth(swing)
  return {
    depth: (anchor + (next-anchor)*smooth(swing)) / TRACK,
    lift: Math.sin(Math.PI*swing)**2,
    heel: firstSwing ? Math.sin(Math.PI*swing) : heel,
  }
}

export function clothAfterStop(age: number) {
  // L’ourlet dépasse légèrement le repos, puis se pose à 260 ms.
  const t = Math.min(1, Math.max(0, age / 260))
  return (1-t)**2 * Math.cos(1.7*Math.PI*t)
}

// Au relâchement, le pied libre se range le premier ; l’autre conserve son appui.
export function bootPlacement(distance: number, leg: number, moving: boolean, age: number, start: number, second: boolean) {
  const t = moving ? age/100 : (age-(second ? 130 : 0))/130
  const progress = smooth(Math.max(0, Math.min(1, t)))
  const extension = start + (Number(moving)-start)*progress
  const contact = footfall(distance,leg)
  const rest = distance/TRACK
  const gatherLift = moving ? 0 : start*Math.sin(Math.PI*progress)
  return {
    extension,
    depth: rest+(contact.depth-rest)*extension,
    lift: Math.max(contact.lift*extension,gatherLift),
    heel: contact.heel*extension,
  }
}
