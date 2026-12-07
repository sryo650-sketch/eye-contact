import { AFTER_TWITCH, CLOSING, FIRST_SLEEP, TWITCH, levelParams } from './settings'

export type Random = () => number
type Lid = 'closed' | 'opening' | 'open' | 'closing' | 'fake'
export interface Eye { lid: Lid; elapsed: number; duration: number }

function range([min, max]: readonly [number, number], random: Random) {
  return min + random() * (max - min)
}
export function eye(lid: Lid, duration: number): Eye {
  return { lid, elapsed: 0, duration }
}
export const firstEye = (random: Random) => eye('closed', range(FIRST_SLEEP, random))

export function nextEye(lid: Lid, level: number, random: Random): Eye {
  const p = levelParams(level)
  switch (lid) {
    case 'closed': return random() < p.fakes ? eye('fake', range(TWITCH, random)) : eye('opening', p.warn)
    case 'fake': return eye('closed', range(AFTER_TWITCH, random))
    case 'opening': return eye('open', range(p.stare, random))
    case 'open': return eye('closing', CLOSING)
    case 'closing': return eye('closed', range(p.sleep, random))
  }
}

export function openness({ lid, elapsed, duration }: Eye) {
  const t = elapsed / duration
  switch (lid) {
    case 'closed': return 0
    case 'opening': return t ** 1.6
    case 'open': return 1
    case 'closing': return 1 - t
    case 'fake': return Math.sin(t * Math.PI) * 0.22
  }
}
