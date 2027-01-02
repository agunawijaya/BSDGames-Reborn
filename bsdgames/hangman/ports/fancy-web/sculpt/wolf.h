// The werewolf: a ribcage and limbs built muscle by muscle, a real wolf's head, legs that stand on their toes.
// Each part carries the direction its hair lies in, and how long it grows.
#pragma once
#include "sdf.h"
struct WolfPose{ Fr pelvis,chest,head; Hand h[2]; V elbow[2]; V foot[2]; F fyaw[2]={0,0}; V hock[2]; F jaw=0; F ears=0; V tail=V(0,-.5f,-1); };
inline void sculptWolfHead(Layer&B,Layer&S,Layer&Ey,Layer&Th,Layer&Mo,Fr H,F jaw,F ears){ S.loc=Ey.loc=Th.loc=Mo.loc=H; V back=-H.z*.8f-H.y*.35f;auto F_=[&](Prim&p,F l,V c){p.fur=l;p.comb=norm(c);};
  F_(S.ell(H,V(0,.022f,-.025f),V(.080f,.076f,.105f),.03f),.050f,back); F_(S.ell(H,V(0,-.020f,-.050f),V(.082f,.085f,.090f),.04f),.075f,-H.y-H.z*.5f);
  for(int q=-1;q<=1;q+=2){F s=q; F_(S.ell(H,V(s*.056f,-.026f,.028f),V(.034f,.050f,.062f),.035f),.060f,back+H.x*s*.5f);
    F_(S.cone(H.at(s*.058f,.046f,.046f),H.at(s*.017f,.036f,.098f),.0195f,.0170f,.020f),.018f,back); // brow
    S.ell(H,V(s*.046f,.018f,.096f),V(.019f,.0115f,.016f),.012f).cut();
    V e=H.at(s*.0425f,.0185f,.0800f);Ey.cone(e,e,.0165f,.0165f,0); Fr E=H.mv(V(s*.0425f,.0185f,.0800f)).rot(s*24,0,s*14);
    V p0,p1;for(int k=0;k<=10;k++){F t=k/10.f,ax=rad(mixf(-58,58,t)),ar=sinf(PI*t);V u=E.at(V(sinf(ax),.10f+ar*.50f,cosf(ax)*(1-.12f*ar))*.0166f),l=E.at(V(sinf(ax),.02f-ar*.46f,cosf(ax))*.0171f);if(k){F_(S.cone(p0,u,.0036f,.0036f,.002f),.0f,back);F_(S.cone(p1,l,.0026f,.0026f,.002f),.0f,back);}p0=u;p1=l;}
    F_(S.cone(H.at(s*.019f,-.016f,.085f),H.at(s*.0165f,-.030f,.214f),.0290f,.0205f,.018f),.0100f,-H.z+H.x*s*.3f); // flews
    for(int k=0;k<3;k++)S.cone(H.at(s*.012f,.014f-k*.010f,.122f+k*.022f),H.at(s*.034f,-.006f-k*.006f,.108f+k*.026f),.0030f,.0026f,.008f).fur=.004f; // snarl folds
    S.ell(H,V(s*.0095f,-.0080f,.2520f),V(.0058f,.0045f,.0070f),.004f).cut();
    Fr A=H.mv(V(s*.052f,.066f,-.040f)).rot(-s*(18+ears*20),-16-ears*55,-s*(20+ears*16)); F_(S.cone(A.at(0,.0f,0),A.at(0,.072f,.002f),.034f,.021f,.018f),.030f,A.y-A.z*.3f);F_(S.cone(A.at(0,.072f,.002f),A.at(0,.138f,-.004f),.021f,.0028f,.012f),.022f,A.y);
    S.ell(A,V(0,.062f,.026f),V(.0185f,.062f,.0185f),.010f).cut();
  }
  F_(S.cone(H.at(0,.024f,.070f),H.at(0,-.004f,.222f),.0385f,.0235f,.025f),.0115f,-H.z); F_(S.ell(H,V(0,-.0040f,.244f),V(.0215f,.0175f,.0155f),.007f),.0f,back);
  // lower jaw on its hinge
  Fr J=H.mv(V(0,-.050f,.010f)).rot(0,6+jaw*34,0); for(int q=-1;q<=1;q+=2){F s=q;F_(S.cone(J.at(s*.046f,.004f,-.004f),J.at(s*.0125f,-.006f,.188f),.0225f,.0140f,.014f),.022f,-H.z-H.y*.4f);} F_(S.cone(J.at(0,-.008f,.06f),J.at(0,-.010f,.192f),.020f,.0125f,.018f),.016f,-H.z-H.y*.5f);
  Mo.cone(H.at(0,-.030f,.06f),H.at(0,-.034f,.205f),.0225f,.0125f,.01f);Mo.cone(J.at(0,.004f,.03f),J.at(0,.001f,.170f),.024f,.0100f,.01f);Mo.ell(H,V(0,-.055f,.03f),V(.040f,.040f,.030f),.01f);
  if(jaw>.2f){V a=J.at(0,.014f,.05f),b=J.at(0,.020f,.120f),c=J.at(0,.010f,.182f);Mo.cone(a,b,.0155f,.0150f,.006f);Mo.cone(b,c,.0150f,.0100f,.006f);}
  for(int q=-1;q<=1;q+=2){F s=q;for(int i=0;i<8;i++){F t=i/7.f;F z=mixf(.110f,.226f,t),x=mixf(.0365f,.0165f,t);bool can=i==6;F L=can?.034f:(i<3?.014f:.0095f);V b=H.at(s*x,mixf(-.030f,-.036f,t),z);Th.cone(b,b-H.y*L+H.z*(can?.004f:0),can?.0054f:.0044f,.0007f,.0008f);
      F z2=mixf(.075f,.184f,t),x2=mixf(.0350f,.0115f,t);can=i==7;L=can?.028f:(i<3?.012f:.0085f);V d=J.at(s*x2,.006f,z2);Th.cone(d,d+J.y*(L+.006f)+J.z*(can?.003f:0),can?.0048f:.0040f,.0007f,.0008f);}
    for(int i=0;i<2;i++){V b=H.at(s*(.003f+i*.006f),-.037f,.234f-i*.003f);Th.cone(b,b-H.y*.0080f,.0032f,.0012f,.0005f);}}
  (void)B;
}
inline vector<Mesh> buildWolf(const WolfPose&P){ std::string pre="w_"; Layer body(pre+"body",.0058f),head(pre+"head",.0026f),eyes(pre+"eyes",.0020f),teeth(pre+"teeth",.0011f),mouth(pre+"mouth",.0028f),paws(pre+"paws",.0028f),claws(pre+"claws",.0017f),fclaws(pre+"claws",.0020f);
  Fr C=P.chest,Q=P.pelvis,H=P.head;body.combOut=head.combOut=paws.combOut=true;body.simplify=.45f;head.simplify=.35f;paws.simplify=.35f;teeth.simplify=.5f;claws.simplify=.5f;fclaws.simplify=.4f;eyes.simplify=.3f;mouth.simplify=.3f; auto A=[&](Prim&p,F l,V c){p.fur=l;p.comb=norm(c);}; V dn=-C.y;
  A(body.ell(C,V(0,0,0),V(.205f,.270f,.160f),.05f),.040f,dn);A(body.ell(C,V(0,.110f,-.085f),V(.165f,.150f,.095f),.06f),.100f,dn-C.z*.4f);
  for(int i=0;i<2;i++){F s=i?-1:1; A(body.ell(C.rot(0,0,-s*12),V(s*.090f,.095f,.100f),V(.118f,.088f,.052f),.045f),.034f,dn-C.x*s*.5f); // chest
    A(body.ell(C,V(s*.150f,-.055f,-.055f),V(.078f,.200f,.085f),.045f),.055f,dn-C.z*.3f);                 // back muscle
    A(body.cone(C.at(s*.040f,.235f,-.030f),C.at(s*.215f,.165f,-.030f),.066f,.056f,.05f),.095f,dn+C.x*s*.6f-C.z*.3f); // neck to shoulder
    for(int k=0;k<4;k++)A(body.ell(frameY(mixv(C.at(s*.038f,-.085f,.118f),Q.at(s*.034f,.045f,.100f),k/3.4f),C.y+Q.y,C.z+Q.z),V(0,0,0),V(.036f,.032f,.024f),.022f),.020f,dn);    // belly
    }   // ribs
  Fr W=frameY((C.at(0,-.20f,0)+Q.at(0,.06f,0))*.5f,C.y+Q.y,C.z+Q.z);A(body.ell(W,V(0,0,0),V(.140f,.190f,.105f),.06f),.035f,-W.y);A(body.ell(Q,V(0,0,0),V(.155f,.125f,.120f),.05f),.070f,-Q.y);A(body.ell(Q,V(0,-.055f,.045f),V(.095f,.090f,.075f),.05f),.085f,-Q.y);
  A(body.cone(C.at(0,.205f,-.015f),H.at(0,-.045f,-.070f),.122f,.092f,.05f),.110f,dn+C.z*.1f);A(body.cone(C.at(0,.190f,.065f),H.at(0,-.085f,-.010f),.060f,.050f,.05f),.080f,dn);
  sculptWolfHead(body,head,eyes,teeth,mouth,H,P.jaw,P.ears);
  paws.loc=C;
  for(int i=0;i<2;i++){F s=i?-1:1;V sh=C.at(s*.262f,.128f,-.012f);V t=P.h[i].at;V el=ik(sh,t,.350f,.345f,P.elbow[i]);V ud=norm(el-sh),fd=norm(t-el);V bend=norm(P.elbow[i]-ud*dot(P.elbow[i],ud)); // points at the elbow: back of the arm
    Fr U=frameY(sh,-ud,-bend);A(body.ell(U,V(s*.012f,-.045f,0),V(.088f,.110f,.092f),.03f),.075f,ud);A(body.cone(sh,el,.064f,.047f,.03f),.045f,ud);A(body.ell(U,V(0,-.200f,.030f),V(.046f,.092f,.042f),.022f),.020f,ud);A(body.ell(U,V(0,-.175f,-.034f),V(.050f,.110f,.044f),.022f),.050f,ud);
    Fr L=frameY(el,-fd,-bend);A(body.cone(el,t-fd*.03f,.050f,.034f,.022f),.060f,fd);A(body.ell(L,V(s*.018f,-.085f,-.006f),V(.043f,.100f,.044f),.022f),.085f,fd+bend*.25f);A(body.ell(L,V(-s*.016f,-.080f,.014f),V(.034f,.090f,.034f),.02f),.030f,fd);
    Hand h=P.h[i];Fr F0=frameY(t,h.dir,h.palm);size_t n0=paws.ps.size();paws.cone(t-fd*.07f,t,.0345f,.0340f,.02f);sculptHand(paws,claws,F0,s,h,1.62f,1.05f,.036f);for(size_t k=n0;k<paws.ps.size();k++){paws.ps[k].fur=k<n0+2?.040f:(k<n0+4?.014f:.005f);paws.ps[k].comb=norm(h.dir);}
    // legs
    V hp=Q.at(s*.098f,-.045f,0);Fr f;f.o=P.foot[i];f=f.rot(P.fyaw[i],0,0);V ball=f.at(0,.035f,0);V hk=ball+norm(P.hock[i])*.265f;V kn=ik(hp,hk,.440f,.400f,f.z+Q.x*(s*.25f));V td=norm(kn-hp),sd=norm(hk-kn),md=norm(ball-hk);
    Fr T=frameY(hp,-td,f.z);A(body.cone(hp,kn,.108f,.066f,.05f),.055f,td);A(body.ell(T,V(s*.012f,-.170f,.045f),V(.070f,.170f,.062f),.03f),.045f,td);A(body.ell(T,V(0,-.160f,-.055f),V(.066f,.160f,.060f),.03f),.070f,td-f.z*.3f);A(body.ell(frameY(kn,-td,f.z),V(0,0,.016f),V(.046f,.050f,.044f),.025f),.020f,td);
    Fr Y=frameY(kn,-sd,f.z);A(body.cone(kn,hk,.060f,.033f,.025f),.055f,sd);A(body.ell(Y,V(0,-.110f,-.030f),V(.050f,.120f,.050f),.025f),.080f,sd-f.z*.4f);A(body.cone(hk,ball,.036f,.034f,.02f),.045f,md);A(body.ell(frameY(hk,-sd,f.z),V(0,0,-.014f),V(.027f,.036f,.034f),.015f),.040f,sd);
    size_t n1=paws.ps.size();paws.cone(mixv(hk,ball,.6f),ball,.036f,.040f,.02f);paws.ell(f,V(0,.036f,.030f),V(.056f,.036f,.060f),.02f);for(int k=0;k<4;k++){F x=(k-1.5f)*.030f;F z=.092f-fabsf(k-1.5f)*.012f;V a=f.at(x*.8f,.040f,.040f),b=f.at(x*1.12f,.046f,z+.010f),c=f.at(x*1.22f,.020f,z+.052f);paws.cone(a,b,.0200f,.0190f,.008f);paws.cone(b,c,.0185f,.0155f,.006f);fclaws.cone(c+V(0,.006f,0),c+f.z*.046f-V(0,.014f,0)+f.x*(x*.12f),.0088f,.0010f,.001f);}
    for(size_t k=n1;k<paws.ps.size();k++){paws.ps[k].fur=k<n1+2?.030f:.010f;paws.ps[k].comb=f.z;} }
  V a=Q.at(0,.02f,-.10f),d=Q.dir(norm(P.tail));V b=a+d*.20f,c=b+norm(d+V(0,-.5f,0))*.24f;A(body.cone(a,b,.040f,.046f,.03f),.110f,d);A(body.cone(b,c,.046f,.014f,.03f),.120f,norm(c-b));
  vector<Mesh> ms;vector<const Layer*> all={&body,&head,&paws};for(auto*L:{&body,&head,&eyes,&teeth,&mouth,&paws,&claws,&fclaws})ms.push_back(mesh(*L));bakeAO(ms,all);return ms; }
// --- poses
inline WolfPose wStand(){WolfPose P;P.pelvis=at(V(0,.96f,-.03f),0,10);P.chest=at(V(0,1.375f,.085f),0,24);P.head=at(V(0,1.765f,.340f),10,14);setH(P.h[0],V(.40f,.84f,.34f),V(.05f,-.85f,.5f),V(-.6f,-.2f,-.5f),14,30,24,10);setH(P.h[1],V(-.42f,.90f,.38f),V(-.05f,-.75f,.65f),V(.6f,-.2f,-.5f),16,34,26,10);P.elbow[0]=V(.6f,0,-1);P.elbow[1]=V(-.6f,0,-1);
  P.foot[0]=V(.17f,0,.18f);P.fyaw[0]=14;P.foot[1]=V(-.18f,0,-.12f);P.fyaw[1]=-16;P.hock[0]=V(0,1,-.62f);P.hock[1]=V(0,1,-.62f);P.jaw=.18f;return P;}
inline WolfPose wHowl(){WolfPose P;P.pelvis=at(V(0,.98f,0),0,-4);P.chest=at(V(0,1.425f,.0f),0,-14);P.head=at(V(0,1.895f,-.045f),0,-62);setH(P.h[0],V(.60f,1.02f,-.02f),V(.55f,-.55f,.45f),V(.1f,.3f,.9f),8,26,24,15);setH(P.h[1],V(-.60f,1.05f,.02f),V(-.55f,-.50f,.50f),V(-.1f,.3f,.9f),8,26,24,15);P.elbow[0]=V(.5f,-.1f,-1);P.elbow[1]=V(-.5f,-.1f,-1);
  P.foot[0]=V(.20f,0,.22f);P.fyaw[0]=18;P.foot[1]=V(-.20f,0,-.20f);P.fyaw[1]=-22;P.hock[0]=V(0,1,-.55f);P.hock[1]=V(0,1,-.6f);P.jaw=1.f;P.ears=1;P.tail=V(0,-.8f,-.7f);return P;}
inline WolfPose wSnarl(){WolfPose P;P.pelvis=at(V(0,.84f,-.10f),0,26);P.chest=at(V(0,1.17f,.155f),0,46);P.head=at(V(0,1.420f,.520f),-4,10);setH(P.h[0],V(.52f,1.66f,.52f),V(.05f,.75f,.65f),V(-.15f,-.65f,.75f),2,34,34,16);setH(P.h[1],V(-.44f,.90f,.66f),V(.02f,.25f,.97f),V(.15f,-.80f,.45f),2,34,34,16);P.elbow[0]=V(1,.1f,-.3f);P.elbow[1]=V(-1,-.4f,-.6f);
  P.foot[0]=V(.24f,0,.34f);P.fyaw[0]=18;P.foot[1]=V(-.24f,0,-.28f);P.fyaw[1]=-20;P.hock[0]=V(0,1,-.75f);P.hock[1]=V(0,1,-.8f);P.jaw=.85f;P.ears=1;P.tail=V(0,.1f,-1);return P;}
inline WolfPose wThroat(){WolfPose P;P.pelvis=at(V(0,.90f,.14f),0,-16);P.chest=at(V(0,1.300f,-.04f),0,-30);P.head=at(V(.03f,1.700f,-.250f),14,-58,8);setH(P.h[0],V(.58f,1.15f,.10f),V(.55f,-.2f,.6f),V(-.2f,-.5f,.8f),4,24,20,17);setH(P.h[1],V(-.27f,1.17f,.36f),V(.25f,.55f,.80f),V(.35f,-.65f,.70f),12,40,34,12);P.elbow[0]=V(.8f,-.3f,-.7f);P.elbow[1]=V(-.7f,-1.f,.1f);
  P.foot[0]=V(.18f,0,.40f);P.fyaw[0]=12;P.foot[1]=V(-.22f,0,-.14f);P.fyaw[1]=-26;P.hock[0]=V(0,1,-.5f);P.hock[1]=V(0,1,-.7f);P.jaw=.9f;P.ears=1;P.tail=V(0,-.9f,-.5f);return P;}
inline vector<Mesh> makeWolf(std::string n){ if(n=="wstand")return buildWolf(wStand());if(n=="whowl")return buildWolf(wHowl());if(n=="wsnarl")return buildWolf(wSnarl());if(n=="wthroat")return buildWolf(wThroat());exit(2);}
