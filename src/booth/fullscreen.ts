// Le document actif (jeu ou classement) reçoit le raccourci de l'opérateur.
export function installFullscreen() {
  const status = document.querySelector<HTMLElement>('#fullscreen-status')!
  window.addEventListener('keydown', async e => {
    if (e.key.toLowerCase() !== 'f' || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable], dialog')) return
    e.preventDefault()
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      status.textContent = ''
    } catch { status.textContent = 'Fullscreen unavailable in this window.' }
  })
}
