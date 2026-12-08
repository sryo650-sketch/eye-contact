import type { Turn } from '../engine/eye'
import type { Floor } from './corridor'
import { drawCrypt } from './crypt'
import { eyePose, type EyeRenderer } from './eye'

const gestures = ['scan','glance','feint','rest','turn','shiver'] as const
type Gesture = typeof gestures[number]
const duration: Record<Gesture, [number, number]> = {
  scan: [3200,5600], glance: [850,1500], feint: [1300,2200],
  rest: [1600,3700], turn: [2600,4200], shiver: [1100,1900],
}

export function nextGesture(last: Gesture | undefined, random = Math.random) {
  const available = gestures.filter(gesture => gesture !== last)
  const name = available[Math.floor(random()*available.length)]
  const [min,max] = duration[name]
  const sides: Turn['side'][] = ['left','right','up','down']
  return { name, duration: min+random()*(max-min),
    turn: { side: sides[Math.floor(random()*4)], tilt: (random()-.5)*.24 }, sign: random()<.5 ? -1 : 1 }
}

export function idlePose(gesture: ReturnType<typeof nextGesture>, t: number, now: number) {
  const wave = Math.sin(Math.PI*t)**2
  let facing = 1, gaze = 0, pitch = 0
  switch(gesture.name) {
    case 'scan': gaze = .62*Math.sin(2*Math.PI*t)*wave; break
    case 'glance': gaze = .76*Math.min(1,wave*4)*Math.min(1,(1-t)*5); break
    case 'feint': facing -= .44*wave; break
    case 'turn': facing -= wave; break
    case 'shiver': pitch = .085*wave*Math.sin(t*35); break
    case 'rest': break
  }
  const pose = eyePose(facing,gaze*gesture.sign,0,gesture.name==='rest'?0:now,gesture.turn)
  pose.pitch += pitch
  return pose
}

export function attractView(host: HTMLElement, controls: HTMLElement, leaders: HTMLElement, eye: EyeRenderer) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = document.getElementById('cover-floor') as HTMLCanvasElement
  let since = 0, start = 0
  let gesture = nextGesture(undefined)
  let floor: Floor | undefined
  function select(now: number) {
    gesture = nextGesture(gesture.name)
    start = now
  }
  function draw(now: number) {
    controls.hidden = (now - since) % 12000 >= 6000
    leaders.hidden = !controls.hidden
    if (!floor || floor.w !== canvas.clientWidth || floor.h !== canvas.clientHeight) floor = drawCrypt(canvas,false)
    floor.drawMist?.(now)
    if (now-start >= gesture.duration) select(now)
    host.dataset.gesture = reduced.matches ? 'rest' : gesture.name
    eye.draw(host, reduced.matches ? eyePose(1,-.12,0,0) : idlePose(gesture,(now-start)/gesture.duration,now))
  }
  return { draw, reset(now: number) { since = now; select(now); draw(now) } }
}
