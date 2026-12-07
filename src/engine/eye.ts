import { AFTER_TWITCH, CLOSING, FIRST_SLEEP, TWITCH, levelParams, pupilCueParams } from './settings'

export type Random = () => number
type Lid = 'closed' | 'opening' | 'open' | 'closing' | 'fake'
export interface Eye {
  lid: Lid
  elapsed: number
  duration: number
  plan?: { fake: boolean; showCue: boolean }
  afterFake?: Eye
}

function range([min, max]: readonly [number, number], random: Random) {
  return min + random() * (max - min)
}
export function eye(lid: Lid, duration: number): Eye {
  return { lid, elapsed: 0, duration }
}
function away(duration: number, level: number, random: Random): Eye {
  const fake = random() < levelParams(level).fakes
  const chance = pupilCueParams(level).fakeCueChance
  return { ...eye('closed', duration), plan: { fake, showCue: !fake || (chance > 0 && random() < chance) } }
}

export const firstEye = (random: Random, level = 1) => away(range(FIRST_SLEEP, random), level, random)

export function pupilCue(e: Eye, level: number) {
  const awayPhase = e.afterFake ?? e
  if (!awayPhase.plan?.showCue) return 0
  const { cueLead, cueStrength } = pupilCueParams(level)
  // Après une feinte, le repos peut durer seulement 400 ms. L'indice
  // commence alors pendant le retour, sans rallonger cette fenêtre sûre.
  const remaining = e.duration - e.elapsed + (e.afterFake?.duration ?? 0)
  const progress = Math.max(0, 1 - remaining / cueLead)
  return cueStrength * progress * (2 - progress)
}

export function nextEye(current: Eye, level: number, random: Random): Eye {
  const p = levelParams(level)
  switch (current.lid) {
    case 'closed': {
      if (!current.plan?.fake) return eye('opening', p.warn)
      const twitch = eye('fake', range(TWITCH, random))
      twitch.afterFake = away(range(AFTER_TWITCH, random), level, random)
      return twitch
    }
    case 'fake': return current.afterFake!
    case 'opening': return eye('open', range(p.stare, random))
    case 'open': return eye('closing', CLOSING)
    case 'closing': return away(range(p.sleep, random), level, random)
  }
}

export function openness({ lid, elapsed, duration }: Eye) {
  const t = elapsed / duration
  switch (lid) {
    case 'closed': return 0
    case 'opening': return t ** 1.6
    case 'open': return 1
    case 'closing': return 1 - t
    case 'fake': return Math.sin(t * Math.PI) * 0.5
  }
}
