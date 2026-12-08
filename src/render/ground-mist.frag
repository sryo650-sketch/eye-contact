precision highp float;
varying vec2 uv;
varying vec2 ground;
varying vec2 characterFloor;
varying vec2 detail;
varying float strength;
uniform sampler2D grain;
uniform sampler2D wake;
uniform vec4 lamps;
uniform vec2 lanes;
uniform vec2 lit;
// Bords projetés de l’arrivée et hauteur d’un pixel du tampon dans la vue.
uniform vec3 finishBand;

void main() {
  vec2 age=texture2D(wake,vec2(clamp(ground.y,0.,1.)*(255./256.)+.5/256.,.5)).rg;
  age*=smoothstep(-.018,0.,ground.y)*(1.-smoothstep(1.,1.02,ground.y));
  vec2 dx=ground.x-lanes;
  vec2 spread=age*exp(-dx*dx*95.);
  float opening=max(spread.x,spread.y);
  float push=dot(spread,clamp(dx*16.,-1.,1.));
  // Les filets sont repoussés vers les bords du passage puis se rejoignent.
  vec2 p=uv-vec2(push*.11,0.);
  vec2 noiseUV=p*vec2(.57,.40)+detail.x*vec2(.277,.159);
  float curl=texture2D(grain,noiseUV*.68+vec2(-.047,.031)*detail.y).g;
  vec2 bent=noiseUV+vec2(curl*.28,.14*sin(curl*7.+detail.y*.32));
  float billow=texture2D(grain,bent+vec2(-.021,.009)*detail.y).g;
  float wisps=texture2D(grain,2.1*bent+vec2(.013,-.009)*detail.y).g;
  float crown=.52+.17*sin(p.x*7.+detail.y)+.65*(billow-.5);
  vec2 outline=vec2((p.x-.5)*2.,(p.y-crown)*2.12);
  float body=1.-dot(outline,outline)+1.4*(billow-.49)+.45*(wisps-.49);
  float edge=smoothstep(.0,.13,uv.x)*(1.-smoothstep(.86,1.,uv.x))
    *smoothstep(.04,.21,uv.y)*(1.-smoothstep(.79,1.,uv.y));
  float alpha=strength*smoothstep(.06,.91,body)*edge*(.40+.60*wisps)*(1.-.88*opening);
  alpha*=1.-smoothstep(.85,1.015,abs(ground.x));
  float screenY=1.-gl_FragCoord.y*finishBand.z;
  float toFinish=max(finishBand.x-screenY,screenY-finishBand.y);
  float away=max(smoothstep(finishBand.z,.014+finishBand.z,toFinish),
                 smoothstep(1.16,1.36,abs(characterFloor.x)));
  alpha*=mix(.008,1.,away)*(1.-.94*smoothstep(.72,.80,screenY));
  vec2 feetZ=vec2(lamps.y,lamps.w);
  vec2 feet=characterFloor.x-lanes, along=(characterFloor.y-feetZ)*3.8;
  vec2 feetDist=feet*feet+along*along;
  alpha*=mix(.045,1.,smoothstep(.003,.040,min(feetDist.x,feetDist.y)));
  vec2 d1=(ground-lamps.xy)*vec2(1.,3.8),d2=(ground-lamps.zw)*vec2(1.,3.8);
  vec3 tint=mix(vec3(.22,.28,.32),vec3(.46,.56,.63),smoothstep(.10,.90,uv.y+.19*(billow-.5)));
  tint=mix(tint,vec3(.90,.59,.35),.76*exp(-abs(ground.y-1.)*16.));
  tint=mix(tint,vec3(.29,.80,.89),lit.x*.91*exp(-dot(d1,d1)*17.));
  tint=mix(tint,vec3(.98,.65,.37),lit.y*.91*exp(-dot(d2,d2)*17.));
  gl_FragColor=vec4(tint*alpha,alpha);
}
