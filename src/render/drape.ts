import { clothAfterStop, phaseAt } from './gait'

// Repères du patron au repos, en unités de dessin dans le repère du buste.
export const shoulder = { x: 11.9, y: -77 }
export const restElbow = { x: 17.5, y: -61 }
export const restWrist = { x: 25, y: -46 }
export const hem = -7.6
export const fringe = [
  [-25,-1.8],[-23.8,0],[-21,.6],[-20,.1],[-17,.95],[-14,.4],[-12,-2.5],
  [-10,.6],[-8,.2],[-5,.85],[-2,0],[1,.65],[4,.1],[8,.9],[10,.3],
  [13,-2.9],[14,.75],[16,0],[18,.85],[21,.3],[23.8,.65],[25,-1.8],
] as const

// Chaque segment conserve son vecteur de repos à une rotation près.
function rotate(x:number, y:number, angle:number) {
  const c=Math.cos(angle), s=Math.sin(angle)
  return {x:c*x-s*y,y:s*x+c*y}
}

export function drape(distance:number, moving:boolean, age:number, startWeight:number, startCloth:number) {
  const t=Math.min(1,age/(moving ? 100 : 90))
  const weight=startWeight+(Number(moving)-startWeight)*t*t*(3-2*t)
  const clothWeight=moving ? startCloth+(1-startCloth)*t : startCloth*clothAfterStop(age)
  const phase=2*Math.PI*phaseAt(distance)
  const step=weight*Math.sin(phase)
  const impact=Math.cos(2*phase)
  // Le buste compense le transfert de poids du bassin vers le pied d’appui.
  const lean=.012*step, shift=-.8*step
  const bodyY=3.1+weight*(.75*impact-.36)
  // La pèlerine et le bas de la cape suivent les épaules avec un léger retard.
  const shear=3.9*clothWeight*Math.sin(phase-.65)/(hem-shoulder.y)
  const cape=[1,0,shear,1,-shoulder.y*shear,0] as const
  const trailing=.38*clothWeight*Math.sin(phase-1.10)

  const upper=-.044*step
  const forearm=-.05*weight*Math.sin(phase-.22)
  const arm=rotate(restElbow.x-shoulder.x,restElbow.y-shoulder.y,upper)
  const elbow={x:shoulder.x+arm.x,y:shoulder.y+arm.y}
  const lower=rotate(restWrist.x-restElbow.x,restWrist.y-restElbow.y,forearm)
  const wrist={x:elbow.x+lower.x,y:elbow.y+lower.y}
  const pendulum=.15*weight*Math.sin(phase-.65)
  return {phase,step,impact,weight,clothWeight,lean,shift,bodyY,cape,trailing,
    upper,forearm,elbow,wrist,pendulum}
}

// Les deux moitiés du patron se rejoignent sur le même coude.
export function sleevePoint(pose:ReturnType<typeof drape>, x:number, y:number):[number,number] {
  const turn=y<restElbow.y ? pose.upper : pose.forearm
  const offset=rotate(x-restElbow.x,y-restElbow.y,turn)
  return [pose.elbow.x+offset.x,pose.elbow.y+offset.y]
}
