import type { Game } from '../engine/game'

interface Voice { source: OscillatorNode; level: GainNode }

// Trois voix continues partagent le même bus que les sons brefs. Le dernier
// étage borne tous les échantillons, même si plusieurs événements coïncident.
export class Sound {
  private ctx?: AudioContext
  private limiter?: WaveShaperNode
  private mix?: GainNode
  private master?: GainNode
  private bed: Voice[] = []
  muted = false

  unlock() {
    try {
      if (!this.ctx) {
        const ctx = new AudioContext()
        this.ctx = ctx
        const limiter = ctx.createWaveShaper()
        this.limiter = limiter
        limiter.curve = Float32Array.from({ length: 2049 }, (_, i) => .88 * Math.tanh(1.7 * (i / 1024 - 1)))
        this.mix = ctx.createGain()
        this.master = ctx.createGain()
        this.master.gain.value = this.muted ? 0 : 1
        this.mix.connect(limiter).connect(this.master).connect(ctx.destination)
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    } catch { /* Le stand accepte une sortie audio indisponible. */ }
  }
  toggle() {
    this.muted = !this.muted
    if (this.master) this.master.gain.value = this.muted ? 0 : 1
  }
  private voice(hz: number, type: OscillatorType, pan = 0) {
    const ctx = this.ctx!
    const source = ctx.createOscillator()
    const level = ctx.createGain()
    source.type = type
    source.frequency.value = hz
    level.gain.value = 0
    const panner = pan ? ctx.createStereoPanner() : undefined
    source.connect(level)
    if (panner) {
      panner.pan.value = pan
      level.connect(panner).connect(this.mix!)
    } else level.connect(this.mix!)
    source.onended = () => { source.disconnect(); level.disconnect(); panner?.disconnect() }
    source.start()
    return { source, level }
  }
  update(game: Game, pulse: number) {
    if (!this.ctx || !this.mix) return
    const active = game.stage === 'play' && !game.hard
    if (!active && !this.bed.length) return
    if (!this.bed.length) this.bed = [this.voice(76, 'triangle'), this.voice(46, 'sawtooth'), this.voice(104, 'sine')]
    const { lid, elapsed, duration } = game.eye
    const away = active && (lid === 'closed' || lid === 'fake')
    const turn = active && lid === 'opening' ? elapsed / duration : 0
    this.bed[0].level.gain.value = away ? .056 + .015 * Math.sin(elapsed / 470) : 0
    this.bed[1].source.frequency.value = 46 + 45 * turn
    this.bed[1].level.gain.value = turn * turn * .21
    this.bed[2].level.gain.value = active ? .24 * pulse ** 2 : 0
  }
  silence() {
    for (const voice of this.bed) voice.source.stop()
    this.bed = []
    // Les sons brefs déjà engagés finissent sur un bus débranché.
    if (this.ctx && this.mix) {
      this.mix.disconnect()
      const next = this.ctx.createGain()
      next.connect(this.limiter!)
      this.mix = next
    }
  }
  private hit(hz: number, endHz: number, duration: number, volume: number, type: OscillatorType, attack: number, pan = 0) {
    const t = this.ctx!.currentTime
    const { source, level } = this.voice(hz, type, pan)
    source.frequency.setValueAtTime(hz, t)
    source.frequency.exponentialRampToValueAtTime(endHz, t + duration)
    level.gain.setValueAtTime(0, t)
    level.gain.linearRampToValueAtTime(volume, t + attack)
    level.gain.exponentialRampToValueAtTime(.0001, t + duration)
    source.stop(t + duration)
  }
  step(pan: number) {
    if (!this.ctx || this.muted) return
    const pitch = .96 + Math.random() * .08
    const volume = .93 + Math.random() * .14
    this.hit(156*pitch, 63*pitch, .085, .082*volume, 'triangle', .008, pan)
    this.hit(710*pitch, 245*pitch, .032, .021*volume, 'triangle', .003, pan)
  }
  scare() {
    if (!this.ctx || this.muted) return
    this.hit(96, 38, 1.12, .37, 'sine', .019)
    this.hit(530, 172, .89, .22, 'sawtooth', .055)
    this.hit(814, 238, .74, .17, 'triangle', .095)
    this.hit(1960, 620, .38, .11, 'sawtooth', .012)
  }
}
