"""Builds one of Broadside's sailing warships: hull lofted from section curves, gun ports, stern,
head, decks, spars and rigging. Metres; +x bow, +y up, +z starboard; waterline y=0.

    python build-ship.py <first|second|frigate|sloop|brig> <output folder>

Writes <class>.vb, .ib and .ln (packed vertices, indices, ropes) and <class>.json for pack.mjs. See
README.md for what it needs. The shapes come from the owner's own ship generator, written for
another project; the sloop, the brig, the port numbers and the spar groups were added here.

Every vertex carries a spar group: 0 hull, 1-3 the masts, 4-15 their yards (4 a mast, lowest
first), 16 spanker gaff and boom, 17 bowsprit. Vertices of a gun port also carry the port's number
and a kind: 1 barrel, 2 open lid, 3 closed lid, 4 the opening itself."""
import sys, json, numpy as np, trimesh
from skimage import measure
from scipy.ndimage import gaussian_filter1d
cls,OUT=sys.argv[1:3]; rng=np.random.default_rng(12)
C=dict(
 first=dict(L=57.,B=15.8,D=7.2,rows=[(1.9,15,.50),(4.15,14,.47),(6.35,15,.44)],qd=8.45,waist=7.75,fc=9.0,quarter=9.75,poop=11.5,mast=1.07,guns_q=6,tiers=3,x_poop=-19.5,wale=[(.55,1.12,.15),(3.05,3.35,.10),(5.25,5.55,.09)]),
 second=dict(L=51.,B=14.2,D=6.6,rows=[(1.85,14,.50),(4.15,14,.46)],qd=6.25,waist=5.55,fc=6.85,quarter=7.55,poop=9.25,mast=1.09,guns_q=6,tiers=2,x_poop=-18.,wale=[(.5,1.05,.15),(3.0,3.32,.10)]),
 frigate=dict(L=43.,B=11.5,D=5.4,rows=[(2.35,14,.44)],qd=4.35,waist=3.75,fc=4.95,quarter=5.55,poop=None,mast=1.12,guns_q=5,tiers=1,x_poop=None,wale=[(.75,1.25,.13)]),
 sloop=dict(L=35.,B=9.6,D=4.3,rows=[(1.9,10,.38)],qd=3.5,waist=3.0,fc=4.0,quarter=4.4,poop=None,mast=1.12,guns_q=3,tiers=1,x_poop=None,wale=[(.5,.95,.11)],rise=1.75,deck_guns=4),
 brig=dict(L=29.,B=8.4,D=3.7,rows=[(1.7,8,.36)],qd=3.15,waist=2.65,fc=3.5,quarter=3.9,poop=None,mast=1.12,guns_q=2,tiers=1,x_poop=None,wale=[(.4,.8,.10)],rise=1.6,deck_guns=3))[cls]
BIG=C['tiers']>1; FIT=min(1.,C['L']/43)   # FIT shrinks deck fittings on the small classes
L,B,D=C['L'],C['B'],C['D']; Htop=(C['poop'] or C['quarter']); X0=.07*L
XB,XF=-.075*L,.27*L                     # breaks of quarterdeck and forecastle
XP=C['x_poop']
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def sheer(x): u=np.asarray(x,float)/(L/2); return np.where(u<0,1.35,.85)*u*u*(L/57)
def rail(x):
    x=np.asarray(x,float); y=C['waist']+(C['quarter']-C['waist'])*(1-sm(XB-1.0,XB+.5,x))+(C['fc']-C['waist'])*sm(XF-.4,XF+.9,x)
    if XP: y=y+(C['poop']-C['quarter'])*(1-sm(XP-.9,XP+.4,x))
    return y
Hf=C['fc']+1.0
def stem(y):                             # stem profile
    t=np.clip((y+D)/(D+Hf),0,1); return L/2-.105*L*(1-t)**2.3
def stern(y):                            # stern profile: post, counter, galleries
    y=np.asarray(y,float); y1=C['rows'][0][0]+.75
    return np.where(y<y1,-L/2+1.4+.10*(y1-y)*.6,-L/2+1.4-1.25*sm(y1,y1+1.0,y)-.21*np.maximum(y-y1-.7,0))
def half(x,y):                           # half breadth at x and height above the sheer line
    x=np.asarray(x,float);y=np.asarray(y,float)
    h=np.clip((y+D*.15)/(Htop*.62+D*.15),0,1)
    xb,xs=stem(y),stern(y)
    f=np.clip((x-X0)/(xb-X0),0,1); a=np.clip((X0-x)/(X0-xs),0,1)
    n=2.0+1.9*h; m=1.28+.72*h; pf=(1-f**n)**(1/m)
    wt=.05+.63*sm(-.3,C['rows'][0][0]+1.6,y); n2=2.5+1.1*h; pa=1-(1-wt)*a**n2
    p=np.where(x>X0,pf,pa); yw=1.1
    s=np.clip((yw-y)/(D+yw),0,1); fine=2.7-1.1*np.maximum(a,f)**2; low=(1-s**fine)**(1/1.9)
    t=np.clip((y-yw)/(Htop-yw),0,1); up=1-.185*t**1.25*(1-.55*f**2)
    return B/2*p*np.where(y<yw,low,up)
def bump(y):                             # wales and mouldings stand proud of the planking
    d=0.
    for a,b,h in C['wale']: d=d+h*sm(a-.05,a+.03,y)*(1-sm(b-.03,b+.05,y))
    for r in C['rows']: d=d+.045*(np.exp(-((y-r[0]-.86)/.05)**2)+np.exp(-((y-r[0]+.86)/.05)**2))
    return d
def surf(x,y,s=1):                       # outer skin point; y measured from the sheer line
    b=half(x,y)+bump(np.asarray(y,float))*np.clip(half(x,y)/.6,0,1)
    return np.stack(np.broadcast_arrays(np.asarray(x,float),np.asarray(y,float)+sheer(x),b*s),-1)
def frame(x,y,s):
    e=.05; p=surf(x,y,s); tx=surf(x+e,y,s)-surf(x-e,y,s); ty=surf(x,y+e,s)-surf(x,y-e,s)
    tx/=np.linalg.norm(tx); n=np.cross(tx,ty)*-s*-1; n=n/np.linalg.norm(n)
    if n[2]*s<0:n=-n
    ty=np.cross(n,tx); ty=ty if ty[1]>0 else -ty; return p,tx,ty/np.linalg.norm(ty),n
# ---------------------------------------------------------------- mesh store
V=[];N_=[];COL=[];MAT=[];UV=[];GRP=[];TAG=[];F=[];nv=0
hexc=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])**2.2
K=dict(black=hexc('#1b1a19'),ochre=hexc('#c08a3a'),deck=hexc('#b39a74'),red=hexc('#7a2418'),gold=hexc('#c9962f'),copper=hexc('#5f5a40'),oak=hexc('#7d5a36'),dark=hexc('#070605'),iron=hexc('#1f1f21'),spar=hexc('#9a6c38'),sparb=hexc('#201d1b'),white=hexc('#cfc8b8'),glass=hexc('#ffc070'),ham=hexc('#b7ab93'),rope=hexc('#3c3024'),blue=hexc('#27405e'),cream=hexc('#d8caa8'))
def add(v,f,col,rough=.7,metal=0,plank=0,spec=0,uv=None,g=0,flat=False,port=0,kind=0):
    global nv
    v=np.asarray(v,float).reshape(-1,3); f=np.asarray(f,int).reshape(-1,3)
    col=np.broadcast_to(np.asarray(K[col] if isinstance(col,str) else col,float),v.shape).copy()
    uv=np.zeros((len(v),2)) if uv is None else np.asarray(uv,float).reshape(-1,2)
    m=np.zeros((len(v),4)); m[:,0]=metal;m[:,1]=rough;m[:,2]=plank;m[:,3]=spec
    if flat: ix=f.ravel(); v,col,uv,m=v[ix],col[ix],uv[ix],m[ix]; f=np.arange(len(ix)).reshape(-1,3)
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); n=np.zeros_like(v)
    for k in range(3): np.add.at(n,f[:,k],fn)
    n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    ok=np.linalg.norm(fn,axis=1)>1e-9
    V.append(v);N_.append(n);COL.append(col);MAT.append(m);UV.append(uv);GRP.append(np.full(len(v),g));TAG.append(np.tile([port,kind],(len(v),1)));F.append(f[ok]+nv);nv+=len(v)
def gridf(a,b,flip=False,wrapb=False):
    i=np.arange(a*b).reshape(a,b); 
    if wrapb: i=np.concatenate([i,i[:,:1]],1)
    p,q,r,s=i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel()
    f=np.concatenate([np.stack([p,q,r],1),np.stack([p,r,s],1)]); return f[:,::-1] if flip else f
def grid(P,col,flip=False,**k):
    a,b=P.shape[:2]
    if not isinstance(col,str) and np.ndim(col)==3: col=np.reshape(col,(-1,3))
    if k.get('uv') is not None: k['uv']=np.reshape(k['uv'],(-1,2))
    add(P.reshape(-1,3),gridf(a,b,flip),col,**k)
def tube(p,r,col,n=8,cap=True,**k):
    p=np.asarray(p,float); r=np.broadcast_to(np.asarray(r,float),(len(p),)); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)
    up=np.array([0,1.,0]) if abs(t[0][1])<.9 else np.array([1.,0,0]); a=np.cross(t[0],up);a/=np.linalg.norm(a); R=[]
    for i in range(len(p)):
        a=a-t[i]*a.dot(t[i]); a/=np.linalg.norm(a); b=np.cross(t[i],a); th=np.arange(n)/n*2*np.pi
        R.append(p[i]+r[i]*(np.cos(th)[:,None]*a+np.sin(th)[:,None]*b))
    v=np.array(R); s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))])
    uv=np.stack(np.broadcast_arrays((s/6)[:,None],np.arange(n)[None]/n*.5),-1)
    f=gridf(len(p),n,True,True); v=v.reshape(-1,3); uv=uv.reshape(-1,2)
    add(v,f,col,uv=uv,**k)
    if cap:
        for e,fl in((0,True),(len(p)-1,False)):
            ring=v[e*n:(e+1)*n]; add(np.vstack([ring,ring.mean(0)]),[[i,(i+1)%n,n] if fl==False else [(i+1)%n,i,n] for i in range(n)],col,**k)
def lathe(prof,o,ax,col,n=12,**k):       # prof: (distance along axis, radius)
    ax=np.asarray(ax,float);ax/=np.linalg.norm(ax); o=np.asarray(o,float); u=np.cross(ax,[0,1.,0] if abs(ax[1])<.9 else [1.,0,0]);u/=np.linalg.norm(u);w=np.cross(ax,u)
    th=np.arange(n)/n*2*np.pi; v=np.array([o+ax*d+r*(np.cos(th)[:,None]*u+np.sin(th)[:,None]*w) for d,r in prof])
    add(v.reshape(-1,3),gridf(len(prof),n,True,True),col,**k)
BX=np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])*.5
BF=np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[1,2,6],[1,6,5],[0,4,7],[0,7,3]])
def box(c,s,col,ax=None,**k):            # ax: rows are the box's own axes
    v=BX*np.asarray(s,float); ax=np.eye(3) if ax is None else np.asarray(ax); v=np.asarray(c)+v@ax
    f=BF if np.linalg.det(ax)>0 else BF[:,::-1]
    uv=np.stack([(BX[:,0]*s[0]+BX[:,2]*s[2])/8,(BX[:,1]*s[1]+BX[:,2]*s[2])/2],1); add(v,f,col,uv=uv,flat=True,**k)
def ell(c,r,col,n=10,ax=None,**k):
    th=np.linspace(0,np.pi,n);ph=np.arange(2*n)/(2*n)*2*np.pi
    P=np.stack([np.sin(th)[:,None]*np.cos(ph),np.cos(th)[:,None]*np.ones(2*n),np.sin(th)[:,None]*np.sin(ph)],-1)*np.asarray(r)
    if ax is not None:P=P@np.asarray(ax)
    add((P+c).reshape(-1,3),gridf(n,2*n,True,True),col,**k)
def spiral(c,ax,ay,size,turn,col='gold',r=.05,sgn=1,**k):
    t=np.linspace(0,1,26); a=t*turn*2*np.pi; R=size*(1-t)**1.1
    p=np.asarray(c)+(R*np.cos(a))[:,None]*np.asarray(ax)*sgn+(R*np.sin(a))[:,None]*np.asarray(ay)
    tube(p,r*(1-.55*t),col,6,metal=.85,rough=.38,**k); ell(p[-1],[r*1.5]*3,col,5,metal=.85,rough=.38,**k)
GOLD=dict(metal=.85,rough=.36)
# ---------------------------------------------------------------- hull skin
st=np.unique(np.concatenate([np.linspace(-L/2-2.4,L/2,190),XB+np.linspace(-1.3,.8,14),XF+np.linspace(-.6,1.1,12)]+([XP+np.linspace(-1.2,.6,12)] if XP else [])))
lev=[-D,-D+.25]+list(np.linspace(-D+.7,-.25,14))+list(np.arange(0,Htop+.01,.16))
for a,b,h in C['wale']: lev+= [a-.05,a+.03,b-.03,b+.05]
for r in C['rows']: lev+=[r[0]+s*.86+o for s in(-1,1) for o in(-.07,0,.07)]
lev=np.unique(np.round(lev,3)); ys=lev
def paint(y,x):
    c=np.broadcast_to(K['black'],y.shape+(3,)).copy(); sp=np.zeros(y.shape)
    for r in C['rows']:
        m=np.abs(y-r[0])<.80; c[m]=1; sp[m]=.5
    m=(y>C['waist']-.05)&(y>C['rows'][-1][0]+1.0)&(y<rail(x)-.35)&(y<rail(x)); 
    m2=np.abs(y-C['qd'])<.6; q=m&m2; c[q]=1; sp[q]=.5
    m=y+sheer(x)<.28; c[m]=K['copper']; sp[m]=0
    return c,sp
RAMP=np.linspace(0,1,150)
for s in(1,-1):
    # columns follow stem and stern at every height, so the ends are clean curves
    u=np.sort(np.unique(np.concatenate([.5-.5*np.cos(np.pi*RAMP)*(.35)+(RAMP-.5)*.65,[]])))
    Xmid=-L/2+u*L
    top=lambda x:rail(x)
    xx=np.zeros((len(u),len(ys)));yy=np.zeros_like(xx)
    for j,y in enumerate(ys):
        a,b=stern(y),stem(y); x=a+(b-a)*u
        # snap columns to break lines
        for br in [XB,XF]+([XP] if XP else []):
            k=np.argmin(np.abs(x-br)); 
        xx[:,j]=x; yy[:,j]=np.minimum(y,top(x))
    # recompute x for clipped rows so the columns stay vertical there
    P=surf(xx,yy,s); c,sp=paint(yy,xx)
    uv=np.stack([xx/12,(yy)/2.24],-1); cop=(yy+sheer(xx)<.28)
    P=P.reshape(-1,3); f=gridf(len(u),len(ys),s<0)
    add(P,f,c.reshape(-1,3),rough=.62,plank=1,uv=uv.reshape(-1,2))
    MAT[-1][:,3]=sp.ravel(); MAT[-1][:,1]=np.where(cop.ravel(),.55,.6); MAT[-1][:,0]=np.where(cop.ravel(),.35,0)
# ---------------------------------------------------------------- decks and bulwarks
DK=C['rows'][-1][0]-.80; QD=DK+C.get('rise',2.05); PD=QD+2.0
def inner(x,y): return np.maximum(half(x,y)-.32,.02)
def deck(xa,xb,y,zi=None,col='deck'):
    x=np.linspace(xa,xb,max(4,int((xb-xa)/1.0))); w=inner(x,np.full_like(x,y))
    for lo,hi in ([(-1,1)] if zi is None else [(-1,'i'),('i',1)]):
        z0=-w if lo==-1 else np.full_like(x,zi); z1=w if hi==1 else np.full_like(x,-zi)
        t=np.linspace(0,1,13); z=z0[:,None]*(1-t)+z1[:,None]*t
        yv=y+sheer(x)[:,None]+.16*(1-(z/np.maximum(w[:,None],.1))**2)
        P=np.stack([np.repeat(x[:,None],13,1),yv,z],-1); grid(P,col,True,rough=.85,plank=.8,uv=np.stack([P[...,0]/11,P[...,2]/1.5],-1))
xs_=float(stern(QD))+.25
deck(xs_,XF+1,DK); deck(xs_,XB,QD); deck(XF,float(stem(QD))-.5,QD); deck(XB-.2,XF+.2,QD,zi=B*.255)
if XP: deck(xs_,XP,PD)
x=np.concatenate([np.linspace(-L/2+.8,L/2-1.2,170),XB+np.linspace(-1.2,.7,14),XF+np.linspace(-.5,1.,12)]+([XP+np.linspace(-1.1,.5,12)] if XP else [])); x.sort()
for s in(1,-1):
    R=rail(x); lo=np.full_like(x,DK-.1); lo=np.where((x<XB),QD-.1,lo); lo=np.where(x>XF,QD-.1,lo)
    if XP: lo=np.where(x<XP,PD-.1,lo)
    t=np.linspace(0,1,7); y=lo[:,None]*(1-t)+(R[:,None])*t; X=np.repeat(x[:,None],7,1)
    P=surf(X,y,s); P[...,2]=s*np.maximum(half(X,y)-.30,.02); grid(P,'ochre',s>0,rough=.7,plank=1,spec=.5 if False else 0,uv=np.stack([X/12,y/2.24],-1))
    # cap rail
    o=surf(x,R,1)[:,2]+.10; q=np.maximum(half(x,R)-.38,.0); yy=R+sheer(x)
    ring=np.stack([np.stack([x,yy+dy,s*z],-1) for dy,z in((-.02,q),(.10,q),(.14,(o+q)/2),(.10,o),(-.02,o))],1); grid(ring,'black',s>0,rough=.5)
# hammocks in the nettings
def hammocks(xa,xb,s,y0):
    n=int((xb-xa)/.055); xx=np.linspace(xa,xb,n); b=np.abs(np.sin((xx-xa)*np.pi/.42))**.45; y=rail(xx)+sheer(xx)+.14
    z=s*(half(xx,rail(xx))-.14); th=np.linspace(-.35,np.pi+.35,9); r=.17+.09*b
    P=np.stack([np.repeat(xx[:,None],9,1),y[:,None]+.16+(r*1.35)[:,None]*np.sin(th),z[:,None]+(r)[:,None]*np.cos(th)],-1)
    tint=K['ham']*(.86+.2*rng.random((n,1)))*np.ones((n,3)); idx=((xx-xa)/.42).astype(int); tint=K['ham'][None]*(.78+.34*rng.random(idx.max()+1))[idx][:,None]*(.55+.45*b[:,None])
    grid(P,np.repeat(tint[:,None],9,1),False,rough=.95)
    for q in np.arange(xa,xb,1.6): box([q,float(rail(q)+sheer(q))+.35,s*float(half(q,rail(q))-.36)],[.05,.6,.05],'iron',rough=.5,metal=.5)
for s in(1,-1):
    hammocks(XB+.9,XF-.7,s,0)
    hammocks((XP or -L/2+3)+1.0,XB-1.4,s,0)
# ---------------------------------------------------------------- ports and guns
muz=[]; prof=[(-.35,.23),(0,.225),(.05,.25),(.12,.21),(.75,.185),(.80,.215),(.86,.185),(1.25,.165),(1.32,.20),(1.42,.215),(1.47,.19),(1.48,.10),(1.38,.09),(1.30,.0)]
def port(xp,y,h,s,tier,lid=True,k=1.):
    n_=len(muz)+1; p,tx,ty,n=frame(xp,y,s); ax=np.stack([tx,ty,n]); w=h*2
    box(p+n*.012,[w,w,.02],'dark',ax,rough=1,port=n_,kind=4)
    for q,sz in((ty*(h+.05),[w+.2,.10,.12]),(-ty*(h+.05),[w+.2,.10,.12]),(tx*(h+.05),[.10,w,.12]),(-tx*(h+.05),[.10,w,.12])): box(p+q+n*.03,sz,'black',ax,rough=.55)
    if lid:
        a=np.radians(98+rng.normal()*5); d=ty*-np.cos(a)+n*np.sin(a); e=np.cross(tx,d); hinge=p+ty*(h+.13)+n*.08; t_=dict(port=n_,kind=2)
        axl=np.stack([tx,d,e]); c=hinge+d*h
        box(c,[w+.04,w+.04,.07],'red',axl,rough=.6,**t_); up=e if e[1]>0 else -e
        box(c+up*.045,[w+.06,w+.06,.035],'black',axl,rough=.55,**t_)
        for t in(-.6,.6): box(c+up*.07+tx*t*h,[.07,w,.02],'iron',axl,metal=.5,rough=.5,**t_)
        if BIG and tier==0:                # the lowest tier is shut in heavy seas
            t_=dict(port=n_,kind=3); box(p+n*.09,[w+.06,w+.06,.09],'black',ax,rough=.55,**t_)
            for t in(-.6,.6): box(p+n*.145+tx*t*h,[.07,w,.02],'iron',ax,metal=.5,rough=.5,**t_)
    r=[(d*k*1.0,rr*k) for d,rr in prof]; lathe(r,p-n*.1-ty*h*.15,n,'iron',12,metal=.65,rough=.42,port=n_,kind=1)
    muz.append([*(p+n*1.45*k-ty*h*.15),s,tier])
span=[-.405*L,.385*L]
for i,(y,n,h) in enumerate(C['rows']):
    xsn=np.linspace(span[0],span[1],n)+(i%2)*(span[1]-span[0])/(n-1)*.5; xsn=xsn[xsn<.40*L]
    for xp in xsn:
        for s in(1,-1): port(xp,y,h,s,i,k=(1-.06*i)*h/(C['rows'][0][2]) if BIG else h/.44)
for xp in np.linspace(XB-2.2,-L/2+7.2*FIT,C['guns_q']):
    for s in(1,-1): port(xp,C['qd'],.40*FIT**.5,s,len(C['rows']),lid=False,k=.8*FIT)
# deck guns inside the waist
def gun(x,z,s,y):
    o=np.array([x,y+.62,z]); lathe([(d*.95,r) for d,r in [(-1.5,.0),(-1.47,.09),(-1.38,.10),(-1.33,.06),(-1.28,.26)]+[(q-.95 if False else q,r) for q,r in prof]],o,[0,.03,s],'iron',12,metal=.65,rough=.42)
    for e in(-1,1): box([x+e*.24,y+.33,z-s*.65],[.13,.42,1.45],'ochre',rough=.7,plank=.4)
    box([x,y+.28,z-s*.6],[.42,.12,1.3],'ochre',rough=.7)
    for e in(-1,1):
        for q in(-.15,-1.2): lathe([(-.07,0),(-.07,.17),(.07,.17),(.07,0)],[x+e*.36,y+.17,z+s*q],[1,0,0],'iron',10,rough=.7)
for xp in np.linspace(XB+2.0,XF-2.,C.get('deck_guns',5)):
    for s in(1,-1):
        yy=DK; gun(xp,s*(float(inner(xp,yy))-1.15),s,yy+float(sheer(xp))+.05)
# ---------------------------------------------------------------- stern
def sface(t,y,out=0.):                   # t in -1..1 across the stern
    t=np.asarray(t,float); y=np.asarray(y,float); x=stern(y); w=half(x+.02,y)+.05
    return np.stack(np.broadcast_arrays(x-.75*(1-t*t)-out,y+sheer(x)+.30*(1-t*t)*sm(1,6,y),t*w),-1)
ytop=float(rail(-L/2))+.15; ybot=C['rows'][0][0]-.6
yl=np.linspace(ybot-1.8,ytop,56); tl=np.linspace(-1,1,41)
P=sface(tl[None],yl[:,None]); col=np.broadcast_to(K['black'],P.shape).copy(); grid(P,col,True,rough=.5,plank=.6,uv=np.stack([P[...,2]/12,P[...,1]/2.24],-1))
# arched taffrail
t=np.linspace(-1,1,61); arch=ytop+1.35*(1-np.abs(t)**2.4)**.8
A=np.stack([sface(t,np.full_like(t,ytop),o)+np.stack([0*t,(arch-ytop)*f,0*t],-1) for f,o in((0,0),(.5,.02),(1,.05),(1,-.35),(0,-.35))],1); grid(A,'black',False,rough=.5)
e=sface(t,np.full_like(t,ytop),.02)+np.stack([0*t,arch-ytop+.03,0*t],-1); tube(e,.13,'gold',8,**GOLD)
tiers=[]; ty0=C['rows'][-1][0]+.1 if cls!='first' else C['rows'][1][0]+.05
for i in range(C['tiers']): tiers.append(ty0+i*(2.15 if BIG else 2.0))
if not BIG: tiers=[C['rows'][0][0]+1.0]
def window(p,ax,w,h,pane=(3,4)):
    tx,ty,n=ax
    box(p+n*.03,[w,h,.03],'glass',ax,rough=.12,spec=1)
    for q,sz in((ty*h/2,[w+.16,.09,.14]),(-ty*h/2,[w+.16,.09,.16]),(tx*w/2,[.08,h,.12]),(-tx*w/2,[.08,h,.12])): box(p+q+n*.06,sz,'cream',ax,rough=.5)
    for i in range(1,pane[0]): box(p+tx*(i/pane[0]-.5)*w+n*.06,[.03,h,.04],'cream',ax,rough=.5)
    for i in range(1,pane[1]): box(p+ty*(i/pane[1]-.5)*h+n*.06,[w,.03,.04],'cream',ax,rough=.5)
def sframe(t,y,out=0):
    p=sface(t,y,out); tx=sface(t+.02,y)-sface(t-.02,y); tx/=np.linalg.norm(tx); tv=sface(t,y+.05)-sface(t,y-.05); tv/=np.linalg.norm(tv); n=np.cross(tx,tv)
    if n[0]>0:n=-n
    return p,(tx,tv,n)
nw=dict(first=9,second=8,frigate=6,sloop=5,brig=4)[cls]
for i,y in enumerate(tiers):
    ts=(np.arange(nw)+.5)/nw*2-1; ts*=.90; dw=float(half(stern(y),y))*2*.9/nw
    for tq in ts:
        p,ax=sframe(tq,y); window(p,ax,dw*.66,1.18)
    for tq in np.linspace(-.9,.9,nw+1):
        p,ax=sframe(tq,y); box(p+ax[2]*.09,[.13,1.35,.12],'gold',np.stack(ax),**GOLD); ell(p+ax[2]*.13+ax[1]*.70,[.11,.11,.11],'gold',6,**GOLD)
    for dy,r,c in((.88,.10,'gold'),(1.0,.13,'ochre'),(-.85,.12,'ochre'),(-.97,.07,'gold')):
        tube(sface(np.linspace(-1.02,1.02,31),np.full(31,y+dy),.06),r,c,8,**(GOLD if c=='gold' else dict(rough=.55)))
if C['tiers']>1:                          # open walk with balusters
    y=tiers[1]-.98; q=np.linspace(-.93,.93,41); a=sface(q,np.full(41,y),.05);b=sface(q,np.full(41,y),.05); out=1.0*(1-np.abs(q)**6)
    b[:,0]-=out; S=np.stack([a+[0,.0,0],b+[0,.0,0],b+[0,-.16,0],a+[0,-.32,0]],1); grid(S,'black',False,rough=.6)
    tube(b+[0,.80,0],.075,'gold',8,**GOLD); tube(b+[0,.06,0],.06,'gold',6,**GOLD)
    for k in np.linspace(0,40,46):
        i0=int(k);fr=k-i0; pb=b[i0]*(1-fr)+b[min(i0+1,40)]*fr
        lathe([(0,.045),(.12,.045),(.2,.085),(.34,.06),(.52,.035),(.66,.055),(.74,.045)],pb+[0,.05,0],[0,1,0],'cream',7,rough=.55)
# taffrail carving: arms, scrolls, two reclining figures
p,ax=sframe(0.,ytop,.05); zz=np.array([0,0,1.]);yy=np.array([0,1.,0]); w=float(half(stern(ytop),ytop))
c0=np.array([p[0]-.12,p[1]+.45,0]); ell(c0,[.16,.62,.50],'gold',10,**GOLD); ell(c0+[-.10,0,0],[.12,.46,.36],'blue',10,rough=.4)
for sgn in(-1,1):
    box(c0+[-.2,.0,0],[.05,.75,.07],'gold',**GOLD); box(c0+[-.2,.08,0],[.05,.07,.6],'gold',**GOLD)
    spiral(c0+[-.05,.0,sgn*1.15],zz*sgn,yy,.52,1.6); spiral(c0+[-.03,-.15,sgn*2.0],zz*sgn,-yy,.46,1.5); spiral(c0+[0,-.3,sgn*2.8],zz*sgn,yy,.36,1.5)
    for k,(dz,dy,rr) in enumerate([(.62,.55,.16),(.75,.30,.20),(1.0,.12,.17)]): ell(c0+[-.05,dy,sgn*dz],[rr*.8,rr*1.1,rr],'gold',8,**GOLD)
for y in ([tiers[0]-1.55,tiers[0]-1.95] if BIG else [tiers[0]-1.35]):
    for q in np.linspace(-.82,.82,9 if BIG else 7):
        p,ax=sframe(q,y,.02); spiral(p,ax[0]*(1 if q>=0 else -1),ax[1],.30,1.35,r=.04)
if BIG: # chase ports in the counter
    for q in(-.45,.45):
        p,ax=sframe(q,ybot+.15); box(p+ax[2]*.03,[.9,.8,.05],'dark',np.stack(ax),rough=1)
def lantern(c,s=1.):
    c=np.asarray(c,float); lathe([(0,.05),(.12*s,.16*s),(.2*s,.20*s),(.24*s,.20*s)],c,[0,1,0],'gold',8,**GOLD)
    lathe([(.24*s,.18*s),(.8*s,.27*s)],c,[0,1,0],'glass',8,spec=1,rough=.1)
    for a in np.arange(8)/8*2*np.pi: 
        d=np.array([np.cos(a),0,np.sin(a)]); tube([c+[0,.24*s,0]+d*.185*s,c+[0,.8*s,0]+d*.275*s],.018*s,'gold',4,**GOLD)
    lathe([(.8*s,.30*s),(.86*s,.30*s),(1.0*s,.17*s),(1.08*s,.10*s),(1.16*s,.10*s),(1.24*s,.03*s),(1.34*s,.0)],c,[0,1,0],'gold',8,**GOLD)
xt=float(stern(ytop)); yt=ytop+float(sheer(-L/2))
for z,h,s in ([(0,1.75,1.15),(-w*.72,1.0,.95),(w*.72,1.0,.95)] if BIG else [(0,1.7*FIT,.95*FIT)]):
    lantern([xt-1.0,yt+h,z],s); tube([[xt-.5,yt+h-.75,z],[xt-.85,yt+h-.5,z],[xt-1.0,yt+h+.02,z]],.05,'iron',6,metal=.6,rough=.5)
# quarter galleries
for s in(1,-1):
    y0,y1=tiers[0]-1.7,tiers[-1]+1.75; ln=4.6 if BIG else 3.4*FIT
    yq=np.linspace(y0,y1,44); tq=np.linspace(0,1,25)
    def qg(t,y,o=0):
        x=stern(y)+.0+ln*t*np.clip(.55+.45*np.sin(np.pi*np.clip((y-y0)/(y1-y0),0,1))**.4,0,1); w=1.05*np.clip(np.sin(np.pi*np.clip((y-y0)/(y1-y0),0,1)),0,1)**.42*np.clip(1-t,0,1)**.42*np.clip(1.15,0,1)
        q=surf(x,y,s); q=q+np.stack(np.broadcast_arrays(0*x,0*x,s*(w+o)),-1); return q
    P=qg(tq[None],yq[:,None]); grid(P,'black',s>0,rough=.5,plank=.5,uv=np.stack([P[...,0]/12,P[...,1]/2.24],-1))
    a=qg(np.array(0.),yq); b=surf(stern(yq),yq,s); b[:,2]*=.9; grid(np.stack([a,b],1),'black',s<0,rough=.5)
    for y in tiers:
        for t_ in(.12,.36,.60):
            p=qg(np.array(t_),np.array(y)); tx=qg(np.array(t_+.03),np.array(y))-qg(np.array(t_-.03),np.array(y)); tx/=np.linalg.norm(tx); tv=qg(np.array(t_),np.array(y+.05))-qg(np.array(t_),np.array(y-.05)); tv/=np.linalg.norm(tv); n=np.cross(tx,tv); n=n if n[2]*s>0 else -n
            window(p,(tx,tv,n),.72,1.12,(3,4))
        for dy,r,c in((.88,.09,'gold'),(1.0,.12,'ochre'),(-.85,.11,'ochre'),(-.97,.06,'gold')): tube(qg(np.linspace(0,.96,22),np.full(22,y+dy),.04),r,c,8,**(GOLD if c=='gold' else dict(rough=.55)))
    for k in range(5):
        y=tiers[0]-1.35; p=qg(np.array(.1+.17*k),np.array(y),.03); spiral(p,np.array([1.,0,0]),np.array([0,1.,0]),.26,1.3,r=.035)
# rudder
R=np.array([[-L/2+1.35,-D+.1],[-L/2+1.35,C['rows'][0][0]+.2],[-L/2+.5,C['rows'][0][0]+.2],[-L/2+.35,1.2],[-L/2-.5,-.6],[-L/2-.9,-D+.1]])
def plate(poly,z0,z1,col,**k):
    poly=np.asarray(poly,float); n=len(poly); c=poly.mean(0); v=np.vstack([np.c_[poly,np.full(n,z0)],np.c_[poly,np.full(n,z1)]])
    import mapbox_earcut as me
    tri=me.triangulate_float64(poly,np.array([n])).reshape(-1,3); a=poly[tri[0][1]]-poly[tri[0][0]];b=poly[tri[0][2]]-poly[tri[0][0]]
    if a[0]*b[1]-a[1]*b[0]<0: tri=tri[:,::-1]
    ar=sum(poly[i][0]*poly[(i+1)%n][1]-poly[(i+1)%n][0]*poly[i][1] for i in range(n)); f=[*(tri+n).tolist(),*tri[:,::-1].tolist()]
    for i in range(n):
        j=(i+1)%n; q=[[i,j,j+n],[i,j+n,i+n]]; f+= q if ar>0 else [r[::-1] for r in q]
    add(v,f,col,uv=np.c_[v[:,0]/12,v[:,1]/2.24],flat=True,**k)
plate(R+[0,0],-.28,.28,'copper',rough=.6,plank=.6,metal=.3)
# ---------------------------------------------------------------- head of the ship
yb=C['rows'][-1][0]+.35 if cls!='first' else C['rows'][1][0]+1.35
hx=float(stem(yb)); sh=float(sheer(L/2)); reach=.088*L
t=np.linspace(0,1,24)
upc=np.c_[hx-.5+(reach+.6)*t,yb+sh-1.25+1.75*t**2.2]; loc=np.c_[hx+.12+reach*t**.62*np.clip(1,0,1),-1.6+(yb+sh+1.7)*t**1.55-.9*np.sin(np.pi*t)*.3]
sx=stem(np.linspace(-1.8,yb-1.0,14)); inn=np.c_[sx-.35,np.linspace(-1.8,yb-1.2,14)+sh*.9]
poly=np.vstack([loc,upc[::-1]*[1,1],inn[::-1]]); plate(poly,-.22,.22,'black',rough=.55,plank=.5)
tube(np.c_[loc,0*t],.24,'black',8,rough=.55)
for s in(1,-1):
    for k,(ya,dz,c) in enumerate([(0.05,1.0,'gold'),(-.75,.9,'ochre'),(-1.5,.75,'gold')]):
        a=surf(L/2-3.1+.35*k,yb+ya,s); q=t[:,None]; e=np.array([hx+reach*.93-.15*k,yb+sh+.35-.42*k,s*.20]); m=np.array([hx+.4,yb+sh-.95+ya*.75,s*(1.55*dz)])
        p=(1-q)**2*(a+[0,0,s*.08])+2*q*(1-q)*m+q*q*e; tube(p,.13-.05*t,c,8,**(GOLD if c=='gold' else dict(rough=.5)))
        if k==0: top_=p
        if k==2: low_=p
    for i in range(3,22,3): tube([top_[i],(top_[i]+low_[i])/2+[0,0,s*.12],low_[i]],[.07,.06,.05],'black',6,rough=.5)
    # cathead with anchor
    xa=L/2-4.6*FIT; o=surf(xa,rail(xa)-.2,s); d=np.array([.45,.22,s*.86]); d/=np.linalg.norm(d); tube([o-d*1.2,o+d*2.2],.19,'black',4,rough=.6); 
    q=o+d*2.0+np.array([0,-.35,0]); an=FIT; tube([q,q+[0,-3.2*an,0]],[.09,.13],'iron',8,metal=.6,rough=.55)
    ar=np.linspace(-1,1,13); tube(np.c_[q[0]+ar*1.25*an,q[1]-3.25*an+.75*an*np.abs(ar)**1.7,np.full(13,q[2])],.12-.05*np.abs(ar),'iron',8,metal=.6,rough=.55)
    for g_ in(-1,1): ell([q[0]+g_*1.1*an,q[1]-2.72*an,q[2]],[.10,.30,.26],'iron',6,metal=.6,rough=.55)
    tube([[q[0],q[1]-.25,q[2]-1.3*an],[q[0],q[1]-.25,q[2]],[q[0],q[1]-.25,q[2]+1.3*an]],[.09,.16,.09],'oak',6,rough=.8)
    # hawse holes
    for k in(0,1):
        p,tx,ty,n=frame(L/2-1.6-.9*k,C['rows'][0][0]+1.0,s); ell(p+n*.02,[.30,.30,.30],'iron',8,rough=.6,metal=.4); ell(p+n*.14,[.2,.2,.2],'dark',8,rough=1)
# figurehead by implicit surface
def sculpt(fn,lo,hi,h):
    g=[np.arange(a,b,h) for a,b in zip(lo,hi)]; M=np.stack(np.meshgrid(*g,indexing='ij'),-1); d=fn(M); v,f,_,_=measure.marching_cubes(d,0,spacing=(h,)*3); return v+lo,f
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def cap(M,a,b,r1,r2):
    a=np.array(a,float);b=np.array(b,float);ba=b-a;t=np.clip(((M-a)@ba)/ba.dot(ba),0,1); return np.linalg.norm(M-a-t[...,None]*ba,axis=-1)-(r1+(r2-r1)*t)
def lion(M):
    m=M.copy(); m[...,2]=np.abs(m[...,2]); d=cap(m,(-.9,-.9,0),(-.1,.25,0),.42,.40); d=smin(d,cap(m,(-.1,.3,0),(.12,.8,0),.42,.36),.2)
    d=smin(d,cap(m,(.1,.95,0),(.35,.92,0),.33,.27),.12); d=smin(d,cap(m,(.4,.88,0),(.66,.82,0),.18,.13),.08)
    for a in np.linspace(.2,2.9,8): d=smin(d,cap(m,(-.02,.75,0),(-.12-.05*np.sin(a*3),.72+.42*np.cos(a),.42*np.sin(a)),.16,.09),.05)
    d=smin(d,cap(m,(.05,.25,.28),(.55,-.05,.34),.17,.12),.08); d=smin(d,cap(m,(.55,-.05,.34),(.62,.15,.36),.12,.13),.05)
    d=smin(d,cap(m,(-.7,-.8,.25),(-.25,-1.1,.3),.24,.13),.1); d=smin(d,cap(m,(.02,1.18,.2),(-.0,1.28,.24),.07,.05),.03)
    cr=np.maximum(np.abs(np.hypot(m[...,0]-.12,m[...,2])-.23)-.035,np.abs(m[...,1]-1.32)-.11+.0); d=np.minimum(d,cr)
    d=np.maximum(d,-(np.linalg.norm(m-np.array([.55,.95,.12]),axis=-1)-.035)); return d
v,f=sculpt(lion,np.array([-1.5,-1.6,-.85]),np.array([1.,1.6,.85]),.034); v=v*1.12*(L/57)**.5; v=v+[hx+reach+.05,yb+sh+.55,0]; add(v,f,'gold',**GOLD)
# ---------------------------------------------------------------- deck furniture
def y_at(y,x): return y+float(sheer(x))+.12
def bulk(x,ya,yb,face,zt=1.9):                   # panelled bulkhead across the ship
    w=float(inner(x,ya)); y0,y1=y_at(ya,x)-.15,y_at(yb,x); box([x,(y0+y1)/2,0],[.10,y1-y0,2*w],'cream',rough=.65,plank=.4)
    k=max(3,int(w*2/1.05))
    for i in range(k):
        z=-w+(i+.5)*2*w/k; o=np.array([x+face*.06,(y0+y1)/2-.05,z]); ax=np.stack([[0,0,1.],[0,1.,0],[face,0,0]])
        if abs(abs(z)-zt)<1.0: continue            # a ladder stands here: plain planks, no door or window behind it
        if i%2: window(o+[0,.2,0],(ax[0],ax[1],ax[2]),.62,.85,(3,3))
        else: box(o,[.8,1.65,.05],'ochre',ax,rough=.6); box(o+[face*.04,.35,0],[.55,.65,.03],'oak',ax,rough=.6); box(o+[face*.04,-.42,0],[.55,.6,.03],'oak',ax,rough=.6)
    # rail with turned posts above
    yy=y1+.02
    g=.56; rx=x-face*.15                   # the rail stops at each ladder head, between two newel posts
    for z0,z1 in((-w+.05,-zt-g),(-zt+g,zt-g),(zt+g,w-.05)):
        n=max(2,int(round((z1-z0)/.36)))
        for z in np.linspace(z0,z1,n+1)[1:-1]: lathe([(0,.05),(.1,.05),(.2,.075),(.42,.04),(.7,.055),(.78,.05)],[rx,yy,z],[0,1,0],'cream',6,rough=.6)
        box([rx,yy+.84,(z0+z1)/2],[.17,.10,z1-z0],'black',rough=.45)
    for q in(-zt-g,-zt+g,zt-g,zt+g):
        box([rx,yy+.46,q],[.15,.96,.15],'cream',rough=.55); box([rx,yy+.97,q],[.21,.06,.21],'black',rough=.45); lathe([(0,.05),(.03,.075),(.09,.085),(.15,.06),(.18,0)],[rx,yy+.99,q],[0,1,0],'black',10,rough=.4)
    for q in(-zt,zt): box([x-face*.02,y1+.035,q],[.26,.07,2*g-.15],'oak',rough=.6)          # worn sill at the ladder head
bulk(XB,DK,QD,1); bulk(XF,DK,QD,-1)
if XP: bulk(XP,QD,PD,1,2.4)
def ladder(x,y0,y1,z,dr,xe):             # foot at x, head on the edge of the upper deck at xe
    for e in(-.48,.48):
        a=np.array([x,y0,z+e]);b=np.array([xe+dr*.06,y1,z+e]); d=b-a; l=np.linalg.norm(d); d/=l; n=np.cross(d,[0,0,1.]); box((a+b)/2,[l,.26,.06],'oak',np.stack([d,n,[0,0,1.]]),rough=.75)
        tube([a+[0,.0,0],a+[0,.98,0]],.035,'oak',6,rough=.7); tube([a+[0,.95,0],b+[0,.95,0],[xe-dr*.15,y1+.90,z+np.sign(e)*.54]],.032,'rope',6,rough=.9)
    for t in np.linspace(.09,.91,8): box([x+(xe+dr*.06-x)*t,y0+(y1-y0)*t,z],[.27,.05,.94],'deck',rough=.8)
ladder(XB+1.6,y_at(DK,XB+1),y_at(QD,XB),1.9,1,XB); ladder(XB+1.6,y_at(DK,XB+1),y_at(QD,XB),-1.9,1,XB); ladder(XF-1.6,y_at(DK,XF-1),y_at(QD,XF),1.9,-1,XF); ladder(XF-1.6,y_at(DK,XF-1),y_at(QD,XF),-1.9,-1,XF)
if XP: ladder(XP+1.5,y_at(QD,XP+1),y_at(PD,XP),2.4,1,XP); ladder(XP+1.5,y_at(QD,XP+1),y_at(PD,XP),-2.4,1,XP)
def grating(x,y,lx,lz):
    y=y_at(y,x)+.05; box([x,y,0],[lx+.3,.22,lz+.3],'oak',rough=.7); box([x,y+.10,0],[lx,.06,lz],'dark',rough=1)
    for q in np.arange(-lx/2+.09,lx/2,.18): box([x+q,y+.14,0],[.06,.04,lz],'deck',rough=.8)
    for q in np.arange(-lz/2+.09,lz/2,.18): box([x,y+.145,q],[lx,.04,.06],'deck',rough=.8)
for q in(.15,.45,.78): grating(XB+(XF-XB)*q,DK,2.0,2.2)
for q in(-4.6*FIT,-8.2*FIT): grating(XB+q,QD,1.7,1.8)
grating(XF+3.6*FIT,QD,1.5,1.6)
# capstan, wheel, binnacle, belfry, stove pipe
xc=XB-2.3; o=np.array([xc,y_at(QD,xc),0]); lathe([(0,.75),(.12,.75),(.14,.42),(.75,.33),(.85,.62),(1.05,.66),(1.12,.60),(1.13,0)],o,[0,1,0],'oak',12,rough=.6)
for a in np.arange(6)/6*2*np.pi: box(o+[np.cos(a)*.42,.45,np.sin(a)*.42],[.12,.62,.10],'oak',np.stack([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]),rough=.6)
xw=XB-10.4 if BIG else XB-8.0*FIT; oy=y_at(QD,xw); helm=[xw-1.3,oy,0]
for e in(-.45,.45):
    a=np.linspace(0,2*np.pi,37); tube(np.c_[np.full(37,xw+e),oy+1.12+.72*np.sin(a),.72*np.cos(a)],.045,'oak',7,cap=False,rough=.45); tube(np.c_[np.full(37,xw+e),oy+1.12+.42*np.sin(a),.42*np.cos(a)],.03,'gold',6,cap=False,**GOLD)
    for a in np.arange(10)/10*2*np.pi: tube([[xw+e,oy+1.12,0],[xw+e,oy+1.12+.95*np.sin(a),.95*np.cos(a)]],[.045,.028],'oak',6,rough=.45)
    box([xw+e*.55,oy+.55,0],[.14,1.2,.34],'oak',rough=.6)
lathe([(-.55,.12),(-.3,.2),(.3,.2),(.55,.12)],[xw,oy+1.12,0],[1,0,0],'oak',10,rough=.5)
box([xw+1.7,oy+.55,0],[.5,1.1,1.5],'oak',rough=.55,plank=.4); box([xw+1.7,oy+1.13,0],[.6,.08,1.6],'black',rough=.4); box([xw+1.44,oy+.8,0],[.03,.4,.5],'glass',spec=1,rough=.1)
xq=XF+.2; oy=y_at(QD,xq)
for e in(-.6,.6): box([xq+.2,oy+.9,e],[.18,1.8,.18],'cream',rough=.6)
P=np.array([[-.75,0],[.75,0],[0,.55]]); 
box([xq+.2,oy+1.85,0],[.55,.12,1.7],'black',rough=.5); lathe([(0,0),(0,.32),(.06,.30),(.3,.2),(.42,.12),(.45,0)],[xq+.2,oy+1.05,0],[0,1,0],'gold',12,metal=.95,rough=.25)
xq=XF+5.6*FIT; oy=y_at(QD,xq); tube([[xq,oy,0],[xq,oy+1.5,0],[xq-.15,oy+1.75,0],[xq-.6,oy+1.8,0]],.22,'iron',10,metal=.4,rough=.6)
# boats on the skid beams
def boat(c,l,bm,h,col):
    u=np.linspace(-1,1,33); v=np.linspace(0,1,9); W=bm/2*(1-np.abs(u)**2.6)**.75; W=np.where(u<-.9,np.maximum(W,bm*.2*(1-(u<-.99))),W)
    for s in(1,-1):
        for o,cc,fl in((0,col,s>0),(-.05,'cream',s<0)):
            z=np.maximum(W[:,None]+o,0)*np.sin(np.pi/2*v)**.75*s; y=h*(1-np.cos(np.pi/2*v))*1.0+.28*np.abs(u[:,None])**2.5*v+.05*(o!=0); P=np.stack([c[0]+u[:,None]*l/2*(1+.03*v),c[1]+y,c[2]+z],-1)
            grid(P,cc,not fl,rough=.6,plank=.7,uv=np.stack([P[...,0]/12,y/1.4],-1))
        tube(np.c_[c[0]+u*l/2*1.03,c[1]+h+.28*np.abs(u)**2.5,c[2]+s*W],.055,'black',6,rough=.5)
    for q in np.linspace(-.62,.62,5): 
        w=bm/2*(1-abs(q)**2.6)**.75; box([c[0]+q*l/2,c[1]+h*.72,c[2]],[.26,.05,2*w*.93],'deck',rough=.8)
    for z in(-.35,.35): tube([[c[0]-l*.4,c[1]+h*.85,c[2]+z],[c[0]+l*.4,c[1]+h*.85,c[2]+z]],.05,'spar',6,rough=.7)
ym=float(sheer(0))+QD+.18
for q in np.linspace(XB+3.0,XF-2.2,5): box([q,ym-.05,0],[.28,.24,B*.52],'oak',rough=.7,plank=.4)
lx=(XF-XB)*.62; xm=(XB+XF)/2+.3
boat([xm,ym+.1,0],lx,2.5*FIT,.95*FIT,'white')
if FIT==1: boat([xm+.4,ym+.1,-2.35],lx*.82,1.9,.8,'blue'); boat([xm-.3,ym+.1,2.35],lx*.85,1.9,.8,'red')
# casks and shot
for q in range(4):
    a=np.array([XF-3.2-.95*(q%2),y_at(DK,XF),(-3.2-.85*(q//2))*FIT]); lathe([(0,0),(0,.30),(.1,.33),(.45,.39),(.8,.33),(.9,.30),(.9,0)],a,[0,1,0],'oak',12,rough=.7)
    for h in(.12,.3,.62,.8): lathe([(h-.03,.35+.04*(1-abs(h-.45)*2)),(h+.03,.35+.04*(1-abs(h-.45)*2))],a,[0,1,0],'iron',12,metal=.5,rough=.5)
# ---------------------------------------------------------------- spars (groups: see the top of the file)
H0=L*C['mast']; MX=[.335*L,-.045*L,-.335*L*(.98)]; MH=[.905*H0,H0,.775*H0]; YL=[.90,1.,.70]
LINES=[]; SAILS=[]; info=[]
def line(a,b,w,ga=0,gb=None,sag=0.,n=1,kind=0):
    a=np.asarray(a,float);b=np.asarray(b,float); gb=ga if gb is None else gb
    LINES.append([*a,*b,w,ga,gb,sag,kind])
def spar(a,b,r1,r2,rm,col,g,n=14,k=15):
    t=np.linspace(0,1,k); a=np.asarray(a,float);b=np.asarray(b,float); r=np.where(t<.5,r1+(rm-r1)*np.sin(np.pi*t/1),r2+(rm-r2)*np.sin(np.pi*t)); tube(a+(b-a)*t[:,None],r,col,n,rough=.5,plank=.15,g=g)
for m,(mx,mh) in enumerate(zip(MX,MH)):
    g=m+1; dk=(PD if XP and mx<XP else QD) if (mx<XB or mx>XF) else DK; yb_=y_at(dk,mx)-.3; r=mh*.0085
    zt=.385*mh; zc=.675*mh; ra=np.array([-.028,1.,0])if m==2 else np.array([-.012 if m==1 else 0,1.,0])
    pos=lambda y:np.array([mx+ra[0]*y,y,0])
    t=np.linspace(0,1,12); tube([pos(y) for y in yb_+(zt+mh*.052-yb_)*t],r*(1.05-.22*t),'spar',16,rough=.5,plank=.2,g=g)
    for y in np.linspace(yb_+2.2,zt-1.0,6): lathe([(-.11,r*.96),(-.10,r*1.07),(.10,r*1.07),(.11,r*.96)],pos(y),[0,1,0],'sparb',16,rough=.7,g=g)
    f_=np.array([r*1.55,0,0])
    tube([pos(y)+f_ for y in np.linspace(zt-.8,zc+mh*.03,8)],np.linspace(r*.66,r*.46,8),'spar',12,rough=.5,g=g)
    tube([pos(y)+f_*1.7 for y in np.linspace(zc-.5,mh,8)],np.linspace(r*.40,r*.13,8),'spar',10,rough=.5,g=g); lathe([(0,.0),(.02,.16),(.1,.18),(.16,.1),(.18,0)],pos(mh)+f_*1.7,[0,1,0],'gold',8,g=g,**GOLD)
    for y in(zt+mh*.05,zc+mh*.028): box(pos(y)+f_*.6,[r*4.2,.28,r*2.4],'sparb',rough=.6,g=g)
    # top: platform, rim, rail
    wt=B*.20*YL[m]; lt=wt*.72; a=np.linspace(-np.pi/2,np.pi/2,17); fr=np.c_[lt*.55+lt*.55*np.cos(a),wt*np.sin(a)]; pl=np.vstack([[-lt,-wt],fr,[-lt,wt]])
    q=pos(zt); up=np.c_[q[0]+pl[:,0],np.full(len(pl),zt),pl[:,1]]; n=len(up); vv=np.vstack([up,up-[0,.16,0],[[q[0],zt,0],[q[0],zt-.16,0]]]); ff=[]
    for i in range(n): j=(i+1)%n; ff+=[[i,2*n,j],[i+n,j+n,2*n+1],[i,j,j+n],[i,j+n,i+n]]
    add(vv,ff,'sparb',flat=True,rough=.7,plank=.3,uv=np.c_[vv[:,0]/8,vv[:,2]/1.4],g=g)
    tube(np.vstack([up,up[:1]])+[0,.03,0],.07,'black',6,rough=.5,g=g)
    for e in(-1,1): 
        box([q[0],zt-.28,e*r*1.1],[lt*2.1,.28,.16],'sparb',rough=.7,g=g)
        for i in range(4): box([q[0]-lt*.8+i*lt*.55,zt-.10,0],[.12,.13,wt*1.9],'sparb',rough=.7,g=g) if e>0 else None
    bk=[[q[0]-lt,zt,z] for z in np.linspace(-wt,wt,6)]
    for p_ in bk: tube([p_,np.array(p_)+[0,1.0,0]],.035,'black',5,rough=.6,g=g)
    tube([np.array(bk[0])+[0,1.,0],np.array(bk[-1])+[0,1.,0]],.045,'black',6,rough=.5,g=g)
    for e in(-1,1): # crosstrees
        box(pos(zc)+f_+[0,0,e*r*.7],[r*6.5,.14,.12],'sparb',rough=.7,g=g)
    for e in(-1.8,0,1.8): tube([pos(zc)+f_+[e*r,.1,-wt*.52],pos(zc)+f_+[e*r-.15,.1,0],pos(zc)+f_+[e*r,.1,wt*.52]],[.05,.075,.05],'sparb',6,rough=.7,g=g)
    # yards
    k=YL[m]; yd=[(.362,31.*k,.31),(.615,22.6*k,.24),(.815,14.6*k,.17),(.918,9.6*k,.12)]
    fw=r*1.9+.45; ylist=[]
    for i,(hh,ln,rr) in enumerate(yd):
        ln*=L/57*(1.03 if not BIG else 1); rr*=(L/57)**.7*k**.5; y=hh*mh; o=pos(y)+[fw+(.12*i),0,0]; ylist.append((o,ln)); gy=4+4*m+i
        spar(o-[0,0,ln/2],o+[0,0,ln/2],rr*.42,rr*.42,rr,'sparb',gy)
        for e in(-1,1):
            tube([o+[.05,-.02,e*ln*.18],o+[.05,-.02,e*ln*.47]],.022,'rope',4,rough=.9,g=gy)
            for z in np.linspace(.06,.44,7): lathe([(-.05,rr*.9),(.05,rr*.9)],o+[0,0,e*ln*z],[0,0,1],'rope',8,rough=.9,g=gy)
            # foot-rope, lift, brace
            pts=[o+[-.05,-.9*np.sin(np.pi*u)**.5-.0,e*ln*(.03+.45*u)] for u in np.linspace(0,1,5)]
            for a_,b_ in zip(pts[:-1],pts[1:]): line(a_,b_,.03,gy)
            for u in(1,2,3): line(pts[u],o+[0,0,e*ln*(.03+.45*u/4)],.02,gy)
            cap_=pos([zt+mh*.05,zc+mh*.025,mh*.905,mh*.985][i])+[r,0,0]; line(o+[0,0,e*ln*.48],cap_,.035,gy,g)
            am=(m-1) if m==2 else m+1; ax_=MX[am] if m<2 else MX[1]; ay_=[.36,.38,.66,.68][i]*MH[am if m<2 else 1]
            if i==0 and m==1: end=[-L*.40,float(rail(-L*.40)+sheer(-L*.40)),e*float(half(-L*.4,rail(-L*.4)))]; ga=0
            else: end=[ax_+(-.6 if m<2 else .3),ay_,e*.5]; ga=(am if m<2 else 1)+1
            line(o+[0,0,e*ln*.485],end,.034,gy,ga,sag=.5)
    # sails: top yard o, foot width, drop
    for i in range(4):
        o,ln=ylist[i]; gy=4+4*m+i
        if i==0:
            if m==2: continue
            foot=(y_at(QD,mx)+2.1); wtop=ln*.90; wft=ln*.94; roach=.075
        else:
            o2,l2=ylist[i-1]; foot=o2[1]+.45; wtop=ln*.89; wft=min(l2*.90,ln*1.45); roach=.11 if i==1 else .07
        SAILS.append(dict(k='sq',g=gy,m=m,i=i,o=[float(o[0]+.28),float(o[1]-.12),0.],wt=float(wtop),wf=float(wft),h=float(o[1]-foot),r=roach))
        for e in(-1,1): line([o[0]+.3,foot+.1,e*wft/2],[ylist[i-1][0][0] if i else o[0]-3.5,ylist[i-1][0][1] if i else y_at(QD,mx),e*(ylist[i-1][1]*.46 if i else B*.45)],.035,gy,gy-1 if i else 0)
    # shrouds with ratlines
    ns=dict(first=[10,11,6],second=[9,10,6],frigate=[7,8,5],sloop=[6,7,4],brig=[6,6,4])[cls][m]
    for s in(1,-1):
        yc=float(rail(mx-2.0))-.55 if cls!='first' else C['rows'][-1][0]+1.02
        yc=min(yc,float(rail(mx-3))-.35); base=[]
        xs2=mx-.2-np.arange(ns)*.82*(L/57)
        out=.85; P0=surf(xs2,np.full(ns,yc),s); 
        pc=surf(np.array([xs2[0]+.6,xs2[-1]-1.4]),np.full(2,yc),s); xm_=np.linspace(xs2[0]+.7,xs2[-1]-1.6,14); a=surf(xm_,np.full(14,yc),s); b=a+[0,0,s*out*1.05]
        grid(np.stack([a+[0,.06,0],b+[0,.06,0],b+[0,-.06,0],a+[0,-.10,0]],1),'black',s<0,rough=.55)
        hd=pos(zt+.15)
        for j in range(ns):
            q=P0[j]+[0,.05,s*out]; top_=hd+[-.1-.03*j,0,s*r*.8]; d=(top_-q)/np.linalg.norm(top_-q)
            for u in(.28,1.05): ell(q+d*u,[.17,.17,.085],'black',6,rough=.6)
            for w_ in(-.08,0,.08): line(q+d*.3+[w_,0,0],q+d*1.02+[w_,0,0],.022,0)
            line(q+d*1.1,top_,.062,0,g); base.append((q+d*1.1,top_)); 
            p2=surf(xs2[j],yc-.9,s); line(q+[0,-.02,0],p2,.05,0)
        nr=int(np.linalg.norm(base[0][1]-base[0][0])/.42)
        for u in np.linspace(.03,.93,nr):
            pts=[a+(b-a)*u for a,b in base]
            for c_,d_ in zip(pts[:-1],pts[1:]): line(c_,d_,.026,0,0,kind=g)   # kind: the mast whose shrouds the ratline crosses
        # topmast shrouds
        nt=5 if m<2 else 4; bt=[]
        for j in range(nt):
            a=np.array([q[0]*0+pos(zt)[0]+lt*.1-j*lt*.26,zt+.1,s*wt*.97]); b=pos(zc-.1)+f_+[-.05*j,0,s*.12]; line(a,b,.045,g); bt.append((a,b))
        nr=int((zc-zt)/.44)
        for u in np.linspace(.03,.93,nr):
            pts=[a+(b-a)*u for a,b in bt]
            for c_,d_ in zip(pts[:-1],pts[1:]): line(c_,d_,.022,g,kind=g)
        for j in range(3): line(pos(zc)+f_+[(j-1)*r*1.6,.15,s*wt*.5],pos(mh*.90)+f_*1.7+[0,0,s*.06],.028,g)
        for j,(hh,xx_) in enumerate([(zc+.2,1.2),(zc+.2,2.0),(mh*.9,2.8)]): q=surf(xs2[-1]-xx_,yc,s)+[0,.1,s*.8]; line(q,pos(hh)+f_,.05 if j<2 else .035,0,g)
    info.append(dict(x=mx,base=yb_,h=mh,top=zt))
# bowsprit
a=np.array([L/2-3.6,y_at(QD,L/2-3)-.1,0]); d=np.array([np.cos(np.radians(27)),np.sin(np.radians(27)),0]); lb=.40*L; a_bs,d_bs=a.copy(),d.copy(); bs=lambda u:a_bs+d_bs*u
t=np.linspace(0,1,12)[:,None]; tube(a_bs+d_bs*lb*.62*t,np.linspace(.42,.30,12)*(L/57)**.6,'spar',14,rough=.5,g=17); tube([bs(lb*.52)+[0,.42,0],bs(lb)+[0,.42,0]],[.21,.12],'spar',10,rough=.5,g=17); box(bs(lb*.605)+[0,.22,0],[.3,1.1,.6],'sparb',rough=.6,g=17)
tube([bs(lb*.6),bs(lb*.6)+[.3,-3.6,0]],[.12,.07],'sparb',8,rough=.6,g=17); o=bs(lb*.42)-[0,.35,0]; spar(o-[0,0,8.6*L/57],o+[0,0,8.6*L/57],.08,.08,.19,'sparb',17)
mart=bs(lb*.6)+[.3,-3.6,0]
for u in(.78,.98): line(mart,bs(lb*u)+[0,.4,0],.045,17)
line(mart,[hx+.6,yb+sh-1.4,0],.05,17,0); 
for s in(1,-1): line(bs(lb*.57),surf(L/2-3,C['rows'][-1][0]-1.0,s),.06,17,0)
for u in(.30,.42,.52): line(bs(lb*u)-[0,.35,0],[hx+reach*(.35+u*.5),yb+sh-2.6+u*2.2,0],.06,17,0)
P=lambda m,f:np.array([MX[m]+.3,MH[m]*f,0])
stays=[(P(0,.385),bs(lb*.40),.09,1,17),(P(0,.675),bs(lb*.60),.07,1,17),(P(0,.89),bs(lb*.97)+[0,.4,0],.045,1,17),(P(0,.97),bs(lb*.99)+[0,.4,0],.03,1,17),(P(1,.385),[MX[0]+1.2,y_at(QD,MX[0])+1.,0],.10,2,0),(P(1,.675),P(0,.39),.07,2,1),(P(1,.89),P(0,.68),.045,2,1),(P(2,.385),[MX[1]-.5,y_at(DK,MX[1])+2.5,0],.075,3,0),(P(2,.675),P(1,.40),.055,3,2),(P(2,.89),P(1,.66),.035,3,2)]
for a_,b_,w_,g1,g2 in stays: line(a_,b_,w_,g1,g2)
tri=lambda A,Bb,c,g,b:SAILS.append(dict(k='tri',g=g,a=[float(q) for q in A],b=[float(q) for q in Bb],c=[float(q) for q in c],r=b,m=0,i=9))
def st_(k,u): a_,b_=stays[k][0],np.asarray(stays[k][1],float); return a_+(b_-a_)*u
tri(st_(1,.10),st_(1,.93),[bs(lb*.25)[0],bs(lb*.25)[1]+2.2,.4],17,.10); tri(st_(2,.12),st_(2,.90),[bs(lb*.48)[0],bs(lb*.48)[1]+2.6,.5],17,.10); tri(st_(3,.22),st_(3,.97),[bs(lb*.66)[0],bs(lb*.66)[1]+3.0,.5],17,.09)
# spanker with gaff and boom
gy=16; mx=MX[2]; ybm=y_at(PD if XP else QD,mx)+2.3; ln=.27*L; g0=np.array([mx-.5,.40*MH[2]*.93,0]); g1=g0+[-ln*.70,ln*.36,0]; b0=np.array([mx-.6,ybm,0]); b1=b0+[-ln*1.02,.8,0]
spar(g0,g1,.16,.07,.17,'sparb',gy); spar(b0,b1,.15,.08,.18,'spar',gy); SAILS.append(dict(k='quad',g=gy,p=[[float(q) for q in p] for p in(g0+[-.1,-.15,0],g1+[.3,-.15,0],b1+[.4,.25,0],b0+[-.1,.3,0])],r=.09,m=2,i=8))
line(g1,P(2,.60),.03,gy,3); line(g1,P(2,.52),.03,gy,3)
flagp=[float(q) for q in g1]

# ---------------------------------------------------------------- merge, occlusion, save
V=np.concatenate(V);N=np.concatenate(N_);COL=np.concatenate(COL);MAT=np.concatenate(MAT);UV=np.concatenate(UV);G=np.concatenate(GRP);T_=np.concatenate(TAG);F=np.concatenate(F)
from trimesh.ray.ray_pyembree import RayMeshIntersector
mesh=trimesh.Trimesh(V,F,process=False); R=RayMeshIntersector(mesh)
n=40; k=np.arange(n)+.5; ph=k*2.399963; ct=np.sqrt(1-k/n); sn=np.sqrt(k/n); loc=np.stack([sn*np.cos(ph),sn*np.sin(ph),ct],1)
hit=np.zeros(len(V)); un=np.where(np.abs(N[:,1:2])<.9,[[0,1.,0]],[[1.,0,0]]); T=np.cross(un,N);T/=np.maximum(np.linalg.norm(T,axis=1,keepdims=True),1e-9);Bt=np.cross(N,T)
for l in loc:
    d=T*l[0]+Bt*l[1]+N*l[2]; o=V+N*.03+d*.02
    tri_,ray_,loc_=R.intersects_id(o,d,multiple_hits=False,return_locations=True); dist=np.linalg.norm(loc_-o[ray_],axis=1); hit[ray_]+=np.clip(1-dist/6.5,0,1)**.7
ao=np.clip(1-hit/n,0,1)**1.25
print(cls,'verts',len(V),'tris',len(F),'lines',len(LINES),'sails',len(SAILS),'guns',len(muz),'bbox',V.min(0).round(1),V.max(0).round(1),'ao',ao.mean().round(2))
# 24 bytes a vertex: position in 1/500 m, group, port | normal, occlusion | colour, finish | metal,
# roughness, planking, kind | texture coordinates in 1/4000
rows=np.zeros((len(V),24),np.uint8)
rows[:,0:6]=np.round(V*500).astype('<i2').view(np.uint8).reshape(-1,6); rows[:,6]=G; rows[:,7]=T_[:,0]
rows[:,8:11]=np.round(N*127).astype(np.int8).view(np.uint8); rows[:,11]=np.round(ao*255)
rows[:,12:15]=np.round(np.sqrt(np.clip(COL,0,1))*255); rows[:,15]=np.round(MAT[:,3]*255)
rows[:,16:19]=np.round(np.clip(MAT[:,:3],0,1)*255); rows[:,19]=T_[:,1]
rows[:,20:24]=np.round(np.clip(UV*4000,-32700,32700)).astype('<i2').view(np.uint8).reshape(-1,4)
u,inv=np.unique(rows,axis=0,return_inverse=True); f=inv.reshape(-1)[F]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
u.tofile(f'{OUT}/{cls}.vb'); f.astype('<u4').tofile(f'{OUT}/{cls}.ib'); np.array(LINES).astype('<f4').tofile(f'{OUT}/{cls}.ln')
# The game places shot holes, fires and crew on these tables: 41 stations from stern to bow.
rnd=lambda a,k=3:np.round(np.asarray(a,float),k).tolist()
xs=np.linspace(-L/2,L/2,41); top=rail(xs); tt=np.linspace(0,1,13); poop=xs<(XP if XP else -1e9); dk_=np.where(poop,PD,QD)
side=[[float(half(x,-D+(rl+D)*q)) for q in tt] for x,rl in zip(xs,top)]
bt=np.linspace(-.5,.5,13); by=tiers[0]-1.17
board=[[sface(q,by-.17,.10),sface(q,by+.17,.10)] for q in bt]
json.dump(dict(L=L,B=B,D=D,tiers=len(C['rows']),masts=[{k:rnd(v) for k,v in m.items()} for m in info],
  sails=[{k:(rnd(v) if not isinstance(v,(str,int)) else v) for k,v in q.items()} for q in SAILS],
  muzzles=rnd(muz),gaff=rnd(flagp),bowCut=rnd(bs(lb*.63)[0]),rail=rnd(top+sheer(xs)),keel=rnd(-D+sheer(xs)),
  deck=rnd(dk_+sheer(xs)+.14),deckHalf=rnd(inner(xs,dk_)),side=rnd(side),board=rnd(board)),open(f'{OUT}/{cls}.json','w'))
