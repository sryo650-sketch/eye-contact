import { IDLE } from '../engine/settings'

type Screen = 'title' | 'play' | 'result' | 'tag'

interface StandActions {
  tactile?(): boolean
  holdingMove(): boolean
  home(): void
  clearBoard(): void
  releaseKeys(): void
}

export function installStand(dialog: HTMLDialogElement, warning: HTMLElement, actions: StandActions) {
  let screen: Screen = 'title'
  let lastAction = performance.now()
  const dismissed = new Set<string>()

  function activity() {
    lastAction = performance.now()
    warning.hidden = true
  }
  function checkIdle() {
    const limit = dialog.open ? IDLE.operator : screen === 'title' ? 0 : IDLE[screen]
    if (!limit) return
    if (!dialog.open && screen === 'play' && actions.holdingMove()) { activity(); return }
    const remaining = limit - (performance.now() - lastAction)
    if (remaining <= 0) { actions.home(); return true }
    if (!dialog.open && remaining <= IDLE.warning) {
      const prompt = actions.tactile?.() ? 'Tap the screen' : 'Press any key'
      const message = 'Still there? ' + prompt + ' · ' + Math.ceil(remaining / 1000) + '…'
      if (warning.textContent !== message) warning.textContent = message
      warning.hidden = false
    }
  }

  window.addEventListener('keydown', e => {
    const key = e.code || e.key
    // Un nouvel appui peut suivre un keyup perdu quand la fenêtre perd le focus.
    if (!e.repeat) dismissed.delete(key)
    if (checkIdle() || (!warning.hidden && !e.repeat) || dismissed.has(key)) {
      dismissed.add(key)
      if (!e.repeat) activity()
      e.preventDefault()
      e.stopImmediatePropagation()
      return
    }
    if (e.repeat) return
    activity()
    if (dialog.open) return
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'x') {
      e.preventDefault()
      e.stopImmediatePropagation()
      actions.releaseKeys()
      dialog.returnValue = 'cancel'
      dialog.showModal()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopImmediatePropagation()
      actions.home()
    }
  }, true)
  window.addEventListener('keyup', e => {
    activity()
    if (dismissed.delete(e.code || e.key)) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  }, true)
  window.addEventListener('pointerdown', activity)
  window.addEventListener('input', activity)
  dialog.addEventListener('close', () => {
    actions.releaseKeys()
    activity()
    if (dialog.returnValue === 'clear') {
      actions.clearBoard()
      actions.home()
    }
  })
  document.addEventListener('visibilitychange', checkIdle)
  setInterval(checkIdle, 250)
  return (next: Screen) => { screen = next; activity() }
}
