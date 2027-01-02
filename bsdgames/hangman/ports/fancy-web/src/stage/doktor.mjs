// What Doktor Formalin is made of: old skin, brass and green glass, a plum waistcoat, an apron that has seen everything.
import { paint } from './paint.mjs';

const LEATHER = `float g=fb(vL*26.),f=fb(vL*120.);col=mix(vec3(.045,.024,.014),vec3(.125,.070,.036),g);col*=.75+.5*f;H=f*.0011;rough=.45+.25*g;`;
const RUBBER = `float g=fb(vL*18.);col=vec3(.020,.024,.024)*(.8+.5*g);H=fb(vL*50.)*.0008;rough=.34+.16*g;`;

export const doktorMats = {
  skin: paint(
    { clearcoat: 0.12, clearcoatRoughness: 0.45, sheen: 0.25, sheenRoughness: 0.5 },
    `float m=fb(vL*70.);col=mix(vec3(.50,.335,.245),vec3(.60,.44,.34),m);float ax=abs(vL.x);col=mix(col,vec3(.55,.20,.15),smoothstep(.035,.0,length(vL-vec3(0.,-.036,.105)))*.55);col=mix(col,vec3(.52,.23,.18),smoothstep(.030,.008,length(vec3(ax-.048,vL.y+.030,vL.z-.055)))*.35);
    float spot=smoothstep(.66,.74,vn(vL*95.))*smoothstep(.02,.06,vL.y);col=mix(col,vec3(.30,.17,.10),spot*.55);col=mix(col,vec3(.42,.17,.15),smoothstep(.0105,.0075,abs(vL.y+.0700))*smoothstep(.026,.018,ax)*step(.055,vL.z)*.6);
    float line=sin(vL.y*520.+fb(vL*vec3(22.,8.,22.))*13.);float brow=smoothstep(.038,.055,vL.y)*smoothstep(.095,.075,vL.y)*step(.02,vL.z);H=line*brow*.00055+fb(vL*260.)*.00025+fb(vL*90.)*.0005;
    if(vL.y<-.0655&&vL.y>-.118){float deep=smoothstep(.0795,.0735,vL.z)*smoothstep(.0235,.0195,ax)*smoothstep(-.0655,-.069,vL.y)*(1.-smoothstep(-.0985,-.104,vL.y))*uOpen;col=mix(col,vec3(.06,.008,.008),deep);occ=mix(occ,.25,deep);}rough=.46+.14*m;`,
  ),
  hair: paint({}, 'col=vec3(.30,.27,.23)*(.6+.6*fb(vW*60.));rough=.8;'),
  eyes: paint({ roughness: 0.1 }, 'col=vec3(.5);'),
  teeth: paint({ roughness: 0.3 }, 'col=vec3(.62,.52,.34);'),
  vest: paint(
    { sheen: 0.5, sheenRoughness: 0.45 },
    `vec2 p=vec2(atan(vL.x,vL.z+.02)*.16,vL.y)*46.;vec2 f=abs(fract(p)-.5);float d=smoothstep(.10,.07,f.x+f.y);col=mix(vec3(.105,.026,.060),vec3(.20,.065,.105),d)*(.8+.4*fb(vL*30.));if(vL.z<-.005)col=vec3(.030,.026,.032);H=d*.0005+fb(vL*90.)*.0005;rough=.62;`,
  ),
  shirt: paint(
    { sheen: 0.2 },
    'col=vec3(.60,.57,.50)*(.80+.28*fb(vW*16.));float st=smoothstep(.55,.8,fb(vW*7.+4.));col=mix(col,vec3(.36,.38,.22),st*.35);H=fb(vW*110.)*.0005;rough=.85;',
  ),
  gloves: paint({ clearcoat: 0.3, clearcoatRoughness: 0.35 }, RUBBER),
  trousers: paint({}, `float s=sin(vL.x*420.)*sin(vL.y*420.);col=vec3(.060,.062,.070)*(.8+.4*fb(vL*18.))*(1.+.12*s);H=fb(vL*90.)*.0006;rough=.88;`),
  shoes: paint({ clearcoat: 0.4, clearcoatRoughness: 0.3 }, LEATHER + 'col*=.35;rough=.35;'),
  brass: paint({ metalness: 0.9 }, 'float t=fb(vL*70.);col=mix(vec3(.66,.44,.16),vec3(.24,.15,.06),smoothstep(.45,.75,t));rough=.24+.35*t;'),
  lens: paint(
    { roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03 },
    'col=vec3(.012,.05,.030);glow=vec3(.10,.85,.30)*uGlow*(.55+.45*smoothstep(.022,.0,length(vec2(abs(vL.x)-.0325,vL.y-.0045))));rough=.05;',
  ),
  strap: paint({}, LEATHER + 'col*=.55;'),
  tie: paint({ sheen: 0.4 }, 'col=vec3(.030,.075,.055)*(.8+.4*fb(vL*60.));H=fb(vL*120.)*.0005;rough=.6;'),
  apron: paint(
    { side: 2, clearcoat: 0.15, clearcoatRoughness: 0.5 },
    `float g=fb(vW*9.),f=fb(vec3(vL.xy*vec2(40.,90.),1.));col=mix(vec3(.120,.070,.034),vec3(.225,.140,.072),g)*(.75+.5*f);float stain=smoothstep(.56,.62,fb(vec3(vL.x*5.,vL.y*8.,6.)));col=mix(col,vec3(.05,.075,.030),stain*.65);float burn=smoothstep(.78,.82,vn(vec3(vL.x*13.,vL.y*20.,2.)));col=mix(col,vec3(.016,.012,.009),burn*.85);
    float e=min(min(vL.x,1.-vL.x)*.40,min(vL.y,1.-vL.y));float seam=smoothstep(.016,.014,abs(e-.018)*4.);col*=1.-.35*seam*step(.5,sin((vL.x+vL.y)*900.)*.5+.5);col*=face<0.?1.:.55;H=f*.0010+fb(vW*60.)*.0009;rough=.52+.2*g;`,
  ),
};

/** The strands of his fringe, brows and moustache. */
export const WHITE_HAIR = { parts: /hair/, dark: 'vec3(.16,.145,.125)', mid: 'vec3(.46,.44,.40)', light: 'vec3(.80,.78,.73)', width: 0.62 };
