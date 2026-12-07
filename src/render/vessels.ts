// Carte polaire centrée sur l’arrière du globe. Le rouge contient les troncs,
// le vert les ramifications qui deviennent visibles pendant la peur.
export function vesselMap() {
  const size = 1024
  const map = document.createElement('canvas')
  map.width = map.height = size
  const pen = map.getContext('2d')!
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, size, size)
  pen.translate(size / 2, size / 2)
  pen.lineCap = 'round'
  pen.globalCompositeOperation = 'lighten'
  let seed = 7501
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function grow(x: number, y: number, heading: number, length: number, width: number, depth: number, fine: boolean) {
    const steps = Math.ceil(length / 6)
    const incline = (rand() - 0.5) * 0.085
    const fork = 0.14 + 0.37 * rand()
    let bend = 0
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      bend = bend * 0.68 + (rand() - 0.5) * 0.20
      heading += bend + incline + Math.sin(Math.atan2(y, x) - heading) * 0.065
      const nx = x + 6 * Math.cos(heading)
      const ny = y + 6 * Math.sin(heading)
      const emergence = depth === 3 ? Math.min(1, .06 + t * 7) : 1
      const strength = Math.round(215 * emergence * (1 - 0.82 * t))
      pen.strokeStyle = fine ? 'rgb(0,' + strength + ',0)' : 'rgb(' + strength + ',0,0)'
      pen.lineWidth = Math.max(0.55, width * (.55 + .45 * emergence) * (1 - 0.74 * t))
      pen.beginPath()
      pen.moveTo(x, y)
      pen.lineTo(nx, ny)
      pen.stroke()
      x = nx; y = ny
      if (depth && (i === Math.floor(steps * fork) || i === Math.floor(steps * 0.72))) {
        const angle = (rand() < 0.5 ? -1 : 1) * (0.32 + rand() * 0.6)
        grow(x, y, heading + angle, length * (0.32 + rand() * 0.31), width * 0.53, depth - 1, fine || depth === 1)
      }
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI * 2 / 32 + (rand() - 0.5) * 0.16
    const root = 6 + rand() * 100
    grow(root * Math.cos(a) + 25 + (rand() - .5) * 80, root * Math.sin(a) - 15 + (rand() - .5) * 65, a + (rand() - 0.5) * 1.4,
      315 + rand() * 180, 1.2 + rand() * 2.8, 3, i % 4 === 1)
  }
  return map
}
