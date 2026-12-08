import { SPEED, STEP, TRACK } from '../engine/settings'

// Une période complète contient les deux appuis du rythme de pas existant.
export const strideLength = 2 * STEP * SPEED

export function chaseCamera(distances: readonly number[]) {
  const follow = Math.min(...distances) / TRACK
  const gap = Math.max(...distances) / TRACK - follow
  // Au-delà de 45 m d’écart, reculer et resserrer le champ progressivement.
  // Le retardataire garde son cadrage et la perspective du meneur s’aplatit.
  const t = Math.max(0, Math.min(1, (gap - .45) / .55))
  const back = .4 + .20 * t*t*(3-2*t)
  const bob = 1.4 * Math.sin(2*Math.PI * follow*TRACK / strideLength)
  return {follow, back, bob}
}
export type ChaseCamera = ReturnType<typeof chaseCamera>

export function projectWorld(w: number, h: number, lane: number, elevation: number, depth: number, cam: ChaseCamera) {
  const scale = cam.back / Math.max(.05, cam.back + depth - cam.follow)
  return { x: w*(.5+.66*lane*scale), y: h*(.50+(.425-elevation)*scale)+cam.bob, scale }
}

export function projectEye(w: number, h: number, cam: ChaseCamera, wound: number) {
  // Centre et diamètre physiques fixes. Seul le recul à l’arrivée déplace le globe.
  const p = projectWorld(w,h,0,1.09,1.8+2.6*wound,cam)
  return { x:p.x, y:p.y, diameter:1.725*h*p.scale }
}

export function footfall(distance: number, leg: number) {
  const phase = (distance / strideLength + leg*.5) % 1
  const swing = Math.max(0, 2*phase-1)
  // Le pied se pose devant le bassin ; le bassin passe à son aplomb à mi-appui.
  const plantedAt = distance + (.25-phase)*strideLength
  return {
    depth: (plantedAt + strideLength*swing*swing*(3-2*swing)) / TRACK,
    lift: Math.sin(Math.PI*swing)**2,
  }
}
