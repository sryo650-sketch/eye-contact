import { afterEach, expect, it, vi } from 'vitest'
import { Sound } from '../src/audio/sound'
import { start } from '../src/engine/game'

function refuse(): never { throw new Error('Opération Web Audio indisponible') }
function node() {
  return {
    connect: (target: unknown) => target,
    disconnect: vi.fn(),
  }
}
function parameter() {
  return {
    value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  }
}

// Le navigateur refuse les tampons à 8 kHz, mais accepte les oscillateurs.
function context() {
  const audio = {
    currentTime: 0,
    createBuffer: vi.fn(refuse),
    createWaveShaper: node,
    createGain: vi.fn(() => ({ ...node(), gain: parameter() })),
    createStereoPanner: () => ({ ...node(), pan: parameter() }),
    createOscillator: vi.fn(() => ({ ...node(), frequency: parameter(), start: vi.fn(), stop: vi.fn() })),
    close: vi.fn(async () => {}),
  }
  vi.stubGlobal('AudioContext', class { constructor() { return audio } })
  return audio
}
afterEach(() => vi.unstubAllGlobals())

it('abandonne seulement le vent refusé et garde les trois voix, les pas et la peur', () => {
  const audio = context(), sound = new Sound()
  const game = start('duel', () => .5)
  sound.unlock()
  for (let frame = 0; frame < 60; frame++) sound.update(game, .5)
  sound.step(-.35)
  sound.update({ ...game, stage: 'scare' }, 0)
  sound.scare()
  sound.silence()
  sound.update(game, 0)
  expect(audio.createBuffer).toHaveBeenCalledExactlyOnceWith(2, 65536, 8000)
  const sources = audio.createOscillator.mock.results.map(call => call.value)
  expect(sources).toHaveLength(3 + 2 + 4 + 3)
  for (const source of sources) expect(source.start).toHaveBeenCalledOnce()
  for (const source of sources.slice(0, 9)) expect(source.stop).toHaveBeenCalledOnce()
})

it('isole une voix refusée, y compris si le navigateur refuse aussi son arrêt', () => {
  const audio = context(), sound = new Sound()
  sound.unlock()
  audio.createOscillator.mockImplementationOnce(refuse)
  const game = start('solo', () => .5)
  sound.update(game, 1)
  sound.update(game, 0)
  expect(audio.createOscillator).toHaveBeenCalledTimes(3)
  const first = audio.createOscillator.mock.results[1].value
  first.stop.mockImplementation(refuse)
  Object.defineProperty(first.frequency, 'value', { set: refuse })
  sound.update(game, 1)
  expect(first.stop).toHaveBeenCalledOnce()
  audio.createGain.mockImplementationOnce(refuse)
  sound.silence()
  expect(audio.createOscillator.mock.results[2].value.stop).toHaveBeenCalledOnce()
  sound.step(0)
  expect(audio.createOscillator).toHaveBeenCalledTimes(5)
})

it('ne publie pas un mixeur incomplet et accepte un nouvel essai au prochain geste', () => {
  const audio = context(), sound = new Sound()
  audio.createGain.mockImplementationOnce(refuse)
  sound.unlock()
  sound.update(start('solo', () => .5), 1)
  sound.step(0)
  sound.scare()
  sound.toggle()
  sound.silence()
  expect(audio.close).toHaveBeenCalledOnce()
  expect(audio.createOscillator).not.toHaveBeenCalled()
  sound.unlock()
  sound.step(0)
  expect(audio.createOscillator).not.toHaveBeenCalled()
  sound.toggle()
  sound.step(0)
  expect(audio.createOscillator).toHaveBeenCalledTimes(2)
})
