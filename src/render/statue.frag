precision highp float;
varying vec2 plane;
uniform vec3 J[13]; // bassin, buste, tête, coudes, poignets, genoux, pieds, bas de cape, direction de la tête
uniform vec4 form;  // rayon bas, coupe basse, brisée, graine
uniform vec4 view;  // cos, sin du lacet, passe regard, côté de la nef
uniform vec4 frame;
uniform vec3 wear; // tête, habit, dos
uniform vec4 light; // 0 lanterne, 1 lampe de poche ; position au sol, y<0 si tenue en main

float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 k=vec2(0.,1.);
  return mix(mix(mix(hash(b),hash(b+k.yxx),f.x),mix(hash(b+k.xyx),hash(b+k.yyx),f.x),f.y),
             mix(mix(hash(b+k.xxy),hash(b+k.yxy),f.x),mix(hash(b+k.xyy),hash(b+1.),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float limb(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)-mix(r,s,t);}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(.001,length(p/(r*r)));}
mat3 facing(vec3 f){vec3 z=normalize(-f),x=normalize(cross(vec3(0.,1.,0.),z));return mat3(x,cross(z,x),z);}

float hood(vec3 p,vec3 at,vec3 dir){
  vec3 q=(p-at)*facing(dir);
  float d=ell(q-vec3(0.,.012,.012),vec3(.074,.100,.084));
  d=smin(d,limb(q,vec3(0.,.078,.030),vec3(0.,.070,.092),.034,.012),.05); // pointe tombante
  float hole=ell(q-vec3(0.,-.006,-.070),vec3(.047,.066,.070));
  return max(d,-hole);
}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
// 0 capuche, 1 cheveux courts, 2 cheveux longs, 3 heaume, 4 chapeau large, 5 casquette, 6 haut-de-forme, 7 chignon
float head(vec3 p,vec3 at,vec3 dir){
  float kind=wear.x;
  if(kind<.5)return hood(p,at,dir);
  vec3 q=(p-at)*facing(dir);
  if(kind>2.5&&kind<3.5){
    float d=ell(q-vec3(0.,.002,.004),vec3(.074,.098,.082));
    d=max(d,-box(q-vec3(0.,.012,-.075),vec3(.046,.007,.030),.002));
    d=max(d,-box(q-vec3(0.,-.030,-.080),vec3(.004,.030,.020),.002));
    d=smin(d,ell(q-vec3(0.,.070,.018),vec3(.012,.050,.086)),.012);
    return smin(d,length(vec2(length(q.xz)-.060,q.y+.088))-.014,.01);
  }
  float d=ell(q,vec3(.058,.076,.066));
  d=smin(d,ell(q-vec3(0.,-.045,-.022),vec3(.036,.034,.040)),.030);
  d=smin(d,limb(q,vec3(0.,.012,-.060),vec3(0.,-.010,-.076),.007,.011),.012);
  // Orbites creuses et bouche ouverte.
  vec3 m=vec3(abs(q.x),q.yz);
  d=max(d,-ell(m-vec3(.023,.012,-.064),vec3(.013,.011,.016)));
  d=max(d,-ell(q-vec3(0.,-.045,-.066),vec3(.012,.019,.018)));
  float h=ell(q-vec3(0.,.018,.014),vec3(.068,.076,.068))+.006*sin(atan(q.x,q.z)*17.+q.y*30.);
  h=max(h,-(q.z+.030-.55*max(0.,q.y-.035)));
  if(kind<2.5||kind>6.5){
    d=smin(d,h,.006);
    if(kind>1.5&&kind<2.5)d=smin(d,limb(q,vec3(0.,.0,.050),vec3(0.,-.170,.075),.060,.030)+.005*sin(q.x*190.),.02);
    if(kind>6.5)d=smin(d,length(q-vec3(0.,.055,.070))-.033,.008);
  }else if(kind<4.5){
    d=min(d,h);
    float brim=ell(q-vec3(0.,.046+.9*q.x*q.x,0.),vec3(.150,.012,.140));
    d=min(d,smin(brim,ell(q-vec3(0.,.070,.004),vec3(.066,.062,.072)),.014));
  }else if(kind<5.5){
    d=min(d,h);
    d=min(d,max(ell(q-vec3(0.,.026,.006),vec3(.072,.074,.076)),.030-q.y));
    d=min(d,ell(q-vec3(0.,.036,-.088),vec3(.048,.008,.052)));
  }else{
    d=min(d,h);
    float c=max(length(q.xz)-.060-.10*max(0.,q.y-.10),abs(q.y-.108)-.066);
    d=min(d,min(c,ell(q-vec3(0.,.044,0.),vec3(.100,.010,.108))));
  }
  return d;
}
// Pli de tissu : crêtes étirées le long d'un axe, creux larges et arêtes fines.
float crease(vec3 p,vec3 axis,float across,float along){
  vec3 q=p*across+axis*dot(p,axis)*(along-across);
  float n=noise(q+form.w*3.1);
  return 1.-abs(2.*n-1.);
}
// Manche ou jambe de pantalon : le tissu se casse à l'articulation.
float sleeve(vec3 p,vec3 a,vec3 b,vec3 c,float r0,float r1,float r2,float deep){
  float u=dot(p-a,b-a)/dot(b-a,b-a),v=dot(p-b,c-b)/dot(c-b,c-b);
  float near=exp(-dot(p-b,p-b)*190.);
  float d=smin(limb(p,a,b,r0,r1),limb(p,b,c,r1*.97,r2),.018);
  float ring=sin((v>0.?v:u)*31.+5.*noise(p*19.)+form.w);
  // Plis obliques et inégaux, serrés au creux de l'articulation seulement.
  vec3 slant=normalize(normalize(c-a)+.8*normalize(cross(c-a,vec3(.3,.9,.2))));
  return d-deep*.75*near*ring-deep*2.1*(crease(p,slant,13.,34.)-.60);
}
// Main ouverte : paume plate, quatre doigts et un pouce.
float hand(vec3 p,vec3 w,vec3 from,float spread,float mirror){
  vec3 y=normalize(w-from),x=normalize(cross(y,vec3(.13,.31,1.))),z=cross(x,y);
  vec3 q=vec3(dot(p-w,x),dot(p-w,y),dot(p-w,z));
  float d=limb(q,vec3(0.,-.03,0.),vec3(0.,.01,0.),.0165,.017);
  d=smin(d,box(q-vec3(0.,.032,0.),vec3(.014,.015,.002),.0075),.010);
  for(int i=0;i<4;i++){
    float k=float(i)-1.5;
    vec3 base=vec3(k*.0105,.050-.002*k*k,0.),mid=base+vec3(k*spread*.55,.020,-.003),tip=mid+vec3(k*spread*.35,.017-.002*abs(k),-.009);
    d=smin(d,min(limb(q,base,mid,.0062,.0056),limb(q,mid,tip,.0056,.0044)),.004);
  }
  vec3 th=vec3(mirror*.030,.030,-.008);
  return smin(d,min(limb(q,vec3(mirror*.012,.012,0.),th,.0085,.0068),limb(q,th,th+vec3(mirror*.004,.018,-.006),.0066,.005)),.006);
}
float boot(vec3 p,vec3 f,vec3 k){
  vec3 q=p-f;
  float d=ell(q-vec3(0.,.002,-.040),vec3(.026,.025,.052));
  d=smin(d,ell(q-vec3(0.,.004,.012),vec3(.025,.032,.030)),.018);
  d=smin(d,limb(p,f+vec3(0.,.02,.008),mix(f,k,.36),.026,.030),.016);
  return min(d,max(box(q-vec3(0.,-.024,-.024),vec3(.016,.002,.046),.007),-1.));
}
// Leur lumière s'est éteinte avec eux.
float lamp(vec3 p){
  vec3 y=vec3(0.,1.,0.),at=light.yzw;
  vec3 grip=J[6]+normalize(J[6]-J[4])*.040;
  bool held=light.z<0.;
  if(light.x<.5){
    vec3 q;
    if(held)q=p-grip+vec3(0.,.074,0.);
    else{q=p-at-vec3(0.,.034,0.);q=vec3(q.y,-q.x*.94+q.z*.34,q.x*.34+q.z*.94);} // couchée sur le côté
    float d=box(q-vec3(0.,-.036,0.),vec3(.024,.004,.024),.004);
    d=min(d,box(q-vec3(0.,.024,0.),vec3(.022,.003,.022),.004));
    d=min(d,max(limb(q,vec3(0.,.026,0.),vec3(0.,.048,0.),.022,.007),.024-q.y));
    vec3 c=vec3(abs(q.x)-.023,q.y+.006,abs(q.z)-.023);
    d=min(d,box(c,vec3(.0022,.030,.0022),.002));
    d=min(d,box(q+vec3(0.,.006,0.),vec3(.017,.028,.017),.003)); // verre noirci
    vec2 h=vec2(length(q.xy-vec2(0.,.056))-.017,q.z);
    return min(d,length(h)-.0032);
  }
  vec3 a,b;
  if(held){
    vec3 f=normalize(J[6]-J[4]);
    // Abaisser le faisceau éteint pour dégager la tête de la lampe sous le poing.
    vec3 axis=normalize(vec3(f.x*.45,-.82,-.48));
    a=grip-axis*.048;b=grip+axis*.128;
  }
  else{a=at+vec3(0.,.013,0.);b=a+vec3(-.095,.004,-.045);}
  float d=limb(p,a,b,.017,.017);
  vec3 f=normalize(b-a);
  d=smin(d,limb(p,b-f*.025,b+f*.012,.017,.031),.004);
  return max(d,-limb(p,b+f*.034,b+f*.051,.022,.023));
}
float body(vec3 p){
  vec3 P=J[0],C=J[1],H=J[2]-vec3(0.,.008,0.),Q=J[11];
  vec3 up=normalize(C-P),side=vec3(1.,0.,0.),back=cross(side,up);
  vec3 A=C+side*.092-up*.010,B=C-side*.092-up*.010;
  vec3 mid=.5*(J[7]+J[8]);
  float d,kind=wear.y,gone=form.z;
  bool gown=kind>1.5&&kind<2.5,steel=kind>2.5&&kind<3.5,modern=kind>3.5&&kind<4.5,coat=kind>4.5;
  if(kind<.5){
    vec3 ax=Q-C;float t=clamp(dot(p-C,ax)/dot(ax,ax),0.,1.);
    vec3 r=p-C-ax*t;float a=atan(r.x,r.z)+.35*noise(p*5.);
    float f=1.-abs(sin(a*4.5+form.w*3.));f=f*f*.7+.3*(1.-abs(sin(a*8.+form.w)));
    d=length(r)-mix(.080,form.x,pow(t,.85))-(.034*f-.010)*smoothstep(.05,.9,t);
    d=max(d*.62,form.y+.030*noise(vec3(p.xz*17.,form.w))-p.y);
    vec3 low=C-up*.095;
    float m=limb(p,C+up*.030,low,.056,.132)-.016*f*smoothstep(0.,-.08,dot(p-C,up));
    d=smin(d,max(m*.72,dot(low-up*(.004+.016*noise(p*22.))-p,up)),.010);
  }else{
    // Buste : cage thoracique, taille et bassin, aplatis d'avant en arrière.
    vec3 f=p+back*dot(p-.5*(P+C),back)*.42;
    vec3 waist=mix(P,C,.34);
    d=limb(f,waist,C-up*.045,gown?.058:.070,.094);
    d=smin(d,limb(f,P,waist,.082,gown?.058:.070),.035);
    d=smin(d,limb(p,A-side*.02,B+side*.02,.040,.040),.034);
    float loose=steel?.0:modern?.012:.010;
    d-=loose*(crease(p,normalize(up+side*.6),24.,7.)-.5)*(1.-.5*smoothstep(.0,.12,abs(dot(p-waist,up))));
    vec3 end=P+(mid-P)*.46;float low=.108,top=.080,cut=-1.,deep=.018;
    if(gown){end=Q;low=form.x*1.10;top=.062;cut=form.y-.055;deep=.036;}
    if(coat){end=mix(P,mix(Q,mid*vec3(1.,.6,1.),.45),.90);low=.142;top=.084;cut=form.y+.085;deep=.026;}
    if(modern){end=P+(mid-P)*.10;low=.092;deep=.008;}
    vec3 ax=end-P;float t=clamp(dot(p-P,ax)/dot(ax,ax),0.,1.);
    vec3 r=p-P-ax*t;float a=atan(r.x,r.z)+.45*noise(p*6.);
    float g=1.-abs(sin(a*4.+form.w*4.));g=.65*g*g+.35*(1.-abs(sin(a*7.+form.w)));
    float skirt=length(r)-mix(top,low,pow(t,.8))-(deep*g-.3*deep)*smoothstep(.0,.8,t);
    if(coat)skirt=max(skirt,.010+.05*t-length(vec2(r.x,min(0.,-r.z)*0.+max(0.,r.z+.02))));
    if(cut>0.)skirt=max(skirt,cut+.012*noise(vec3(p.xz*17.,1.))-p.y);
    d=smin(d,skirt*.66,.012);
    if(!gown&&!modern){
      float belt=max(limb(f,P,waist,.089,.078)*.9,abs(dot(p-P,up)-.050)-.0085);
      d=min(d,belt);
    }
    if(steel){
      // Plates superposées, arête centrale du plastron.
      vec3 sa=(p-A-side*.012-up*.004),sb=(p-B+side*.012-up*.004);
      float lames=.006*fract(-dot(sa,up)*26.);
      d=smin(d,(length(sa*vec3(1.,1.15,1.))-.052-lames),.004);
      d=smin(d,(length(sb*vec3(1.,1.15,1.))-.052-.006*fract(-dot(sb,up)*26.)),.004);
      d-=.007*exp(-abs(dot(p,side))*60.)*step(dot(p-C,back),0.);
      d=min(d,ell(p-J[7],vec3(.040,.046,.044)));d=min(d,ell(p-J[8],vec3(.040,.046,.044)));
    }
    if(coat||modern){
      // Col relevé et revers ouverts.
      vec3 c=p-C-up*.042;float ring=length(c-up*dot(c,up));
      float col=max(abs(ring-.046-.25*max(0.,dot(c,up)))-.006,abs(dot(c,up))-.026);
      float front=step(dot(c,back),0.);
      d=smin(d,max(col,front*(.018+.4*max(0.,dot(c,up))-abs(c.x))),.005);
      d=max(d,.0032-length(vec2(p.x,max(0.,dot(p-C,back)+.050))));
    }
    d=smin(d,limb(p,C+up*.01,H-up*.02,.032,.028),.026);
  }
  if(wear.z>.5){
    vec3 b=p-mix(P,C,.62)-back*(kind<.5?.165:.118);
    b=vec3(dot(b,side),dot(b,up),dot(b,back));
    b.z+=.8*b.y*b.y;
    float bag=box(b,vec3(.050-.10*max(0.,b.y),.086,.022),.024)-.006*(crease(p,up,17.,17.)-.5);
    bag=smin(bag,box(b-vec3(0.,-.034,.046),vec3(.036,.030,.006),.010),.006);
    bag=min(bag,box(b-vec3(0.,.062,.026),vec3(.050,.006,.030),.007));
    if(wear.z>1.5)bag=min(bag,limb(b,vec3(-.088,.128,0.),vec3(.088,.128,0.),.030,.030)-.003*sin(b.x*120.));
    // Bretelles qui passent sur les épaules.
    vec3 s=vec3(abs(p.x)-.054,p.yz);
    float strap=limb(vec3(abs(p.x),p.yz),vec3(.052,(C+up*.030).yz),vec3(.052,(C-back*.075-up*.080).yz),.011,.010);
    d=min(d,min(bag,strap));
  }
  if(gone<.5)d=smin(d,head((p-H)/.86+H,H,J[12])*.86,kind<.5?.012:.004);
  else{d=smin(d,length(p-C-up*.050)-.034+.030*noise(p*34.),.012);
    d=min(d,head((p-vec3(.19,.066,-.12))/.86,vec3(0.),vec3(.9,.45,.5))*.86);}
  // Manches ouvertes, poignets fins, mains sculptées.
  float cuff=kind<.5?.046:gown?.036:.026,cloth=steel?.0012:.0032;
  vec3 wr=mix(J[3],J[5],.88),wl=mix(J[4],J[6],.88);
  float R=sleeve(p,A,J[3],wr,.040,.031,cuff,cloth),L=sleeve(p,B,J[4],wl,.040,.031,cuff,cloth);
  R=max(R,-limb(p,mix(J[3],J[5],.76),J[5],cuff*.45,cuff*.74));
  L=max(L,-limb(p,mix(J[4],J[6],.76),J[6],cuff*.45,cuff*.74));
  if(gone>.5)R=max(R,dot(p-mix(J[3],J[5],.15),normalize(J[5]-J[3]))+.03*noise(p*40.));
  else R=min(R,hand(p,J[5],J[3],.0085,-1.));
  L=min(L,hand(p,J[6],J[4],.0070,1.));
  d=smin(d,min(R,L),.011);
  for(int i=0;i<2;i++){
    vec3 hip=P+(i==0?side:-side)*.046,k=i==0?J[7]:J[8],f=i==0?J[9]:J[10];
    float leg=sleeve(p,hip,k,mix(k,f,.90),.050,.036,modern?.033:.026,steel?.0010:.0036);
    d=min(d,min(leg,boot(p,f,k)));
  }
  d=min(d,lamp(p));
  // Éclats manquants et surface piquée par le temps.
  float worn=noise(p*15.+form.w);
  d+=.0022*(noise(p*70.)-.5)+.0040*(noise(p*27.)-.5)+.020*smoothstep(.80,.93,worn);
  return max(d,-p.y);
}
float crack(vec3 p){
  p=p*4.1+.7*noise(p*9.);vec3 b=floor(p),f=fract(p);float m=8.,s=8.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){
    vec3 o=vec3(float(x),float(y),float(z));vec3 q=b+o+form.w;
    vec3 r=o+vec3(hash(q),hash(q+17.),hash(q+41.))-f;float d=dot(r,r);
    if(d<m){s=m;m=d;}else if(d<s)s=d;}
  return sqrt(s)-sqrt(m);
}
uniform float pixel; // largeur d'un pixel dans l'espace de la statue
void main(){
  vec2 uv=frame.xy+plane*frame.zw;
  // Léger surplomb, comme la caméra de poursuite.
  vec3 dir=normalize(vec3(0.,-.16,-1.)),upv=normalize(vec3(0.,1.,-.16));
  vec3 ro=vec3(uv.x,0.,0.)+upv*uv.y-dir*1.6;
  mat3 rot=mat3(view.x,0.,view.y,0.,1.,0.,-view.y,0.,view.x);
  ro=rot*ro;vec3 rd=rot*dir;
  // Un seul appel à body dans le shader compilé. ANGLE dupliquait toute
  // la sculpture pour chaque échantillon de normale et d'ombre.
  vec3 sl=rot*normalize(view.z<.5?vec3(-.35*view.w,.55,-.75):vec3(-.62*view.w,.55,-.62));
  float best=1.,cover=1.;vec3 edge=ro;
  float t=0.,ao=1.,shade=1.,st=.012;
  vec3 p=ro,n=vec3(0.);
  int phase=0,j=0;
  for(int i=0;i<184;i++){
    vec3 k=j==0?vec3(1.,-1.,-1.):j==1?vec3(-1.,-1.,1.):j==2?vec3(-1.,1.,-1.):vec3(1.);
    float h=.020*float(j+1);
    vec3 at=phase==0?p:phase==1?p+k*.0013:phase==2?p+n*h:p+n*.004+sl*st;
    float d=body(at);
    if(phase==0){
      if(d<best){best=d;edge=p;}
      if(d<.0009||t>3.2||i==149){
        if(d>.004){
          // Le rayon frôle la statue : couvrir une part du pixel au lieu de le perdre.
          cover=1.-best/pixel;
          if(cover<=.02){gl_FragColor=vec4(0.);return;}
          p=edge;
        }
        phase=1;
      }else{t+=d*.60;p=ro+rd*t;}
    }else if(phase==1){
      n+=k*d;
      if(++j==4){n=normalize(n);phase=2;j=0;}
    }else if(phase==2){
      ao-=(h-d)*(5./float(j+1));
      if(++j==4){phase=3;j=0;}
    }else{
      shade=min(shade,9.*d/st);st+=clamp(d,.008,.05);
      if(++j==26||shade<.02||st>.7)break;
    }
  }
  ao=clamp(ao,.20,1.);
  // Le fond du capuchon reste noir : on ne voit jamais de visage.
  vec3 q=(p-J[2])*facing(J[12]);
  float voidness=form.z>.5||wear.x>.5?0.:(1.-smoothstep(.80,1.12,length((q-vec3(0.,-.006,-.040))/vec3(.047,.066,.075))));
  float lines=(1.-smoothstep(.0,.014,crack(p)))*smoothstep(.40,.66,noise(p*5.+9.));
  float mottled=noise(p*21.)*.45+noise(p*62.)*.35+.20*noise(p*170.);
  // Coulures sombres verticales et dépôts dans les creux.
  float streak=smoothstep(.45,.85,noise(vec3(p.x*34.,p.y*3.2,p.z*34.)+form.w));
  vec3 stone=mix(vec3(.40,.43,.44),vec3(.70,.71,.68),mottled)*(1.-.62*lines)*(1.-.34*streak);
  stone*=mix(.72,1.,smoothstep(0.,.55,p.y));
  vec3 w=n*rot;
  shade=clamp(shade,0.,1.); // retour au repère de la nef
  vec3 col;
  if(view.z<.5){
    float sky=.5+.5*w.y;
    col=stone*(vec3(.36,.415,.45)*sky+vec3(.86,1.02,1.10)*shade*max(0.,dot(w,normalize(vec3(-.35*view.w,.55,-.75))))
      +vec3(.27,.30,.31)*max(0.,dot(w,normalize(vec3(-.6*view.w,.3,.7)))));
  }else{
    vec3 l=normalize(vec3(-.62*view.w,.55,-.62));
    float direct=max(0.,dot(w,l)),rim=pow(1.-max(0.,w.z),2.2)*max(0.,.35+dot(w,l));
    col=stone*vec3(.70,1.02,1.06)*(shade*(1.35*direct+.55*rim)+.05);
  }
  col*=ao*(1.-.94*voidness);
  gl_FragColor=vec4(col*cover,cover);
}
