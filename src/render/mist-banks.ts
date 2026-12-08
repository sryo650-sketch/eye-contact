// Cartes de vapeur semées autour des socles, des banquettes et de l'arrivée.
// Le tirage local est indépendant du hasard du jeu et n'est fait qu'au chargement.
export function mistBanks() {
  let seed = 1987
  const rand = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296
  const banks: number[][] = []
  function add(x:number,z:number,width:number,height:number,density:number) {
    banks.push([x,z,width,height,rand()*60,density])
  }
  for (let bay=-1; bay<13; bay++) {
    const z = .035 + bay*.285
    for (const side of [-1,1]) {
      for (let i=0; i<4; i++) {
        add(side*(.62+.23*rand()), z+.18*rand(), .36+.36*rand(), .08+.19*rand(), .49+.22*rand())
      }
    }
    // Des langues plus basses débordent par endroits sur les deux voies.
    for (const side of [-1,1]) {
      add(side*(.25+.23*rand()), z+.16*rand(), .45+.38*rand(), .065+.08*rand(), .38+.18*rand())
    }
    if (bay%2===0) add((rand()-.5)*.23,z+.13,.53+.26*rand(),.064+.055*rand(),.39)
  }
  for (let i=0; i<24; i++) {
    add((rand()-.5)*1.62, .92+rand()*.32, .36+.41*rand(), .08+.13*rand(), .38+.2*rand())
  }
  banks.sort((a,b) => b[1]-a[1])
  const vertices: number[] = []
  for (const bank of banks) {
    for (const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) vertices.push(u,v,...bank)
  }
  return new Float32Array(vertices)
}
