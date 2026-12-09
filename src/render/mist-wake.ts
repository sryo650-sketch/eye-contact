import { TRACK } from '../engine/settings'

export const wakeCells = 256
const rise = 200
const lifetime = 1650
const smooth = (t:number) => t*t*(3-2*t)

// Chaque voie garde la date du dernier passage sur chaque tranche de la piste.
// Une voie immobile cesse d'alimenter son sillage même si la caméra continue.
export class MistWake {
  private lanes = Array.from({length: 2}, () => new Float64Array(wakeCells).fill(-Infinity))
  private previous: number[] = []
  private pixels = new Uint8Array(wakeCells * 4)
  private lastTime = 0

  sample(distances: readonly number[], now: number) {
    distances.forEach((distance, lane) => {
      const current = Math.max(0, Math.min(wakeCells-1, distance / TRACK * (wakeCells-1)))
      const from = this.previous[lane] ?? current
      const times = this.lanes[lane]
      if (current < from) times.fill(-Infinity)
      if (current > from) {
        for (let i=Math.ceil(from); i<=Math.floor(current); i++) {
          if (i===from && Number.isFinite(times[i])) continue
          const fraction = (i-from)/(current-from)
          times[i] = this.lastTime + fraction*(now-this.lastTime)
        }
      }
      this.previous[lane] = current
      for (let i=0; i<wakeCells; i++) {
        const age = now-times[i]
        const strength = age<rise ? smooth(age/rise) : smooth(Math.max(0,(lifetime-age)/(lifetime-rise)))
        this.pixels[4*i+lane] = Math.round(255*strength)
      }
    })
    this.lastTime = now
    return this.pixels
  }
}
