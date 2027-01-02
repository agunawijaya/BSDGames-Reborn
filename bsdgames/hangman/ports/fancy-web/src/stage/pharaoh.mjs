// What the people of the tomb are made of: linen and dried skin, gold and lapis, oiled brown skin and white pleats.
import { paint } from './paint.mjs';

const GOLD =
  'float t=fb(vW*55.);col=mix(vec3(.78,.50,.14),vec3(.30,.17,.05),smoothstep(.48,.78,t));rough=.24+.30*t;H=fb(vW*160.)*.0005;';
// A broad collar: rows of beads in gold, lapis, carnelian and turquoise. vL.y runs outward, vL.x round the neck.
const COLLAR = `float row=floor(vL.y*8.),ry=fract(vL.y*8.);float n=mix(46.,96.,vL.y);float bx=fract(vL.x*n+.5*mod(row,2.));float bead=length(vec2(bx-.5,(ry-.5)*.9));float k=mod(row,4.);vec3 c=k<.5?vec3(.74,.47,.13):k<1.5?vec3(.016,.055,.24):k<2.5?vec3(.42,.055,.022):vec3(.02,.25,.24);col=mix(c*.18,c,smoothstep(.5,.36,bead));H=smoothstep(.52,.1,bead)*.0024;rough=k<.5?.28:.36;if(vL.y>.93||vL.y<.05){col=vec3(.74,.47,.13);rough=.28;H=0.;}col*=.75+.4*fb(vW*30.);`;
const LINEN = `vec2 q=vec2(vL.x*34.,vL.y*900.);float wv=sin(q.x*6.28)*.5+sin(q.y)*.5;float g=fb(vW*11.),s=fb(vW*34.);col=mix(vec3(.27,.205,.125),vec3(.56,.47,.33),g)*(.72+.5*s);col=mix(col,vec3(.12,.075,.040),smoothstep(.55,.80,fb(vW*7.+3.))*.75);float e=abs(vL.x-.5)*2.;col*=1.-.55*smoothstep(.80,1.,e);col=mix(vec3(.05,.03,.018),col,smoothstep(.02,.5,vAO));H=wv*.00022+s*.0012;rough=.92;`;
const DRY = `float g=fb(vW*24.);col=mix(vec3(.060,.034,.020),vec3(.155,.098,.056),g);col=mix(vec3(.015,.009,.006),col,smoothstep(.0,.4,vAO));H=fb(vW*70.)*.0016;rough=.62;`;
const SKIN = `float m=fb(vW*60.);col=mix(vec3(.175,.080,.040),vec3(.265,.132,.070),m);H=fb(vW*240.)*.00022+m*.0005;rough=.40+.16*m;`;

export const mummyMats = {
  linen: paint({ side: 2 }, LINEN),
  body: paint(
    {},
    LINEN +
      'float turn=fract(vL.y*21.+sin(vL.x*9.)*.5+vL.z*2.);col=mix(vec3(.25,.19,.115),vec3(.44,.36,.245),fb(vW*13.))*mix(.35,1.,smoothstep(0.,.16,turn));H+=smoothstep(0.,.2,turn)*.0015;occ=max(occ,.55);',
  ),
  flesh: paint({}, DRY),
  hands: paint({}, DRY + 'col*=1.15;'),
  teeth: paint({ roughness: 0.4 }, 'col=vec3(.42,.33,.18)*(.6+.5*fb(vL*90.));'),
  eye: paint({ roughness: 0.3 }, 'col=vec3(.1);glow=vec3(.20,1.25,.55)*(.8+.25*sin(uT*2.3));'),
  gold: paint({ metalness: 0.9 }, GOLD),
  collar: paint(
    { side: 2, metalness: 0.45 },
    COLLAR + 'float worn=smoothstep(.50,.62,fb(vW*16.));col=mix(col,vec3(.10,.07,.04),worn*.7);rough=mix(rough,.8,worn);',
  ),
};

export const priestMats = {
  skin: paint(
    { clearcoat: 0.25, clearcoatRoughness: 0.4 },
    `${SKIN}float ax=abs(vL.x);float eye=length((vec2(ax,vL.y)-vec2(.032,.0035))*vec2(1.,1.55));float kohl=smoothstep(.0215,.0175,eye)*step(.045,vL.z);float tail=smoothstep(.0035,.0015,abs(vL.y-.0015-(ax-.045)*.10))*smoothstep(.044,.050,ax)*smoothstep(.070,.064,ax);float brow=smoothstep(.0040,.0022,abs(vL.y-.031-.006*sin((ax-.012)*58.)))*smoothstep(.010,.014,ax)*smoothstep(.060,.054,ax)*step(.03,vL.z);col=mix(col,vec3(.010,.009,.010),max(max(kohl,tail),brow)*.95);
    if(vL.y<-.0655&&vL.y>-.118){float deep=smoothstep(.0795,.0735,vL.z)*smoothstep(.0235,.0195,ax)*smoothstep(-.0655,-.069,vL.y)*(1.-smoothstep(-.0985,-.104,vL.y))*uOpen;col=mix(col,vec3(.05,.006,.006),deep);occ=mix(occ,.25,deep);}`,
  ),
  torso: paint({ clearcoat: 0.3, clearcoatRoughness: 0.4 }, SKIN),
  hands: paint({ clearcoat: 0.2, clearcoatRoughness: 0.4 }, SKIN),
  eyes: paint(
    { roughness: 0.08, clearcoat: 1 },
    'vec3 c=vec3(sign(vL.x)*.0312,.0035,.0630);vec3 q=normalize(vL-c);float r=acos(clamp(dot(q,normalize(vec3(sign(vL.x)*.06,0.,1.))),-1.,1.));col=vec3(.72,.68,.60);col=mix(col,vec3(.085,.040,.016),smoothstep(.50,.46,r));col=mix(col,vec3(.004),smoothstep(.23,.19,r));',
  ),
  teeth: paint({ roughness: 0.3 }, 'col=vec3(.72,.66,.52);'),
  gold: paint({ metalness: 0.9 }, GOLD),
  belt: paint(
    { metalness: 0.5 },
    GOLD + 'float b=step(.5,fract(atan(vL.x,vL.z)*9.));if(vL.y>.0)col=mix(col,vec3(.016,.055,.24),b*.85);',
  ),
  kilt: paint(
    { side: 2, sheen: 0.3 },
    'col=vec3(.70,.66,.57)*(.80+.25*fb(vW*14.));col=mix(col,vec3(.42,.32,.18),smoothstep(.80,1.,vL.y)*.5);if(vL.y>.955){col=vec3(.62,.40,.12);}H=sin(vL.x*6.283*92.)*.0008+fb(vW*90.)*.0004;rough=.85;',
  ),
  flap: paint(
    { side: 2, metalness: 0.2 },
    `float y=vL.y*11.,x=abs(vL.x-.5)*2.;float z=abs(fract(y+x*1.2)-.5);float k=mod(floor(y+x*1.2),3.);vec3 c=k<.5?vec3(.70,.44,.12):k<1.5?vec3(.016,.055,.24):vec3(.42,.055,.022);col=mix(vec3(.62,.40,.12),c,smoothstep(.49,.42,z));if(x>.88)col=vec3(.70,.44,.12);col*=.8+.35*fb(vW*30.);rough=.5;`,
  ),
  collar: paint({ side: 2, metalness: 0.45 }, COLLAR),
  leopard: paint(
    { side: 2, sheen: 0.4 },
    `vec2 p=vec2(vL.x*9.,vL.y*58.);float n=vn(vec3(p,4.)),m=vn(vec3(p*1.9+3.,7.));float ring=smoothstep(.055,.030,abs(n-.60))*step(.32,m)+smoothstep(.80,.86,m)*.9;col=mix(vec3(.50,.32,.14),vec3(.30,.165,.06),smoothstep(.60,.70,n));col=mix(col,vec3(.030,.018,.012),clamp(ring,0.,1.));col*=.75+.5*vn(vec3(vL.x*300.,vL.y*40.,1.));H=vn(vec3(vL.x*260.,vL.y*60.,2.))*.0012;rough=.85;`,
  ),
};
