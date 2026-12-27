import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installStand } from '../src/booth/stand'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance','setInterval','clearInterval'] })
  vi.stubGlobal('window',new EventTarget())
  vi.stubGlobal('document',new EventTarget())
})
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals() })

function fixture() {
  const warning = { hidden:true, textContent:'' }
  const home = vi.fn(() => enter('title'))
  const holdingMove = vi.fn(() => false)
  const enter = installStand(new EventTarget() as HTMLDialogElement, warning as HTMLElement,
    {home, holdingMove, clearBoard:vi.fn(), releaseKeys:vi.fn()})
  function key(type: string, code: string, repeat=false) {
    const e = Object.assign(new Event(type,{cancelable:true}), {code, key:code, repeat})
    window.dispatchEvent(e)
    return e.defaultPrevented
  }
  return { enter, warning, home, key, holdingMove }
}

it.each([['play',45000],['result',20000],['tag',40000]] as const)(
  '%s prévient cinq secondes avant le retour à %i ms', (screen,limit) => {
    const {enter,warning,home} = fixture()
    enter(screen)
    vi.advanceTimersByTime(limit-5250)
    expect(warning.hidden).toBe(true)
    vi.advanceTimersByTime(250)
    for (let i=5;i>=1;i--) {
      expect(warning.hidden).toBe(false)
      expect(warning.textContent).toBe('Still there? Press any key · '+i+'…')
      expect(home).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1000)
    }
    expect(home).toHaveBeenCalledOnce()
    expect(warning.hidden).toBe(true)
  })

it('consomme la touche de réveil, sa répétition et son relâchement', () => {
  const {enter,key,warning,home} = fixture()
  enter('tag')
  vi.advanceTimersByTime(38500)
  expect(key('keydown','KeyF')).toBe(true)
  expect(warning.hidden).toBe(true)
  expect(key('keydown','KeyF',true)).toBe(true)
  expect(key('keyup','KeyF')).toBe(true)
  vi.advanceTimersByTime(34750)
  expect(warning.hidden).toBe(true)
  expect(key('keydown','KeyF')).toBe(false)
  expect(home).not.toHaveBeenCalled()
})

it('garde le délai initial malgré le changement de fenêtre et une répétition au retour', () => {
  const {enter, key, warning, home} = fixture()
  enter('play')
  vi.advanceTimersByTime(12000)
  window.dispatchEvent(new Event('blur'))
  document.dispatchEvent(new Event('visibilitychange'))
  vi.advanceTimersByTime(30000)
  document.dispatchEvent(new Event('visibilitychange'))
  window.dispatchEvent(new Event('focus'))
  key('keydown','Space',true)
  expect(warning.hidden).toBe(false)
  vi.advanceTimersByTime(3000)
  expect(home).toHaveBeenCalledOnce()
})

it('laisse le titre en attente et repart de zéro à chaque changement d’écran', () => {
  const {enter,warning,home,holdingMove} = fixture()
  enter('title')
  vi.advanceTimersByTime(120000)
  enter('play')
  holdingMove.mockReturnValue(true)
  vi.advanceTimersByTime(60000)
  expect(warning.hidden).toBe(true)
  holdingMove.mockReturnValue(false)
  enter('tag')
  vi.advanceTimersByTime(37000)
  enter('result')
  vi.advanceTimersByTime(19750)
  expect(home).not.toHaveBeenCalled()
  vi.advanceTimersByTime(250)
  expect(home).toHaveBeenCalledOnce()
})
