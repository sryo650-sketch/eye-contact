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
    suspend: vi.fn(async () => {}),
    resume: vi.fn(async () => {}),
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

it('prépare les effets avant le noir et ne retente pas un tampon refusé à la coupure', () => {
  const audio = context(), sound = new Sound()
  Object.assign(audio, { sampleRate: 48000 })
  const game = start('solo', () => .5)
  sound.unlock()
  sound.update(game, 0)
  expect(audio.createBuffer).toHaveBeenCalledWith(2, 115200, 48000)
  game.eye.lid = 'dark'
  sound.update(game, 0)
  sound.cut(false)
  sound.lights(true)
  expect(audio.createBuffer).toHaveBeenCalledTimes(2) // Écho et vent.
  sound.scare()
  expect(audio.createOscillator).toHaveBeenCalledTimes(7)
  sound.silence()
})

it('rend le noir silencieux en HARD et rend le son avec la lumière', () => {
  const audio = context(), sound = new Sound()
  const game = start('hard', () => .5)
  sound.unlock()
  const mix = audio.createGain.mock.results[0].value.gain
  game.eye.lid = 'dark'
  sound.update(game, 0)
  expect(mix.value).toBe(0)
  game.eye.lid = 'open'
  sound.update(game, 0)
  expect(mix.value).toBe(1)
})

it('suspend tout le son sans modifier le choix de sourdine', () => {
  const audio = context(), sound = new Sound()
  sound.unlock()
  const output = audio.createGain.mock.results[1].value.gain
  for (const muted of [false, true]) {
    if (muted) sound.toggle()
    sound.setHidden(true)
    expect(output.value).toBe(0)
    sound.setHidden(false)
    expect(output.value).toBe(muted ? 0 : 1)
    expect(sound.muted).toBe(muted)
  }
  expect(audio.suspend).toHaveBeenCalledTimes(2)
  expect(audio.resume).toHaveBeenCalledTimes(2)
})

it('coupe la sortie même si le navigateur refuse la suspension audio', () => {
  const audio = context(), sound = new Sound()
  audio.suspend.mockImplementation(refuse)
  sound.unlock()
  sound.setHidden(true)
  expect(audio.createGain.mock.results[1].value.gain.value).toBe(0)
  sound.setHidden(false)
  expect(audio.createGain.mock.results[1].value.gain.value).toBe(1)
})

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
