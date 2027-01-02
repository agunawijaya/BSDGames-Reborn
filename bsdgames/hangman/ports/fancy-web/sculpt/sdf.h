// A small sculpting kit: signed distance primitives in posed frames, blended smoothly, turned into meshes.
#pragma once
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <cstdlib>
#include <vector>
#include <string>
#include <functional>
#include <algorithm>
#include <unordered_map>
#include <thread>
#include <atomic>
using std::vector; using std::min; using std::max;
typedef float F;
struct V { F x,y,z; V(F a=0,F b=0,F c=0):x(a),y(b),z(c){} };
inline V operator+(V a,V b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} inline V operator-(V a,V b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
inline V operator*(V a,F s){return V(a.x*s,a.y*s,a.z*s);} inline V operator*(V a,V b){return V(a.x*b.x,a.y*b.y,a.z*b.z);} inline V operator-(V a){return V(-a.x,-a.y,-a.z);}
inline V& operator+=(V&a,V b){a=a+b;return a;} inline V& operator-=(V&a,V b){a=a-b;return a;}
inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} inline F len(V a){return sqrtf(dot(a,a));}
inline V cross(V a,V b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} inline V norm(V a){F l=len(a);return l>1e-9f?a*(1/l):V(0,1,0);}
inline F clampf(F v,F a,F b){return v<a?a:v>b?b:v;} inline F mixf(F a,F b,F t){return a+(b-a)*t;} inline V mixv(V a,V b,F t){return a+(b-a)*t;}
inline F sstep(F a,F b,F x){F t=clampf((x-a)/(b-a),0,1);return t*t*(3-2*t);}
const F PI=3.14159265f; inline F rad(F d){return d*PI/180;}
// a frame: origin and three axes. z = forward, y = up, x = the figure's own left
struct Fr { V o,x=V(1,0,0),y=V(0,1,0),z=V(0,0,1);
  V to(V p)const{V q=p-o;return V(dot(q,x),dot(q,y),dot(q,z));} V at(V p)const{return o+x*p.x+y*p.y+z*p.z;} V at(F a,F b,F c)const{return at(V(a,b,c));} V dir(V p)const{return x*p.x+y*p.y+z*p.z;}
  Fr mv(V p)const{Fr f=*this;f.o=at(p);return f;}
  // yaw: turn to own left; pitch: lean forward; roll: tilt to own right (degrees)
  Fr rot(F yaw,F pitch,F roll)const{ F a=rad(yaw),b=rad(pitch),c=rad(roll); Fr f=*this;
    auto R=[&](V p){ V q(p.x*cosf(c)-p.y*sinf(c),p.x*sinf(c)+p.y*cosf(c),p.z); q=V(q.x,q.y*cosf(b)-q.z*sinf(b),q.y*sinf(b)+q.z*cosf(b)); return V(q.x*cosf(a)+q.z*sinf(a),q.y,-q.x*sinf(a)+q.z*cosf(a)); };
    f.x=dir(R(V(1,0,0)));f.y=dir(R(V(0,1,0)));f.z=dir(R(V(0,0,1)));return f;} };
// frame with y along 'up' and z as near to 'fwd' as it can be
inline Fr frameY(V o,V up,V fwd){Fr f;f.o=o;f.y=norm(up);f.x=norm(cross(f.y,fwd));f.z=cross(f.x,f.y);return f;}
inline V ik(V a,V&t,F l1,F l2,V pole){ V d=t-a;F L=len(d);F mx=(l1+l2)*0.995f;if(L>mx){t=a+d*(mx/L);d=t-a;L=mx;} V u=norm(d);F c=(l1*l1+L*L-l2*l2)/(2*l1*L);c=clampf(c,-1,1);V n=norm(pole-u*dot(pole,u));return a+u*(l1*c)+n*(l1*sqrtf(1-c*c)); }
inline F hash3(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffffff)/16777215.f;}
inline F noise(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);F a=p.x-X,b=p.y-Y,c=p.z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
  #define H(i,j,k) hash3(X+i,Y+j,Z+k)
  return mixf(mixf(mixf(H(0,0,0),H(1,0,0),a),mixf(H(0,1,0),H(1,1,0),a),b),mixf(mixf(H(0,0,1),H(1,0,1),a),mixf(H(0,1,1),H(1,1,1),a),b),c)*2-1;}
inline F fbm(V p){return noise(p)*.55f+noise(p*2.1f+V(7,3,1))*.28f+noise(p*4.3f+V(1,9,4))*.17f;}

enum{CONE,ELL,BOX};
struct Prim{ int type; V a,b; F ra,rb,k; bool sub; Fr f; V r; F fold=0,foldAt=.5,foldW=.25,foldN=5; V comb; F fur=1;
  F h=0; // last axis parameter
  F d(V p)const{ F t;return dist(p,t);} 
  F dist(V p,F&t)const{ t=0;
    if(type==CONE){ V ba=b-a;F l2=dot(ba,ba);t=l2>1e-12f?clampf(dot(p-a,ba)/l2,0,1):0;V q=p-(a+ba*t);F r=mixf(ra,rb,t);F dd=len(q)-r;
      if(fold>0&&dd<.08f){ F w=expf(-powf((t-foldAt)/foldW,2));V n=norm(ba);V s=norm(cross(n,V(.31f,.2f,.9f)));V c=cross(n,s);F th=atan2f(dot(q,c),dot(q,s));
        F an=fbm(V(cosf(th)*1.3f+a.x*5,sinf(th)*1.3f,t*3.1f+a.y*7));F ph=t*foldN*6.28f+sinf(th+a.x*9)*2.4f+an*3.2f;F rg=1-fabsf(sinf(ph*.5f));F am=sstep(-.55f,.45f,noise(V(cosf(th)*1.6f+a.y*3,sinf(th)*1.6f,t*5.3f+a.x*4)));dd-=fold*w*am*(rg*rg*1.5f-.35f);} return dd; }
    V q=f.to(p);
    if(type==ELL){ V u(q.x/r.x,q.y/r.y,q.z/r.z);F k0=len(u);V w(u.x/r.x,u.y/r.y,u.z/r.z);F k1=len(w);return k1<1e-9f?-min(r.x,min(r.y,r.z)):k0*(k0-1)/k1; }
    V m(fabsf(q.x)-r.x+ra,fabsf(q.y)-r.y+ra,fabsf(q.z)-r.z+ra);V mm(max(m.x,0.f),max(m.y,0.f),max(m.z,0.f));return len(mm)+min(max(m.x,max(m.y,m.z)),0.f)-ra; }
  Prim& cut(){sub=true;return *this;}
  void bounds(V&lo,V&hi)const{ F e=k*.5f+fold*2+.004f; if(type==CONE){lo=V(min(a.x-ra,b.x-rb),min(a.y-ra,b.y-rb),min(a.z-ra,b.z-rb));hi=V(max(a.x+ra,b.x+rb),max(a.y+ra,b.y+rb),max(a.z+ra,b.z+rb));}
    else{V q(fabsf(f.x.x)*r.x+fabsf(f.y.x)*r.y+fabsf(f.z.x)*r.z,fabsf(f.x.y)*r.x+fabsf(f.y.y)*r.y+fabsf(f.z.y)*r.z,fabsf(f.x.z)*r.x+fabsf(f.y.z)*r.y+fabsf(f.z.z)*r.z);lo=f.o-q;hi=f.o+q;} lo-=V(e,e,e);hi+=V(e,e,e);} };
inline F smin(F a,F b,F k){ if(k<=0)return min(a,b);F h=max(k-fabsf(a-b),0.f)/k;return min(a,b)-h*h*k*.25f; }
inline F smax(F a,F b,F k){ return -smin(-a,-b,k); }

struct Layer{ std::string name; F vox=.005f; vector<Prim> ps; Fr loc; // loc: the frame written out as each vertex's own coordinates
  std::function<F(V,F)> post; bool combOut=false; F simplify=.5f;
  Layer(std::string n="",F v=.005f):name(n),vox(v){}
  Prim& cone(V a,V b,F ra,F rb,F k=.02f){Prim p;p.type=CONE;p.a=a;p.b=b;p.ra=ra;p.rb=rb;p.k=k;p.sub=false;p.comb=norm(b-a);ps.push_back(p);return ps.back();}
  Prim& ell(Fr f,V c,V r,F k=.02f){Prim p;p.type=ELL;p.f=f;p.f.o=f.at(c);p.r=r;p.k=k;p.sub=false;p.comb=-f.y;ps.push_back(p);return ps.back();}
  Prim& box(Fr f,V c,V r,F rnd,F k=.01f){Prim p;p.type=BOX;p.f=f;p.f.o=f.at(c);p.r=r;p.ra=rnd;p.k=k;p.sub=false;p.comb=-f.y;ps.push_back(p);return ps.back();}
  Prim& cut(){ps.back().sub=true;return ps.back();}
  F eval(V p,const vector<int>*act=nullptr)const{ F d=1e3f; int n=act?act->size():ps.size(); for(int i=0;i<n;i++){const Prim&q=ps[act?(*act)[i]:i];F e=q.d(p);d=q.sub?smax(d,-e,q.k):smin(d,e,q.k);} if(post)d=post(p,d); return d; }
  V grad(V p,F e=.0012f)const{ return norm(V(eval(p+V(e,0,0))-eval(p-V(e,0,0)),eval(p+V(0,e,0))-eval(p-V(0,e,0)),eval(p+V(0,0,e))-eval(p-V(0,0,e)))); }
  void combAt(V p,V&c,F&fur)const{ F ws=0;c=V();fur=0;for(auto&q:ps)if(!q.sub){F e=q.d(p);F w=expf(-max(e,-.02f)*70);c+=q.comb*w;fur+=q.fur*w;ws+=w;}c=norm(c);fur/=max(ws,1e-9f);} };

struct Mesh{ std::string name; vector<V> p,n,l; vector<F> ao; vector<uint32_t> t; F simplify=.5f; };
template<class Fn> void par(int n,Fn fn){ std::atomic<int> c(0);vector<std::thread> th;for(int k=0;k<2;k++)th.emplace_back([&]{int i;while((i=c++)<n)fn(i);});for(auto&x:th)x.join(); }
// surface nets over blocks: blocks far from the surface are skipped, and each block only looks at the primitives near it
inline Mesh mesh(const Layer&L){ Mesh M;M.name=L.name;M.simplify=L.simplify; V lo(1e9,1e9,1e9),hi(-1e9,-1e9,-1e9); for(auto&p:L.ps)if(!p.sub){V a,b;p.bounds(a,b);lo=V(min(lo.x,a.x),min(lo.y,a.y),min(lo.z,a.z));hi=V(max(hi.x,b.x),max(hi.y,b.y),max(hi.z,b.z));}
  F h=L.vox; const int B=8; lo-=V(h,h,h)*3; hi+=V(h,h,h)*3; int bx=(hi.x-lo.x)/h/B+1,by=(hi.y-lo.y)/h/B+1,bz=(hi.z-lo.z)/h/B+1; int nx=bx*B+1,ny=by*B+1,nz=bz*B+1;
  if((double)nx*ny*nz>9e8){fprintf(stderr,"%s too big\n",L.name.c_str());exit(1);} vector<F> g((size_t)nx*ny*nz,1.f); auto id=[&](int i,int j,int k){return (size_t)k*ny*nx+(size_t)j*nx+i;};
  F R=h*B*.5f*1.7321f; vector<vector<int>> todo(bx*by*bz);vector<char> on(bx*by*bz,0);
  par(bx*by*bz,[&](int q){int i=q%bx,j=(q/bx)%by,k=q/bx/by;V c=lo+V(i+.5f,j+.5f,k+.5f)*(h*B);F best=1e3;vector<F> ds(L.ps.size());for(size_t m=0;m<L.ps.size();m++){ds[m]=L.ps[m].d(c);if(!L.ps[m].sub)best=min(best,ds[m]);}
    vector<int> act;for(size_t m=0;m<L.ps.size();m++){F lim=L.ps[m].sub?R*1.6f+L.ps[m].k+.01f:max(best,0.f)+R*3.2f+L.ps[m].k+.012f;if(ds[m]<lim)act.push_back(m);} F v=L.eval(c,&act);
    bool near=fabsf(v)<R*2.2f+.02f; on[q]=near; todo[q]=act; if(!near){F s=v<0?-1.f:1.f;for(int c2=0;c2<B;c2++)for(int b=0;b<B;b++)for(int a=0;a<B;a++)g[id(i*B+a,j*B+b,k*B+c2)]=s;}
    else for(int c2=0;c2<B;c2++)for(int b=0;b<B;b++)for(int a=0;a<B;a++)g[id(i*B+a,j*B+b,k*B+c2)]=L.eval(lo+V(i*B+a,j*B+b,k*B+c2)*h,&act); });
  std::unordered_map<size_t,uint32_t> vm; vm.reserve(1<<18);
  for(int q=0;q<bx*by*bz;q++)if(on[q]){int I=q%bx,J=(q/bx)%by,K=q/bx/by;for(int c=0;c<B;c++)for(int b=0;b<B;b++)for(int a=0;a<B;a++){int i=I*B+a,j=J*B+b,k=K*B+c;if(i>=nx-1||j>=ny-1||k>=nz-1)continue;F v[8];int m=0;for(int s=0;s<8;s++){v[s]=g[id(i+(s&1),j+((s>>1)&1),k+(s>>2))];if(v[s]<0)m|=1<<s;}if(m==0||m==255)continue;V s;int n=0;
      for(int e0=0;e0<8;e0++)for(int ax=0;ax<3;ax++)if(!(e0>>ax&1)){int e1=e0|1<<ax;if((v[e0]<0)!=(v[e1]<0)){F t=v[e0]/(v[e0]-v[e1]);V p((e0&1),(e0>>1&1),(e0>>2));if(ax==0)p.x=t;else if(ax==1)p.y=t;else p.z=t;s+=p;n++;}}
      vm[id(i,j,k)]=M.p.size();M.p.push_back(lo+(V(i,j,k)+s*(1.f/n))*h);}}
  auto quad=[&](size_t a,size_t b,size_t c,size_t d,bool fl){auto A=vm.find(a),B2=vm.find(b),C=vm.find(c),D=vm.find(d);if(A==vm.end()||B2==vm.end()||C==vm.end()||D==vm.end())return;uint32_t q[4]={A->second,B2->second,C->second,D->second};if(fl)std::swap(q[1],q[3]);uint32_t T[6]={q[0],q[1],q[2],q[0],q[2],q[3]};M.t.insert(M.t.end(),T,T+6);};
  for(auto&kv:vm){size_t c=kv.first;int i=c%nx,j=(c/nx)%ny,k=c/nx/ny;bool s=g[c]<0;if(j&&k&&(g[id(i+1,j,k)]<0)!=s)quad(id(i,j-1,k-1),id(i,j,k-1),id(i,j,k),id(i,j-1,k),!s);if(i&&k&&(g[id(i,j+1,k)]<0)!=s)quad(id(i-1,j,k-1),id(i-1,j,k),id(i,j,k),id(i,j,k-1),!s);if(i&&j&&(g[id(i,j,k+1)]<0)!=s)quad(id(i-1,j-1,k),id(i,j-1,k),id(i,j,k),id(i-1,j,k),!s);}
  size_t N=M.p.size();M.n.resize(N);M.l.resize(N);M.ao.assign(N,1);
  par(N/256+1,[&](int b){for(size_t i=b*256u;i<min(N,(size_t)(b+1)*256);i++){ V c=M.p[i];vector<int> act;for(size_t m=0;m<L.ps.size();m++){F e=L.ps[m].d(c);if(e<(L.ps[m].sub?L.ps[m].k+.01f:L.ps[m].k+.02f))act.push_back(m);} F e=h*.5f;auto E=[&](V q){return L.eval(q,&act);};
      for(int it=0;it<2;it++){V n=norm(V(E(c+V(e,0,0))-E(c-V(e,0,0)),E(c+V(0,e,0))-E(c-V(0,e,0)),E(c+V(0,0,e))-E(c-V(0,0,e))));M.n[i]=n;c=c-n*clampf(E(c),-h*.5f,h*.5f);} M.p[i]=c;
      if(L.combOut){V cc;F fu;L.combAt(c,cc,fu);M.l[i]=cc*max(fu,.001f);}else M.l[i]=L.loc.to(c);}});
  return M; }
// ambient occlusion: step out along the normal and ask how crowded it is
inline void bakeAO(vector<Mesh>&ms,const vector<const Layer*>&ls){ for(auto&m:ms){size_t N=m.p.size();par(N/256+1,[&](int b){for(size_t i=b*256u;i<min(N,(size_t)(b+1)*256);i++){F o=0;F hs[4]={.012f,.035f,.08f,.16f},w[4]={.35f,.3f,.2f,.15f};for(int q=0;q<4;q++){V p=m.p[i]+m.n[i]*hs[q];F d=hs[q];for(auto*L:ls){for(auto&pr:L->ps)if(!pr.sub&&pr.fur>=0){F e=pr.d(p);if(e<d)d=e;}}o+=w[q]*clampf(1-d/hs[q],0,1.1f);}m.ao[i]=clampf(1-o,0.04f,1);}});} }

// cloth: a grid of points held by springs, pinned at the collar, falling over the body
struct Cloth{ int nx,ny;vector<V> p,q;vector<F> w;vector<F> rx,ry; V wind;F gust=0,spread=0;V mid;
  int id(int i,int j)const{return j*nx+i;}
  void step(const vector<const Layer*>&body,F dt,int it,int fr,F floorY=.006f,F margin=.012f){ for(size_t i=0;i<p.size();i++)if(w[i]>0){V v=(p[i]-q[i])*.985f;q[i]=p[i];F vj=sstep(.10f,.55f,(F)(i/nx)/(ny-1));V wd=wind*(.15f+.85f*vj)+V((p[i].x-mid.x)>0?spread:-spread,0,0)*vj;F g=gust*noise(p[i]*1.7f+V(fr*.011f,0,fr*.007f));p[i]+=v+(V(0,-9.8f,0)+wd*(1+g)+V(g,0,-g)*len(wd)*.35f)*(dt*dt);}
    auto con=[&](int a,int b,F r,F st){V d=p[b]-p[a];F l=len(d);if(l<1e-6f)return;F ws=w[a]+w[b];if(ws==0)return;V c=d*((l-r)/l/ws*st);p[a]+=c*w[a];p[b]-=c*w[b];};
    for(int k=0;k<it;k++){for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){int a=id(i,j);if(i+1<nx)con(a,id(i+1,j),rx[j],1);if(j+1<ny)con(a,id(i,j+1),ry[j],1);if(i+1<nx&&j+1<ny){F d=sqrtf(rx[j]*rx[j]+ry[j]*ry[j]);con(a,id(i+1,j+1),d,.25f);con(id(i+1,j),id(i,j+1),d,.25f);}if(i+3<nx)con(a,id(i+3,j),rx[j]*3,.02f);if(j+3<ny)con(a,id(i,j+3),ry[j]*3,.05f);}}
    par(p.size()/128+1,[&](int b){for(size_t i=b*128u;i<min(p.size(),(size_t)(b+1)*128);i++)if(w[i]>0){for(auto*L:body){F d=1e3;const Prim*bp=nullptr;for(auto&pr:L->ps)if(!pr.sub){F e=pr.d(p[i]);if(e<d){d=e;bp=&pr;}}if(bp&&d<margin){F e=.002f;V c=p[i];V n=norm(V(bp->d(c+V(e,0,0))-bp->d(c-V(e,0,0)),bp->d(c+V(0,e,0))-bp->d(c-V(0,e,0)),bp->d(c+V(0,0,e))-bp->d(c-V(0,0,e))));p[i]+=n*(margin-d);q[i]=mixv(q[i],p[i],.35f);}}if(p[i].y<floorY){p[i].y=floorY;q[i]=mixv(q[i],p[i],.5f);}}}); }
  Mesh out(std::string name,bool skipAO=false){Mesh m;m.name=name;m.simplify=.55f;m.p=p;m.n.assign(p.size(),V());m.l.resize(p.size());m.ao.assign(p.size(),1);for(int j=0;j+1<ny;j++)for(int i=0;i+1<nx;i++){uint32_t a=id(i,j),b=id(i+1,j),c=id(i+1,j+1),d=id(i,j+1);uint32_t T[6]={a,b,c,a,c,d};m.t.insert(m.t.end(),T,T+6);}
    for(size_t i=0;i<m.t.size();i+=3){V n=cross(p[m.t[i+1]]-p[m.t[i]],p[m.t[i+2]]-p[m.t[i]]);for(int k=0;k<3;k++)m.n[m.t[i+k]]+=n;}for(auto&n:m.n)n=norm(n);for(int j=0;j<ny;j++)for(int i=0;i<nx;i++)m.l[id(i,j)]=V((F)i/(nx-1),(F)j/(ny-1),0);return m;} };
inline void write(const char*fn,vector<Mesh>&ms){FILE*f=fopen(fn,"wb");uint32_t n=ms.size();fwrite(&n,4,1,f);for(auto&m:ms){char nm[24]={0};snprintf(nm,24,"%s",m.name.c_str());fwrite(nm,1,24,f);uint32_t h[2]={(uint32_t)m.p.size(),(uint32_t)m.t.size()};fwrite(h,4,2,f);fwrite(&m.simplify,4,1,f);fwrite(m.p.data(),12,h[0],f);fwrite(m.n.data(),12,h[0],f);fwrite(m.l.data(),12,h[0],f);fwrite(m.ao.data(),4,h[0],f);fwrite(m.t.data(),4,h[1],f);fprintf(stderr,"  %-10s %7u v %7u t\n",nm,h[0],h[1]/3);}fclose(f);}
