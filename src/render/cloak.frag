precision highp float;
varying vec2 uv;
uniform sampler2D mask;
uniform vec4 bounds, gait, lamp;
uniform float stone, trailing;

float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float bell(float x){return exp(-x*x);}
float dome(vec2 p){return sqrt(max(.012,1.-dot(p,p)));}

// Profondeur du tissu en unités du buste. Les dérivées donnent les normales
// du volume et des plis dans le même repère que la source ponctuelle.
float relief(vec2 p,float part){
  if(part>3.5){
    vec2 h=(p-vec2(-.2,-96.8))/vec2(9.4,11.8);
    float seam=p.x+.9+.16*(p.y+99.);
    float fold=1.45*bell(seam/2.0)-1.05*bell((seam-1.9)/1.4);
    float tip=part>4.5 ? 2.7+.35*(p.y+102.)+.68*(p.x+2.) : 0.;
    return 8.*dome(h)+fold*bell((p.y+98.)/9.)+tip;
  }
  if(part>2.5){
    p.x-=trailing*clamp((p.y+90.)/15.,0.,1.);
    float shoulder=3.1*dome(vec2(p.x/21.5,(p.y+80.)/9.6));
    float drape=1.2*cos(p.x*.62+.18*(p.y+80.))*smoothstep(-89.,-76.,p.y);
    return 4.6*dome(vec2(p.x/22.,(p.y+81.)/15.))+shoulder+.5*drape;
  }
  if(part>1.5){
    float axis=12.+.37*(p.y+77.);
    float radial=clamp((p.x-axis)/5.5,-1.,1.);
    return 4.8*sqrt(max(.02,1.-radial*radial))+.7*cos(.61*p.y+.4*p.x);
  }
  float drop=clamp((p.y+84.)/(84.+gait.w),0.,1.);
  float width=mix(11.6,25.,drop);
  float across=(p.x-gait.z*drop)/width;
  float turn=gait.y*sin(gait.x-.65);
  float wave=across*14.5+.85*sin(3.1*across+2.6*drop)+.6*turn*drop;
  float folds=(1.+2.2*drop)*(.76*cos(wave)+.24*cos(1.91*wave+.8));
  float knee=0.;
  for(int i=0;i<2;i++){
    float side=float(i)*2.-1.;
    float push=gait.y*(1.-side*cos(gait.x-.65))*.5;
    vec2 local=p-vec2(side*(6.+2.2*push)+gait.z*.5,-29.-5.*push);
    knee+=push*3.1*bell((local.x+side*.20*local.y)/3.6)*bell(local.y/13.);
  }
  return width*.47*sqrt(max(.015,1.-across*across))+folds+knee;
}

float segment(vec2 p,vec2 a,vec2 b){
  vec2 line=b-a;
  return length(p-a-line*clamp(dot(p-a,line)/dot(line,line),0.,1.));
}
float fracture(vec2 p){
  p+=.5*vec2(noise(p*.64),noise(p.yx*.77));
  float d=segment(p,vec2(-9,-98),vec2(-3,-87));
  d=min(d,segment(p,vec2(-3,-87),vec2(-7,-82)));
  d=min(d,segment(p,vec2(-7,-82),vec2(2,-72)));
  d=min(d,segment(p,vec2(-3,-87),vec2(5,-91)));
  d=min(d,segment(p,vec2(-16,-57),vec2(-4,-48)));
  d=min(d,segment(p,vec2(-4,-48),vec2(-9,-37)));
  d=min(d,segment(p,vec2(-9,-37),vec2(-2,-25)));
  d=min(d,segment(p,vec2(-2,-25),vec2(-7,-14)));
  d=min(d,segment(p,vec2(-4,-48),vec2(5,-53)));
  d=min(d,segment(p,vec2(5,-53),vec2(12,-49)));
  d=min(d,segment(p,vec2(17,-27),vec2(10,-23)));
  return min(d,segment(p,vec2(10,-23),vec2(8,-17)));
}
void main(){
  vec4 m=texture2D(mask,uv);
  if(m.a<.004){gl_FragColor=vec4(0.);return;}
  float part=floor(5.*m.r+.5);
  vec2 p=bounds.xy+uv*bounds.zw;
  float z=relief(p,part);
  vec2 slope=vec2(relief(p+vec2(.32,0),part)-relief(p-vec2(.32,0),part),
                  relief(p+vec2(0,.32),part)-relief(p-vec2(0,.32),part))/.64;
  vec3 n=normalize(vec3(-slope,1.));
  if(part>3.5){
    vec2 h=(p-vec2(-.2,-96.8))/vec2(9.4,11.8);
    vec3 roundHead=normalize(vec3(h,sqrt(max(.02,1.-dot(h,h)))));
    n=normalize(mix(n,roundHead,.42));
  }
  float drop=clamp((p.y+81.)/(81.+gait.w),0.,1.);
  vec2 fibre=p-vec2(gait.z*drop,0.);
  float nap=noise(fibre*vec2(2.9,1.45));
  float patch=noise(fibre*.33)*.68+noise(fibre*.11)*.32;
  vec3 dye=mix(vec3(.18,.46,.50),vec3(.62,.373,.21),lamp.z);
  vec3 base=mix(vec3(.405,.394,.407),vec3(.257,.248,.263),drop);
  if(part==3.)base*=1.13;
  if(part>4.5)base*=mix(1.09,.86,smoothstep(-102.,-93.,p.y));
  if(part==1.)base=dye;
  base*=.86+.25*patch+(.09+.09*drop)*(nap-.5);
  float crack=0.;
  if(stone>.5){
    crack=1.-smoothstep(.15,.83,fracture(p));
    base=mix(vec3(.37,.40,.405),vec3(.69,.70,.66),.48*nap+.52*patch);
    base*=(1.-.62*crack)*(part==1.?.84:1.);
  }
  vec3 sky=normalize(vec3(-.25,-.85,-.46));
  float upper=part>=3.?1.:.34;
  float backlight=max(dot(n,sky),0.);
  vec3 col=base*(vec3(.43,.46,.51)+.65*max(dot(n,normalize(vec3(-.48,-.64,.57))),0.));
  col+=vec3(.49,.57,.60)*backlight*upper;
  if(part==4.)col*=1.-.24*bell((p.x+2.6)/2.4)*bell((p.y+93.)/3.);
  if(part<.5)col*=1.-.28*bell((p.y+75.1+.006*p.x*p.x)/2.3);
  if(part==3.)col*=1.-.29*bell(p.x/9.)*bell((p.y+85.8)/3.2);
  // Le bord libre relevé de la pèlerine reçoit la lumière du fond par endroits.
  if(part==3.){
    float hem=-76.1-1.3*sin(p.x*.40)-.005*p.x*p.x;
    col+=vec3(.13,.16,.17)*bell((p.y-hem)/1.1)*smoothstep(.15,.95,abs(n.x));
  }
  vec3 ray=vec3(lamp.xy-p,13.-z);
  float d2=dot(ray,ray);
  vec3 l=ray*inversesqrt(max(d2,.01));
  vec3 flame=mix(vec3(.25,.79,.90),vec3(1.,.55,.24),lamp.z);
  if(stone<.5){
    col+=flame*lamp.w*(.14+.68*max(dot(n,l),0.))/(1.+d2/115.);
  }
  col+=vec3(.029,.044,.052)*drop*(.45+.55*max(n.y,0.));
  gl_FragColor=vec4(col*m.a,m.a);
}
