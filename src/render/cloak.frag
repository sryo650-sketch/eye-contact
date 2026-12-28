precision highp float;
varying vec2 uv;
varying vec3 thread;
varying vec4 woolNormal;
uniform float pass;
uniform sampler2D mask;
uniform vec4 bounds, lamp, arm, pattern;
uniform vec3 gait, flameTint;
uniform vec4 hand, flameShape;
uniform vec2 seams;
uniform float gaze;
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

vec2 unrotate(vec2 d,float angle){
  float c=cos(angle),s=sin(angle);
  return mat2(c,-s,s,c)*d;
}

// Revenir au patron pour y lire ensemble les fibres et le relief. Raccorder
// les deux rotations de la manche dans la petite zone souple du coude.
vec2 fabric(vec2 p,float part){
  if(part>3.5)return p;
  if(part>2.5)return p-vec2(trailing*(p.y+90.)/15.,0.);
  if(part>1.5){
    vec2 d=p-arm.xy;
    vec2 a=unrotate(d,arm.z), b=unrotate(d,arm.w);
    return pattern.xy+mix(a,b,smoothstep(-3.,3.,a.y));
  }
  return p-vec2(gait.z*(p.y-seams.x),0.);
}

// Le coude retient le tissu sur la face interne, puis la manche se tend vers le poignet.
float sleeve(vec2 p){
  float t=clamp((p.y-seams.x)/(pattern.w-seams.x),0.,1.);
  float axis=mix(11.9,pattern.z-2.1,t)-1.9*sin(3.14159*t);
  float x=p.x-axis;
  float radius=mix(6.6,3.8,t);
  float side=x/radius;
  float elbow=p.y+60.+.45*x+.08*x*x;
  float gathered=1.04*bell((elbow+2.)/2.5)-.83*bell((elbow-.9)/1.44)
                +.54*bell((elbow-3.-.45*x)/1.9);
  float fall=bell((x+1.6-.13*(p.y+65.))/2.1);
  float crease=bell((x-1.6+.24*(p.y+63.))/1.3)*bell((p.y+65.)/8.);
  return radius*sqrt(max(.025,1.-side*side))+.86*fall-.6*crease
       +gathered*(1.-smoothstep(-2.,4.,x));
}

// Profondeur du tissu en unités du buste. Les dérivées donnent les normales
// du volume et des plis dans le même repère que la source ponctuelle.
float relief(vec2 point,float part){
  vec2 p=fabric(point,part);
  if(part>3.5){
    vec2 h=(p-vec2(-.2,-96.8))/vec2(9.4,11.8);
    float seam=p.x+.9+.16*(p.y+99.);
    float fold=1.45*bell(seam/2.0)-1.05*bell((seam-1.9)/1.4);
    float tip=part>4.5 ? 2.7+.35*(p.y+102.)+.68*(p.x+2.) : 0.;
    return 8.*dome(h)+fold*bell((p.y+98.)/9.)+tip;
  }
  if(part>2.5){
    float shoulder=3.1*dome(vec2(p.x/21.5,(p.y+80.)/9.6));
    float drape=1.2*cos(p.x*.62+.18*(p.y+80.))*smoothstep(-89.,-76.,p.y);
    return 4.6*dome(vec2(p.x/22.,(p.y+81.)/15.))+shoulder+.5*drape;
  }
  if(part>1.5)return sleeve(p);
  float drop=clamp((p.y+84.)/(84.+seams.y),0.,1.);
  float width=mix(11.6,25.,drop);
  float across=p.x/width;
  float wave=across*14.5+.85*sin(3.1*across+2.6*drop);
  float folds=(1.+2.2*drop)*(.76*cos(wave)+.24*cos(1.91*wave+.8));
  float knee=0.;
  for(int i=0;i<2;i++){
    float side=float(i)*2.-1.;
    float push=gait.y*(1.-side*cos(gait.x-.65))*.5;
    vec2 local=p-vec2(side*(6.+2.2*push),-29.-5.*push);
    knee+=push*3.1*bell((local.x+side*.20*local.y)/3.6)*bell(local.y/13.);
  }
  // En l’absence de maillage, modeler le drap posé sur le coude.
  vec2 joint=(point-arm.xy)/vec2(5.4,8.);
  float elbow=4.2*exp(-dot(joint,joint));
  return width*.47*sqrt(max(.015,1.-across*across))+folds+knee+elbow;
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
// Les empreintes des doigts dans le cuir se resserrent au contact de l’anse.
float grip(vec2 q){
  float palm=3.1*dome((q+vec2(.9,.6))/vec2(4.9,4.35));
  float thumb=1.23*bell((q.y+.64*q.x+1.3)/1.15)*bell((q.x+.6)/3.3);
  float knuckles=.31*bell((q.x-1.6)/1.7)*cos(3.1*q.y+.6*q.x);
  float cuff=bell((q.x+.73*q.y+3.46)/.54);
  return palm+thumb+knuckles+.58*cuff;
}

vec3 glove(vec2 q,vec3 flame){
  vec2 stepX=vec2(.21,0.);
  vec3 n=normalize(vec3(grip(q-stepX)-grip(q+stepX),grip(q-stepX.yx)-grip(q+stepX.yx),.42));
  float diffuse=max(0.,dot(n,normalize(vec3(-.5,-.72,.59))));
  float shine=pow(max(0.,dot(n,normalize(vec3(-.3,-.48,.8)))),13.);
  float grain=noise(q*3.1);
  if(stone>.5)return vec3(.51,.535,.52)*(.61+.51*diffuse+.31*grain);
  vec3 hide=vec3(.166,.130,.105)*(.47+.72*diffuse+.46*grain);
  vec3 reflection=vec3(.16,.18,.21)*shine+vec3(.044,.067,.088)*diffuse;
  return hide+reflection+flame*lamp.w*.36*max(n.y,0.)*smoothstep(-2.,2.8,q.y);
}

// Une même perturbation passe d’abord au pied de la flamme, puis au
// sommet. Sa contribution grandit à mesure qu’elle quitte la mèche.
float plume(float t,float lane){
  return 2.*noise(vec2(t,lane))-1.;
}

vec3 litGlass(vec2 q,vec3 tint,float grain){
  // q est solidaire de la cage. Revenir à la verticale de l’écran
  // autour de la mèche en compensant la cage ET le roulis du buste.
  vec2 w=unrotate(q+vec2(0.,1.5),-hand.w);
  float h=-w.y/flameShape.y;
  float u=clamp(h,0.,1.15), t=flameShape.z;
  float wave=.95*plume(1.55*t-1.25*u,3.7)+.38*plume(3.4*t-2.3*u,8.1);
  float axis=flameShape.x*u*u+1.18*flameShape.w*pow(u,1.7)*wave;
  float swell=1.+.13*plume(2.5*t-2.2*u,15.3);
  float radius=3.18*swell*pow(u+.05,.52)*pow(max(0.,1.-u),.80);
  radius*=min(1.,flameShape.y/7.6);
  float d=abs(w.x-axis), blur=.34+.62*u;
  float skin=1.-smoothstep(radius-blur,radius+.55*blur,d);
  skin*=smoothstep(-.05,.10,h)*(1.-smoothstep(.80,1.06,h));
  float core=(1.-smoothstep(0.,max(.05,radius),d))*smoothstep(.07,.30,h)*(1.-smoothstep(.52,.98,h));
  float glow=bell(d/3.1)*bell((h-.45)/.62);
  float root=bell(w.x/.95)*bell((h-.07)/.10);
  float wick=bell(q.x/.33)*smoothstep(-1.9,-1.4,q.y);
  vec3 light=tint*lamp.w*(.34+.26*bell((q.y+6.5)/7.)+.07*grain+.62*glow);
  light*=1.-.8*wick*(1.-.5*skin);
  light=mix(light,1.08*mix(tint,vec3(1.),.38),.86*skin);
  light=mix(light,vec3(1.,.975,.86)*1.04,min(1.,1.55*core));
  return mix(light,.62*tint,.55*root)*smoothstep(0.,.13,lamp.w);
}

// Coordonnées de la cage avant sa rotation autour de l’anse.
vec3 lantern(vec2 q,vec3 flame){
  float x=abs(q.x);
  float rail=x-(4.-q.y/13.);
  float roof=q.y+18.-x*.6667;
  float foot=q.y-3.+.5*x;
  float paneEdge=min(min(q.y+13.,-q.y),-.97*(rail+1.));
  float glass=smoothstep(-.24,.24,paneEdge);
  float bevel=bell((rail-.47)/.35)+bell((roof-.62)/.46)+bell((foot+.63)/.45);
  float grain=noise(2.4*q);
  bool handle=roof<-.15;
  if(stone>.5){
    float value=handle ? .39 : .43+.092*bevel+.13*glass-.095*smoothstep(-1.,1.,q.x);
    float split=segment(q,vec2(-3.8,-11.4),vec2(.7,-7.2));
    split=min(split,segment(q,vec2(.7,-7.2),vec2(-.8,-2.3)));
    return vec3(.97,1.,.98)*(value+.16*(grain-.5))*(.60+.40*smoothstep(0.,.54,split));
  }
  // Les arêtes froides du fer captent le contre-jour et les bords intérieurs reflètent la vitre.
  float patina=.73+.34*grain;
  if(handle){
    float glint=bell((x-3.82)/.32);
    return vec3(.145,.156,.17)*patina+vec3(.34,.38,.4)*glint+flame*.28*bell((q.y+15.)/3.);
  }
  float facing=1.-smoothstep(-1.6,.6,q.x);
  vec3 iron=vec3(.086,.109,.123)*patina*(.73+.95*facing);
  float lip=bell((q.y+13.8)/.33)+bell((q.y-.65)/.3);
  iron+=vec3(.30,.34,.36)*(.52+.48*facing)*(bevel+.85*lip);
  iron+=vec3(.19,.21,.23)*bell((q.x+1.6)/1.35)*bell((q.y+15.)/1.94);
  iron+=flame*lamp.w*(.36*bell((paneEdge+.31)/.36)+.12*bell((rail-.15)/.52));
  if(glass==0.)return iron;
  float height=q.y+6.5;
  float rim=bell((q.x+2.55+.05*height)/.29)*bell(height/5.);
  vec3 light=litGlass(q,flame,grain);
  light+=vec3(.23,.25,.27)*rim;
  light*=.66+.34*smoothstep(0.,.84,paneEdge);
  return mix(iron,light,glass);
}

void main(){
  vec4 m=texture2D(mask,uv);
  // La seconde passe ne recouvre ni les bras ni la pèlerine. Le contour,
  // effilochures comprises, est celui du même masque qu’en repli Canvas.
  bool wool=m.a>=.004 && m.g<=.5 && m.b<=.5 && m.r<.3;
  if(pass>1.5 && !wool)discard;
  if(pass==1. && wool){gl_FragColor=vec4(0.);return;}
  vec2 p=bounds.xy+uv*bounds.zw;
  vec3 flame=flameTint;
  vec2 delta=p-lamp.xy;
  float halo=0.;
  if(stone<.5)halo=.44*lamp.w*exp(-dot(delta,delta)/85.);
  if(m.a<.004){
    gl_FragColor=vec4(flame*halo,halo);
    return;
  }
  if(m.g>.5 || m.b>.5){
    vec3 surface;
    if(m.b>.5){
      surface=glove(unrotate(p-hand.xy,arm.w),flame);
    }else{
      vec2 local=unrotate(p-hand.xy,hand.z)-vec2(0.,23.);
      surface=lantern(local,flame);
    }
    float spill=halo*(1.-m.a);
    gl_FragColor=vec4(surface*m.a+flame*spill,m.a+spill);
    return;
  }
  float part=pass>1.5 ? 0. : floor(5.*m.r+.5);
  float z;
  vec3 n;
  vec2 fibre;
  if(pass>1.5){
    fibre=thread.xy;
    z=thread.z;
    n=normalize(woolNormal.xyz);
  }else{
    fibre=fabric(p,part);
    z=relief(p,part);
    vec2 slope=vec2(relief(p+vec2(.32,0),part)-relief(p-vec2(.32,0),part),
                    relief(p+vec2(0,.32),part)-relief(p-vec2(0,.32),part))/.64;
    n=normalize(vec3(-slope,1.));
  }
  if(part>3.5){
    vec2 h=(p-vec2(-.2,-96.8))/vec2(9.4,11.8);
    vec3 roundHead=normalize(vec3(h,sqrt(max(.02,1.-dot(h,h)))));
    n=normalize(mix(n,roundHead,.42));
  }
  float drop=clamp((fibre.y+81.)/(81.+seams.y),0.,1.);
  float nap=noise(fibre*vec2(2.9,1.45));
  float patch=noise(fibre*.33)*.68+noise(fibre*.11)*.32;
  vec3 base=mix(vec3(.218,.222,.236),vec3(.131,.134,.15),drop);
  if(part==3.)base*=1.13;
  if(part>4.5)base*=mix(1.09,.86,smoothstep(-102.,-93.,p.y));
  base*=.86+.25*patch+(.09+.09*drop)*(nap-.5);
  if(stone>.5){
    float crack=1.-smoothstep(.15,.83,fracture(p));
    base=mix(vec3(.37,.40,.405),vec3(.69,.70,.66),.48*nap+.52*patch);
    base*=1.-.62*crack;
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
    float hem=-76.1-1.3*sin(fibre.x*.40)-.005*fibre.x*fibre.x;
    col+=vec3(.13,.16,.17)*bell((p.y-hem)/1.1)*smoothstep(.15,.95,abs(n.x));
  }
  // La laine usée conserve la teinte du joueur jusque dans le contre-jour.
  // La lumière de la lanterne se dépose ensuite sur les reliefs.
  if(stone<.5){
    vec3 dye=mix(vec3(.69,1.24,1.49),vec3(1.74,1.055,.73),lamp.z);
    float value=dot(col,vec3(.2126,.7152,.0722));
    col=mix(col,dye*value,.95);
    if(pass>1.5)col*=1.+.21*clamp(woolNormal.w,-1.55,1.05);
  }
  col+=vec3(.055,.105,.115)*gaze*(.32+.68*backlight);
  vec3 ray=vec3(lamp.xy-p,13.-z);
  float d2=dot(ray,ray);
  vec3 l=ray*inversesqrt(max(d2,.01));
  if(stone<.5){
    col+=flame*lamp.w*(.14+.68*max(dot(n,l),0.))/(1.+d2/115.);
  }
  col+=vec3(.029,.044,.052)*drop*(.45+.55*max(n.y,0.));
  if(part==2.)col*=1.-1.25*m.b;
  float spill=halo*(1.-m.a);
  gl_FragColor=vec4(col*m.a+flame*spill,m.a+spill);
}
