import { AFTER_TWITCH, CLOSING, FIRST_SLEEP, LONG_STARE, TWITCH, levelParams, pupilCueParams } from './settings'

export type Random = () => number
type Lid = 'closed' | 'opening' | 'open' | 'closing' | 'fake' | 'dark'
const sides = ['left', 'right', 'up', 'down'] as const
export interface Turn { side: typeof sides[number]; tilt: number }

export function chooseTurn(previous: Turn | undefined, random: Random): Turn {
  const choices = sides.filter(side => side !== previous?.side)
  const draw = Math.min(random(), 1 - Number.EPSILON) * choices.length
  const index = Math.floor(draw)
  // La fraction restante donne une obliquité indépendante du côté choisi.
  const fraction = draw - index
  const degrees = fraction < .5 ? -13 + 16 * fraction : 5 + 16 * (fraction - .5)
  return { side: choices[index], tilt: degrees * Math.PI / 180 }
}
export interface Eye {
  lid: Lid
  elapsed: number
  duration: number
  longStare?: true
  cut?: true
  surge?: true
  from?: number
  plan?: { fake: boolean; showCue: boolean }
  afterFake?: Eye
  turn?: Turn
}

const DARK = [480, 620] as const
const SURGE_CHANCE = .72
export function range([min, max]: readonly [number, number], random: Random) {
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

export const firstEye = (random: Random, level = 1, turn?: Turn): Eye => ({ ...away(range(FIRST_SLEEP, random), level, random), turn })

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

export function nextEye(current: Eye, level: number, random: Random, allowLongStare = false): Eye {
  const p = levelParams(level)
  switch (current.lid) {
    case 'closed': {
      if (current.cut) return { ...eye('dark', range(DARK, random)), turn: current.turn }
      const turn = chooseTurn(current.turn, random)
      if (!current.plan?.fake) return { ...eye('opening', p.warn), turn }
      const twitch = eye('fake', range(TWITCH, random))
      twitch.turn = turn
      twitch.afterFake = { ...away(range(AFTER_TWITCH, random), level, random), turn }
      return twitch
    }
    case 'dark': {
      const turn = chooseTurn(current.turn, random)
      return random() < SURGE_CHANCE
        ? { ...eye('open', range(p.stare, random)), turn, surge: true }
        : { ...eye('closed', range([900, 1500], random)), plan: { fake: false, showCue: true }, turn: current.turn }
    }
    case 'fake': return current.afterFake!
    case 'opening':
      if (allowLongStare && random() < LONG_STARE.chance) {
        return { ...eye('open', range(LONG_STARE.duration, random)), turn: current.turn, longStare: true }
      }
      return { ...eye('open', range(p.stare, random)), turn: current.turn }
    case 'open': return { ...eye('closing', CLOSING), turn: current.turn }
    case 'closing': return { ...away(range(p.sleep, random), level, random), turn: current.turn }
  }
}

export function openness({ lid, elapsed, duration, from = 0 }: Eye) {
  const t = elapsed / duration
  switch (lid) {
    case 'closed': case 'dark': return 0
    case 'opening': return from + (1 - from) * t ** 1.6
    case 'open': return 1
    case 'closing': return 1 - t
    case 'fake': return Math.sin(t * Math.PI) * 0.5
  }
}
