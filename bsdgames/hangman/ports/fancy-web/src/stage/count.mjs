// What Count Nachtvorn is made of.
import * as THREE from '../../vendor/three/three.mjs';
import { paint } from './paint.mjs';
const SKIN = `vec3 pale=vec3(.50,.47,.50);col=pale;float mott=fb(vL*95.);col*=.90+.2*mott;col=mix(col,vec3(.40,.30,.38),smoothstep(.55,.8,fb(vL*38.+4.))*.25);H=(fb(vL*420.)*.00022+fb(vL*140.)*.00030);rough=.50+.12*mott;`;
export const countMats = {
  skin: paint(
    { clearcoat: 0.12, clearcoatRoughness: 0.45, sheen: 0.3, sheenColor: new THREE.Color(0.35, 0.1, 0.12), sheenRoughness: 0.5 },
    SKIN +
      `
    vec3 p=vL;float ax=abs(p.x);float s=sign(p.x);
    float eye=length((p-vec3(s*.031,.004,.075))*vec3(1.,1.5,.8));col=mix(col,vec3(.16,.055,.085),smoothstep(.033,.012,eye)*.80);
    float ld=length(p-vec3(s*.0312,.0035,.0630));col=mix(col,vec3(.03,.012,.02),smoothstep(.0172,.0158,ld)*.9);
    float cheek=length((p-vec3(s*.048,-.050,.045))*vec3(1.,.8,1.));col=mix(col,vec3(.27,.22,.28),smoothstep(.036,.010,cheek)*.55);
    float lip=p.y+.0695;float lw=.024-.0;if(p.z>.055){float u=smoothstep(.0105,.0075,abs(lip+.0005)+pow(ax/.024,2.)*.006);col=mix(col,vec3(.20,.035,.055),u*smoothstep(.027,.019,ax)*.85);}
    // eyebrows
    vec2 b=vec2(ax,p.y);float d=seg(b,vec2(.0105,.0190),vec2(.034,.0345));d=min(d,seg(b,vec2(.034,.0345),vec2(.053,.0290)));float wid=mix(.0076,.0036,smoothstep(.014,.054,ax));float hr=vn(vec3(b.x*700.-b.y*900.,b.y*240.+b.x*120.,2.));
    float br=smoothstep(wid,wid*.35,d+hr*.0013)*step(.03,p.z);col=mix(col,vec3(.010,.009,.012),br);H+=br*hr*.0005;rough=mix(rough,.85,br);
    col=mix(col,col*vec3(.72,.66,.74),smoothstep(-.075,-.13,p.y)*.6);
    if(p.y<-.0655&&p.y>-.118){float deep=smoothstep(.0795,.0735,p.z)*smoothstep(.0235,.0195,ax)*smoothstep(-.0655,-.0690,p.y);deep*=1.-smoothstep(-.0985,-.1040,p.y);deep*=step(.5,uOpen);col=mix(col,vec3(.055,.004,.008),deep);rough=mix(rough,.25,deep);occ=mix(occ,.25,deep);}`,
  ),
  hands: paint(
    { clearcoat: 0.1, clearcoatRoughness: 0.5 },
    SKIN + `col*=.92;col=mix(col,vec3(.24,.20,.30),smoothstep(.62,.72,fb(vL*60.+9.))*.35);H+=sin(fb(vL*90.)*30.)*.00012;`,
  ),
  nails: paint({ roughness: 0.22, color: 0x1a1318, clearcoat: 0.6 }, `col=vec3(.045,.035,.042);`),
  hair: paint(
    { roughness: 0.3, color: 0x08080b, clearcoat: 0.55, clearcoatRoughness: 0.28 },
    `float st=sin(vL.x*1500.+sin(vL.y*55.)*1.6+vn(vL*vec3(160.,30.,30.))*6.);col=vec3(.011,.011,.015)*(1.+.5*st);H=st*.00045+vn(vL*vec3(700.,90.,90.))*.0005;rough=.30+.10*st;`,
  ),
  eyes: paint(
    { roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 },
    `vec3 c=vec3(sign(vL.x)*.0312,.0035,.0630);vec3 q=(vL-c)/.0148;vec2 g=q.xy-vec2(0.,.02);float r=length(g);col=mix(vec3(.55,.42,.42),vec3(.5,.10,.08),smoothstep(.55,1.,r)*.8);
    float ir=smoothstep(.56,.50,r);float ray=.6+.4*sin(atan(g.y,g.x)*26.+vn(vec3(g*9.,1.))*5.);col=mix(col,vec3(.55,.01,.01)*ray,ir);glow=ir*vec3(1.6,.05,.02)*ray*(smoothstep(.20,.34,r))*1.2;col=mix(col,vec3(0.),smoothstep(.23,.18,r));col*=smoothstep(1.15,.2,max(0.,g.y)*1.35+.15);`,
  ),
  teeth: paint({ roughness: 0.18, clearcoat: 0.8 }, `col=vec3(.74,.68,.55);`),
  suit: paint(
    { sheen: 0.5, sheenRoughness: 0.42, sheenColor: new THREE.Color(0.07, 0.075, 0.11) },
    `vec3 p=vL;float ax=abs(p.x);float wy=p.y>-.02?mix(.078,.040,smoothstep(-.02,.17,p.y)):mix(.078,.150,smoothstep(-.10,-.25,p.y));bool front=p.z>.02&&ax<.17;
    col=vec3(.020,.021,.029);rough=.72;H=(sin(p.x*2600.)*sin(p.y*2600.))*.00006+fb(p*26.)*.0016;
    float lap=ax-wy-.012*smoothstep(-.05,.12,p.y);if(front&&ax>wy&&lap<.043&&p.y>-.085){col=vec3(.013,.013,.019);rough=.30;H=0.;}
    if(front&&ax<wy){float vnk=.052*clamp((p.y+.035)/.19,0.,1.);
      if(p.y>-.035&&ax<vnk){col=vec3(.62,.60,.60);rough=.7;H=abs(sin(p.x*420.))*.0006;}
      else{vec2 q=p.xy*vec2(1.,1.);vec2 cc=fract(q*17.+vec2(0.,step(.5,fract(q.x*8.5))*.5))-.5;float an=atan(cc.y,cc.x),rr=length(cc);float pat=smoothstep(.06,-.02,abs(rr-.28-.10*cos(an*5.))-.03)+smoothstep(.10,.05,rr)+smoothstep(.05,0.,abs(sin(an*2.5+rr*14.))*.2+abs(rr-.42)-.02);pat=clamp(pat,0.,1.);
        col=mix(vec3(.25,.006,.014),vec3(.42,.018,.030),pat);rough=mix(.50,.30,pat);H=pat*.0005;float edge=min(abs(ax-vnk),1.);if(p.y>-.035&&edge<.0035){col*=.35;}
        float by=abs(mod(p.y+.055+.016,.032)-.016);if(ax<.0065&&p.y<-.040&&p.y>-.235&&length(vec2(ax,by))<.0058){col=vec3(.55,.36,.12);rough=.25;H=-length(vec2(ax,by))*.5;}if(ax<.0009&&p.y<-.035)col*=.4;}}
    if(!front||ax>wy){vec2 bt=vec2(ax-.108,mod(p.y+.145,.058)-.029);if(p.z>.03&&p.y<-.02&&p.y>-.20&&length(bt)<.0085){col=vec3(.006);rough=.2;H=-length(bt)*.5;}}`,
  ),
  legs: paint(
    { sheen: 0.5, sheenRoughness: 0.45, sheenColor: new THREE.Color(0.06, 0.065, 0.1) },
    `col=vec3(.017,.018,.025);rough=.7;H=fb(vL*24.)*.0020+sin((vL.x+vL.y)*2200.)*.00005;`,
  ),
  shoes: paint({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 }, `col=vec3(.007,.007,.009);rough=.22;H=fb(vL*40.)*.0008;`),
  shirt: paint({}, `col=vec3(.66,.64,.64);rough=.75;H=fb(vL*80.)*.0008;`),
  tie: paint({ sheen: 0.4 }, `col=vec3(.70,.68,.67);rough=.55;H=abs(sin(vL.x*520.+vn(vL*60.)*2.))*.0008;`),
  metal: paint({ metalness: 1, roughness: 0.28 }, `col=vec3(.83,.56,.22);rough=.26+.2*vn(vL*300.);H=vn(vL*500.)*.0004;`),
  cape: paint(
    { side: THREE.DoubleSide, sheen: 1, sheenRoughness: 0.38, sheenColor: new THREE.Color(0.09, 0.07, 0.1) },
    `float inn=step(0.,face);vec2 uv=vL.xy;float e=min(min(uv.x,1.-uv.x)*3.6,(1.-uv.y)*1.34);
    vec3 red=mix(vec3(.30,.004,.012),vec3(.46,.010,.022),fb(vec3(uv*vec2(60.,14.),1.)));col=mix(vec3(.011,.011,.016),red,inn);rough=mix(.62,.34,inn);if(e<.010){col=mix(vec3(.30,.005,.012),vec3(.012),inn);}H=fb(vec3(uv*vec2(140.,60.),2.))*.0010;occ=mix(1.,mix(1.,.55,inn),smoothstep(0.,.3,1.-uv.y))*vAO;`,
    `float hang=smoothstep(.15,1.,loc.y);transformed+=normal*hang*.018*sin(uT*1.1+loc.x*16.+loc.y*5.)+vec3(.02*sin(uT*.7+loc.x*6.),0.,0.)*hang;`,
  ),
};
countMats.collar = paint(
  { side: THREE.DoubleSide, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0.09, 0.07, 0.1) },
  `float inn=step(0.,-face);vec2 uv=vL.xy;float e=min(min(uv.x,1.-uv.x)*.6,(1.-uv.y)*.15);col=mix(vec3(.011,.011,.016),vec3(.42,.008,.020),inn);rough=mix(.62,.38,inn);if(e<.004)col=mix(vec3(.3,.005,.01),vec3(.015),inn);H=fb(vec3(uv*vec2(50.,20.),2.))*.0006;`,
);
countMats.tails = paint(
  { side: THREE.DoubleSide, sheen: 0.5, sheenRoughness: 0.42, sheenColor: new THREE.Color(0.07, 0.075, 0.11) },
  `col=vec3(.015,.015,.021);rough=.62;H=fb(vec3(vL.xy*vec2(20.,40.),1.))*.0008;`,
);
