// Durées en millisecondes. Les distances sont exprimées en mètres.
export const TRACK = 100
export const SPEED = 16 / 1000
export const FIRST_SLEEP = [1200, 1800] as const
export const TWITCH = [250, 450] as const
export const AFTER_TWITCH = [400, 1200] as const
export const CLOSING = 250
export const AFTER_SCARE = 300
export const SCARE = { solo: 1700, duel: 1100 }
export const BETWEEN = { solo: 1500, duel: 1800, victory: 1700 }
export const STEP = 180
export const IDLE = 25_000

export function levelParams(level: number) {
  return {
    sleep: [Math.max(700, 2400 - level * 150), Math.max(1400, 3600 - level * 180)] as const,
    warn: Math.max(220, 750 - level * 60),
    stare: [1100, Math.min(2600, 1400 + level * 120)] as const,
    grace: Math.max(90, 220 - level * 15),
    fakes: level >= 3 ? Math.min(0.45, 0.12 + (level - 3) * 0.07) : 0,
  }
}
