import { CAMERA_BOB_PERIOD, SPEED, TRACK } from '../engine/settings'

export function chaseCamera(distances: readonly number[]) {
  const follow = Math.min(...distances) / TRACK
  const gap = Math.max(...distances) / TRACK - follow
  // Au-delà de 45 m d’écart, reculer et resserrer le champ progressivement.
  // Le retardataire garde son cadrage et la perspective du meneur s’aplatit.
  const t = Math.max(0, Math.min(1, (gap - .45) / .55))
  const back = .4 + .20 * t*t*(3-2*t)
  const bob = 1.4 * Math.sin(2*Math.PI * follow*TRACK / (CAMERA_BOB_PERIOD*SPEED))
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
