import type { Game } from '../engine/game'

interface Voice { source: OscillatorNode; level: GainNode }

// Le moteur n'utilise pas cette source de hasard. Le vent se déroule sur
// l'horloge audio, y compris pendant les changements de niveau.
function gusts(ctx: AudioContext) {
  const hz = 16
  const buffer = ctx.createBuffer(2, 8192, 8000)
  const swell = buffer.getChannelData(0), whistle = buffer.getChannelData(1)
  // Quatre tirages au plus par tranche de huit secondes.
  const draws = crypto.getRandomValues(new Uint8Array(4 * buffer.length / (8 * hz)))
  let draw = 0
  const random = () => draws[draw++] / 256
  // Des rafales asymétriques sur une nappe plus lente. Chaque raccord
  // revient à la nappe seule, y compris au bouclage des deux courbes.
  const calm = .5
  let base = calm
  for (let i = 0; i < buffer.length;) {
    const left = buffer.length - i
    const n = left < 16 * hz ? left : Math.min(left - 8 * hz, Math.round(hz * (8 + 8 * random())))
    const rise = .32 + .3 * random()
    const strength = 1.15 + .36 * random()
    const next = n === left ? calm : calm + .12 * (random() - .5)
    for (let j = 0; j < n; j++, i++) {
      const t = j / n
      const phase = t < rise ? t / rise : (1 - t) / (1 - rise)
      const gust = strength * Math.sin(phase * Math.PI / 2) ** 8
      swell[i] = base + (next - base) * (.5 - .5 * Math.cos(Math.PI * t)) + gust
      whistle[i] = Math.max(0, gust - .55)
    }
    base = next
  }
  const drift = ctx.createBufferSource()
  drift.buffer = buffer
  drift.loop = true
  drift.playbackRate.value = hz / buffer.sampleRate
  return drift
}

// Un bruit stéréo commun, lu à deux vitesses pour séparer le fond grave
// du souffle qui reste audible sur les petits haut-parleurs.
function wind(ctx: AudioContext, output: AudioNode) {
  const noise = ctx.createBuffer(2, 65536, 8000)
  const left = noise.getChannelData(0), right = noise.getChannelData(1)
  const mid = crypto.getRandomValues(new Int8Array(noise.length))
  const side = crypto.getRandomValues(new Int8Array(noise.length))
  for (let i = 0; i < noise.length; i++) {
    left[i] = (mid[i] + .24 * side[i]) / 128
    right[i] = (mid[i] - .24 * side[i]) / 128
  }
  function loop(speed: number) {
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    source.playbackRate.value = speed
    return source
  }
  function filter(type: BiquadFilterType, hz: number, q = 1) {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = hz
    node.Q.value = q
    return node
  }
  function gain(value: number) {
    const level = ctx.createGain()
    level.gain.value = value
    return level
  }

  const bass = loop(.115), air = loop(.46), drift = gusts(ctx)
  const gate = gain(0), bed = gain(0), whistle = gain(0)
  // Ces creux fixes laissent de la place à l'attaque du pas et aux voix
  // graves de l'œil, sans jamais réagir aux événements de la partie.
  bass.connect(filter('highpass', 71)).connect(filter('lowpass', 248)).connect(gain(.020)).connect(bed)
  air.connect(filter('highpass', 300)).connect(filter('lowpass', 825))
    .connect(filter('notch', 620, 2.4)).connect(gain(.0163)).connect(bed)
  bed.connect(filter('notch', 92, 3)).connect(filter('notch', 228, 5)).connect(gate).connect(output)
  // La résonance étroite monte légèrement dans les rafales puis disparaît.
  const resonance = filter('bandpass', 990, 36)
  air.connect(resonance).connect(gain(.046)).connect(whistle).connect(gate)
  const control = drift.connect(ctx.createChannelSplitter(2))
  control.connect(bed.gain, 0)
  control.connect(whistle.gain, 1)
  control.connect(gain(170), 1).connect(resonance.frequency)
  control.connect(gain(.006)).connect(bass.playbackRate)
  control.connect(gain(.024)).connect(air.playbackRate)

  function stop() {
    safely(() => gate.disconnect())
    for (const source of [bass, air, drift]) safely(() => source.stop())
  }
  try {
    drift.start()
    bass.start()
    air.start()
    return { gate, stop }
  } catch (error) {
    stop()
    throw error
  }
}

// Une opération refusée par le navigateur ne doit ni remonter jusqu'à
// requestAnimationFrame, ni empêcher le nettoyage des autres sources.
function safely<T>(operation: () => T) {
  try { return operation() } catch { return undefined }
}

function stopVoice(voice: Voice) {
  safely(() => voice.level.disconnect())
  safely(() => voice.source.stop())
}

// Trois voix continues partagent le même bus que les sons brefs. Le dernier
// étage borne tous les échantillons, même si plusieurs événements coïncident.
export class Sound {
  private ctx?: AudioContext
  private limiter?: WaveShaperNode
  private mix?: GainNode
  private master?: GainNode
  private bed: (Voice | undefined)[] = []
  private breeze?: ReturnType<typeof wind>
  private windFailed = false
  private blowing = false
  private hidden = false
  muted = false

  unlock() {
    let pending: AudioContext | undefined
    try {
      if (!this.ctx) {
        const ctx = new AudioContext()
        pending = ctx
        const limiter = ctx.createWaveShaper()
        limiter.curve = Float32Array.from({ length: 2049 }, (_, i) => .88 * Math.tanh(1.7 * (i / 1024 - 1)))
        const mix = ctx.createGain(), master = ctx.createGain()
        master.gain.value = this.muted || this.hidden ? 0 : 1
        mix.connect(limiter).connect(master).connect(ctx.destination)
        this.ctx = ctx
        this.limiter = limiter
        this.mix = mix
        this.master = master
        pending = undefined
      }
      if (!this.hidden && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    } catch {
      safely(() => pending?.close().catch(() => {}))
    }
  }
  toggle() {
    this.muted = !this.muted
    this.updateVolume()
  }
  private updateVolume() {
    const master = this.master
    if (master) safely(() => { master.gain.value = this.muted || this.hidden ? 0 : 1 })
  }
  setHidden(hidden: boolean) {
    this.hidden = hidden
    // Couper aussi la sortie si le navigateur refuse de suspendre l'horloge audio.
    this.updateVolume()
    const ctx = this.ctx
    if (ctx) safely(() => (hidden ? ctx.suspend() : ctx.resume()).catch(() => {}))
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
    source.onended = () => {
      for (const node of [source, level, panner]) safely(() => node?.disconnect())
    }
    source.start()
    return { source, level }
  }
  private fadeWind(on: boolean, seconds: number) {
    if (this.windFailed || this.blowing === on || !this.ctx || !this.limiter) return
    try {
      this.breeze ??= wind(this.ctx, this.limiter)
      const gain = this.breeze.gate.gain
      const t = this.ctx.currentTime
      const current = gain.value
      gain.cancelScheduledValues(t)
      gain.setValueAtTime(seconds ? current : 0, t)
      if (seconds) gain.linearRampToValueAtTime(Number(on), t + seconds)
      this.blowing = on
    } catch {
      // Ne pas retenter la construction d'un tampon refusé à chaque image.
      this.windFailed = true
      this.breeze?.stop()
      this.breeze = undefined
    }
  }
  private adjust(index: number, change: (voice: Voice) => void) {
    const voice = this.bed[index]
    if (!voice) return
    try { change(voice) } catch {
      stopVoice(voice)
      this.bed[index] = undefined
    }
  }
  update(game: Game, pulse: number) {
    if (!this.ctx || !this.mix) return
    // Préparer la réverbération dès le départ, jamais au milieu d’une coupure.
    if (game.mode === 'solo' && this.room === undefined) this.room = safely(() => this.crypt()) ?? null
    // En HARD, couper aussi la fin du dernier pas et le reliquat de l’écho.
    const volume = game.hard && game.eye.lid === 'dark' && game.stage === 'play' ? 0 : 1
    const mix = this.mix
    safely(() => { if (mix.gain.value !== volume) mix.gain.value = volume })
    if (game.stage === 'play') this.fadeWind(game.eye.lid !== 'dark', game.eye.lid === 'dark' ? 0 : 1.2)
    else if (game.stage === 'scare') this.fadeWind(false, 0)
    else if (game.stage === 'result') this.fadeWind(false, .35)
    const active = game.stage === 'play' && !game.hard
    if (!active && !this.bed.length) return
    if (!this.bed.length) this.bed = [
      safely(() => this.voice(76, 'triangle')),
      safely(() => this.voice(46, 'sawtooth')),
      safely(() => this.voice(104, 'sine')),
    ]
    const { lid, elapsed, duration } = game.eye
    const away = active && (lid === 'closed' || lid === 'fake')
    const turn = active && lid === 'opening' ? elapsed / duration : 0
    this.adjust(0, ({ level }) => { level.gain.value = away ? .056 + .015 * Math.sin(elapsed / 470) : 0 })
    this.adjust(1, ({ source, level }) => {
      source.frequency.value = 46 + 45 * turn
      level.gain.value = turn * turn * .21
    })
    this.adjust(2, ({ level }) => { level.gain.value = active ? .24 * pulse ** 2 : 0 })
  }
  silence() {
    this.fadeWind(false, this.hidden ? 0 : .35)
    for (const voice of this.bed) if (voice) stopVoice(voice)
    this.bed = []
    // La queue de réverbération reste sur l’ancien mix, même en cas de relance immédiate.
    this.room = undefined
    // Les sons brefs déjà engagés finissent sur un bus débranché.
    const { ctx, mix, limiter } = this
    if (ctx && mix && limiter) {
      safely(() => {
        const next = ctx.createGain()
        next.connect(limiter)
        this.mix = next
        mix.disconnect()
      })
    }
  }
  private hit(hz: number, endHz: number, duration: number, volume: number, type: OscillatorType, attack: number, pan = 0) {
    let voice: Voice | undefined
    try {
      const t = this.ctx!.currentTime
      voice = this.voice(hz, type, pan)
      const { source, level } = voice
      source.frequency.setValueAtTime(hz, t)
      source.frequency.exponentialRampToValueAtTime(endHz, t + duration)
      level.gain.setValueAtTime(0, t)
      level.gain.linearRampToValueAtTime(volume, t + attack)
      level.gain.exponentialRampToValueAtTime(.0001, t + duration)
      source.stop(t + duration)
    } catch {
      if (voice) stopVoice(voice)
    }
  }
  step(pan: number) {
    if (!this.ctx || this.muted) return
    const pitch = .96 + Math.random() * .08
    const volume = .93 + Math.random() * .14
    this.hit(156*pitch, 63*pitch, .085, .082*volume, 'triangle', .008, pan)
    this.hit(710*pitch, 245*pitch, .032, .021*volume, 'triangle', .003, pan)
  }
  // Écho de pierre et souffle, calculés une fois.
  private room?: { bus: GainNode; noise: AudioBuffer; ctx: AudioContext } | null
  private buffers?: { echo: AudioBuffer; noise: AudioBuffer }
  private prepare(ctx: AudioContext) {
    // Ne pas avancer la suite de tirages de l’œil pour produire le bruit.
    let seed = crypto.getRandomValues(new Uint32Array(1))[0]
    const random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 2 ** 32)
    const rate = ctx.sampleRate
    const echo = ctx.createBuffer(2, Math.round(rate * 2.4), rate)
    for (let c = 0; c < 2; c++) {
      const d = echo.getChannelData(c); let low = 0
      for (let i = 0; i < d.length; i++) {
        const t = i / rate
        // Les aigus s'éteignent plus vite que les graves entre des murs de pierre.
        const k = .55 * Math.exp(-t * 1.6) + .03
        low += k * ((random() * 2 - 1) - low)
        d[i] = low * Math.exp(-t * 2.3) * Math.min(1, t / .012)
      }
    }
    const noise = ctx.createBuffer(1, rate * 3, rate), n = noise.getChannelData(0)
    for (let i = 0; i < n.length; i++) n[i] = random() * 2 - 1
    return { echo, noise }
  }
  private crypt() {
    const ctx = this.ctx!
    const { echo, noise } = this.buffers ??= this.prepare(ctx)
    const bus = ctx.createGain(), wet = ctx.createGain(), room = ctx.createConvolver()
    room.buffer = echo; wet.gain.value = .9
    // Marge de 1,94 dB sur les deux effets, avant le limiteur commun.
    bus.gain.value = .8
    bus.connect(this.mix!); bus.connect(room).connect(wet).connect(this.mix!)
    return { bus, noise, ctx }
  }
  // Bruit filtré : courbe de volume et courbe de fréquence en [seconde, valeur].
  private air(type: BiquadFilterType, q: number, hz: [number, number][], vol: [number, number][], wait = 0) {
    const { bus, noise, ctx } = this.room!, t = ctx.currentTime + wait
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    src.buffer = noise; f.type = type; f.Q.value = q
    f.frequency.setValueAtTime(hz[0][1], t); g.gain.setValueAtTime(0.0001, t)
    for (const [at, v] of hz.slice(1)) f.frequency.exponentialRampToValueAtTime(v, t + at)
    for (const [at, v] of vol) g.gain.linearRampToValueAtTime(v, t + at)
    src.connect(f).connect(g).connect(bus)
    src.start(t, Math.random() * 2); src.stop(t + vol[vol.length - 1][0] + .05)
  }
  private boom(from: number, to: number, seconds: number, volume: number, wait = 0) {
    const { bus, ctx } = this.room!, t = ctx.currentTime + wait
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + seconds * .4)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + seconds)
    o.connect(g).connect(bus); o.start(t); o.stop(t + seconds)
  }
  // Une dalle retombe loin derrière. En HARD, seul le vent se tait.
  cut(silent: boolean) {
    if (!this.room || this.muted || silent) return
    safely(() => this.boom(88, 41, .75, .38))
    safely(() => this.air('lowpass', .7, [[0, 620], [.22, 130]], [[.006, .50], [.05, .18], [.34, 0]]))
    safely(() => this.air('bandpass', 1.4, [[0, 430], [.4, 250]], [[.05, .10], [.22, .05], [.45, 0]], .05))
  }
  lights(seen: boolean) {
    if (!this.room || this.muted || !seen) return
    // Une très grande bouche inspire tout près, puis relâche l'air.
    safely(() => this.air('bandpass', 1.6, [[0, 300], [.34, 1250]], [[.03, .55], [.24, 1.25], [.37, 0]]))
    safely(() => this.air('bandpass', 1.1, [[0, 620], [.75, 170]], [[.10, .60], [.35, .32], [.85, 0]], .36))
    safely(() => this.boom(47, 34, .9, .20))
  }
  scare() {
    if (!this.ctx || this.muted) return
    this.hit(96, 38, 1.12, .37, 'sine', .019)
    this.hit(530, 172, .89, .22, 'sawtooth', .055)
    this.hit(814, 238, .74, .17, 'triangle', .095)
    this.hit(1960, 620, .38, .11, 'sawtooth', .012)
  }
}
