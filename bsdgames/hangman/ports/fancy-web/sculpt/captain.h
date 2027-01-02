// Captain Blackrot: a skeleton in a good coat. Bones, tricorn, long skirts of simulated cloth.
#pragma once
#include "count.h"
struct CaptainPose{ Fr pelvis,chest,head; Hand h[2]; V elbow[2]; V foot[2]; F fyaw[2]={0,0},fpitch[2]={0,0}; V knee[2]; F jaw=.1f; V wind=V(0,0,0); F gust=.3f; F lift=0; bool hat=true; bool lantern=false; F floorY=.006f; };
inline void boneHand(Layer&B,Fr H,F s,const Hand&h,F sc=1.15f){ // y: toward the fingers, z: palm side
  F bx[4]={.027f,.0095f,-.0085f,-.0255f},by[4]={.082f,.088f,.084f,.074f},L1[4]={.046f,.052f,.048f,.038f},L2[4]={.029f,.034f,.031f,.023f},L3[4]={.022f,.024f,.023f,.020f};
  for(int k=0;k<6;k++)B.ell(H,V(s*((k%3)-1)*.0135f,.004f+.013f*(k/3),0)*sc,V(.0088f,.0080f,.0085f)*sc,.004f); // wrist bones
  auto bone=[&](V a,V b,F r){B.cone(a,b,r*.86f,r*.80f,.0015f);B.ell(at(a),V(),V(r,r,r)*1.30f,.005f);B.ell(at(b),V(),V(r,r,r)*1.22f,.005f);};
  for(int i=0;i<4;i++){V b=H.at(V(s*bx[i],by[i],-.002f)*sc);bone(H.at(V(s*bx[i]*.55f,.022f,0)*sc),b,.0046f*sc);
    F a=rad(h.curl[0]+i*3),sp=rad((1.5f-i)*h.spread)*s;V d=H.dir(V(sinf(sp),cosf(sp)*cosf(a),sinf(a)));V p0=b+d*(.004f*sc),p1=b+d*(L1[i]*sc);a+=rad(h.curl[1]+i*2);V d2=H.dir(V(sinf(sp),cosf(sp)*cosf(a),sinf(a)));V p2=p1+d2*(L2[i]*sc);a+=rad(h.curl[2]);V d3=H.dir(V(sinf(sp)*.8f,cosf(sp)*cosf(a),sinf(a)));V p3=p2+d3*(L3[i]*sc);
    F r=(i==3?.0038f:.0044f)*sc;bone(p0,p1,r);bone(p1+d2*(.003f*sc),p2,r*.92f);B.cone(p2+d3*(.003f*sc),p3,r*.95f,r*.45f,.001f);}
  V t0=H.at(V(s*.020f,.018f,.006f)*sc);F o=rad(40-h.thumb);V td=H.dir(norm(V(s*sinf(o)*1.1f,cosf(o),.38f)));V t1=t0+td*(.044f*sc);V td2=H.dir(norm(V(s*sinf(o)*.75f,cosf(o)*1.05f,.55f)));V t2=t1+td2*(.032f*sc);V td3=H.dir(norm(V(s*sinf(o)*.35f,cosf(o)*1.05f,.75f)));bone(t0,t1,.0052f*sc);bone(t1+td2*.003f,t2,.0046f*sc);B.cone(t2+td3*.003f,t2+td3*(.026f*sc),.0044f*sc,.0020f*sc,.001f);
}
inline void skull(Layer&B,Layer&Th,Layer&Ey,Layer&Pa,Fr H,F jaw,bool patch=true){ B.loc=Th.loc=Ey.loc=Pa.loc=H;
  B.ell(H,V(0,.038f,-.020f),V(.0745f,.0790f,.0960f),.02f);B.ell(H,V(0,.045f,.036f),V(.060f,.050f,.045f),.03f);B.ell(H,V(0,-.032f,.044f),V(.040f,.046f,.040f),.028f);
  for(int q=-1;q<=1;q+=2){F s=q;
    B.cone(H.at(s*.008f,.022f,.083f),H.at(s*.052f,.030f,.060f),.0085f,.0090f,.012f);            // brow
    B.cone(H.at(s*.058f,.026f,.052f),H.at(s*.056f,-.018f,.050f),.0070f,.0090f,.008f);           // side of the socket
    B.cone(H.at(s*.056f,-.018f,.050f),H.at(s*.026f,-.030f,.070f),.0100f,.0090f,.010f);          // cheekbone
    B.cone(H.at(s*.057f,-.016f,.046f),H.at(s*.071f,-.014f,-.004f),.0068f,.0055f,.006f);         // arch back to the ear
    B.ell(H,V(s*.071f,.018f,.020f),V(.010f,.030f,.034f),.012f).cut();                          // temple
    B.ell(H.rot(s*12,0,s*-8),V(s*.0315f,.002f,.070f),V(.0205f,.0175f,.0300f),.006f).cut();
    B.ell(H.rot(0,0,s*-15),V(s*.0062f,-.022f,.086f),V(.0070f,.0155f,.0220f),.003f).cut();
    B.ell(H,V(s*.046f,-.042f,.040f),V(.012f,.018f,.022f),.010f).cut(); }
  Fr J=H.mv(V(0,-.020f,.000f)).rot(0,jaw*30,0);auto j=[&](F x,F y,F z){return J.at(x,y+.020f,z);};
  for(int q=-1;q<=1;q+=2){F s=q;B.cone(j(s*.060f,-.020f,.000f),j(s*.054f,-.078f,.010f),.0085f,.0100f,.008f);B.cone(j(s*.054f,-.078f,.010f),j(s*.022f,-.098f,.068f),.0105f,.0120f,.010f);B.cone(j(s*.022f,-.098f,.068f),j(0,-.100f,.076f),.0120f,.0135f,.012f);}
  B.cone(j(-.022f,-.088f,.066f),j(.022f,-.088f,.066f),.0085f,.0085f,.010f);
  auto tooth=[&](Fr T,F y,F up,int i,F n){F a=i*.185f;V b=T.at(sinf(a)*.0335f,y,.030f+cosf(a)*.0400f);F w=(abs(i)<=1?.0052f:.0046f);Fr f=frameY(b,T.y,T.dir(V(sinf(a),0,cosf(a))));Th.ell(f,V(0,-up*.0070f,0),V(w*.86f,.0105f,.0040f),.0008f);};
  for(int i=-4;i<=4;i++)tooth(H,-.064f,1,i,0);Fr JT=J;JT.o=J.at(0,.020f,0);for(int i=-4;i<=4;i++)if(i!=2)tooth(JT,-.0775f,-1,i,0);
  for(int q=-1;q<=1;q+=2){F s=q;if(patch&&q<0)continue;V e=H.at(s*.0315f,.002f,.060f);Ey.cone(e,e,.0068f,.0068f,0);}
  if(patch){Fr P=H.mv(V(-.0325f,.000f,.084f)).rot(-20,4,0);Pa.ell(P,V(0,0,0),V(.0245f,.0230f,.0055f),.004f);Pa.ell(P,V(0,.008f,.001f),V(.0235f,.0150f,.0055f),.008f);
    V L=V(-.033f,.018f,.086f);V pts[6]={H.at(L),H.at(.014f,.046f,.0930f),H.at(.060f,.060f,.050f),H.at(.070f,.050f,-.040f),H.at(0,.030f,-.120f),H.at(-.074f,.016f,-.020f)};for(int i=0;i<5;i++)Pa.cone(pts[i],pts[i+1],.0030f,.0030f,.003f);Pa.cone(pts[5],H.at(-.052f,.006f,.066f),.003f,.003f,.003f);}
}
// a grid of points from a function of (u,v), as a mesh
template<class Fn> Mesh sheet(std::string n,int nx,int ny,Fn fn,F simp=.5f){Cloth G;G.nx=nx;G.ny=ny;G.p.resize(nx*ny);for(int j=0;j<ny;j++)for(int i=0;i<nx;i++)G.p[j*nx+i]=fn((F)i/(nx-1),(F)j/(ny-1));Mesh m=G.out(n);m.simplify=simp;return m;}
// the tricorn: a low crown, and a wide brim cocked up on three sides
inline void tricorn(vector<Mesh>&out,Fr H,std::string pre="k_"){
  auto brim=[&](F u,F v,F off){F a=u*2*PI;F c=cosf(1.5f*(a));F flap=powf(fabsf(c),.75f);           // 0 at the three points, 1 in the middle of each side; a=0 is the back
    F pt=1-flap;F r0=.084f,len=.112f+.040f*pt;F x=v*len;F up=rad(mixf(4,104,sstep(0,.9f,flap)));F bend=.030f;F rr,yy;if(x<bend){F q=x/bend;rr=x*(1-.35f*q*flap);yy=.010f*q*q*flap;}else{F e=x-bend;rr=bend*(1-.35f*flap)+e*cosf(up);yy=.010f*flap+e*sinf(up);}
    rr+=.004f*sinf(a*9+v*3)*v;yy+=.0035f*sinf(a*7+1)*v;V d(sinf(a)*.93f,0,-cosf(a)*1.10f);V n(-d.x*sinf(up)*1.f,cosf(up),-d.z*sinf(up));return H.at(d*(r0+rr)+V(0,.078f+yy,-.016f)+n*off);};
  Mesh m=sheet(pre+"hat",220,26,[&](F u,F v){return brim(u,v,0);},.5f);out.push_back(m);
  Mesh edge=sheet(pre+"braid",220,9,[&](F u,F v){V e=brim(u,1,0),i=brim(u,.96f,0);V t=norm(e-i),w=norm(cross(t,brim(u+.004f,1,0)-e));F b=v*2*PI;return e+t*(cosf(b)*.0050f)+w*(sinf(b)*.0050f);},.5f);out.push_back(edge);
  Layer L(pre+"hat",.0030f);L.loc=H;L.ell(H,V(0,.088f,-.018f),V(.0860f,.066f,.1010f),.01f);L.ell(H,V(0,.060f,-.018f),V(.095f,.100f,.11f),.004f).cut();L.ps.pop_back();L.simplify=.3f;L.cone(H.at(0,.083f,-.018f),H.at(0,.088f,-.018f),.086f,.084f,.01f);out.push_back(mesh(L));
  // a feather laid along the left side
  V r0=H.at(.100f,.120f,.030f),r1=H.at(.135f,.205f,-.060f),r2=H.at(.115f,.215f,-.190f),r3=H.at(.085f,.150f,-.275f);auto sp=[&](F t){F a=1-t;return r0*(a*a*a)+r1*(3*a*a*t)+r2*(3*a*t*t)+r3*(t*t*t);};
  out.push_back(sheet(pre+"plume",9,120,[&](F u,F v){V p=sp(v),d=norm(sp(min(v+.01f,1.f))-sp(max(v-.01f,0.f)));V s=norm(cross(d,H.x));F w=.034f*powf(sinf(PI*min(1.f,v*.93f+.06f)),.6f)*(1+.16f*sinf(v*95));F k=(u*2-1);return p+s*(k*w)-d*(fabsf(k)*.030f)+H.x*(.012f*(1-k*k));},.7f));
}
inline vector<Mesh> buildCaptain(const CaptainPose&P,std::string pre="k_"){
  Layer bone(pre+"bone",.0017f),teeth(pre+"teeth",.0011f),eye(pre+"eye",.0016f),patch(pre+"leather",.0018f),coat(pre+"coat",.0042f),cuff(pre+"cuff",.0034f),legs(pre+"breeches",.0045f),boots(pre+"boots",.0038f),belt(pre+"belt",.0026f),gold(pre+"gold",.0014f),sash(pre+"sash",.0036f),hands(pre+"hands",.0014f),locks(pre+"locks",.0026f),band(pre+"bandana",.0026f);
  bone.simplify=.34f;hands.simplify=.4f;coat.simplify=.3f;cuff.simplify=.3f;legs.simplify=.25f;boots.simplify=.25f;teeth.simplify=.5f;gold.simplify=.35f;sash.simplify=.3f;belt.simplify=.3f;locks.simplify=.3f;band.simplify=.3f;
  Fr C=P.chest,Q=P.pelvis,H=P.head;skull(bone,teeth,eye,patch,H,P.jaw);
  // neck and spine
  V s0=Q.at(0,.06f,-.035f),s1=C.at(0,-.12f,-.050f),s2=C.at(0,.13f,-.060f),s3=H.at(0,-.050f,-.030f);auto sp=[&](F t){F a=1-t;return s0*(a*a*a)+s1*(3*a*a*t)+s2*(3*a*t*t)+s3*(t*t*t);};
  for(int i=0;i<=21;i++){F t=i/21.f;V p=sp(t),d=norm(sp(min(1.f,t+.02f))-sp(max(0.f,t-.02f)));Fr f=frameY(p,d,C.z);F r=mixf(.0215f,.0135f,t);bone.ell(f,V(0,0,0),V(r*1.20f,.0115f,r),.006f);bone.cone(f.at(0,0,-.012f),f.at(0,-.010f,-.036f),.0050f,.0035f,.006f);bone.cone(f.at(-.026f,0,-.010f),f.at(.026f,0,-.010f),.0042f,.0042f,.005f);}
  // ribs: bowed rods from the spine round to the breastbone
  bone.cone(C.at(0,.118f,.073f),C.at(0,-.035f,.100f),.0120f,.0095f,.008f);for(int i=0;i<9;i++)for(int q=-1;q<=1;q+=2){F s=q,t=i/8.f;F w=.088f+.050f*sinf(PI*min(1.f,t*.75f+.12f)),z=.084f+.016f*sinf(PI*t*.8f),y=.135f-.030f*i;V pv;bool fl=i>6;for(int k=0;k<=12;k++){F a=rad(mixf(8,fl?112:172,k/12.f));V p=C.at(s*sinf(a)*w,y-.050f*sstep(0,1,k/12.f)+(k>9&&!fl?.018f*(k-9)/3.f:0),-.012f-cosf(a)*z*(a>1.57f?1.10f:.82f));if(k)bone.cone(pv,p,.0082f,.0082f-(k>9?.0014f:0),.003f);pv=p;}}
  for(int q=-1;q<=1;q+=2)bone.cone(C.at(q*.012f,.130f,.070f),C.at(q*.165f,.140f,.010f),.0085f,.0090f,.006f);
  // the coat: a shell, open down the front
  coat.loc=C;coat.ell(C,V(0,.005f,-.006f),V(.176f,.212f,.128f),.03f);coat.cone(C.at(-.055f,.150f,-.022f),C.at(.055f,.150f,-.022f),.062f,.062f,.04f);
  for(int i=0;i<2;i++){F s=i?-1:1;coat.cone(C.at(s*.05f,.155f,-.018f),C.at(s*.190f,.118f,-.012f),.050f,.060f,.04f);}Fr W=frameY((C.at(0,-.14f,0)+Q.at(0,.10f,0))*.5f,C.y+Q.y,C.z+Q.z);coat.ell(W,V(0,0,0),V(.150f,.155f,.112f),.06f);coat.ell(Q,V(0,.03f,0),V(.158f,.080f,.118f),.05f);
  Fr c=C,w=W;coat.post=[c,w](V p,F d){V q=c.to(p);F in=-(d+.0115f);F ax=fabsf(q.x);F half=mixf(.088f,.060f,sstep(-.05f,.17f,q.y));half=mixf(half,.070f,sstep(-.10f,-.24f,q.y));F shell=ax<.155f&&q.y<.20f?smax(d,in,.006f):d;
    F lap=sstep(-.002f,.006f,ax-half)*sstep(.058f,.050f,ax-half-.018f*sstep(-.05f,.12f,q.y))*sstep(-.13f,-.09f,q.y)*sstep(.0f,.03f,q.z);shell-=lap*.0062f;F open=max(half-ax,-(q.z-.000f));open=q.y>.15f?max(-open,-(.5f)):-open;F cut=min(half-ax,q.z);return smax(shell,cut,.008f)+.0012f*noise(q*60);};
  F ua=.300f,fa=.268f;V el[2];hands.loc=C;
  for(int i=0;i<2;i++){F s=i?-1:1;V sh=C.at(s*.196f,.112f,-.012f);V t=P.h[i].at;el[i]=ik(sh,t,ua,fa,P.elbow[i]);V fd=norm(t-el[i]);
    auto&u=coat.cone(sh,el[i],.0680f,.0530f,.035f);u.fold=.0075f;u.foldAt=.85f;u.foldW=.45f;u.foldN=4;auto&f=coat.cone(el[i],t-fd*.150f,.0540f,.0500f,.018f);f.fold=.0070f;f.foldAt=.10f;f.foldW=.5f;f.foldN=4;
    cuff.cone(t-fd*.165f,t-fd*.105f,.0600f,.0690f,.004f);cuff.cone(t-fd*.100f,t+fd*.02f,.050f,.066f,.003f).cut();cuff.cone(t-fd*.02f,t+fd*.1f,.09f,.09f,.002f).cut();
    for(int b=0;b<3;b++){Fr B=frameY(t-fd*(.080f+b*.026f),fd,P.h[i].palm);gold.ell(B,V(s*-.050f,0,-.043f),V(.0085f,.0085f,.0085f),0);}
    Fr F0=frameY(t,P.h[i].dir,P.h[i].palm);hands.cone(t-fd*.14f+F0.x*.008f,t-fd*.006f+F0.x*.010f,.0068f,.0078f,.003f);hands.cone(t-fd*.14f-F0.x*.009f,t-fd*.004f-F0.x*.011f,.0062f,.0072f,.003f);boneHand(hands,F0,s,P.h[i]);}
  cuff.loc=C;gold.loc=C;
  for(int i=0;i<5;i++)for(int q=-1;q<=1;q+=2){F y=.115f-i*.055f;V p=C.at(q*(mixf(.088f,.060f,sstep(-.05f,.17f,y))+.030f),y,.16f);for(int k=0;k<60;k++){F d=coat.eval(p);if(d<.001f)break;p-=C.z*(d*.8f);}gold.ell(frameY(p,C.y,C.z),V(0,0,.002f),V(.0100f,.0100f,.0055f),0);}
  // sash, belt and baldric, each laid on the coat
  auto lay=[&](V p,V to){V d=norm(to-p);for(int k=0;k<60;k++){F e=coat.eval(p);if(e<.002f)break;p+=d*(e*.8f);}return p;};
  {V pv;for(int k=0;k<=40;k++){F a=k/40.f*2*PI;V o=W.at(0,-.085f,0);V p=lay(o+W.dir(V(sinf(a),0,cosf(a)))*.30f,o)+W.y*(.010f*sinf(a*2+1));if(len(W.to(p))<.08f)p=o+W.dir(V(sinf(a)*.10f,0,cosf(a)*.085f));if(k){auto&z=sash.cone(pv,p,.030f,.030f,.012f);(void)z;}pv=p;}sash.loc=W;sash.post=[w](V p,F d){V q=w.to(p);F r=sqrtf(q.x*q.x+q.z*q.z);return d+.0035f*sinf(q.y*260+sinf(atan2f(q.x,q.z)*3)*1.5f)+max(0.f,.0f*r);};
    V kn=lay(W.at(.20f,-.09f,.16f),W.at(0,-.09f,0));sash.ell(at(kn),V(),V(.034f,.036f,.030f),.012f);}
  {V pv;for(int k=0;k<=24;k++){F t=k/24.f;V o=C.at(0,mixf(.10f,-.15f,t),0);V p=lay(C.at(mixf(.15f,-.155f,t),mixf(.170f,-.20f,t),.24f),C.at(mixf(.15f,-.15f,t),mixf(.170f,-.20f,t),-.02f));F zz=C.to(p).z;if(zz<.060f||(zz<.088f&&fabsf(C.to(p).x)<.085f))p=C.at(mixf(.15f,-.155f,t)*.95f,mixf(.170f,-.20f,t),.110f-.030f*powf(fabsf(t-.5f)*2,3));if(k){belt.cone(pv+C.z*.002f,p+C.z*.002f,.0075f,.0075f,.0f);belt.cone(pv+C.z*.002f+C.y*.030f,p+C.z*.002f+C.y*.030f,.0075f,.0075f,.0f);belt.cone(pv+C.z*.003f+C.y*.015f,p+C.z*.003f+C.y*.015f,.0090f,.0090f,.016f);}pv=p;if(k==11){Fr b=frameY(p+C.y*.015f+C.z*.011f,C.dir(V(-.77f,-.95f,0)),C.z);gold.box(b,V(0,0,0),V(.026f,.022f,.004f),.003f,0);gold.box(b,V(0,0,0),V(.017f,.013f,.02f),.002f,.001f).cut();gold.box(b,V(0,0,.002f),V(.003f,.022f,.003f),.002f,0);}}belt.loc=C;}
  // breeches and bucket-top boots
  legs.loc=Q;legs.ell(Q,V(0,-.01f,-.005f),V(.146f,.098f,.108f),.03f);for(int i=0;i<2;i++){F s=i?-1:1;V hp=Q.at(s*.090f,-.035f,0);V an=P.foot[i]+V(0,.085f,0);V kn=ik(hp,an,.455f,.450f,P.knee[i]);auto&u=legs.cone(hp,kn,.0960f,.0700f,.045f);u.fold=.0080f;u.foldAt=.80f;u.foldW=.45f;u.foldN=4;V sd=norm(an-kn);
    auto&l=boots.cone(kn+sd*.05f,an-sd*.02f,.0620f,.0520f,.02f);l.fold=.0075f;l.foldAt=.85f;l.foldW=.32f;l.foldN=4;boots.cone(kn-sd*.005f,kn+sd*.115f,.0930f,.0700f,.02f);boots.cone(kn-sd*.08f,kn+sd*.048f,.0870f,.0780f,.006f).cut();Fr f;f.o=P.foot[i];f=f.rot(P.fyaw[i],P.fpitch[i],0);
    boots.cone(f.at(0,.080f,-.025f),f.at(0,.050f,-.034f),.052f,.044f,.03f);boots.cone(f.at(0,.055f,.0f),f.at(0,.038f,.120f),.042f,.036f,.03f);boots.ell(f,V(s*-.002f,.031f,.150f),V(.042f,.029f,.058f),.035f);boots.box(f,V(0,.007f,.070f),V(.0355f,.0075f,.122f),.006f,.006f);boots.box(f,V(0,.014f,-.052f),V(.033f,.017f,.030f),.006f,.006f);}
  boots.loc=Q;
  if(!P.hat){ // under the hat he wears a knotted scarf
    band.ell(H,V(0,.040f,-.020f),V(.0800f,.0850f,.1035f),.01f);Fr h=H;band.post=[h](V p,F d){V q=h.to(p);F L=.050f-.062f*sstep(.060f,-.09f,q.z);return max(d-.0010f*sinf(q.y*300+q.z*120+sinf(q.x*60)*2),(L-q.y)*.8f);};band.loc=H;band.cone(H.at(.060f,.012f,-.085f),H.at(.090f,-.050f,-.110f),.014f,.020f,.01f);band.cone(H.at(.060f,.012f,-.085f),H.at(.055f,-.075f,-.120f),.014f,.020f,.01f);}
  // long locks of hair down to the collar
  locks.loc=H;for(int i=0;i<22;i++){F a=rad(mixf(96,264,i/21.f));F j=noise(V(i*3.7f,1,2));V p=H.at(sinf(a)*.074f,.010f,cosf(a)*.088f-.020f);V pv=p;for(int k=1;k<=7;k++){F t=k/7.f;V q=H.at(sinf(a)*(.074f+.030f*t+.008f*j),.010f-(.155f+.030f*j)*t*(1-P.lift*.8f),cosf(a)*(.088f+.020f*t)-.020f)+V(.008f*sinf(t*7+i*2),P.lift*.10f*t,.007f*cosf(t*6+i));locks.cone(pv,q,mixf(.0100f,.0022f,(k-1)/7.f),mixf(.0100f,.0022f,t),.003f);pv=q;}}
  vector<Mesh> ms;vector<const Layer*> body={&coat,&legs,&boots};vector<const Layer*> all={&bone,&coat,&legs,&hands,&boots,&cuff,&belt,&locks};
  // the skirts of the coat: one sheet from hip to hip round the back, split behind
  for(int q=0;q<2;q++){Cloth T;int nx=46,ny=60;T.nx=nx;T.ny=ny;T.p.resize(nx*ny);T.w.assign(nx*ny,1);F L=.60f;T.ry.assign(ny,L/(ny-1));T.rx.resize(ny);T.wind=P.wind;T.gust=P.gust;T.spread=P.lift?4.f:1.2f;T.mid=Q.o;F a0=q?178:34,a1=q?326:182;
    for(int j=0;j<ny;j++){F v=(F)j/(ny-1);T.rx[j]=mixf(.33f,.66f,v)/(nx-1);for(int i=0;i<nx;i++){F u=(F)i/(nx-1),f=rad(mixf(a0,a1,u));T.p[j*nx+i]=Q.at(sinf(f)*(.168f+v*.15f),.045f,cosf(f)*(.130f+v*.15f))-Q.y*(v*L*.9f)+Q.dir(V(sinf(f),0,cosf(f)))*(.010f*sinf(u*26)*v);if(T.p[j*nx+i].y<P.floorY+.004f)T.p[j*nx+i].y=P.floorY+.004f;if(j==0)T.w[j*nx+i]=0;}}
    T.q=T.p;for(int st=0;st<240;st++)T.step(body,1/75.f,10,st,P.floorY,.014f);ms.push_back(T.out(pre+"skirt"));}
  // the sash's two loose ends
  for(int q=0;q<2;q++){Cloth T;int nx=12,ny=40;T.nx=nx;T.ny=ny;T.p.resize(nx*ny);T.w.assign(nx*ny,1);F L=q?.40f:.32f;T.ry.assign(ny,L/(ny-1));T.rx.assign(ny,.075f/(nx-1));T.wind=P.wind*.6f+V(0,0,.4f);T.gust=P.gust;T.mid=Q.o;V k=lay(W.at(.20f,-.09f,.16f),W.at(0,-.09f,0))+W.z*.03f;for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){F u=(F)i/(nx-1)-.5f,v=(F)j/(ny-1);T.p[j*nx+i]=k+W.x*(u*(.03f+.05f*v)+(q?.02f:-.015f)*v)+W.z*(.03f+.01f*q)-V(0,v*L,0);if(j==0)T.w[i]=0;}T.q=T.p;for(int st=0;st<160;st++)T.step(body,1/75.f,10,st,P.floorY,.016f);ms.push_back(T.out(pre+"sash"));}
  if(P.hat)tricorn(ms,H,pre);
  if(P.lantern){V t=P.h[0].at+norm(P.h[0].dir)*.085f;(void)t;}
  for(auto*L:{&bone,&hands,&teeth,&eye,&patch,&coat,&cuff,&legs,&boots,&belt,&gold,&sash,&locks,&band})if(L->ps.size())ms.push_back(mesh(*L));bakeAO(ms,all);return ms;}
// ---- poses. He stands with his feet at y = 0, facing +z
inline CaptainPose lamp(){CaptainPose P;P.pelvis=at(V(0,.955f,0),6,0);P.chest=at(V(.01f,1.315f,-.005f),12,-3,-2);P.head=at(V(.015f,1.668f,.030f),-10,4,4);
  setH(P.h[0],V(.42f,1.52f,.34f),V(.1f,-.05f,1),V(.0f,-1,0),62,70,40,3,18);setH(P.h[1],V(-.285f,.985f,.020f),V(.75f,-.55f,.35f),V(.55f,.1f,-.8f),20,26,16,8);P.elbow[0]=V(.7f,-.9f,-.2f);P.elbow[1]=V(-1,0,-.5f);P.foot[0]=V(.15f,0,.06f);P.foot[1]=V(-.14f,0,-.04f);P.fyaw[0]=22;P.fyaw[1]=-18;P.knee[0]=V(.2f,0,1);P.knee[1]=V(-.2f,0,1);P.jaw=.22f;P.wind=V(.2f,0,-.6f);return P;}
inline CaptainPose startle(){CaptainPose P;P.pelvis=at(V(0,.90f,-.05f),-6,-8);P.chest=at(V(0,1.255f,-.12f),-8,-12,3);P.head=at(V(-.01f,1.600f,-.165f),8,2,-5);
  setH(P.h[0],V(.40f,1.10f,.32f),V(.35f,.45f,.80f),V(-.1f,-.75f,.60f),6,16,14,16);setH(P.h[1],V(-.42f,1.40f,.26f),V(-.25f,.80f,.45f),V(.1f,-.3f,.95f),8,18,14,16);P.elbow[0]=V(.8f,-.8f,-.3f);P.elbow[1]=V(-.8f,-.8f,-.3f);P.foot[0]=V(.16f,0,.22f);P.foot[1]=V(-.17f,0,-.26f);P.fyaw[0]=12;P.fyaw[1]=-30;P.knee[0]=V(.2f,0,1);P.knee[1]=V(-.4f,0,1);P.jaw=.95f;P.wind=V(0,.4f,-2.2f);return P;}
inline CaptainPose hug(){CaptainPose P;P.pelvis=at(V(0,.86f,-.20f),0,18);P.chest=at(V(0,1.195f,-.045f),0,24,4);P.head=at(V(-.02f,1.520f,.095f),18,2,9); // the barrel lies across in front of him, centre (0,1.10,.36), radius .29
  setH(P.h[0],V(.20f,1.335f,.50f),V(-.55f,-.05f,.8f),V(-.1f,-1,-.25f),14,26,20,11);setH(P.h[1],V(-.24f,1.300f,.52f),V(.35f,-.2f,.9f),V(.1f,-1,-.3f),16,28,22,11);P.elbow[0]=V(1,.1f,.1f);P.elbow[1]=V(-1,.1f,.1f);P.foot[0]=V(.13f,.05f,-.30f);P.foot[1]=V(-.15f,.10f,-.55f);P.fpitch[0]=30;P.fpitch[1]=45;P.knee[0]=V(.1f,0,1);P.knee[1]=V(-.1f,0,1);P.jaw=.55f;P.wind=V(.5f,7.5f,-2);P.gust=.6f;return P;}
inline CaptainPose reach(){CaptainPose P;P.hat=false;P.pelvis=at(V(0,.95f,-.05f),0,-4);P.chest=at(V(.005f,1.305f,-.02f),-6,-10,-8);P.head=at(V(.045f,1.655f,-.005f),-14,-34,-6);
  setH(P.h[1],V(-.26f,2.02f,.12f),V(.05f,1,.10f),V(.05f,-.1f,1),34,62,44,8,10);setH(P.h[0],V(.46f,1.60f,.22f),V(.35f,.55f,.6f),V(-.1f,-.8f,.5f),10,20,16,15);P.elbow[0]=V(.8f,-.9f,0);P.elbow[1]=V(-1,-.1f,.2f);P.foot[0]=V(.12f,.04f,-.10f);P.foot[1]=V(-.12f,0,.05f);P.fpitch[0]=25;P.knee[0]=V(.1f,0,1);P.knee[1]=V(-.1f,0,1);P.jaw=.8f;P.wind=V(.5f,8.f,-1);P.gust=.6f;P.lift=.5f;return P;}
inline CaptainPose sink(){CaptainPose P;P.hat=false;P.pelvis=at(V(0,.92f,-.30f),0,-28);P.chest=at(V(0,1.24f,-.42f),4,-16,5);P.head=at(V(-.01f,1.585f,-.47f),-6,6,-8);
  setH(P.h[0],V(.52f,1.72f,.06f),V(.3f,.75f,.55f),V(-.2f,-.5f,.8f),12,24,18,14);setH(P.h[1],V(-.34f,1.98f,-.10f),V(-.10f,.92f,.38f),V(.1f,-.35f,.9f),8,20,16,13);P.elbow[0]=V(.9f,-.5f,0);P.elbow[1]=V(-1,-.1f,0);P.foot[0]=V(.16f,.24f,.34f);P.foot[1]=V(-.14f,.10f,.10f);P.fpitch[0]=-20;P.fpitch[1]=30;P.knee[0]=V(.1f,.4f,1);P.knee[1]=V(-.1f,.2f,1);P.jaw=.6f;P.wind=V(.4f,11.5f,-1);P.gust=.9f;P.lift=1;P.floorY=-3;return P;}
inline CaptainPose bow(){CaptainPose P;P.hat=false;P.pelvis=at(V(0,.90f,-.08f),0,14);P.chest=at(V(0,1.225f,.055f),0,30);P.head=at(V(0,1.500f,.300f),0,16);
  setH(P.h[0],V(.56f,1.14f,.28f),V(.7f,-.1f,.7f),V(-.2f,.9f,.1f),30,50,30,6);setH(P.h[1],V(-.03f,1.16f,.30f),V(.9f,.15f,.0f),V(0,-.1f,-1),14,18,12,6);P.elbow[0]=V(.8f,-.3f,-.5f);P.elbow[1]=V(-1,-.3f,.2f);P.foot[0]=V(.12f,0,.26f);P.foot[1]=V(-.14f,0,-.16f);P.fyaw[0]=6;P.fyaw[1]=-40;P.knee[0]=V(.1f,0,1);P.knee[1]=V(-.4f,0,1);P.jaw=.35f;P.wind=V(0,0,-1.5f);return P;}
inline bool captain(const std::string&n,vector<Mesh>&ms){CaptainPose P;if(n=="klamp")P=lamp();else if(n=="kstartle")P=startle();else if(n=="khug")P=hug();else if(n=="kreach")P=reach();else if(n=="ksink")P=sink();else if(n=="kbow")P=bow();else if(n=="khat"){Fr H;tricorn(ms,H);vector<const Layer*> none;bakeAO(ms,none);return true;}else return false;ms=buildCaptain(P);return true;}
