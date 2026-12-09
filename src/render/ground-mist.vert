precision highp float;
attribute vec2 corner;
attribute vec4 bank;
attribute vec2 variation;
uniform vec3 camera;
uniform vec2 horizon;
uniform float time;
varying vec2 uv;
varying vec2 ground;
varying vec2 characterFloor;
varying vec2 detail;
varying float strength;
varying float bankWidth;

void main() {
  uv=corner;
  bankWidth=bank.z;
  float seed=variation.x;
  float speed=.043+.043*fract(seed);
  float phase=fract(time*speed+fract(seed*.723));
  float roll=time*(.34+.16*fract(seed*.13))+seed;
  vec2 center=bank.xy+vec2(.093*sin(roll*.59)+(.09+.08*fract(seed))*(phase-.5),
                            (.075+.065*fract(seed*.38))*(.5-phase));
  // Chaque volute se dissipe avant de revenir du côté amont.
  strength=variation.y*smoothstep(0.,.16,phase)*(1.-smoothstep(.80,1.,phase));
  float lift=bank.w*(.91+.09*sin(roll));
  ground=center+vec2((uv.x-.5)*bank.z, (uv.y-.30)*bank.w*.39);
  // Aplatir surtout les gros volumes. La crête la plus haute reste sous le genou.
  float height=(uv.y-.12)*lift*.14/(.20+bank.w);
  float w=camera.y+ground.y-camera.x;
  float screenY=horizon.x+camera.z;
  gl_Position=vec4((ground.x*1.32)*camera.y,
    (2.*(1.-screenY)/.58-1.)*w-2.*(horizon.y-height)*camera.y/.58,0.,w);
  // Rayon jusqu'aux dalles sous ce pixel, pour préserver les contacts des semelles.
  float ratio=horizon.y/(horizon.y-height);
  characterFloor=vec2(ground.x*ratio,camera.x-camera.y+w*ratio);
  detail=vec2(seed,roll);
}
