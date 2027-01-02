// Count Nachtvorn: face, hair, evening dress, hands, shoes, and a cape of simulated cloth.
#pragma once
#include "sdf.h"
inline Fr at(V o,F yaw=0,F pitch=0,F roll=0){Fr f;f.o=o;return f.rot(yaw,pitch,roll);}
struct Hand{ V at; V dir; V palm; F curl[3]={20,30,20}; F spread=7; F thumb=0; };
inline void setH(Hand&h,V p,V d,V palm,F a,F b,F c,F sp=7,F th=0){h.at=p;h.dir=norm(d);h.palm=norm(palm);h.curl[0]=a;h.curl[1]=b;h.curl[2]=c;h.spread=sp;h.thumb=th;}
struct CountPose{ Fr pelvis,chest,head; Hand h[2]; V elbow[2]; V foot[2]; F fyaw[2]={0,0}; F fpitch[2]={0,0}; V knee[2]; F mouth=0; F brow=1; V wind; F gust=.4f,spread=0; bool legs=true; int steps=330; F capeLen=1.34f; F yoke=.175f; int holdHand=-1; F holdAt=.80f; };
// fingers: base on the palm, three bones, each bending further toward the palm
inline void sculptHand(Layer&S,Layer&N,Fr H,F s,const Hand&h,F sc=1,F bony=1,F claw=.014f){ // y: toward fingers, z: palm side
  F bx[4]={.030f,.0095f,-.0105f,-.029f},by[4]={.088f,.094f,.090f,.080f},L1[4]={.046f,.052f,.048f,.038f},L2[4]={.029f,.034f,.031f,.023f},L3[4]={.022f,.024f,.023f,.020f};
  S.cone(H.at(0,-.01f,0),H.at(s*.010f,.03f,0),.021f*sc,.021f*sc,.02f);
  for(int i=0;i<4;i++){ V b=H.at(V(s*bx[i],by[i],-.002f)*sc); S.cone(H.at(V(s*bx[i]*.5f,.018f,0)*sc),b,.0135f*sc,.0108f*sc,.013f); // metacarpal
    F a=rad(h.curl[0]+i*3),sp=rad((1.5f-i)*h.spread)*s; V d=H.dir(V(sinf(sp),cosf(sp)*cosf(a),sinf(a)));V p1=b+d*(L1[i]*sc); a+=rad(h.curl[1]+i*2);V d2=H.dir(V(sinf(sp),cosf(sp)*cosf(a),sinf(a)));V p2=p1+d2*(L2[i]*sc); a+=rad(h.curl[2]);V d3=H.dir(V(sinf(sp)*.8f,cosf(sp)*cosf(a),sinf(a)));V p3=p2+d3*(L3[i]*sc);
    F r=(i==3?.0068f:.0077f)*sc; S.cone(b,p1,r*1.16f,r,.008f); S.cone(p1,p2,r*1.0f,r*.88f,.003f); S.cone(p2,p3,r*.9f,r*.62f,.003f);
    S.ell(frameY(p1,d,H.z),V(0,0,-.001f*sc),V(1.10f,1.0f,1.12f)*(r*1.06f*bony),.005f); S.ell(frameY(b,d,H.z),V(0,0,-.003f*sc),V(1.1f,1.15f,1.05f)*(r*1.2f*bony),.008f);
    V up=norm(cross(cross(d3,H.z),d3)); N.cone(p3-d3*(.006f*sc)-up*(.0026f*sc),p3+d3*(claw*sc)+up*(claw*.22f*sc),.0036f*sc,.0007f,.001f); }
  V t0=H.at(V(s*.022f,.022f,.006f)*sc); F o=rad(38-h.thumb);V td=H.dir(norm(V(s*sinf(o)*1.1f,cosf(o),.38f)));V t1=t0+td*(.044f*sc);V td2=H.dir(norm(V(s*sinf(o)*.75f,cosf(o)*1.05f,.55f)));V t2=t1+td2*(.032f*sc);V td3=H.dir(norm(V(s*sinf(o)*.35f,cosf(o)*1.05f,.75f)));V t3=t2+td3*(.025f*sc);
  S.cone(t0,t1,.0155f*sc,.0098f*sc,.016f);S.cone(t1,t2,.0096f*sc,.0086f*sc,.004f);S.cone(t2,t3,.0088f*sc,.0064f*sc,.003f);N.cone(t3-td3*(.005f*sc),t3+td3*(claw*sc),.004f*sc,.0007f,.001f);
  // tendons on the back of the hand
  for(int i=0;i<4;i++)S.cone(H.at(V(s*bx[i]*.35f,.02f,-.0135f)*sc),H.at(V(s*bx[i],by[i]-.006f,-.0095f)*sc),.0026f*sc,.0032f*sc,.006f);
}
inline void sculptHead(Layer&S,Layer&Hr,Layer&Ey,Layer&Th,Fr H,Fr C,F mouth,F brow){ S.loc=H;Hr.loc=H;Ey.loc=H;Th.loc=H; F jo=.030f*mouth;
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
    Fr e=H.mv(V(s*.071f,.002f,-.014f)).rot(-s*22,-14,-s*13);
    S.ell(e,V(0,-.010f,0),V(.0075f,.021f,.0145f),.006f);S.cone(e.at(0,.002f,-.002f),e.at(s*.006f,.062f,-.016f),.0125f,.0016f,.010f);S.ell(e,V(s*.008f,.004f,.003f),V(.0055f,.021f,.0080f),.005f).cut();
    S.cone(H.at(s*.040f,-.066f,-.022f),C.at(s*.030f,.185f,.040f),.013f,.012f,.022f); // neck cord
  }
  S.cone(H.at(0,.020f,.0810f),H.at(0,-.008f,.0955f),.0068f,.0078f,.011f);S.cone(H.at(0,-.008f,.0955f),H.at(0,-.033f,.1030f),.0078f,.0092f,.007f);S.ell(H,V(0,-.0385f,.0985f),V(.0105f,.0068f,.0095f),.007f); // nose, hooked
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
  if(mouth>.05f){ for(int i=-4;i<=4;i++){F a=i*.145f;V b=H.at(sinf(a)*.030f,-.0630f,.0480f+cosf(a)*.030f);bool fang=abs(i)==2;Th.cone(b,b-H.y*(fang?.0165f:.0058f)+H.z*(fang?.002f:0),fang?.0031f:.0027f,fang?.0005f:.0020f,.0005f);}
    for(int i=-3;i<=3;i++){F a=i*.14f;V b=H.at(sinf(a)*.026f,-.0790f-jo*.95f,.0445f+cosf(a)*.0265f);Th.cone(b,b+H.y*(abs(i)==3?.0070f:.0055f),.0024f,abs(i)==3?.0006f:.0018f,.0005f);} }
  // hair: combed straight back from a widow's peak
  Hr.ell(H,V(0,.053f,-.023f),V(.0768f,.0900f,.1020f),.01f);Hr.ell(H,V(0,.020f,-.060f),V(.066f,.075f,.060f),.03f);Hr.ell(H,V(0,.085f,.020f),V(.046f,.046f,.052f),.03f);
  Fr h=H; Hr.post=[h](V p,F d){V q=h.to(p);F ax=fabsf(q.x);
    F front=.0705f+.0150f*sstep(.000f,.024f,ax)-.012f*sstep(.036f,.055f,ax);            // widow's peak and temples
    F L=mixf(-.040f,front,sstep(.012f,.046f,q.z+.25f*(q.y-.05f)));L=mixf(L,-.078f,sstep(-.030f,-.060f,q.z)); // sideburn, then the nape
    F st=sinf(q.x*470+sinf(q.y*34+q.z*22)*1.1f+noise(q*55)*1.4f); F nearL=sstep(.0f,.020f,q.y-L);d-=.00055f*st*(.25f+.75f*nearL)+.0006f*noise(V(q.x*420,q.y*60,q.z*60)); F thin=.0062f*sstep(.014f,.0f,(q.y-L)*.75f); return max(d+thin,(L-q.y+.0012f*noise(V(q.x*260,q.z*200,3)))*.75f); };
}
struct CountParts{ vector<Mesh> ms; };
inline vector<Mesh> buildCount(const CountPose&P,std::string pre="c_"){
  Layer skin(pre+"skin",.0017f),hands(pre+"hands",.0017f),nails(pre+"nails",.0012f),hair(pre+"hair",.0019f),eyes(pre+"eyes",.0016f),teeth(pre+"teeth",.0009f),suit(pre+"suit",.0042f),legs(pre+"legs",.0045f),shoes(pre+"shoes",.0032f),shirt(pre+"shirt",.0022f),metal(pre+"metal",.0014f);
  Fr C=P.chest,Q=P.pelvis,H=P.head; skin.simplify=.35f;suit.simplify=.3f;legs.simplify=.3f;hands.simplify=.35f;hair.simplify=.3f;shoes.simplify=.25f;nails.simplify=.5f;teeth.simplify=.5f;eyes.simplify=.3f;
  sculptHead(skin,hair,eyes,teeth,H,C,P.mouth,P.brow);
  suit.loc=C; suit.ell(C,V(0,0,-.005f),V(.165f,.205f,.112f),.03f);suit.cone(C.at(-.055f,.150f,-.020f),C.at(.055f,.150f,-.020f),.062f,.062f,.04f);
  for(int i=0;i<2;i++){F s=i?-1:1;suit.cone(C.at(s*.05f,.158f,-.018f),C.at(s*.185f,.118f,-.012f),.050f,.056f,.04f);suit.ell(C,V(s*.075f,.055f,.060f),V(.075f,.070f,.050f),.04f);}
  Fr W=frameY((C.at(0,-.14f,0)+Q.at(0,.10f,0))*.5f,C.y+Q.y,C.z+Q.z);suit.ell(W,V(0,0,0),V(.140f,.155f,.098f),.06f);suit.ell(Q,V(0,.02f,0),V(.150f,.085f,.105f),.05f);
  Fr c=C; suit.post=[c](V p,F d){V q=c.to(p);if(q.z<.0f)return d;F ax=fabsf(q.x);F wy=q.y>-.02f?mixf(.078f,.040f,sstep(-.02f,.17f,q.y)):mixf(.078f,.150f,sstep(-.10f,-.25f,q.y));F in=sstep(.004f,-.004f,ax-wy)*sstep(.0f,.03f,q.z);F lap=sstep(-.004f,.002f,ax-wy)*sstep(.046f,.040f,ax-wy-.012f*sstep(-.05f,.12f,q.y))*sstep(-.10f,-.07f,q.y)*sstep(.0f,.03f,q.z);
    F vn=.052f*clampf((q.y+.035f)/.19f,0,1);F sh=q.y>-.035f?sstep(.003f,-.003f,ax-vn):0; return d+in*.0085f+sh*in*.006f-lap*.0048f;};
  F ua=.300f,fa=.268f; V wr[2],el[2];
  for(int i=0;i<2;i++){F s=i?-1:1;V sh=C.at(s*.190f,.112f,-.012f);V t=P.h[i].at;el[i]=ik(sh,t,ua,fa,P.elbow[i]);wr[i]=t;V fd=norm(t-el[i]);
    auto&u=suit.cone(sh,el[i],.0620f,.0485f,.035f);u.fold=.0060f;u.foldAt=.90f;u.foldW=.42f;u.foldN=4;auto&f=suit.cone(el[i],t-fd*.030f,.0495f,.0385f,.018f);f.fold=.0055f;f.foldAt=.06f;f.foldW=.45f;f.foldN=4;
    shirt.cone(t-fd*.045f,t-fd*.008f,.0345f,.0345f,0);metal.ell(frameY(t-fd*.019f,fd,P.h[i].palm),V(s*-.0f,0,-.0350f),V(.0052f,.0052f,.003f),0);
    for(int b=0;b<3;b++)metal.ell(frameY(t-fd*(.045f+b*.017f),fd,P.h[i].palm),V(s*-.022f,0,-.0325f),V(.0052f,.0052f,.0035f),0);
    Hand h=P.h[i];Fr F0=frameY(t,h.dir,h.palm);hands.cone(t-fd*.05f,t,.0235f,.0215f,.02f);sculptHand(hands,nails,F0,s,h,1.13f,1.0f);}
  hands.loc=C;nails.loc=C;
  // shirt front and standing collar, white tie
  shirt.loc=C;shirt.cone(C.at(0,.165f,-.012f),H.at(0,-.098f,-.018f),.066f,.0605f,.0f);shirt.post=[c](V p,F d){V q=c.to(p);if(fabsf(q.x)>.16f||q.y<.10f)return d;F open=(q.z>0?sstep(.022f,.0f,fabsf(q.x)-(q.y-.19f)*.55f):0);return max(d,q.y-.235f+open*.030f);};
  Layer tie(pre+"tie",.0022f);tie.loc=C;tie.ell(C,V(0,.172f,.066f),V(.020f,.017f,.015f),.01f);for(int k=0;k<4;k++)tie.ell(C.rot(0,-8,(k-1.5f)*9),V((k-1.5f)*.0125f,.118f,.083f),V(.0105f,.052f,.011f),.005f);tie.simplify=.4f;
  // cape clasps and chain
  for(int i=0;i<2;i++){F s=i?-1:1;V m=C.at(s*.083f,.158f,.066f);Fr f=frameY(m,C.y,C.dir(V(s*.35f,0.1f,1)));metal.ell(f,V(0,0,0),V(.0155f,.0155f,.006f),.002f);metal.ell(f,V(0,0,.006f),V(.0075f,.0075f,.005f),.002f);for(int k=0;k<8;k++){F a=k*PI/4;metal.ell(f,V(cosf(a)*.0135f,sinf(a)*.0135f,.003f),V(.0035f,.0035f,.0035f),.001f);}
    for(int k=0;k<9;k++){F t=k/9.f;metal.ell(C,V(s*.083f*(1-t),.158f-.030f*sinf(t*PI*.5f),.070f+.026f*sinf(t*PI*.5f)),V(.0044f,.0036f,.0036f),.001f);}}
  metal.ell(C,V(0,.126f,.100f),V(.0125f,.0125f,.007f),.002f);
  vector<const Layer*> body={&suit};
  if(P.legs){ legs.loc=Q;legs.ell(Q,V(0,-.01f,-.005f),V(.142f,.095f,.102f),.03f);for(int i=0;i<2;i++){F s=i?-1:1;V hp=Q.at(s*.088f,-.035f,0);V an=P.foot[i]+V(0,.085f,0);V kn=ik(hp,an,.455f,.450f,P.knee[i]);
      auto&u=legs.cone(hp,kn,.0900f,.0620f,.045f);u.fold=.0065f;u.foldAt=.95f;u.foldW=.40f;u.foldN=4;auto&l=legs.cone(kn,an+V(0,.012f,0),.0630f,.0520f,.02f);l.fold=.0065f;l.foldAt=.06f;l.foldW=.38f;l.foldN=4;auto&l2=legs.cone(mixv(kn,an,.60f),an-V(0,.012f,0),.0545f,.0560f,.02f);l2.fold=.0070f;l2.foldAt=.85f;l2.foldW=.28f;l2.foldN=4;
      Fr f;f.o=P.foot[i];f=f.rot(P.fyaw[i],P.fpitch[i],0);shoes.cone(f.at(0,.072f,-.030f),f.at(0,.050f,-.036f),.037f,.038f,.03f);shoes.ell(f,V(0,.036f,-.040f),V(.034f,.036f,.046f),.03f);shoes.cone(f.at(0,.050f,.0f),f.at(0,.034f,.115f),.036f,.030f,.03f);shoes.ell(f,V(s*-.002f,.026f,.150f),V(.036f,.024f,.060f),.035f);
      shoes.box(f,V(0,.008f,.075f),V(.0335f,.0065f,.122f),.006f,.006f);shoes.box(f,V(0,.010f,-.055f),V(.030f,.013f,.028f),.006f,.006f);}
    shoes.loc=Q;body.push_back(&legs);body.push_back(&shoes);}
  vector<Mesh> ms; vector<const Layer*> all={&skin,&suit,&legs,&hands,&shirt,&hair}; if(!P.legs)all={&skin,&suit,&hands,&shirt,&hair};
  // the cape
  Cloth K;K.nx=170;K.ny=104;int nx=K.nx,ny=K.ny;K.p.resize(nx*ny);K.w.assign(nx*ny,1);K.rx.resize(ny);K.ry.assign(ny,P.capeLen/(ny-1));K.wind=P.wind;K.gust=P.gust;K.spread=P.spread;K.mid=C.o;
  auto neck=[&](F u){F f=rad(mixf(52,308,u));F sx=sinf(f),cz=cosf(f);F back=sstep(.25f,-.6f,cz);return C.at(sx*.108f,.168f+.022f*back,cz*.088f-.008f);};
  const F yoke=P.yoke; // the part that lies fixed over the shoulders
  for(int j=0;j<ny;j++){F v=(F)j/(ny-1),dd=v*P.capeLen;K.rx[j]=mixf(.52f,4.9f,powf(v,.95f))/(nx-1);for(int i=0;i<nx;i++){F u=(F)i/(nx-1);F open=mixf(52,88,sstep(0,yoke,dd));F f=rad(mixf(open,360-open,u));V n=neck(u);V out=C.dir(V(sinf(f),0,cosf(f)));
      F r=min(dd,yoke);V pos=n+out*r;if(dd<=yoke+.02f){V q=pos+C.y*.16f;for(int k=0;k<40;k++){F d=suit.eval(q)-.011f;if(d<.0006f)break;q-=C.y*(d*.8f);if(dot(q-pos,C.y)<-.11f)break;}pos=q;}
      if(dd<=yoke){K.p[j*nx+i]=pos;K.w[j*nx+i]=0;}else{F e=dd-yoke;V top=K.p[(int)(yoke/P.capeLen*(ny-1))*nx+i];K.p[j*nx+i]=top+out*(e*.36f+.012f*sinf(u*75)*v*4)-V(0,e*.9f,0);if(K.p[j*nx+i].y<.01f)K.p[j*nx+i].y=.01f;}}}
  // one hand may hold the edge of the cape and sweep it up
  vector<int> pin;vector<V> from;V grip; if(P.holdHand>=0){int j0=P.holdAt/P.capeLen*(ny-1);for(int j=j0-1;j<=j0+1;j++)for(int k=0;k<4;k++){int i=P.holdHand==0?k:nx-1-k;pin.push_back(j*nx+i);}grip=P.h[P.holdHand].at+norm(P.h[P.holdHand].dir)*.085f+norm(P.h[P.holdHand].palm)*.03f;for(int a:pin){from.push_back(K.p[a]);K.w[a]=0;}}
  K.q=K.p; for(int st=0;st<P.steps;st++){F t=sstep(0,170,st);for(size_t a=0;a<pin.size();a++)K.p[pin[a]]=K.q[pin[a]]=mixv(from[a],grip+(from[a]-from[0])*.5f,t);K.step(body,1/75.f,10,st);}
  Mesh cape=K.out(pre+"cape");
  // coat tails: two panels from the back of the waist
  vector<Mesh> tails; for(int q=0;q<2&&P.legs;q++){Cloth T;T.nx=26;T.ny=44;T.p.resize(26*44);T.w.assign(26*44,1);T.ry.assign(44,.66f/43);T.rx.resize(44);T.wind=P.wind*.55f;T.gust=P.gust*.6f;F a0=q?184:88,a1=q?272:176;
    for(int j=0;j<44;j++){F v=j/43.f;T.rx[j]=mixf(.225f,.085f,v*v*.5f+v*.5f)/25;for(int i=0;i<26;i++){F u=i/25.f;if(q==0)u=mixf(u,1,v*.55f);else u=mixf(u,0,v*.55f);F f=rad(mixf(a0,a1,u));T.p[j*26+i]=Q.at(sinf(f)*(.158f+v*.04f),.055f,cosf(f)*(.118f+v*.05f))-V(0,v*.64f,0);if(j==0)T.w[j*26+i]=0;}}
    T.q=T.p;for(int st=0;st<160;st++)T.step(body,1/75.f,10,st);tails.push_back(T.out(pre+"tails"));}
  // standing collar, flaring to two points
  Cloth G;G.nx=90;G.ny=26;G.p.resize(90*26);for(int j=0;j<26;j++)for(int i=0;i<90;i++){F u=i/89.f,v=j/25.f;F f=rad(mixf(50,310,u));F cz=cosf(f);V n=neck(mixf(-.008f,1.008f,u));F side=sstep(-.7f,.45f,cz);F hh=mixf(.105f,.165f,side);F fl=mixf(.040f,.085f,side);V out=C.dir(V(sinf(f)*1.0f,0,cz*.55f));G.p[j*90+i]=n+C.y*(hh*v)+out*(fl*(v*v*.8f+v*.2f)-.004f)+C.z*(.022f*v*side);}
  Mesh collar=G.out(pre+"collar");
  for(auto*L:{&skin,&hands,&nails,&hair,&eyes,&teeth,&suit,&legs,&shoes,&shirt,&metal,&tie})if(L->ps.size())ms.push_back(mesh(*L));
  for(auto&t:tails)ms.push_back(t);ms.push_back(cape);ms.push_back(collar); bakeAO(ms,all); return ms; }

inline vector<Mesh> buildArm(V elbow,Hand h,F s,std::string pre="c_"){ Layer hands(pre+"hands",.0015f),nails(pre+"nails",.0010f),suit(pre+"legs",.0030f),shirt(pre+"shirt",.0020f),metal(pre+"metal",.0012f);hands.simplify=.45f;suit.simplify=.4f;
  V t=h.at,fd=norm(t-elbow);auto&f=suit.cone(elbow,t-fd*.030f,.0560f,.0385f,.018f);f.fold=.0060f;f.foldAt=.45f;f.foldW=.5f;f.foldN=4;suit.loc=at(t);shirt.cone(t-fd*.05f,t-fd*.008f,.0345f,.0345f,0);shirt.loc=at(t);metal.ell(frameY(t-fd*.019f,fd,h.palm),V(0,0,-.0350f),V(.0055f,.0055f,.003f),0);
  hands.cone(t-fd*.05f,t,.0235f,.0215f,.02f);sculptHand(hands,nails,frameY(t,h.dir,h.palm),s,h,1.13f,1.0f,.022f);hands.loc=nails.loc=metal.loc=at(t);vector<Mesh> ms;vector<const Layer*> all={&hands,&suit,&shirt};for(auto*L:{&hands,&nails,&suit,&shirt,&metal})ms.push_back(mesh(*L));bakeAO(ms,all);return ms;}
