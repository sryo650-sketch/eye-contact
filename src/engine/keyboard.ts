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
