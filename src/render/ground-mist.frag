precision highp float;
varying vec2 uv;
uniform sampler2D grain;
uniform vec3 camera;
uniform vec2 horizon;
uniform vec4 lamps;
uniform vec2 lit;
uniform float time;

vec4 stratum(float height, float weight) {
  // Intersection du rayon de vue avec une strate horizontale dans le repère des dalles.
  float below=1.-.58*uv.y-horizon.x-camera.z;
  if(below<.025)return vec4(0.);
  float ray=(horizon.y-height)/below;
  vec2 ground=vec2((uv.x-.5)*ray/.66,camera.x+camera.y*(ray-1.));
  float inside=(1.-smoothstep(.88,1.015,abs(ground.x)))*(1.-smoothstep(2.6,3.8,ground.y));
  vec2 p=ground*vec2(.65,4.7);
  float shear=texture2D(grain,p*.31+vec2(time*.0017,-time*.0009)).g;
  p+=vec2(.28*shear,.56*shear);
  float banks=texture2D(grain,p*.66+vec2(-time*.0033,time*.0012)).g;
  float threads=texture2D(grain,p*vec2(1.25,2.1)+vec2(time*.0021,-time*.0008)).g;
  float vapor=smoothstep(.35,.64,.59*banks+.41*threads);
  float wall=smoothstep(.45,.86,abs(ground.x));
  float depth=smoothstep(.03,1.5,ground.y-camera.x);
  vec2 d1=(ground-lamps.xy)*vec2(1.,3.8),d2=(ground-lamps.zw)*vec2(1.,3.8);
  float l1=exp(-dot(d1,d1)*17.),l2=exp(-dot(d2,d2)*17.);
  float thin=1.-.74*max(l1,l2);
  float density=weight*inside*thin*(.11+.31*wall+.31*depth)*(.15+.85*vapor);
  vec3 tint=vec3(.39,.48,.51);
  tint=mix(tint,vec3(.25,.78,.85),l1*.93*lit.x);
  tint=mix(tint,vec3(.93,.59,.31),l2*.93*lit.y);
  tint=mix(tint,vec3(.95,.60,.34),.75*exp(-abs(ground.y-1.)*17.));
  return vec4(tint*density,density);
}
void main() {
  vec4 mist=stratum(.012,.43)+stratum(.038,.35)+stratum(.074,.22);
  gl_FragColor=mist;
}
