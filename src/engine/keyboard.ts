export function startMode(key: string, duelKeys: readonly [string, string]) {
  if (key === ' ') return 'solo'
  if (key === 'h') return 'hard'
  if (duelKeys.includes(key)) return 'duel'
}

export class Keyboard {
  readonly down = new Set<string>()

  press(key: string, repeat: boolean) {
    if (repeat || this.down.has(key)) return false
    this.down.add(key)
    return true
  }
  release(key: string) { this.down.delete(key) }
  clear() { this.down.clear() }
}
