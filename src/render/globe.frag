precision highp float;
varying vec2 plane;
uniform sampler2D vessels;
uniform vec2 rotation;
uniform vec3 turn;
uniform float pupil, cue, fear, pixel, wound;

float hash(vec3 p) {
  p = fract(p * .1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float grain(vec3 p) {
  vec3 b = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  vec2 k = vec2(0.,1.);
  return mix(mix(mix(hash(b),hash(b+k.yxx),f.x),mix(hash(b+k.xyx),hash(b+k.yyx),f.x),f.y),
             mix(mix(hash(b+k.xxy),hash(b+k.yxy),f.x),mix(hash(b+k.xyy),hash(b+1.),f.x),f.y),f.z);
}
mat2 inverseRotation(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,-s,s,c);
}
vec3 objectSpace(vec3 n) {
  float cy=cos(rotation.x), sy=sin(rotation.x), cx=cos(rotation.y), sx=sin(rotation.y);
  vec3 o = vec3(cy*n.x-sy*n.z,n.y,sy*n.x+cy*n.z);
  o.yz = mat2(cx,-sx,sx,cx)*o.yz;
  // Aux deux butées, prendre la même pose exacte pour tous les axes.
  // Les petites erreurs trigonométriques se verraient dans les fibres fines.
  if (abs(turn.y) >= 3.1415925) {
    o.xz = -o.xz;
  } else if (turn.y != 0.) {
    o.xy = inverseRotation(turn.x)*o.xy;
    o.xz = inverseRotation(-turn.y)*o.xz;
    o.xy = inverseRotation(turn.z)*o.xy;
  }
  return o;
}
void main() {
  vec2 xy = plane * 1.045;
  float d = dot(xy,xy);
  if (d >= 1.) { gl_FragColor = vec4(0.); return; }
  vec3 n = vec3(xy,sqrt(1.-d));
  vec3 o = objectSpace(n);
  float phi = acos(clamp(o.z,-1.,1.));
  vec2 radial = o.xy / max(.0001,length(o.xy));
  vec2 atlas = .5 + .495 * (1.-phi/3.141593) * radial;
  vec2 tree = texture2D(vessels,atlas).rg;
  float tissue = .70*grain(o*4.4)+.30*grain(o*17.);
  float back = smoothstep(-.2,.95,-o.z);
  vec3 ivory = mix(vec3(.86,.82,.755),vec3(.795,.63,.595),back*.60);
  vec3 col = ivory * (.86+.19*tissue);
  // Élargir uniquement les lignes de la carte vasculaire, dans son repère.
  if (cue > 0.) {
    vec2 spread=vec2(1.5*cue/1024.,0.);
    tree=max(tree,max(texture2D(vessels,atlas+spread).rg,texture2D(vessels,atlas-spread).rg));
    tree=max(tree,max(texture2D(vessels,atlas+spread.yx).rg,texture2D(vessels,atlas-spread.yx).rg));
  }
  float invasion = smoothstep(0.,.32, fear - (1.-phi/3.141593)*.48);
  float veins = max(tree.r*(.79+.18*fear+.28*cue),tree.g*(.18+.82*invasion+.54*cue));
  col = mix(col,mix(vec3(.45,.16,.17),vec3(.23,.042,.065),cue),min(1.,veins)*(1.-.94*wound));
  col *= 1.-.095*invasion;
  // Le disque sous la cornée se projette en ellipse. À l'horizon son aire tend vers zéro.
  vec3 ray = objectSpace(vec3(0.,0.,1.));
  if (ray.z > .001) {
    vec2 disc = o.xy + ray.xy * ((.855-o.z)/ray.z);
    float r = length(disc)/.51;
    if (r < 1.05) {
      float a=atan(disc.y,disc.x);
      float warp=.045*sin(7.*a+4.*r)+.025*sin(13.*a-8.*r);
      float fiber=.5+.5*cos(107.*(a+warp)+3.6*sin(a*19.)+1.6*sin(8.*r+31.*a));
      float thin=.5+.5*sin(a*219.+4.*sin(43.*a+r*6.)+2.7*r);
      float fleck=grain(vec3(disc/max(.0001,length(disc))*36.,r*3.));
      float strands=.42*fiber+.25*thin+.48*fleck;
      vec3 iris=mix(vec3(.085,.18,.21),vec3(.43,.64,.65),strands);
      float collarette=1.-smoothstep(pupil+.035,pupil+.16+.09*fiber,r);
      iris=mix(iris,vec3(.68,.46,.21)*(.46+.72*strands),.82*collarette);
      iris=mix(iris,vec3(.065,.098,.11),smoothstep(.82,.99,r)*.92);
      iris=mix(vec3(.014,.019,.022),iris,smoothstep(pupil-.012,pupil+.016,r));
      float coverage=(1.-smoothstep(.97,1.05,r))*smoothstep(.002,.09,ray.z);
      col=mix(col,iris,coverage);
    }
  }
  // Lumière fixe en coordonnées caméra. La cornée porte un seul reflet doux.
  vec3 light=normalize(vec3(-.53,.61,.72));
  float diffuse=.57+.43*max(dot(n,light),0.);
  col *= diffuse * (.65+.35*smoothstep(0.,.7,n.z));
  vec3 halfVector=normalize(light+vec3(0.,0.,1.));
  float spec=pow(max(0.,dot(n,halfVector)),105.);
  col += vec3(.83,.88,.90)*spec*mix(.065,.49,1.-smoothstep(.47,.75,phi));
  // La silhouette reçoit peu de lumière. Atténuer aussi le contraste des
  // vaisseaux au bord pour que la dernière couronne se fonde dans la pénombre.
  col=mix(vec3(.115,.12,.13),col,smoothstep(0.,.39,n.z));
  float coverage=1.-smoothstep(1.-pixel,1.,d);
  gl_FragColor=vec4(col*coverage,coverage);
}
