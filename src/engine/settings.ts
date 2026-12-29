// Durées en millisecondes. Les distances sont exprimées en mètres.
export const TRACK = 100
export const SPEED = 16 / 1000
export const FIRST_SLEEP = [1200, 1800] as const
export const TWITCH = [250, 450] as const
export const AFTER_TWITCH = [400, 1200] as const
export const LONG_STARE = {
  minLevel: 4, firstDuelOpening: 3, chance: 1/8,
  duration: [4000, 5000], normalOpeningsBetween: 3,
} as const
// La lanterne donne le temps d'un niveau solo. Elle faiblit pendant FADING.
export const LIGHT = 18_000
export const LOW_LIGHT = 6_000
export const FADING = LIGHT
export const SNATCH = 250
export const CLOSING = 250
export const AFTER_SCARE = 300
export const SCARE = { solo: 1700, duel: 1100 }
export const BETWEEN = { solo: 1500, duel: 1800, victory: 1700 }
export const CAMERA_BOB_PERIOD = 360
export const IDLE = { play: 45_000, result: 20_000, tag: 40_000, warning: 5_000, operator: 25_000 } as const

export function pupilCueParams(level: number) {
  return {
    cueLead: Math.max(250, 700 - 50 * level),
    cueStrength: Math.max(0.3, 1 - 0.1 * (level - 1)),
    fakeCueChance: level >= 5 ? 0.30 : 0,
  }
}

export function levelParams(level: number) {
  return {
    sleep: [Math.max(700, 2400 - level * 150), Math.max(1400, 3600 - level * 180)] as const,
    warn: Math.max(220, 750 - level * 60),
    stare: [1100, Math.min(2600, 1400 + level * 120)] as const,
    grace: Math.max(90, 420 - level * 45),
    fakes: level >= 3 ? Math.min(0.45, 0.12 + (level - 3) * 0.07) : 0,
  }
}
