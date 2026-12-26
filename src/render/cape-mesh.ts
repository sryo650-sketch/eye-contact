import { columns, patternX, rows } from './cape'
import { fringe, hem, shoulder, type drape } from './drape'

// Une subdivision par maille et une couronne de marge pour le masque anticrénelé.
export const vertexSize=9
const width=2*columns+1, height=2*rows+1, stride=vertexSize*width

// Milieu de chaque segment de Catmull-Rom, avec prolongement linéaire aux bouts.
function subdivide(v:Float32Array, start:number, step:number, count:number) {
  for(let k=0;k<count-1;k++)for(let d=0;d<3;d++){
    const i=start+2*k*step+d, a=v[i], b=v[i+2*step]
    const left=k===0 ? 2*a-b : v[i-2*step]
    const right=k===count-2 ? 2*b-a : v[i+4*step]
    v[i+step]=(9*(a+b)-left-right)/16
  }
}

export class CapeMesh {
  readonly vertices=new Float32Array(height*stride)
  readonly indices=new Uint16Array((width-1)*(height-1)*6)

  constructor() {
    let k=0
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const a=y*width+x, b=a+width
      const u=2*(x-1)/(width-3)-1, t=(y-1)/(height-3)
      this.vertices[a*vertexSize+3]=patternX(u,(y-1)/2)
      this.vertices[a*vertexSize+4]=shoulder.y+(hem-shoulder.y)*t
      if(x===width-1 || y===height-1)continue
      this.indices[k++]=a; this.indices[k++]=a+1; this.indices[k++]=b
      this.indices[k++]=b; this.indices[k++]=a+1; this.indices[k++]=b+1
    }
  }

  update(points:Float64Array, pose:ReturnType<typeof drape>) {
    const v=this.vertices, c=Math.cos(pose.lean), s=Math.sin(pose.lean)
    for(let y=0;y<rows;y++){
      const start=(2*y+1)*stride+vertexSize
      for(let x=0;x<columns;x++){
        const i=start+2*vertexSize*x, p=3*(y*columns+x)
        const dx=points[p]-pose.shift, dy=points[p+1]-pose.bodyY+33
        // Petite perspective centrée sur les bottes, nulle aux attaches.
        const z=points[p+2], scale=1+.0015*z*y/(rows-1)
        v[i]=(dx*c+dy*s)*scale
        v[i+1]=(dy*c-dx*s-33-hem)*scale+hem
        v[i+2]=z
      }
      subdivide(v,start,vertexSize,columns)
    }
    for(let x=1;x<width-1;x++)subdivide(v,stride+vertexSize*x,stride,rows)

    // Normale commune aux triangles voisins. La marge reprend la pente du bord.
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const u=Math.max(1,Math.min(width-2,x)), t=Math.max(1,Math.min(height-2,y))
      const i=y*stride+vertexSize*x, j=t*stride+vertexSize*u
      if(i!==j){
        v[i]=v[j]+2*(x-u)
        v[i+1]=v[j+1]+(y===0 ? -6 : 4*(y-t))
        v[i+2]=v[j+2]
      }
      const l=u===1 ? j : j-vertexSize, r=u===width-2 ? j : j+vertexSize
      const a=t===1 ? j : j-stride, b=t===height-2 ? j : j+stride
      const dx=v[r]-v[l], dy=v[r+1]-v[l+1], dz=1.35*(v[r+2]-v[l+2])
      const ex=v[b]-v[a], ey=v[b+1]-v[a+1], ez=1.35*(v[b+2]-v[a+2])
      const nx=dy*ez-dz*ey, ny=dz*ex-dx*ez, nz=dx*ey-dy*ex
      const f=(nz<0 ? -1 : 1)/Math.sqrt(nx*nx+ny*ny+nz*nz)
      v[i+5]=nx*f; v[i+6]=ny*f; v[i+7]=nz*f
      // Profondeur du pli par rapport à la corde entre deux fils voisins.
      const reach=Math.min(2,u-1,width-2-u)*vertexSize
      v[i+8]=v[j+2]-.5*(v[j-reach+2]+v[j+reach+2])
    }
  }

  path(ctx:CanvasRenderingContext2D) {
    const v=this.vertices, top=stride+vertexSize, bottom=(height-2)*stride+vertexSize, span=(width-3)*vertexSize
    ctx.beginPath()
    ctx.moveTo(v[top],v[top+1]-4)
    ctx.lineTo(v[top],v[top+1])
    // Lisser la rondeur du bras sous le drap, puis garder la tombée libre.
    for(let i=top+stride;i<bottom;i+=stride){
      if(i>top+8*stride)ctx.lineTo(v[i],v[i+1])
      else ctx.quadraticCurveTo(v[i],v[i+1],(v[i]+v[i+stride])*.5,(v[i+1]+v[i+stride+1])*.5)
    }
    // Les effilochures restent au même endroit du patron quand l’ourlet s’incline.
    for(let k=0;k<fringe.length;k++){
      const u=(fringe[k][0]+25)*(width-3)/50, col=Math.min(width-4,Math.floor(u))
      const i=bottom+vertexSize*col, t=u-col
      ctx.lineTo(v[i]+t*(v[i+vertexSize]-v[i]),v[i+1]+t*(v[i+vertexSize+1]-v[i+1])+fringe[k][1])
    }
    // Arrondir le retour du tissu sur le coude entre les mailles.
    for(let i=bottom+span-stride;i>top+span;i-=stride){
      if(i>top+span+8*stride)ctx.lineTo(v[i],v[i+1])
      else ctx.quadraticCurveTo(v[i],v[i+1],(v[i]+v[i-stride])*.5,(v[i+1]+v[i-stride+1])*.5)
    }
    ctx.lineTo(v[top+span],v[top+span+1])
    ctx.lineTo(v[top+span],v[top+span+1]-4)
    ctx.closePath()
  }
}
