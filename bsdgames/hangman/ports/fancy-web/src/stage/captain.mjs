// What Captain Blackrot is made of: old bone, navy wool, crimson lining, tarnished braid.
import { paint } from './paint.mjs';

const WOOL = `float w=sin(vW.y*2100.+sin(vW.x*900.))*.5+.5;col=vec3(.022,.042,.098)*(.78+.34*fb(vL*9.))*(.9+.2*w);col=mix(col,vec3(.055,.065,.075),smoothstep(.60,.80,fb(vL*14.+3.))*.45);H=fb(vL*60.)*.0007+w*.00012;rough=.86;`;
const GOLD = `float t=fb(vL*60.);col=mix(vec3(.62,.38,.10),vec3(.20,.12,.04),smoothstep(.45,.75,t));rough=.30+.35*t;H=fb(vL*200.)*.0006;`;
const LEATHER = `float g=fb(vL*26.),f=fb(vL*120.);col=mix(vec3(.050,.026,.014),vec3(.135,.072,.036),g);col*=.75+.5*f;H=f*.0011+fb(vL*300.)*.0003;rough=.42+.25*g;`;
const BONE = `float g=fb(vL*22.),s=fb(vL*70.);col=mix(vec3(.46,.38,.25),vec3(.74,.67,.52),smoothstep(.3,.65,g));col=mix(col,vec3(.16,.10,.05),smoothstep(.55,.80,s)*.55);float cr=smoothstep(.014,.0,abs(fb(vL*30.+5.)-.5))*smoothstep(.48,.6,fb(vL*12.));col*=1.-.6*cr;col=mix(vec3(.05,.03,.02),col,smoothstep(.02,.34,vAO));H=s*.0008-cr*.0006+fb(vL*260.)*.0002;rough=.50+.2*s;`;
// Cloth is laid out as u, v over the sheet: braid runs along its free edges, and the lining is crimson.
const SKIRT = `float in_=step(0.,-face);${WOOL}float e=min(min(vL.x,1.-vL.x)*.55,(1.-vL.y)*.60);float br=smoothstep(.022,.019,e)*smoothstep(.004,.007,e);vec3 gd=mix(vec3(.60,.37,.10),vec3(.25,.15,.05),fb(vL*90.));col=mix(col,gd,br);rough=mix(rough,.42,br);H+=br*(.0012+.0005*sin((vL.x+vL.y)*900.));vec3 li=vec3(.30,.016,.022)*(.7+.5*fb(vW*30.));col=mix(col,li,in_);rough=mix(rough,.55,in_);H=mix(H,fb(vW*90.)*.0006,in_);`;

export const captainMats = {
  bone: paint({ clearcoat: 0.15, clearcoatRoughness: 0.5 }, BONE),
  hands: paint({ clearcoat: 0.15, clearcoatRoughness: 0.5 }, BONE),
  teeth: paint(
    { roughness: 0.3, clearcoat: 0.5 },
    `float i=floor(atan(vL.x,vL.z-.03)/.185+.5);col=mix(vec3(.66,.55,.34),vec3(.36,.24,.10),h31(vec3(i,step(-.08,vL.y),2.))*.7);float gd=step(abs(i-1.),.1)*step(-.075,vL.y);col=mix(col,vec3(.95,.60,.14),gd);rough=mix(.35,.16,gd);`,
  ),
  eye: paint({ roughness: 0.2 }, `col=vec3(.1,.02,.0);glow=vec3(2.2,.50,.05)*(.85+.15*sin(uT*3.1));`),
  leather: paint({}, LEATHER + 'col*=.35;rough=.38;'),
  belt: paint({}, LEATHER),
  boots: paint({ clearcoat: 0.25, clearcoatRoughness: 0.4 }, LEATHER + 'col*=.62;'),
  breeches: paint(
    {},
    `float s=smoothstep(.46,.50,abs(fract(atan(vL.x-sign(vL.x)*.09,vL.z)*3.)-.5));col=mix(vec3(.10,.085,.07),vec3(.030,.026,.030),s)*(.8+.4*fb(vL*18.));H=fb(vL*90.)*.0007;rough=.9;`,
  ),
  coat: paint(
    { sheen: 0.35, sheenRoughness: 0.6 },
    `${WOOL}float ax=abs(vL.x);float half_=mix(mix(.088,.060,smoothstep(-.05,.17,vL.y)),.070,smoothstep(-.10,-.24,vL.y));float la=ax-half_-.018*smoothstep(-.05,.12,vL.y);float front=step(.0,vL.z)*step(ax,.165);
    float lap=smoothstep(.054,.051,la)*front*smoothstep(-.125,-.115,vL.y)*step(vL.y,.19);vec3 red=vec3(.27,.020,.026)*(.75+.5*fb(vL*30.));col=mix(col,red,lap);float br=smoothstep(.0045,.0030,abs(la-.049))*lap;col=mix(col,mix(vec3(.60,.37,.10),vec3(.25,.15,.05),fb(vL*120.)),br);rough=mix(rough,.4,br);H+=br*.0012;float inside=step(ax,half_+.004)*step(vL.z,.085)*step(-.2,vL.y)*step(vL.y,.16)*step(ax,.15)*smoothstep(.55,.25,vAO);col=mix(col,vec3(.045,.008,.010),inside);`,
  ),
  cuff: paint({ sheen: 0.3, sheenRoughness: 0.6 }, `col=vec3(.27,.020,.026)*(.75+.5*fb(vL*30.));H=fb(vL*80.)*.0008;rough=.85;`),
  skirt: paint({ side: 2, sheen: 0.3, sheenRoughness: 0.6 }, SKIRT),
  gold: paint({ metalness: 0.9 }, GOLD),
  braid: paint({ metalness: 0.75 }, `col=mix(vec3(.66,.42,.12),vec3(.25,.15,.05),fb(vW*50.));H=sin((vL.x*620.+vL.y*12.))*.0008;rough=.42;`),
  sash: paint(
    { side: 2, sheen: 0.4, sheenRoughness: 0.5 },
    `float a=fract(vW.y*17.+.10*sin(vW.x*30.));float st=smoothstep(.0,.06,abs(a-.5)-.17);col=mix(vec3(.62,.47,.22),vec3(.34,.022,.030),st)*(.7+.5*fb(vW*35.));H=fb(vW*80.)*.0009;rough=.8;`,
  ),
  hat: paint(
    { side: 2, sheen: 0.25, sheenRoughness: 0.5 },
    `col=vec3(.020,.019,.023)*(.75+.7*fb(vW*26.));H=fb(vW*190.)*.0006+fb(vW*40.)*.0012;rough=.88;`,
  ),
  plume: paint(
    { side: 2, sheen: 1, sheenRoughness: 0.4 },
    `float k=abs(vL.x-.5)*2.;float b=sin(vL.y*420.-k*26.);col=mix(vec3(.34,.018,.020),vec3(.16,.006,.010),.5+.5*b);col=mix(col,vec3(.62,.50,.30),smoothstep(.10,.05,k));H=b*.0012;rough=.65;`,
  ),
  locks: paint(
    { clearcoat: 0.3, clearcoatRoughness: 0.4 },
    `col=vec3(.026,.020,.017)*(.7+.7*vn(vec3(vL.xz*420.,vL.y*14.)));H=vn(vec3(vL.xz*700.,vL.y*22.))*.0009;rough=.5;`,
  ),
  bandana: paint(
    { sheen: 0.3 },
    `vec2 g=vec2(atan(vL.x,vL.z)*.09,vL.y)*34.;float d=length(fract(g+vec2(.5*mod(floor(g.y),2.),0.))-.5);col=mix(vec3(.62,.54,.40),vec3(.34,.020,.026),smoothstep(.17,.21,d))*(.75+.4*fb(vL*40.));H=fb(vL*90.)*.0006;rough=.82;`,
  ),
};
