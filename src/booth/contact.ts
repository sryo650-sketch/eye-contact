// Le premier doigt de la scène tient la commande du joueur. Conserver
// séparément les touches physiques permet de les relâcher dans les deux ordres.
export class SoloContact {
  private id?: number
  private readonly keys = new Set<string>()

  press(id: number, primary: boolean, key: string) {
    if (!primary || this.id !== undefined) return false
    this.id = id
    this.keys.add(key)
    return true
  }
  owns(id: number) { return this.id === id }
  clear() {
    this.id = undefined
    this.keys.clear()
  }
  held(keyboard: ReadonlySet<string>) {
    // En solo le moteur ne consulte qu’une commande, Espace ou H.
    return this.id === undefined ? keyboard : this.keys
  }
}

export function installContact(scene: HTMLElement, contact: SoloContact, actions: {
  modality(touch: boolean): void
  movementKey(): string | undefined
  tick(): void
}) {
  window.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return
    const finger = e.pointerType === 'touch'
    actions.modality(finger)
    if (!finger || !actions.movementKey() || !(e.target instanceof Element)
      || e.target.closest('button, input, dialog')) return
    e.preventDefault()
    // Comme au clavier, solder l’intervalle écoulé avant de changer l’appui.
    actions.tick()
    const key = actions.movementKey()
    if (key && contact.press(e.pointerId, e.isPrimary, key)) scene.setPointerCapture(e.pointerId)
  })
  function end(e: PointerEvent) {
    if (!contact.owns(e.pointerId)) return
    actions.tick()
    contact.clear()
  }
  window.addEventListener('pointerup', end)
  window.addEventListener('pointercancel', end)
  scene.addEventListener('lostpointercapture', end)
  document.documentElement.addEventListener('pointerleave', end)
  window.addEventListener('pointermove', e => {
    if (e.clientX < 0 || e.clientY < 0 || e.clientX >= innerWidth || e.clientY >= innerHeight) end(e)
  })
  window.addEventListener('contextmenu', e => {
    if (!scene.hidden) e.preventDefault()
  })
}
