import { afterEach, expect, it, vi } from 'vitest'
import { installContact, SoloContact } from '../src/booth/contact'
import { advance, start } from '../src/engine/game'
import { Keyboard } from '../src/engine/keyboard'
import { SPEED } from '../src/engine/settings'

afterEach(() => vi.unstubAllGlobals())

function fixture(mode: 'solo' | 'hard' = 'solo') {
  const keys = new Keyboard(), contact = new SoloContact()
  let game = start(mode, () => .5)
  const key = game.players[0].key
  let playing = false, now = 0, last = 0
  class Surface extends EventTarget {
    closest() { return null }
    setPointerCapture = vi.fn()
  }
  const scene = new Surface()
  vi.stubGlobal('Element', Surface)
  vi.stubGlobal('window', scene)
  vi.stubGlobal('document', {documentElement: scene})
  vi.stubGlobal('innerWidth', 360)
  vi.stubGlobal('innerHeight', 640)
  function tick() {
    game = advance(game, now-last, contact.held(keys.down), () => .5).game
    last = now
  }
  installContact(scene as unknown as HTMLElement, contact, {
    modality: vi.fn(), movementKey: () => playing ? key : undefined, tick,
  })
  function send(ms: number, type: string, id = 1, x = 170, pointerType = 'touch') {
    now = ms
    scene.dispatchEvent(Object.assign(new Event(type, {cancelable:true}), {
      pointerId:id, pointerType, isPrimary:id===1, clientX:x, clientY:400,
    }))
  }
  function frame(ms: number) {
    now = ms
    tick()
    return game.players[0].distance
  }
  const begin = () => { playing = true }
  return {keys, key, send, frame, begin, capture:scene.setPointerCapture}
}

it.each(['solo','hard'] as const)('le doigt de lancement ne déplace pas le joueur en %s', mode => {
  const {send, begin, frame, capture} = fixture(mode)
  send(0,'pointerdown')
  begin()
  expect(frame(40)).toBe(0)
  send(44,'pointerup')
  send(46,'pointerdown',1,170,'mouse')
  expect(frame(60)).toBe(0)
  expect(capture).not.toHaveBeenCalled()
  send(64,'pointerdown')
  expect(capture).toHaveBeenCalledWith(1)
  expect(frame(65)).toBeCloseTo(SPEED)
  send(71,'pointerup')
  expect(frame(90)).toBeCloseTo(7*SPEED)
})

it.each(['pointerup','pointercancel','lostpointercapture','pointerleave','pointermove'])(
  'arrête au temps exact de %s, sans transmettre la commande au second doigt', ending => {
    const {send, begin, frame} = fixture()
    begin()
    send(4,'pointerdown')
    send(8,'pointerdown',2)
    send(9,'pointerup',2)
    send(12,'pointerdown',2)
    expect(frame(14)).toBeCloseTo(10*SPEED)
    send(17,ending,1,-1)
    send(20,'pointermove')
    send(21,'pointermove',2)
    expect(frame(40)).toBeCloseTo(13*SPEED)
  })

it.each(['solo','hard'] as const)('le contact et le clavier se relaient en %s', mode => {
  const {send, keys, key, begin, frame} = fixture(mode)
  begin()
  keys.press(key,false)
  send(10,'pointerdown')
  keys.release(key)
  expect(frame(20)).toBeCloseTo(20*SPEED)
  keys.press(key,false)
  send(30,'pointerup')
  expect(frame(40)).toBeCloseTo(40*SPEED)
  keys.release(key)
  expect(frame(50)).toBeCloseTo(40*SPEED)
})
