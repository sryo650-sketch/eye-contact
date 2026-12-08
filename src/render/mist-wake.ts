import { TRACK } from '../engine/settings'

export const wakeCells = 256
const lifetime = 1650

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
        for (let i=Math.floor(from); i<=Math.ceil(current); i++) {
          const fraction = Math.max(0, Math.min(1, (i-from)/(current-from)))
          times[i] = this.lastTime + fraction*(now-this.lastTime)
        }
      }
      this.previous[lane] = current
      for (let i=0; i<wakeCells; i++) {
        const strength = Math.max(0, 1-(now-times[i])/lifetime)
        this.pixels[4*i+lane] = Math.round(255*strength*strength*(3-2*strength))
      }
    })
    this.lastTime = now
    return this.pixels
  }
}
