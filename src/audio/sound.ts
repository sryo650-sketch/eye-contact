import type { Cue } from '../engine/game'

export class Sound {
  private ctx?: AudioContext
  private master?: GainNode
  muted = false

  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext()
        this.master = this.ctx.createGain()
        this.master.gain.value = this.muted ? 0 : 1
        this.master.connect(this.ctx.destination)
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    } catch { /* Le jeu accepte les navigateurs sans sortie audio. */ }
  }
  toggle() {
    this.muted = !this.muted
    if (this.master) this.master.gain.value = this.muted ? 0 : 1
  }
  silence() {
    if (!this.ctx || !this.master) return
    // Isole les sons de la partie quittée, y compris les notes programmées.
    this.master.disconnect()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 1
    this.master.connect(this.ctx.destination)
  }
  private tone(hz: number, duration: number, type: OscillatorType, volume: number, slide = 0, delay = 0) {
    const ctx = this.ctx!
    const start = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(hz, start)
    if (slide) osc.frequency.exponentialRampToValueAtTime(hz + slide, start + duration)
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(gain).connect(this.master!)
    osc.start(start)
    osc.stop(start + duration)
  }
  play(cue: Cue, warn: number) {
    if (!this.ctx || this.muted) return
    switch (cue) {
      case 'opening': this.tone(70, warn / 1000, 'sawtooth', 0.12, 90); break
      case 'open':
        this.tone(55, 0.5, 'square', 0.18, -10)
        this.tone(1800, 0.18, 'sine', 0.06, -900)
        break
      case 'closing': this.tone(160, 0.15, 'triangle', 0.12, -80); break
      case 'step': this.tone(240 + Math.random() * 40, 0.03, 'square', 0.03); break
      case 'level':
        this.tone(523, 0.1, 'triangle', 0.2)
        this.tone(784, 0.2, 'triangle', 0.22, 0, 0.11)
        break
      case 'scare': this.scare(); break
    }
  }
  private scare() {
    const ctx = this.ctx!
    const t = ctx.currentTime
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.1), ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (2 * Math.random() - 1) * (1 - i / data.length) ** 1.5
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 6
    filter.frequency.setValueAtTime(2600, t)
    filter.frequency.exponentialRampToValueAtTime(700, t + 1)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.9, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.1)
    noise.connect(filter).connect(gain).connect(this.master!)
    noise.start()
    this.tone(1480, 0.7, 'sawtooth', 0.12, -500)
    this.tone(1567, 0.7, 'sawtooth', 0.1, -540)
    this.tone(65, 1.2, 'sine', 0.5, -30)
    this.tone(48, 1.2, 'square', 0.15, -10)
  }
}
