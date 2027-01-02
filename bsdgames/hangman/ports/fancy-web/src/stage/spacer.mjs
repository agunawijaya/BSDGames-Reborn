// What the spacesuit is made of: woven white, scuffed shell, orange marks, and a gold visor that mirrors the bridge.
import { paint } from './paint.mjs';

const SCUFF =
  'float g=fb(vL*9.),s=fb(vL*46.);col=mix(vec3(.50,.52,.54),vec3(.66,.67,.67),g);col=mix(col,vec3(.17,.165,.16),smoothstep(.58,.78,s)*.55);col=mix(vec3(.05,.055,.06),col,smoothstep(.02,.45,vAO));H=s*.0006;rough=.34+.25*s;';

export const spacerMats = {
  suit: paint(
    { sheen: 0.2 },
    'float g=fb(vL*11.);float w=sin(vL.x*1500.)*sin(vL.y*1500.);col=mix(vec3(.42,.44,.46),vec3(.60,.61,.61),g);col=mix(col,vec3(.20,.19,.18),smoothstep(.56,.80,fb(vL*23.+4.))*.45);col=mix(vec3(.07,.075,.085),col,smoothstep(.02,.55,vAO));H=w*.00016+fb(vL*60.)*.0008;rough=.88;',
  ),
  shell: paint({ clearcoat: 0.35, clearcoatRoughness: 0.35 }, SCUFF),
  ring: paint({ metalness: 0.85 }, 'float s=fb(vW*40.);col=vec3(.46,.48,.50)*(.7+.4*s);rough=.26+.3*s;'),
  glove: paint(
    {},
    'float s=fb(vL*40.);col=mix(vec3(.30,.31,.33),vec3(.46,.47,.48),s);col=mix(vec3(.05),col,smoothstep(.02,.5,vAO));H=s*.0009;rough=.75;',
  ),
  dark: paint({ clearcoat: 0.2 }, 'float s=fb(vL*50.);col=vec3(.030,.032,.036)*(.7+.7*s);H=s*.0006;rough=.45;'),
  trim: paint({}, 'float s=fb(vL*36.);col=mix(vec3(.80,.20,.025),vec3(.42,.12,.03),smoothstep(.5,.8,s));rough=.5;H=s*.0005;'),
  lamp: paint(
    {},
    'col=vec3(.8);glow=vL.y>.2?vec3(3.2,3.8,4.2):(vL.x<.048?vec3(.1,1.6,.5):vec3(2.,.5,.05))*(.7+.3*sin(uT*4.+vL.x*90.));',
  ),
  visor: paint(
    { metalness: 1, clearcoat: 1, clearcoatRoughness: 0.03 },
    `col=vec3(.62,.36,.10);rough=.07;vec3 N=inverseTransformDirection(normalize(normal),viewMatrix);vec3 I=normalize(vW-cameraPosition);vec3 R=reflect(I,N);
    // the window behind the viewer's shoulder is the planet's; then lamps in the ceiling; then the eye
    float up=R.y;vec3 m=mix(vec3(.010,.014,.022),vec3(.035,.045,.060),smoothstep(-.6,.7,up));float lamps=smoothstep(.05,.02,abs(fract(R.x*2.2+.5)-.5)-.06)*smoothstep(.52,.60,up)*smoothstep(.86,.78,up);m+=vec3(.9,1.1,1.2)*lamps*.55;
    vec3 pd=normalize(vec3(-.45,.12,.9));float pl=acos(clamp(dot(R,pd),-1.,1.));m+=mix(vec3(.10,.30,.52),vec3(.35,.55,.65),fb(R*6.))*smoothstep(.34,.325,pl)*smoothstep(-.5,.6,dot(R,normalize(vec3(-.9,.5,.5))))*.8;
    vec3 wd=normalize(uWatcher-vW);float e=acos(clamp(dot(R,wd),-1.,1.))*.36; // drawn larger than it would be: this is who he is looking at
    m+=uGlow*(vec3(2.6,.16,.05)*smoothstep(.085,.055,e)+vec3(2.2,1.3,.7)*smoothstep(.028,.018,e)+vec3(.9,.05,.02)*exp(-e*7.)+vec3(.8,.06,.03)*smoothstep(.014,.006,abs(e-.13)));
    float fr=smoothstep(.50,.72,fb(vL*26.))*smoothstep(.45,1.,length((vL.xy-vec2(0.,.03))/vec2(.128,.104)))*uOpen;m=mix(m*vec3(1.,.82,.55),vec3(.30,.36,.40),fr*.75);glow=m;rough=mix(.07,.7,fr);col*=.35;`,
  ),
};
