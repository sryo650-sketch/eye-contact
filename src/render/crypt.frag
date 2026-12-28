precision highp float;
varying vec3 world;
varying vec2 uv;
varying float shade;
varying float material;
uniform sampler2D stone;
uniform vec2 size;
uniform vec3 camera;
uniform vec4 lamps;
uniform vec3 reflectionTint;
uniform float duel;
uniform vec2 gaze;
uniform vec4 targets;

// Une même lumière par couloir. Le maximum évite de doubler le halo au croisement.
vec2 ray(vec2 screen,vec2 eye,vec2 foot){
  float t=clamp((eye.y-screen.y)/(eye.y-foot.y),0.,1.3);
  float axis=mix(eye.x,foot.x,t);
  float wide=mix(.050,.135,t)*mix(1.,1.7*size.y/size.x,.55);
  float across=(screen.x-axis)/wide;
  float dustGrain=.72+.56*texture2D(stone,vec2(screen.x*1.3,screen.y*.7+t*.2)).r;
  float beam=exp(-across*across*1.5)*smoothstep(-.02,.10,t)*(1.-smoothstep(1.02,1.22,t));
  vec2 d=(screen-foot-vec2(0.,.045))*vec2(size.x/size.y,2.9);
  // Les marches et le bas des murs reçoivent aussi la lumière, de moins en moins en montant.
  float pool=exp(-dot(d,d)*7.5);
  if(material<.5 || material>1.5)pool*=1.-smoothstep(-.02,.30,world.y);
  return vec2(beam*dustGrain,pool);
}

vec3 poolLight(vec2 pos, vec3 tint, float wet, float ripple) {
  vec2 d = vec2(world.x-pos.x, (world.z-pos.y)*3.9);
  float trail=clamp(-d.y,0.,.65);
  float reflection=exp(-abs(d.x+.022*(ripple-.5)) / (.017+.042*trail)
                       -abs(d.y+.12)*(d.y>0.?12.:3.8));
  return tint*(.14*exp(-dot(d,d)*80.)+wet*reflection*(.62+.45*ripple));
}
void main() {
  vec3 t=texture2D(stone,uv*1.14).rgb;
  vec3 fine=texture2D(stone,uv*4.85+.24).rgb;
  float grain=.53+t.r*.85+fine.r*.18;
  float center=exp(-(world.x/.56)*(world.x/.56));
  float skylight=center*(.32+.68*smoothstep(.35,1.42,world.y));
  float distance=max(0.0,world.z-camera.x);
  float fog=1.0-exp(-distance*.75);
  float occlusion=.72+.28*smoothstep(0.0,.13,world.y);
  vec3 col=vec3(.69,.73,.75)*shade*grain*(.77+.85*skylight)*occlusion;
  col+=vec3(.038,.024,.01)*(t.g-.45)*3.0;
  col*=.83+.17*t.b;
  if(material>1.5 && material<2.5) {
    vec2 blocks=uv*vec2(4.,7.);
    blocks.x+=.5*mod(floor(blocks.y),2.);
    vec2 border=min(fract(blocks),1.-fract(blocks));
    col*=.58+.42*smoothstep(0.,.042,min(border.x,border.y)+.015*(t.r-.5));
  }
  // Le mortier partage le grain des dalles. Sa valeur varie avec l'usure du joint.
  if(material>2.5)col=vec3(.72,.72,.69)*shade*grain*(.62+.32*center)*(.73+.34*t.g);
  if(material>.5 && material<1.5) {
    vec2 floorUV=vec2(world.x,world.z*3.1);
    float moisture=texture2D(stone,floorUV*.65).g;
    float shore=moisture+.058*(t.r-.5);
    float wet=smoothstep(.47,.481,shore);
    // Seule la rive orientée vers le chevet accroche le contre-jour.
    float towards=texture2D(stone,(floorUV+vec2(0.,.008))*.65).g-moisture;
    float lip=(1.-smoothstep(.001,.008,abs(shore-.474)))*smoothstep(.0,.012,towards);
    float crack=(1.-smoothstep(.0,.13,t.b))*smoothstep(.34,.66,fine.g);
    col=shade*vec3(.75,.79,.80)*grain*(.58+.45*center)*(1.-(.10+.22*t.g)*crack);
    // La pierre reste visible sous le reflet discontinu de l’ouverture froide.
    col*=1.-wet*(.30+.055*t.g);
    col+=vec3(.12,.17,.19)*lip;
    float glint=smoothstep(.50,.72,fine.r);
    col+=vec3(.026,.034,.038)*glint*center;
    float ripples=texture2D(stone,floorUV*vec2(.83,4.7)).r;
    float spread=exp(-abs(world.x+.035*(ripples-.5))*3.6);
    float gleam=smoothstep(.35,.68,ripples)*spread;
    col+=wet*vec3(.063,.132,.178)*gleam;
    float line=abs(world.z-1.);
    col+=vec3(.95,.48,.19)*(exp(-line*35.)*.12+wet*exp(-line*8.)*(.16+.58*smoothstep(.37,.68,ripples)));
    col=mix(col,vec3(.98,.70,.40),1.-smoothstep(.006,.014,line));
    if(duel>.5)col+=vec3(.10,.12,.13)*(1.-smoothstep(.001,.004,abs(abs(world.x)-.012)));
    if(lamps.y>-2.)col+=poolLight(lamps.xy,reflectionTint,wet,fine.r);
    if(lamps.w>-2.)col+=poolLight(lamps.zw,vec3(1.,.51,.19),wet,fine.r);
  }
  vec2 screen=gl_FragCoord.xy/size;
  float offset=(screen.x-.49-.045*(screen.y-.5))/(.072+.06*(1.-screen.y));
  float shaft=exp(-offset*offset);
  float haze=fog*(.64+.24*center);
  float scale=camera.y/(camera.y+1.8-camera.x);
  vec2 lightPos=vec2(.5,.5+.665*scale-camera.z*.5);
  vec2 delta=(screen-lightPos)*vec2(size.x/size.y,1.);
  // Contre-jour diffus dans l'air du chevet, plus large que le globe.
  vec2 spread=delta/vec2(.23+.65*scale,.19+.50*scale);
  float halo=exp(-dot(spread,spread)*1.3);
  float recess=1.-smoothstep(.16,.76,abs(world.x));
  col*=1.-.23*(1.-recess)-.17*smoothstep(.79,1.30,world.y);
  col=mix(col,vec3(.115,.151,.164)+vec3(.047,.063,.071)*shaft,haze);
  col+=vec3(.31,.41,.47)*halo*smoothstep(.40,2.4,distance)*(.72+.28*recess);
  col+=vec3(.075,.097,.107)*shaft*(.36+.64*fog)*smoothstep(.23,.98,screen.y);
  if(gaze.x>.001){
    vec2 light;
    if(duel>.5)light=max(ray(screen,lightPos,targets.xy),ray(screen,lightPos,targets.zw));
    else light=ray(screen,lightPos,vec2(.5+.17*gaze.y,.075));
    vec3 cold=vec3(.47,.80,.84);
    vec3 lit=col*(1.+2.7*light.y)+cold*(.085*light.x+.10*light.y);
    lit*=1.-.52*(1.-clamp(1.15*light.x+1.3*light.y,0.,1.));
    col=mix(col,lit,gaze.x);
  }
  float edge=smoothstep(.18,.75,length((screen-vec2(.5,.53))*vec2(1.,.74)));
  gl_FragColor=vec4(col*(1.-.65*edge),1.);
}
