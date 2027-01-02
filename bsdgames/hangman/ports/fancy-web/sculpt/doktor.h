// Doktor Formalin: bald crown, wild white hair, brass goggles, apron and rubber gloves.
#pragma once
#include "captain.h"
inline void oldHead(Layer&S,Layer&Hr,Layer&Ey,Layer&Th,Fr H,Fr C,F mouth,F brow){ S.loc=H;Hr.loc=H;Ey.loc=H;Th.loc=H; F jo=.030f*mouth;
  S.ell(H,V(0,.048f,-.018f),V(.072f,.084f,.094f),.02f);               // skull
  S.ell(H,V(0,.050f,.036f),V(.056f,.050f,.040f),.03f);                 // forehead
  S.ell(H,V(0,-.022f,.030f),V(.055f,.074f,.052f),.03f);                // face
  for(int q=-1;q<=1;q+=2){ F s=q;
    S.cone(H.at(s*.056f,-.040f-jo*.2f,-.004f),H.at(s*.018f,-.101f-jo,.066f),.0125f,.0120f,.024f); // jaw edge
    S.cone(H.at(s*.056f,-.005f,.000f),H.at(s*.056f,-.045f-jo*.2f,-.002f),.014f,.012f,.02f);
    S.cone(H.at(s*.056f,-.002f,.034f),H.at(s*.032f,-.018f,.068f),.0125f,.0120f,.016f);    // cheekbone
    S.cone(H.at(s*.049f,.030f+.006f*brow,.056f),H.at(s*.011f,.024f-.006f*brow,.0815f),.0085f,.0090f,.013f); // brow
    S.ell(H,V(s*.046f,-.055f-jo*.3f,.046f),V(.010f,.026f,.018f),.034f).cut();S.ell(H,V(s*.036f,-.034f,.040f),V(.021f,.036f,.026f),.030f);    // hollow cheek
    S.ell(H,V(s*.031f,-.072f-jo*.6f,.038f),V(.022f,.032f,.027f),.026f);
    S.ell(H,V(s*.0315f,.0040f,.0850f),V(.0190f,.0130f,.0170f),.010f).cut();      // eye socket
    // eyeball, and lids as thin rolls of skin that leave an almond open between them
    const F er=.0148f; V c=H.at(s*.0312f,.0035f,.0630f);auto E=[&](F ax,F ay,F r){return c+H.dir(V(s*sinf(rad(ax))*cosf(rad(ay)),sinf(rad(ay)),cosf(rad(ax))*cosf(rad(ay))))*r;};
    V pu,pl,pc;for(int k=0;k<=12;k++){F t=k/12.f,ax=mixf(-50,56,t),arch=sinf(PI*powf(t,.85f));F up=-5+arch*(31-4*brow)-brow*9*(1-t)*arch+8*t,lw=-6-arch*24+9*t;V u=E(ax,up,er+.0010f),l=E(ax,lw,er+.0006f),cr=E(ax,up+15+5*arch,er-.0010f);
      if(k){S.cone(pu,u,.0021f,.0021f,.0018f);S.cone(pl,l,.0017f,.0017f,.0022f);S.cone(pc,cr,.0040f,.0040f,.0050f);}pu=u;pl=l;pc=cr;}
    Ey.cone(c,c,er,er,0);
    S.cone(H.at(s*.0100f,-.0370f,.0850f),H.at(s*.0125f,-.0335f,.0800f),.0072f,.0066f,.008f); // nostril wing
    S.ell(H.rot(0,-20,0),V(s*.0062f,-.0712f,.0800f),V(.0034f,.0030f,.006f),.003f).cut();
    S.cone(H.at(s*.018f,-.036f,.0770f),H.at(s*.030f,-.058f-jo*.3f,.0620f),.0042f,.0030f,.020f); // fold from nose to mouth
    // ear: long and pointed
    Fr e=H.mv(V(s*.073f,.000f,-.014f)).rot(-s*24,-10,-s*9);S.ell(e,V(0,.002f,0),V(.0085f,.036f,.0215f),.006f);S.ell(e,V(s*.007f,.006f,.004f),V(.0060f,.026f,.0125f),.005f).cut();S.ell(e,V(0,-.030f,.002f),V(.0075f,.010f,.010f),.006f);
    S.cone(H.at(s*.014f,-.018f,.066f),H.at(s*.044f,-.022f,.058f),.0060f,.0040f,.014f); // bag under the eye
    S.cone(H.at(s*.040f,-.066f,-.022f),C.at(s*.030f,.185f,.040f),.013f,.012f,.022f); // neck cord
  }
  S.cone(H.at(0,.020f,.0810f),H.at(0,-.008f,.0955f),.0068f,.0078f,.011f);S.cone(H.at(0,-.008f,.0955f),H.at(0,-.037f,.1100f),.0088f,.0118f,.007f);S.ell(H,V(0,-.0430f,.1030f),V(.0120f,.0080f,.0115f),.007f); // nose, hooked
  S.cone(H.at(0,-.050f,.0760f),H.at(0,-.060f,.0810f),.011f,.0085f,.012f); // philtrum
  // lips
  S.cone(H.at(-.0215f,-.0665f-.002f*brow,.0690f),H.at(0,-.0615f+mouth*.004f,.0835f),.0026f,.0035f,.006f);S.cone(H.at(.0215f,-.0665f-.002f*brow,.0690f),H.at(0,-.0615f+mouth*.004f,.0835f),.0026f,.0035f,.006f);
  S.cone(H.at(-.019f,-.0715f-jo*.55f,.0690f),H.at(0,-.0730f-jo*.95f,.0810f),.0026f,.0042f,.008f);S.cone(H.at(.019f,-.0715f-jo*.55f,.0690f),H.at(0,-.0730f-jo*.95f,.0810f),.0026f,.0042f,.008f);
  S.ell(H,V(0,-.0855f-jo,.0905f),V(.016f,.0045f,.0060f),.014f).cut();
  S.ell(H,V(0,-.1020f-jo,.0735f),V(.0185f,.0155f,.0145f),.014f);S.ell(H,V(0,-.1040f-jo,.0885f),V(.0022f,.008f,.003f),.006f).cut();
  if(mouth>.05f){S.ell(H,V(0,-.0675f-jo*.48f,.080f),V(.0190f,.0030f+jo*.46f,.030f),.004f).cut();}
  else S.cone(H.at(-.021f,-.0683f-.003f*brow,.074f),H.at(0,-.0668f,.0895f),.0012f,.0016f,.0035f).cut(),S.cone(H.at(.021f,-.0683f-.003f*brow,.074f),H.at(0,-.0668f,.0895f),.0012f,.0016f,.0035f).cut();
  // frown lines
  S.cone(H.at(-.0052f,.024f,.0905f),H.at(-.0068f,.039f,.0905f),.0011f,.0008f,.004f).cut();S.cone(H.at(.0052f,.024f,.0905f),H.at(.0068f,.039f,.0905f),.0011f,.0008f,.004f).cut();
  S.cone(H.at(0,-.045f,-.022f),C.at(0,.14f,-.008f),.050f,.060f,.03f);S.ell(H,V(0,-.118f,.030f),V(.011f,.014f,.010f),.018f);
  if(mouth>.05f){ for(int i=-4;i<=4;i++){F a=i*.145f;V b=H.at(sinf(a)*.030f,-.0630f,.0480f+cosf(a)*.030f);bool fang=false;Th.cone(b,b-H.y*(fang?.0165f:.0058f)+H.z*(fang?.002f:0),fang?.0031f:.0027f,fang?.0005f:.0020f,.0005f);}
    for(int i=-3;i<=3;i++){F a=i*.14f;V b=H.at(sinf(a)*.026f,-.0790f-jo*.95f,.0445f+cosf(a)*.0265f);Th.cone(b,b+H.y*(abs(i)==3?.0055f:.0060f),.0024f,abs(i)==3?.0016f:.0018f,.0005f);} }
}
struct DoktorPose{ Fr pelvis,chest,head; Hand h[2]; V elbow[2]; V foot[2]; F fyaw[2]={0,0},fpitch[2]={0,0}; V knee[2]; F mouth=.0f,brow=.4f; V wind; F gust=.2f; };
inline vector<Mesh> buildDoktor(const DoktorPose&P,std::string pre="d_"){
  Layer skin(pre+"skin",.0017f),hair(pre+"hair",.0030f),eyes(pre+"eyes",.0016f),teeth(pre+"teeth",.0009f),vest(pre+"vest",.0040f),shirt(pre+"shirt",.0038f),gloves(pre+"gloves",.0019f),nails(pre+"nails",.0015f),legs(pre+"trousers",.0045f),shoes(pre+"shoes",.0034f),brass(pre+"brass",.0013f),lens(pre+"lens",.0013f),strap(pre+"strap",.0020f),tie(pre+"tie",.0022f);
  skin.simplify=.34f;hair.simplify=.3f;vest.simplify=.28f;shirt.simplify=.3f;gloves.simplify=.35f;legs.simplify=.26f;shoes.simplify=.25f;brass.simplify=.4f;lens.simplify=.4f;strap.simplify=.3f;teeth.simplify=.5f;eyes.simplify=.3f;tie.simplify=.35f;
  Fr C=P.chest,Q=P.pelvis,H=P.head;Layer none("x",.003f);oldHead(skin,none,eyes,teeth,H,C,P.mouth,P.brow);
  // hair: a wild fringe round the back and sides, brows and a moustache; the strands themselves grow in the browser
  auto tuft=[&](V c,V r,V comb,F l,F k=.02f){auto&p=hair.ell(H,c,r,k);p.comb=norm(H.dir(comb));p.fur=l;};
  for(int q=-1;q<=1;q+=2){F s=q;tuft(V(s*.068f,.030f,-.030f),V(.012f,.030f,.030f),V(s*1.f,.55f,-.25f),.085f);tuft(V(s*.066f,.000f,-.052f),V(.014f,.034f,.030f),V(s*1.f,.15f,-.55f),.085f);tuft(V(s*.050f,.030f,-.078f),V(.022f,.036f,.022f),V(s*.75f,.55f,-.8f),.090f);tuft(V(s*.071f,-.022f,.004f),V(.006f,.020f,.010f),V(s*.5f,-.8f,.1f),.030f);
    tuft(V(s*.014f,-.0570f,.0860f),V(.014f,.0055f,.0070f),V(s*1.f,-.42f,.30f),.040f,.006f);tuft(V(s*.032f,-.0610f,.0740f),V(.010f,.0050f,.0070f),V(s*1.f,-.20f,-.10f),.034f,.006f);
    hair.cone(H.at(s*.014f,.034f,.0850f),H.at(s*.050f,.041f,.0620f),.0055f,.0048f,.006f);hair.ps.back().comb=norm(H.dir(V(s*.7f,.75f,.45f)));hair.ps.back().fur=.030f;}
  tuft(V(0,-.005f,-.090f),V(.045f,.045f,.018f),V(0,.1f,-1),.085f);hair.combOut=true;
  // goggles
  for(int q=-1;q<=1;q+=2){F s=q;Fr g=H.mv(V(s*.0325f,.0045f,.0700f)).rot(s*13,2,0);for(int k=0;k<20;k++){F a=k*PI/10,b=(k+1)*PI/10;brass.cone(g.at(cosf(a)*.0262f,sinf(a)*.0245f,.016f),g.at(cosf(b)*.0262f,sinf(b)*.0245f,.016f),.0046f,.0046f,.002f);strap.cone(g.at(cosf(a)*.0270f,sinf(a)*.0255f,.000f),g.at(cosf(b)*.0270f,sinf(b)*.0255f,.000f),.0085f,.0085f,.006f);}
    for(int k=0;k<6;k++){F a=k*PI/3+.3f;brass.ell(g,V(cosf(a)*.0262f,sinf(a)*.0245f,.0205f),V(.0019f,.0019f,.0014f),0);}lens.ell(g,V(0,0,.0145f),V(.0240f,.0224f,.0050f),0);}
  brass.cone(H.at(-.009f,.006f,.0900f),H.at(.009f,.006f,.0900f),.0036f,.0036f,.002f);
  {V pv;for(int k=0;k<=18;k++){F a=rad(mixf(52,308,k/18.f));V p=H.at(sinf(a)*.0815f,.012f+.016f*(.5f-.5f*cosf(a)),cosf(a)*(cosf(a)<0?.1150f:.090f)-.012f);if(k){strap.cone(pv+H.y*.008f,p+H.y*.008f,.0045f,.0045f,.004f);strap.cone(pv-H.y*.008f,p-H.y*.008f,.0045f,.0045f,.004f);strap.cone(pv,p,.0052f,.0052f,.008f);}pv=p;}}
  strap.loc=brass.loc=lens.loc=H;
  // shirt, waistcoat, bow tie
  shirt.loc=C;shirt.ell(C,V(0,.030f,-.010f),V(.158f,.180f,.098f),.03f);shirt.cone(C.at(0,.150f,-.014f),H.at(0,-.100f,-.018f),.064f,.0565f,.010f);Fr c=C;shirt.post=[c](V p,F d){V q=c.to(p);if(fabsf(q.x)>.14f||q.y<.12f)return d;return max(d,q.y-.222f+.020f*sstep(.02f,.0f,fabsf(q.x))*(q.z>0));};
  vest.loc=C;vest.ell(C,V(0,-.005f,-.008f),V(.163f,.200f,.112f),.03f);for(int i=0;i<2;i++){F s=i?-1:1;vest.cone(C.at(s*.060f,.150f,-.018f),C.at(s*.120f,.125f,-.018f),.052f,.050f,.05f);}Fr W=frameY((C.at(0,-.14f,0)+Q.at(0,.10f,0))*.5f,C.y+Q.y,C.z+Q.z);vest.ell(W,V(0,0,.004f),V(.146f,.155f,.108f),.06f);vest.ell(Q,V(0,.045f,0),V(.152f,.070f,.108f),.05f);
  vest.post=[c](V p,F d){V q=c.to(p);F vn=.058f*clampf((q.y+.02f)/.17f,0,1);F cut=min(vn-fabsf(q.x),q.z);if(q.y>-.02f)d=smax(d,cut,.006f);F arm=sqrtf((fabsf(q.x)-.196f)*(fabsf(q.x)-.196f)+(q.y-.095f)*(q.y-.095f));d=smax(d,.062f-arm,.008f);return d+.0016f*sstep(.0035f,.0f,fabsf(q.x-.006f))*(q.z>0&&q.y<-.01f);};
  for(int i=0;i<5;i++){V p=C.at(0,-.035f-i*.050f,.2f);for(int k=0;k<60;k++){F d=vest.eval(p);if(d<.001f)break;p-=C.z*(d*.8f);}brass.ell(frameY(p,C.y,C.z),V(0,0,.001f),V(.0068f,.0068f,.0040f),0);}
  tie.loc=C;{V k=C.at(0,.176f,.072f);tie.ell(at(k),V(),V(.011f,.010f,.009f),.004f);for(int q=-1;q<=1;q+=2){tie.cone(k+C.x*(q*.008f),k+C.x*(q*.040f)+C.y*.004f,.0065f,.0165f,.004f);}Fr f=C;tie.post=[f,k](V p,F d){V q=f.to(p)-f.to(k);return max(d,fabsf(q.z)-.0095f-.002f*sinf(q.y*420));};}
  F ua=.295f,fa=.262f;gloves.loc=C;V el[2];
  for(int i=0;i<2;i++){F s=i?-1:1;V sh=C.at(s*.180f,.108f,-.014f);V t=P.h[i].at;el[i]=ik(sh,t,ua,fa,P.elbow[i]);V fd=norm(t-el[i]);
    auto&u=shirt.cone(sh,el[i],.0600f,.0520f,.035f);u.fold=.0090f;u.foldAt=.70f;u.foldW=.55f;u.foldN=5;auto&f=shirt.cone(el[i],el[i]+fd*.11f,.0530f,.0490f,.018f);f.fold=.0090f;f.foldAt=.3f;f.foldW=.6f;f.foldN=4;V ud=norm(el[i]-sh);strap.cone(sh+ud*.165f,sh+ud*.178f,.0600f,.0600f,0);
    auto&g=gloves.cone(el[i]+fd*.085f,t-fd*.03f,.0540f,.0360f,.012f);g.fold=.0035f;g.foldAt=.6f;g.foldW=.5f;g.foldN=5;gloves.cone(el[i]+fd*.083f,el[i]+fd*.095f,.0575f,.0575f,.004f);gloves.cone(t-fd*.05f,t,.0330f,.0300f,.02f);Layer nl("n",.002f);sculptHand(gloves,nl,frameY(t,P.h[i].dir,P.h[i].palm),s,P.h[i],1.16f,1.f,.004f);for(size_t k=0;k<gloves.ps.size();k++)if(gloves.ps[k].type==CONE&&gloves.ps[k].ra<.0125f*1.16f&&gloves.ps[k].ra>.0062f){} }
  // trousers, shoes
  legs.loc=Q;legs.ell(Q,V(0,-.01f,-.005f),V(.140f,.095f,.102f),.03f);for(int i=0;i<2;i++){F s=i?-1:1;V hp=Q.at(s*.086f,-.035f,0);V an=P.foot[i]+V(0,.085f,0);V kn=ik(hp,an,.445f,.440f,P.knee[i]);auto&u=legs.cone(hp,kn,.0900f,.0640f,.045f);u.fold=.0085f;u.foldAt=.90f;u.foldW=.45f;u.foldN=4;auto&l=legs.cone(kn,an,.0650f,.0560f,.02f);l.fold=.0100f;l.foldAt=.75f;l.foldW=.55f;l.foldN=5;
    Fr f;f.o=P.foot[i];f=f.rot(P.fyaw[i],P.fpitch[i],0);if(P.fpitch[i])f.o=an-f.y*.085f;shoes.cone(f.at(0,.072f,-.030f),f.at(0,.050f,-.036f),.040f,.040f,.03f);shoes.ell(f,V(0,.036f,-.040f),V(.036f,.036f,.046f),.03f);shoes.cone(f.at(0,.050f,0),f.at(0,.036f,.115f),.038f,.033f,.03f);shoes.ell(f,V(0,.029f,.148f),V(.040f,.027f,.056f),.035f);shoes.box(f,V(0,.008f,.070f),V(.036f,.0075f,.125f),.006f,.006f);shoes.box(f,V(0,.012f,-.055f),V(.032f,.014f,.028f),.006f,.006f);}
  shoes.loc=Q;
  vector<Mesh> ms;vector<const Layer*> body={&vest,&legs,&shoes};vector<const Layer*> all={&skin,&vest,&shirt,&legs,&gloves,&shoes,&strap};
  // the apron: bib, waist, and a skirt to the shins
  Cloth A;A.nx=54;A.ny=92;A.p.resize(54*92);A.w.assign(54*92,1);F L=1.02f;A.ry.assign(92,L/91);A.rx.resize(92);A.wind=P.wind;A.gust=P.gust;A.mid=Q.o;V top=C.at(0,.085f,0),wst=W.at(0,-.045f,0);F bib=len(top-wst);
  for(int j=0;j<92;j++){F v=j/91.f*L;F half=v<bib?mixf(.085f,.150f,sstep(0,1,v/bib)):.262f;A.rx[j]=half*2.06f/53;for(int i=0;i<54;i++){F u=i/53.f*2-1;V p;if(v<bib+.02f){F t=min(1.f,v/bib);V o=mixv(top,wst,t);V fx=norm(mixv(C.x,W.x,t)),fz=norm(mixv(C.z,W.z,t));F a=u*(t<1?half:.19f)/.135f;V d=fx*sinf(a)+fz*cosf(a);p=o+d*.32f;for(int k=0;k<70;k++){F e=min(min(vest.eval(p),shirt.eval(p)),legs.eval(p))-.013f;if(e<.0008f)break;p-=d*(e*.8f);if(dot(p-o,d)<.04f)break;}}else{F e=v-bib;F a=u*1.45f;V d=Q.x*sinf(a)+Q.z*cosf(a);p=Q.at(0,.02f,0)+V(d.x*.185f,0,d.z*.160f)*(1.12f+.30f*e)-Q.y*(e*.97f);}
      if(p.y<.012f)p.y=.012f;A.p[j*54+i]=p;if(v<bib*.98f)A.w[j*54+i]=0;}}
  A.q=A.p;for(int st=0;st<300;st++)A.step(body,1/75.f,12,st,.006f,.012f);Mesh ap=A.out(pre+"apron");ms.push_back(ap);
  {V pv;for(int q=-1;q<=1;q+=2){for(int k=0;k<=10;k++){F t=k/10.f;F a=t*2.4f;V p=C.at(q*(.083f+.018f*sinf(a)),.085f+.105f*sinf(min(a,1.57f)),.095f-.17f*t);for(int z=0;z<20;z++){F d=min(vest.eval(p),shirt.eval(p));if(d>.004f)break;p+=C.y*.004f+C.dir(V(q*.002f,0,cosf(a)*.004f));}if(k)strap.cone(pv,p,.0065f,.0065f,.003f);pv=p;}}
    V o=W.at(0,-.045f,0);for(int k=0;k<=36;k++){F a=k/36.f*2*PI;V d=W.dir(V(sinf(a),0,cosf(a)));V p=o+d*.32f;for(int z=0;z<70;z++){F e=vest.eval(p)-(cosf(a)>.1f?.018f:.004f);if(e<.0008f)break;p-=d*(e*.8f);}if(k)strap.cone(pv,p,.0085f,.0085f,.004f);pv=p;}}
  for(auto*L2:{&skin,&hair,&eyes,&teeth,&vest,&shirt,&gloves,&legs,&shoes,&brass,&lens,&strap,&tie})if(L2->ps.size())ms.push_back(mesh(*L2));bakeAO(ms,all);return ms;}
inline DoktorPose stand(){DoktorPose P;P.pelvis=at(V(0,.945f,0),0,4);P.chest=at(V(0,1.290f,.030f),0,13);P.head=at(V(0,1.600f,.140f),0,12);P.foot[0]=V(.12f,0,.04f);P.foot[1]=V(-.12f,0,-.02f);P.fyaw[0]=16;P.fyaw[1]=-16;P.knee[0]=V(.15f,0,1);P.knee[1]=V(-.15f,0,1);P.elbow[0]=V(1,-.6f,-.3f);P.elbow[1]=V(-1,-.6f,-.3f);return P;}
inline DoktorPose dpour(){DoktorPose P=stand();P.chest=at(V(0,1.290f,.035f),-8,13,3);P.head=at(V(-.02f,1.600f,.150f),-14,20,6);setH(P.h[0],V(.20f,1.17f,.47f),V(-.35f,.15f,.95f),V(-.85f,.1f,-.3f),34,46,34,6,16);setH(P.h[1],V(-.26f,1.47f,.42f),V(.45f,.10f,.9f),V(.75f,-.35f,-.35f),34,46,34,6,16);P.mouth=.15f;P.brow=.7f;return P;}
inline DoktorPose drecoil(){DoktorPose P=stand();P.pelvis=at(V(0,.935f,-.06f),0,-6);P.chest=at(V(0,1.285f,-.110f),6,-7,-3);P.head=at(V(.01f,1.610f,-.110f),8,6,-7);setH(P.h[0],V(.30f,1.50f,.20f),V(.15f,.9f,.3f),V(-.1f,-.2f,1),8,18,14,15);setH(P.h[1],V(-.33f,1.38f,.28f),V(-.2f,.85f,.45f),V(.1f,-.3f,1),10,18,14,15);P.foot[0]=V(.14f,0,.16f);P.foot[1]=V(-.14f,0,-.24f);P.mouth=.95f;P.brow=-.4f;P.wind=V(0,.3f,-1.f);return P;}
inline DoktorPose dshield(){DoktorPose P=stand();P.pelvis=at(V(0,.84f,-.06f),10,16);P.chest=at(V(.02f,1.155f,.080f),18,30,5);P.head=at(V(.03f,1.430f,.230f),10,10,8);setH(P.h[1],V(.05f,1.55f,.44f),V(.85f,.45f,.15f),V(-.1f,-.2f,1),10,20,14,10);setH(P.h[0],V(.50f,1.30f,.30f),V(.55f,.55f,.55f),V(-.2f,-.3f,.9f),10,22,16,15);P.elbow[1]=V(-1,.3f,.4f);P.foot[0]=V(.18f,0,.28f);P.foot[1]=V(-.20f,0,-.22f);P.fyaw[1]=-34;P.mouth=.8f;P.brow=1.1f;P.wind=V(1.2f,.4f,1.2f);return P;}
inline DoktorPose dcough(){DoktorPose P=stand();P.pelvis=at(V(0,.91f,-.16f),0,22);P.chest=at(V(.02f,1.205f,.055f),6,40,4);P.head=at(V(.02f,1.420f,.300f),4,36,8);setH(P.h[1],V(-.080f,1.222f,.405f),V(.62f,.50f,-.25f),V(.25f,.1f,-.95f),44,62,40,4,10);setH(P.h[0],V(.36f,.955f,.420f),V(.15f,-.05f,1),V(0,-1,0),8,14,8,15);P.elbow[0]=V(1,.2f,-.3f);P.foot[0]=V(.14f,0,.06f);P.foot[1]=V(-.15f,0,-.20f);P.mouth=.5f;P.brow=1.2f;return P;}
inline DoktorPose dkneel(){DoktorPose P=stand();P.pelvis=at(V(0,.500f,-.06f),0,6);P.chest=at(V(-.02f,.840f,.020f),-8,10,-8);P.head=at(V(-.03f,1.150f,.060f),-14,-20,-8);setH(P.h[1],V(-.30f,1.400f,.28f),V(-.05f,.9f,.42f),V(.1f,-.35f,.9f),10,18,14,14);setH(P.h[0],V(.055f,1.000f,.215f),V(-.55f,.75f,-.2f),V(-.1f,-.1f,-1),26,40,28,8);P.elbow[0]=V(1,-.6f,.1f);P.elbow[1]=V(-1,-.1f,.1f);P.foot[0]=V(.14f,-.02f,-.40f);P.foot[1]=V(-.14f,-.02f,-.36f);P.fpitch[0]=78;P.fpitch[1]=78;P.knee[0]=V(.25f,-.6f,1);P.knee[1]=V(-.25f,-.6f,1);P.mouth=.75f;P.brow=-.5f;return P;}
inline DoktorPose dfaint(){DoktorPose P=stand();P.pelvis=at(V(0,.135f,0),0,-16);P.chest=at(V(.02f,.475f,-.085f),4,-2,-6);P.head=at(V(.05f,.775f,-.010f),10,24,-16);setH(P.h[0],V(.36f,.075f,.20f),V(.25f,-.1f,.95f),V(-.2f,.9f,.2f),30,46,30,6);setH(P.h[1],V(-.33f,.065f,.24f),V(-.15f,-.05f,1),V(.2f,.9f,.2f),28,44,30,6);P.elbow[0]=V(1,.1f,-.4f);P.elbow[1]=V(-1,.1f,-.4f);P.foot[0]=V(.20f,.005f,.80f);P.foot[1]=V(-.17f,.005f,.72f);P.fpitch[0]=-72;P.fpitch[1]=-66;P.fyaw[0]=22;P.fyaw[1]=-18;P.knee[0]=V(.2f,1,.1f);P.knee[1]=V(-.2f,1,.1f);P.mouth=.3f;P.brow=.2f;return P;}
inline DoktorPose dtoast(){DoktorPose P=stand();P.chest=at(V(0,1.300f,.010f),0,3);P.head=at(V(-.015f,1.625f,.075f),-10,-3,4);setH(P.h[1],V(-.36f,1.66f,.26f),V(.35f,.25f,.9f),V(.8f,-.2f,-.3f),34,46,34,6,16);setH(P.h[0],V(.285f,.985f,.03f),V(-.75f,-.5f,.35f),V(-.55f,.1f,-.8f),20,26,16,8);P.mouth=.35f;P.brow=-.2f;return P;}
inline bool doktor(const std::string&n,vector<Mesh>&ms){DoktorPose P;if(n=="dpour")P=dpour();else if(n=="drecoil")P=drecoil();else if(n=="dshield")P=dshield();else if(n=="dcough")P=dcough();else if(n=="dkneel")P=dkneel();else if(n=="dfaint")P=dfaint();else if(n=="dtoast")P=dtoast();else return false;ms=buildDoktor(P);return true;}
