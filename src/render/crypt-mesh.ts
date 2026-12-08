// Coordonnées de projectWorld. Chaque face porte sa patine et ses coordonnées de pierre.
type P = [number, number, number]
export function cryptMesh() {
  const vertices: number[] = []
  let seed = 8543
  const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function face(a:P,b:P,c:P,d:P,shade:number,kind=0) {
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=(b[2]-a[2])*4
    const vx=c[0]-a[0], vy=c[1]-a[1], vz=(c[2]-a[2])*4
    const nx=Math.abs(uy*vz-uz*vy), ny=Math.abs(uz*vx-ux*vz), nz=Math.abs(ux*vy-uy*vx)
    for (const [x,y,z] of [a,b,c,a,c,d]) {
      const u=nx>ny && nx>nz ? z*4 : x
      const v=ny>nx && ny>nz ? z*4 : y
      vertices.push(x,y,z,u,v,shade,kind)
    }
  }
  function block(x:number,y:number,z:number,w:number,h:number,l:number,shade:number) {
    const X=x+w,Y=y+h,Z=z+l
    face([x,y,z],[X,y,z],[X,Y,z],[x,Y,z],shade)
    face([x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z],shade*1.32)
    face([x,y,z],[x,Y,z],[x,Y,Z],[x,y,Z],shade*.8)
    face([X,y,z],[X,Y,z],[X,Y,Z],[X,y,Z],shade*.8)
    face([x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z],shade*.72)
  }
  const span=.92, spring=.66, radius=1.48, offset=radius-span
  const crown=Math.acos(offset/radius)
  function arc(side:number,angle:number,r:number,z:number):P {
    // Le joint de clef suit la bissectrice au sommet de l'ogive.
    const x=(radius*Math.cos(angle)-offset)*(1+r/radius)
    return [side*x,spring+(.79+r)*Math.sin(angle),z]
  }
  function voussoir(side:number,a:number,b:number,z:number,r:number,width:number,depth:number,shade:number) {
    const A=arc(side,a,r,z), B=arc(side,b,r,z), C=arc(side,b,r+width,z), D=arc(side,a,r+width,z)
    const back=(p:P):P=>[p[0],p[1],p[2]+depth]
    const edge=(p:P,q:P):P=>[p[0]+(q[0]-p[0])*.13,p[1]+(q[1]-p[1])*.13,p[2]-.0015]
    const E=edge(A,D), F=edge(B,C)
    face(E,F,C,D,shade)
    face(A,B,F,E,shade*1.3)
    face(A,B,back(B),back(A),shade*.66)
    face(C,D,back(D),back(C),shade*.85)
    face(B,C,back(C),back(B),shade*.62)
    face(A,D,back(D),back(A),shade*.69)
  }
  // Les assises de la voûte relient les arcs et ferment la nef jusqu'au chevet.
  for(const side of [-1,1]) {
    for(let i=0;i<10;i++) {
      const a=i*crown/10,b=(i+1)*crown/10
      face(arc(side,a,.19,-.45),arc(side,b,.19,-.45),arc(side,b,.19,4),arc(side,a,.19,4),.23,2)
    }
    face([side*1.105,0,-.45],[side*1.105,.685,-.45],[side*1.105,.685,4],[side*1.105,0,4],.24,2)
  }
  face([-1.2,0,3.8],[1.2,0,3.8],[1.2,1.55,3.8],[-1.2,1.55,3.8],.15,2)
  for(let bay=-1;bay<=12;bay++) {
    const z=bay*.285+.035
    for(const side of [-1,1]) {
      const pillar=(inset:number,y:number,front:number,w:number,h:number,l:number,shade:number)=>
        block(side>0?inset:-inset-w,y,front,w,h,l,shade)
      pillar(.815,0,z-.016,.29,.078,.115,.28)
      pillar(.799,.078,z-.02,.31,.022,.126,.35)
      pillar(.83,.10,z-.014,.27,.018,.112,.29)
      // Trois nervures en retrait, faites de blocs distincts et légèrement ébréchés.
      for(let rib=0;rib<3;rib++) {
        const inset=.915+rib*.046, front=z-rib*.009
        for(let course=0;course<5;course++) {
          const y=.118+course*.106
          pillar(inset+rand()*.003,y,front+rand()*.0015,.10,.103,.071+rib*.01,.24+rand()*.085)
        }
        pillar(inset-.013,.64,front-.002,.125,.014,.078+rib*.01,.33)
        pillar(inset-.018,.654,front-.004,.136,.021,.083+rib*.01,.29)
      }
      pillar(.965,0,z+.086,.14,.095,.15,.23)
      pillar(.946,.095,z+.083,.16,.016,.155,.31)
      for(let rib=0;rib<3;rib++) for(let i=0;i<12;i++){
        const a=i*crown/12+.0009, b=(i+1)*crown/12-.0009
        voussoir(side,a,b,z-.009*rib+(rand()-.5)*.0015,.049*rib,.048,.077+.009*rib,.24+.075*rand()+rib*.012)
      }
      // Éclats anguleux au pied des socles, la silhouette de chacun reste fixe.
      for(let n=0;n<9;n++){
        const x=side*(.70+rand()*.27),Z=z+rand()*.18, sz=.009+rand()**2*.035
        const a:P=[x-sz,0,Z], b:P=[x+sz,0,Z+sz*.18], c:P=[x,0,Z-sz*.36]
        const tip:P=[x-sz*.22,sz*(.30+rand()*.45),Z-sz*.07]
        face(a,tip,b,b,.24);face(b,tip,c,c,.31);face(c,tip,a,a,.18)
      }
    }
  }
  // Joints en quinconce : les sommets communs déterminent les motifs jusqu'à l'horizon.
  face([-1.13,-.003,-.5],[1.13,-.003,-.5],[1.13,-.003,4],[-1.13,-.003,4],.235,3)
  for(let row=-5;row<41;row++) {
    const z=row*.096, edges=[-1.13]
    for(let x=-.94+(row%2)*.12;x<1.02;x+=.32)edges.push(x+(rand()-.5)*.073)
    edges.push(1.13)
    for(let i=1;i<edges.length;i++){
      const x=edges[i-1]+.0004,X=edges[i]-.0004, depth=.095
      const cut=.0008+rand()*.0032,shade=.24+rand()*.09
      const a:P=[x+cut,0,z], b:P=[X-.0007,0,z+.0005], c:P=[X,0,z+depth-.001], d:P=[x,0,z+depth]
      face(a,b,c,d,shade,1)
      face(a,b,[b[0],-.002,z-.0005],[a[0],-.002,z-.0005],shade*.91,3)
    }
  }
  return new Float32Array(vertices)
}
