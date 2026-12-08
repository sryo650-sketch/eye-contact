precision highp float;
varying vec3 world;
varying vec2 uv;
varying float shade;
varying float material;
uniform sampler2D stone;
uniform vec2 size;
uniform vec3 camera;
uniform vec4 lamps;
uniform float duel;

vec3 poolLight(vec2 pos, vec3 tint, float wet) {
  vec2 d = vec2(world.x-pos.x, (world.z-pos.y)*3.9);
  float reflection = exp(-abs(d.x)*35.0 - abs(d.y+.048)*12.0);
  return tint*(.17*exp(-dot(d,d)*80.0)+wet*reflection*.78);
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
  if(material>1.5) {
    vec2 blocks=uv*vec2(4.,7.);
    blocks.x+=.5*mod(floor(blocks.y),2.);
    vec2 border=min(fract(blocks),1.-fract(blocks));
    col*=.58+.42*smoothstep(0.,.042,min(border.x,border.y)+.015*(t.r-.5));
  }
  if(material>.5 && material<1.5) {
    vec2 floorUV=vec2(world.x,world.z*3.1);
    float moisture=texture2D(stone,floorUV*.65).g;
    float shore=moisture+.058*(t.r-.5);
    float wet=smoothstep(.47,.481,shore);
    float lip=(1.-smoothstep(.001,.012,abs(shore-.474)))*smoothstep(.39,.65,fine.r);
    float crack=(1.-smoothstep(.0,.13,t.b))*smoothstep(.34,.66,fine.g);
    col=shade*vec3(.75,.79,.80)*grain*(.58+.45*center)*(1.-.55*crack);
    float sky=exp(-abs(world.x+.055+.08*(t.r-.5))*6.0);
    col=mix(col,col*.28+vec3(.042,.065,.078)*(1.+sky*2.7),wet);
    col+=vec3(.11,.14,.15)*lip;
    float glint=smoothstep(.42,.68,fine.r)*(.16+.48*wet);
    col+=vec3(.11,.145,.16)*glint*center;
    float line=abs(world.z-1.);
    col+=vec3(.95,.48,.19)*exp(-line*32.)*(.14+.88*wet*glint);
    col=mix(col,vec3(.98,.70,.40),1.-smoothstep(.006,.014,line));
    if(duel>.5)col+=vec3(.10,.12,.13)*(1.-smoothstep(.001,.004,abs(abs(world.x)-.012)));
    if(lamps.y>-2.)col+=poolLight(lamps.xy,vec3(.14,.79,1.),wet);
    if(lamps.w>-2.)col+=poolLight(lamps.zw,vec3(1.,.51,.19),wet);
  }
  vec2 screen=gl_FragCoord.xy/size;
  float offset=(screen.x-.49-.045*(screen.y-.5))/(.072+.06*(1.-screen.y));
  float shaft=exp(-offset*offset);
  float haze=fog*(.64+.24*center);
  float scale=camera.y/(camera.y+1.8-camera.x);
  vec2 lightPos=vec2(.5,.5+.665*scale-camera.z*.5);
  vec2 delta=(screen-lightPos)*vec2(size.x/size.y,1.);
  float halo=exp(-dot(delta,delta)/(.018+.17*scale*scale));
  col=mix(col,vec3(.115,.151,.164)+vec3(.047,.063,.071)*shaft,haze);
  col+=vec3(.047,.068,.075)*halo*haze;
  col+=vec3(.075,.097,.107)*shaft*(.36+.64*fog)*smoothstep(.23,.98,screen.y);
  float edge=smoothstep(.18,.75,length((screen-vec2(.5,.53))*vec2(1.,.74)));
  gl_FragColor=vec4(col*(1.-.65*edge),1.);
}
