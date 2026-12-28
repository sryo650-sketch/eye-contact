import type { Statue } from './statue-model'
import { sculptor } from './sculptor'

// Une seule commande en vol. Le fil principal choisit toujours le niveau prioritaire.
let ready: ReturnType<typeof sculptor> | undefined
self.onmessage = async ({ data }: MessageEvent<Statue>) => {
  try {
    const carve = await (ready ??= sculptor())
    if (!carve) throw Error('WebGL indisponible')
    const images = await carve(data)
    self.postMessage({id:data.id,images}, {transfer:images})
  } catch {
    self.postMessage(null)
  }
}
