import { validDistance, type Solo } from '../booth/leaderboard'

type V = [number, number, number]
interface Pose { joints: V[]; low: number; cut: number; broken?: true; yaws: number[]; drop?: V }
// Avant du personnage vers l'œil (-z). Hauteur 1 = un joueur debout.
const legs: V[] = [[.060,.26,-.01],[-.060,.26,-.01],[.066,.03,0],[-.066,.03,0]]
const ahead: V = [0,-.1,-1]
export const poses: Pose[] = [
  // Un bras devant les yeux, l'autre qui cherche l'équilibre.
  { joints: [[0,.47,0],[-.01,.73,.045],[.01,.885,.055],[.185,.84,-.09],[-.225,.66,.0],[.005,.915,-.115],[-.29,.54,-.08],...legs,[0,.14,.05],[.05,-.25,-1]], low:.170, cut:.095, yaws:[.95,-.8,2.5] },
  // Les deux mains sur les yeux.
  { joints: [[0,.47,0],[0,.73,.0],[0,.875,-.035],[.180,.755,-.115],[-.180,.755,-.115],[.052,.885,-.135],[-.052,.880,-.135],...legs,[0,.14,.01],[0,-.40,-1]], low:.165, cut:.095, drop:[.17,0,-.17], yaws:[2.65,-2.5,1.6] },
  // Un genou au sol, une main au visage.
  { joints: [[0,.27,.03],[0,.525,-.045],[0,.665,-.095],[.175,.40,-.09],[-.165,.56,-.16],[.115,.305,-.195],[-.035,.675,-.195],[.085,.275,-.165],[-.085,.055,.02],[.085,.03,-.17],[-.085,.045,.21],[0,.06,.12],[0,-.55,-1]], low:.175, cut:.02, drop:[-.19,0,-.20], yaws:[1.25,-1.2,2.4] },
  // Il tente le demi-tour et regarde encore derrière lui.
  { joints: [[0,.455,0],[.015,.72,-.045],[.03,.875,-.065],[.19,.60,.045],[-.175,.62,-.13],[.225,.485,-.045],[-.115,.60,-.265],[.060,.27,-.125],[-.060,.225,.045],[.065,.03,-.17],[-.065,.075,.19],[0,.15,.15],[.95,.05,.35]], low:.175, cut:.11, yaws:[2.3,-2.2,2.9] },
  // Une main tendue pour arrêter le regard.
  { joints: [[0,.46,.01],[0,.715,.055],[0,.865,.075],[.155,.79,-.10],[-.205,.60,.02],[.120,.875,-.265],[-.205,.46,-.06],[.075,.26,-.06],[-.060,.25,.05],[.080,.03,-.09],[-.066,.03,.12],[0,.14,.07],[-.35,-.15,-1]], low:.172, cut:.095, yaws:[.75,-.7,1.7] },
  // Recroquevillé, les mains sur la tête.
  { joints: [[0,.155,.06],[0,.335,-.04],[0,.420,-.135],[.170,.350,-.135],[-.170,.350,-.135],[.078,.480,-.170],[-.078,.480,-.170],[.085,.270,-.14],[-.085,.270,-.14],[.075,.03,-.10],[-.075,.03,-.10],[0,.09,.05],[0,-.85,-1]], low:.185, cut:-.02, drop:[.21,0,-.18], yaws:[2.2,-2.3,1.2] },
  // Tombé, il rampe pour s'éloigner.
  { joints: [[0,.105,.12],[0,.215,-.14],[0,.325,-.235],[.150,.165,-.30],[-.175,.075,-.20],[.095,.090,-.450],[-.120,.035,-.360],[.070,.07,.33],[-.075,.055,.30],[.090,.035,.52],[-.080,.03,.49],[0,.07,.31],[.35,.10,-1]], low:.130, cut:-.02, drop:[.20,0,-.40], yaws:[2.1,-2.0,1.3] },
  // Une très vieille statue : la tête a roulé au sol.
  { joints: [[0,.47,0],[0,.735,0],[0,.88,0],[.180,.61,-.02],[-.185,.61,-.03],[.200,.48,-.10],[-.190,.47,-.12],...legs,[0,.14,.0],ahead], low:.168, cut:.095, broken:true, drop:[-.20,0,-.10], yaws:[.5,-.5,2.7] },
]
// Tête, habit, dos. Des gens de toutes les époques, du moine au visiteur du stand.
export const outfits: V[] = [
  [0,0,0], // moine ou voyageur encapuchonné
  [3,3,0], // chevalier
  [2,2,0], // dame en robe, cheveux longs
  [5,4,1], // visiteur, casquette et sac à dos
  [1,1,0], // paysan en tunique
  [4,5,2], // explorateur, chapeau, manteau, couverture roulée
  [6,5,0], // bourgeois en haut-de-forme
  [7,2,0], // servante, chignon
  [1,4,1], // visiteur tête nue
]
export const view = { x: -.62, y: -.10, w: 1.24, h: 1.24 }

function draws(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) }
export type Statue = { z:number; lane:number; size:number; tag?:string; meters:number; rank:number; top:number;
  id:string; pose:number; turn:number; side:number; seed:number; outfit:number }
// Hauteur du nom, juste au-dessus de chaque pose.
const tops = [1.12, 1.10, .88, 1.10, 1.12, .66, .50, .98]
export function garden(level: number, podium: readonly Solo[], duel=false) {
  if (duel) return []
  const rand = draws(7919 * level + 13), list: Statue[] = []
  // Battre les poses et les habits comme des cartes : pas deux voisins semblables.
  const deck = (n: number) => { const c = Array.from({ length: n }, (_, i) => i); for (let i = n; --i > 0;) { const j = Math.floor(rand() * (i + 1)); [c[i], c[j]] = [c[j], c[i]] } return c }
  const stance = deck(poses.length), clothes = deck(outfits.length)
  // Laisser le passage du joueur libre et assez d'air entre deux corps.
  const free = (lane: number, z: number) => z >= 0 && Math.abs(lane) > .27 && Math.abs(lane) < .97
    && list.every(s => ((s.lane - lane) / .19) ** 2 + ((s.z - z) / .075) ** 2 > 1)
  const place = (lane: number, z: number, tag?: string, rank = 0, meters = 0) => {
    const n = list.length, seed = 1 + 6 * rand()
    const pose = stance[n % stance.length], outfit = clothes[n % clothes.length]
    const turn = Math.floor(3 * rand()), side = Math.sign(lane), id = [level, n, pose, turn, side, seed, outfit].join()
    list.push({ z, lane, size: .92 + .15 * rand(), tag, meters, rank, top: tops[pose],
      id, pose, turn, side, seed, outfit })
  }
  const anywhere = () => (rand() < .5 ? -1 : 1) * (.30 + .64 * rand())
  // La distance d'un joueur du top 10 est exacte. Seul son écart au centre est libre.
  podium.slice(0,10).forEach((run, i) => {
    if (run.level !== level || !validDistance(run.distance) || !/^[A-Z]{3}$/.test(run.tag)) return
    const z = run.distance / 100
    // Dix emplacements possibles à profondeur égale, en alternant les côtés.
    const slots = [-.49,.49,-.34,.34,-.64,.64,-.79,.79,-.94,.94]
    const lane = slots.map((_,j) => slots[(i+j)%slots.length]).find(x => list.every(s => s.lane !== x || Math.abs(s.z-z) > .075))!
    place(lane, z, run.tag, i + 1, (level - 1) * 100 + Math.floor(run.distance))
  })
  // Des groupes serrés, des isolés et des vides. Plus on descend, plus il y a de victimes.
  const old = Math.min(9, level + 1)
  let left = old
  while (left > 0) {
    const crowd = Math.min(left, rand() < .45 ? 1 : 2 + Math.floor(2.4 * rand()))
    const heart = anywhere(), depth = 1.32 * rand() ** .9
    for (let i = 0; i < crowd; i++) {
      for (let n = 0; n < 12; n++) {
        const lane = i ? heart + .62 * (rand() - .5) : heart, z = i ? depth + .24 * (rand() - .5) : depth
        if (free(lane, z)) { place(lane, z); break }
      }
    }
    left -= crowd
  }
  // Les essais de placement d’un groupe peuvent échouer près du mur.
  const missing = old - list.filter(s => !s.rank).length
  for (let i=0; i<missing; i++) {
    let x = anywhere(), z = 1.32*rand()
    while (!free(x,z)) { x = anywhere(); z = 1.32*rand() }
    place(x,z)
  }
  return list.sort((a, b) => b.z - a.z)
}
