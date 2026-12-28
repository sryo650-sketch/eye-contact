import type { Statue } from './statue-model'
import { sculptor } from './sculptor'

// Une seule commande en vol. Le fil principal choisit toujours le niveau prioritaire.
let ready: ReturnType<typeof sculptor> | undefined
self.onmessage = async ({ data }: MessageEvent<{statue:Statue;detail:number}>) => {
  try {
    const carve = await (ready ??= sculptor())
    if (!carve) throw Error('WebGL indisponible')
    const images = await carve(data.statue,data.detail)
    self.postMessage({id:data.statue.id,images,detail:data.detail}, {transfer:images})
  } catch {
    self.postMessage(null)
  }
}
