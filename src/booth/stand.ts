import { IDLE } from '../engine/settings'

interface StandActions {
  active(): boolean
  home(): void
  clearBoard(): void
  releaseKeys(): void
}

export function installStand(dialog: HTMLDialogElement, actions: StandActions) {
  let lastAction = performance.now()
  const activity = () => { lastAction = performance.now() }
  function checkIdle() {
    if ((actions.active() || dialog.open) && performance.now() - lastAction >= IDLE) actions.home()
  }

  window.addEventListener('keydown', e => {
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
  window.addEventListener('keyup', activity)
  window.addEventListener('pointerdown', activity)
  window.addEventListener('input', activity)
  dialog.addEventListener('close', () => {
    actions.releaseKeys()
    if (dialog.returnValue === 'clear') {
      actions.clearBoard()
      actions.home()
    }
  })
  document.addEventListener('visibilitychange', checkIdle)
  setInterval(checkIdle, 250)
}
