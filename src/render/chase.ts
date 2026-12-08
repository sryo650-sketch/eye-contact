import { CAMERA_BOB_PERIOD, SPEED, TRACK } from '../engine/settings'

export function chaseCamera(distances: readonly number[]) {
  const rear = Math.min(...distances) / TRACK
  const duel = distances.length === 2
  // En duel, la caméra reste à 80 m du retardataire. La focale projette
  // sa silhouette à 80 % de sa taille solo, quel que soit l'écart de course.
  const back = duel ? .64 : .4
  const follow = duel ? rear - .16 : rear
  const bob = 1.4 * Math.sin(2*Math.PI * rear*TRACK / (CAMERA_BOB_PERIOD*SPEED))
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
