# New painted layers and skies for the game. Everything is made from noise and brush marks; no pictures are read.
# usage: python3 tools/paint.py [names]   writes public/paint/*.webp
import sys, numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor
O='public/paint/'; rng=np.random.RandomState
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mix(a,b,t): return a+(b-a)*(t[...,None] if np.ndim(t)==2 else t)
def C(h): return np.array([(h>>16)&255,(h>>8)&255,h&255],np.float32)/255
def noise(seed,h,w,ny,nx,oct=4,g=.55):
    r=rng(seed); s=np.zeros((h,w),np.float32); a=1;t=0
    for o in range(oct):
        y,x=max(2,int(ny*2**o)),max(2,int(nx*2**o)); n=r.rand(y,x).astype(np.float32); p=np.pad(n,2,mode='wrap')
        m=np.float32([[w/x,0,-2*w/x+w/x/2-.5],[0,h/y,-2*h/y+h/y/2-.5]]); s+=a*cv2.warpAffine(p,m,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); t+=a; a*=g
    return s/t
def kuw(im,r,wrap=True,q=8):
    n=2*r+1; yy,xx=np.mgrid[-r:r+1,-r:r+1].astype(np.float32); d=np.hypot(xx,yy); a=np.arctan2(yy,xx); W=0; S=0
    if wrap: im=np.pad(im,((n,n),(n,n),(0,0)),mode='wrap')
    for k in range(8):
        da=np.abs((a-k*np.pi/4+np.pi)%(2*np.pi)-np.pi); w=np.exp(-d*d/(2*(r*.5)**2))*np.clip(1.25-da/(np.pi/8)*.75,0,1)*(d<=r+.5); w[r,r]=.02; w/=w.sum()
        m=cv2.filter2D(im,-1,w,borderType=cv2.BORDER_REFLECT); v=np.maximum(cv2.filter2D(im*im,-1,w,borderType=cv2.BORDER_REFLECT)-m*m,0).sum(-1); g=1/(1+(np.sqrt(v)*60)**q); W=W+g; S=S+m*g[...,None]
    o=S/W[...,None]; return o[n:-n,n:-n] if wrap else o
def save(n,rgb,q=86): cv2.imwrite(O+n+'.webp',(np.clip(rgb,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
def strokes(seed,n,L,W,ang=0,spread=.5,h=512,w=512):
    r=rng(seed); f=np.zeros((h,w),np.float32)
    for i in range(n):
        x,y=r.rand()*w,r.rand()*h; a=ang+(r.rand()-.5)*spread; l=L*(.5+r.rand()); v=r.rand()*2-1; t=max(1,int(W*(.5+r.rand())))
        for ox in (-w,0,w):
            for oy in (-h,0,h):
                if -l<x+ox<w+l and -l<y+oy<h+l: cv2.line(f,(int(x+ox-np.cos(a)*l/2),int(y+oy-np.sin(a)*l/2)),(int(x+ox+np.cos(a)*l/2),int(y+oy+np.sin(a)*l/2)),float(v),t,cv2.LINE_AA)
    return cv2.GaussianBlur(np.pad(f,8,mode='wrap'),(0,0),1.4)[8:-8,8:-8]
def marks(a,s,g,k=(.06,.05,.035)): return np.clip(a*(1+s[...,None]*np.array(k))*(1+(g[...,None]-.5)*np.array([.10,.12,.20])),0,1)
def wrapd(a,f):   # draw something at all nine tile positions
    for ox in (-512,0,512):
        for oy in (-512,0,512): f(ox,oy)
YX=np.mgrid[0:512,0:512].astype(np.float32); Y,X=YX
def cells(seed,n,sq=1.):   # distance to nearest and second nearest of n points on a repeating tile
    r=rng(seed); p=r.rand(n,2)*512; d1=np.full((512,512),1e9,np.float32); d2=d1.copy(); idx=np.zeros((512,512),np.int32)
    for i,(x,y) in enumerate(p):
        dx=np.abs(X-x); dx=np.minimum(dx,512-dx); dy=np.abs(Y-y); dy=np.minimum(dy,512-dy)*sq; d=np.hypot(dx,dy); m=d<d1; d2=np.where(m,d1,np.minimum(d2,d)); d1=np.where(m,d,d1); idx=np.where(m,i,idx)
    return d1,d2,idx
def rock():   # broad faceted slabs with light tops
    d1,d2,i=cells(3,22,1.5); r=rng(4); v=r.rand(22)[i]; e=ss(0,26,d2-d1+18*(noise(8,512,512,9,9)-.5)); n=noise(5,512,512,4,4); a=mix(C(0xa79c8e),C(0xd9cdb8),v*.6+n*.5); a=mix(C(0x8f8788),a,e*.45+.55); a=mix(a,C(0xe9dfca),ss(.62,.74,n)*.6); a=kuw(a.astype(np.float32),6); save('rock',marks(a,strokes(6,420,60,9,.35,.5),noise(7,512,512,3,3)))
def dirt():
    n=noise(11,512,512,4,4); a=mix(C(0xd8b98a),C(0xeed9b0),ss(.3,.7,n)); r=rng(12)
    for k in range(130):
        x,y=r.randint(512,size=2); s=4+r.rand()*9; c=(C(0xf4e6c6) if r.rand()<.6 else C(0xb99b72)); wrapd(a,lambda ox,oy:cv2.ellipse(a,(int(x+ox),int(y+oy)),(int(s),int(s*.65)),r.rand()*0+20,0,360,c.tolist(),-1,cv2.LINE_AA))
    a=kuw(a.astype(np.float32),5); save('dirt',marks(a,strokes(13,300,50,9,0,1.2),noise(14,512,512,3,3)))
def bark():
    w=noise(21,512,512,2,14,3)+.35*np.sin(X/512*2*np.pi*11+6*noise(22,512,512,3,3)); a=mix(C(0x7a5b45),C(0xb98f68),ss(.1,.8,w)); a=mix(a,C(0x5b4336),ss(.72,.95,noise(23,512,512,3,20,2))*.8); a=kuw(a.astype(np.float32),5); save('bark',marks(a,strokes(24,380,110,7,1.571,.25),noise(25,512,512,3,3)))
def sand():
    w=np.sin((Y/512*2*np.pi*9)+3*noise(31,512,512,3,3)*2); a=mix(C(0xf0dcae),C(0xfbeecb),ss(-.6,.9,w)*.7+noise(32,512,512,5,5)*.3); a=kuw(a.astype(np.float32),5); save('sand',marks(a,strokes(33,240,70,10,0,.4),noise(34,512,512,3,3)))
def cloth():
    a=np.full((512,512,3),C(0xf7f1e6),np.float32); f=np.sin(X/512*2*np.pi*5+2.5*noise(41,512,512,2,2)*3); a*=(1-.10*ss(.2,1,f))[...,None]; a=kuw(a.astype(np.float32),5); w=.5+.5*np.sin(X/512*2*np.pi*96)*np.sin(Y/512*2*np.pi*96); save('cloth',marks(a*(1-.03*w[...,None]),strokes(42,260,90,10,1.571,.2),noise(43,512,512,3,3)))
def check():   # gingham: tint colours the squares, white stays
    q=8; a=((X*q/512)%2<1).astype(np.float32); b=((Y*q/512)%2<1).astype(np.float32); v=1-.30*a-.30*b; v=cv2.GaussianBlur(np.pad(v,8,mode='wrap'),(0,0),.9)[8:-8,8:-8]; im=np.repeat(v[...,None],3,-1); im=kuw(im.astype(np.float32),3); save('check',marks(im,strokes(52,300,60,9,.8,.8),noise(53,512,512,3,3)))
def stripe():
    v=1-.42*ss(-.12,.12,np.sin(X/512*2*np.pi*6)); im=np.repeat(v[...,None],3,-1).astype(np.float32); im=kuw(im,3); save('stripe',marks(im,strokes(62,300,90,8,1.571,.2),noise(63,512,512,3,3)))
def biscuit():
    n=noise(71,512,512,4,4); a=mix(C(0xd99a52),C(0xf2c682),ss(.25,.7,n)); r=rng(72)
    for k in range(9):
        x,y=(k%3+.5)*170.67,(k//3+.5)*170.67; wrapd(a,lambda ox,oy:cv2.circle(a,(int(x+ox),int(y+oy)),11,C(0xa86d35).tolist(),-1,cv2.LINE_AA))
    for k in range(260):
        x,y=r.randint(512,size=2); c=C(0xf9dca6) if r.rand()<.7 else C(0xc4843f); wrapd(a,lambda ox,oy:cv2.circle(a,(int(x+ox),int(y+oy)),int(2+r.rand()*0+3),c.tolist(),-1,cv2.LINE_AA))
    a=kuw(a.astype(np.float32),4); save('biscuit',marks(a,strokes(73,240,40,9,.5,1.5),noise(74,512,512,3,3)))
def fur():
    n=noise(81,512,512,3,3); a=mix(C(0xc98f52),C(0xe8bd7e),n); r=rng(82); pal=[C(h) for h in (0xb87d42,0xd9a563,0xf0cd92,0xc99055,0xe2b273)]
    for i in range(2600):
        x,y=r.randint(512,size=2); l=22+r.rand()*26; an=1.45+(n[y,x]-.5)*2.2; c=pal[r.randint(5)]; t=2+r.randint(3)
        for ox in(-512,0,512):
            for oy in(-512,0,512):
                if -60<x+ox<572 and -60<y+oy<572: cv2.line(a,(x+ox,y+oy),(int(x+ox+np.cos(an)*l),int(y+oy+np.sin(an)*l)),c.tolist(),t,cv2.LINE_AA)
    save('fur',kuw(a.astype(np.float32),4),84)
def moss():
    a=mix(C(0x5f8f4a),C(0x9dbb5c),noise(91,512,512,4,4)); r=rng(92); pal=[C(h) for h in (0x4f7f42,0x74a04c,0xa9c867,0x88b053,0xc4d878)]
    for i in range(1500): 
        x,y=r.randint(512,size=2); s=5+r.rand()*11; c=pal[min(4,int(r.rand()**1.3*5))]; wrapd(a,lambda ox,oy:cv2.circle(a,(int(x+ox),int(y+oy)),int(s),c.tolist(),-1,cv2.LINE_AA))
    save('moss',marks(kuw(a.astype(np.float32),5),strokes(93,200,30,9,0,3),noise(94,512,512,3,3)),84)
def cloud():
    d1,d2,i=cells(101,26); v=ss(120,0,d1); n=noise(102,512,512,3,3); a=mix(C(0xd3e2f0),C(0xfffdf6),v*.8+n*.3); a=kuw(a.astype(np.float32),8); save('cloud',marks(a,strokes(103,200,60,14,.2,1.),n,(.02,.02,.02)))
def glaze():   # porcelain with faint blue brush flowers
    a=np.full((512,512,3),C(0xfbfaf4),np.float32); r=rng(111)
    for k in range(6):
        x,y=r.randint(512,size=2); R=26+r.rand()*22
        def fl(ox,oy):
            for p in range(5): b=p*1.2566+k; cv2.ellipse(a,(int(x+ox+np.cos(b)*R*.62),int(y+oy+np.sin(b)*R*.62)),(int(R*.5),int(R*.3)),b*57.3,0,360,C(0x9fbfe0).tolist(),-1,cv2.LINE_AA)
            cv2.circle(a,(int(x+ox),int(y+oy)),int(R*.24),C(0x6f97c8).tolist(),-1,cv2.LINE_AA)
        wrapd(a,fl)
    save('glaze',marks(kuw(a.astype(np.float32),4),strokes(112,160,60,12,.3,1.),noise(113,512,512,3,3),(.03,.03,.02)))
def plaster():   # smooth limewash, brushed on by hand
    n=noise(141,512,512,3,3); m=noise(142,512,512,7,5); a=mix(C(0xf1e6d2),C(0xfffaf0),ss(.3,.7,n)); a=mix(a,C(0xe6d6be),ss(.60,.78,m)*.55); a=kuw(a.astype(np.float32),7); save('plaster',marks(a,strokes(143,420,60,13,.25,1.1),noise(144,512,512,3,3),(.035,.035,.03)))
def scale():   # round roof tiles, plain so that tint sets the colour
    v=np.zeros((512,512),np.float32); s=np.zeros((512,512),np.float32); r=rng(121)
    for j in range(9,-2,-1):
        for i in range(-1,9):
            cx=(i+(j%2)*.5+.5)*64; cy=j*64; c=.80+.20*rng((i%8)*31+(j%8)*7).rand(); cv2.circle(v,(int(cx),int(cy)),40,.42*c,-1,cv2.LINE_AA); cv2.circle(v,(int(cx),int(cy)-3),35,float(c),-1,cv2.LINE_AA)
    im=np.repeat(v[...,None],3,-1); save('scale',marks(kuw(im.astype(np.float32),3),strokes(122,300,30,8,1.571,.4),noise(123,512,512,3,3)))
def glow():   # crystal and lamp petals: pale with bright veins
    d1,d2,i=cells(131,40,.6); v=rng(132).rand(40)[i]; a=mix(C(0xa9c8f0),C(0xf2fbff),v*.6+ss(14,0,d2-d1)*.5); save('glow',marks(kuw(a.astype(np.float32),4),strokes(133,160,60,9,1.2,.6),noise(134,512,512,3,3)))
# ---- skies: one long picture round the horizon, 45 degrees tall
def sky(name):
    W,H=4096,1024; D=W/360.; Dy=H/45.; P=SK[name]; r=rng(P['seed']); y=np.arange(H)[:,None]; e=(H-1-y)/Dy
    g=np.zeros((H,W,3),np.float32); st=P['grad']
    for (a,c0),(b,c1) in zip(st,st[1:]): m=(e>=a)&(e<=b+.02); t=ss(0,1,(e-a)/(b-a)); g=np.where(m[...,None],C(c0)+(C(c1)-C(c0))*t[...,None],g)
    g=np.broadcast_to(g,(H,W,3)).copy()*(1+(noise(P['seed']+1,H,W,6,14)-.5)*.06)[...,None]; B=lambda m,k:cv2.GaussianBlur(m,(0,0),k); cl=P['cloud']
    def cl_(cx,base,w,h,seed,far=0.):
        q=rng(seed); n=int(q.randint(3,6)); hs=[(q.rand()*2-1)*.7 for _ in range(n)]; hh=[.40+.5*q.rand() for _ in range(n)]; hh[0]=1; hs[0]*=.35; sg=[.13+.12*q.rand() for _ in range(n)]
        env=lambda u:max(max(a*np.exp(-np.abs((u-c)/s*.72)**2.6) for c,a,s in zip(hs,hh,sg)),.24*max(0,1-u*u)); M=60; cw,ch=int(w)+2*M,int(h*1.25)+2*M; Z=np.zeros((ch,cw),np.float32); by=ch-M; ys,xs=np.mgrid[0:ch,0:cw].astype(np.float32)
        def dab(x,y,R,z):
            x0,x1,y0,y1=max(0,int(x-R)),min(cw,int(x+R+2)),max(0,int(y-R)),min(ch,int(y+R+2))
            if x1<=x0 or y1<=y0: return
            A,Q=xs[y0:y1,x0:x1]-x,ys[y0:y1,x0:x1]-y; d2=R*R-A*A-Q*Q; k=np.where(d2>0,z+np.sqrt(np.maximum(d2,0)),0); Z[y0:y1,x0:x1]=np.maximum(Z[y0:y1,x0:x1],k)
        for i in range(int(70+w*.10)): u=(q.rand()*2-1)*.96; E=env(u)*h; t=q.rand()**.8; dab(M+(u+1)*w/2,by-t*E*.86,h*(.10+.10*q.rand())*(.55+.6*env(u)),(1-t)*h*.30*q.rand()+2)
        for i in range(int(260+w*.7)): u=(q.rand()*2-1)*.98; E=env(u)*h; t=1-.5*q.rand()**2 if q.rand()<.6 else q.rand(); dab(M+(u+1)*w/2,by-t*E*.97,h*(.025+.055*q.rand()*q.rand())+3,(1-t)*h*.26*q.rand()+h*.03)
        a=(Z>0).astype(np.float32); S=B(Z,max(1.2,h*.006)); S2=B(Z,h*.035); gy,gx=np.gradient(S*.55+S2*.75); nz=1/np.sqrt(gx*gx+gy*gy+1); l=(-gx*.50+gy*.62+.62)*nz; ao=(S-B(Z,h*.05))/(h*.055); v=np.clip((by-ys)/h,0,1); k=l*.9+ao*.22+.20*v+.06*(noise(seed,ch,cw,5,7)-.5)
        F=lambda i:mix(C(cl[i]),C(P['haze']),far*.55); c=mix(mix(mix(F(3),F(2),ss(.12,.34,k)),F(1),ss(.40,.50,k)),F(0),ss(.56,.68,k)); al=np.clip(B(a,1.)*1.4-.2,0,1)*ss(-.02,.10,v+.05*(noise(seed+7,ch,cw,3,9)-.5))
        x0=int(cx-w/2-M); y0=int(base-by); Y0,Y1=max(0,y0),min(H,y0+ch); ix=(np.arange(cw)+x0)%W; sl=slice(Y0-y0,Y1-y0); s=g[Y0:Y1][:,ix]; g[Y0:Y1,ix]=s+(c[sl]-s)*al[sl][...,None]
    hz=H-1
    if P.get('stars'):
        for i in range(0):
            x,yy=r.randint(W),int(r.rand()**.8*H*.93); s=r.rand(); cv2.circle(g,(x,yy),1 if s<.9 else 2,(C(0xfff6dc)*(.5+.5*r.rand())).tolist(),-1,cv2.LINE_AA)
        mx,my=int(W*.62),int(H*.36); m=np.zeros((H,W),np.float32); cv2.circle(m,(mx,my),92,1.,-1,cv2.LINE_AA); g+=C(0xffeec0)*(B(m,70)*.55)[...,None]; m2=np.zeros((H,W),np.float32); cv2.circle(m2,(mx,my),62,1.,-1,cv2.LINE_AA); g=mix(g,C(0xfff7dc),m2)
    for i in range(P.get('low',20)): cl_(r.rand()*W,hz-Dy*(.5+1.6*r.rand()),260+r.rand()*340,60+r.rand()*80,P['seed']*7+i,.8)
    for i,(az,w,h) in enumerate(P['big']): cl_(az/360*W,hz-Dy*.8,w,h,P['seed']*3+31+i,.10)
    for i in range(P.get('high',7)): cl_((i+.5+.5*r.rand())*W/7,hz-Dy*(20+13*r.rand()),200+r.rand()*300,60+r.rand()*50,P['seed']*5+200+i,.2)
    g=np.concatenate([g[:,-64:],g,g[:,:64]],1); g=kuw(g.astype(np.float32),5,False)[:,64:-64]
    if P.get('stars'):
        for i in range(1100):
            x,yy=r.randint(W),int(r.rand()**.8*H*.9)
            if g[yy,x].sum()<.85: cv2.circle(g,(x,yy),1 if r.rand()<.86 else 3,(C(0xfff6dc)*(.55+.45*r.rand())).tolist(),-1,cv2.LINE_AA)
    az=np.arange(W)/D; YY=np.mgrid[0:H,0:W][0].astype(np.float32)
    def win(a,b,f=8):
        if b-a>=360: return np.ones_like(az)
        c=(a+b)/2; hw=(b-a)/2; d=np.abs((az-c+180)%360-180); return 1-ss(hw-f,hw,d)
    for (sd,h,a,b,cols,tree) in P.get('land',[]):
        n=noise(sd,2,W,2,10,5,.5)[0]; top=h*Dy*(.45+1.05*n)*win(a,b,min(14,(b-a)/3)); top=top+win(a,b)*Dy*(.16*np.abs(noise(sd+1,2,W,2,170,2)[0]-.5)*2+.10*noise(sd+2,2,W,2,420,1)[0])*tree*(top>4)
        yt=hz-top; m=np.clip(YY-yt[None],0,1)*(top[None]>1.2); d=np.clip((YY-yt[None])/np.maximum(top[None],1),0,1); c=mix(C(cols[0]),C(cols[1]),ss(0.,.9,d)); c=mix(c,C(cols[2]),ss(.50,.62,noise(sd+3,H,W,60,90,3))*.6); g=g+(c-g)*m[...,None]
    g=g+(C(P['haze'])-g)*np.broadcast_to(ss(2.2,0.,e)*.75,(H,W))[...,None]
    save('sky-'+name,g,84); save('sky-'+name+'-s',cv2.resize(g,(2048,512),interpolation=cv2.INTER_AREA),84)
DAY=dict(cloud=(0xfffdf3,0xf6eede,0xc3d9eb,0x8fb4d6),haze=0xcfe9ee)
SK={'hub':dict(DAY,seed=21,grad=[(0,0xd9efe9),(4,0xb5e0ec),(12,0x7cc4e8),(24,0x4a9fdc),(46,0x2f7cc6)],big=[(20,1100,560),(100,820,360),(165,980,470),(235,700,300),(300,1000,520)],land=[(50,3.2,200,330,(0x9cc6d6,0xaed5d8,0x8fbccf),0),(55,2.0,30,110,(0x8dbcab,0xa3ccb4,0x7eae9e),.8)]),
 'wash':dict(DAY,seed=22,grad=[(0,0xe4f3e6),(5,0xbfe6ec),(14,0x86cdea),(26,0x55aee2),(46,0x3a8ed2)],big=[(60,1200,640),(150,900,420),(250,1150,600),(330,760,340)],high=9,land=[(60,3.8,0,150,(0x7eb29c,0x98c7a6,0x6da38f),.8),(64,3.0,170,350,(0x9cc6d6,0xaed5d8,0x8fbccf),.3)]),
 'dog':dict(seed=23,cloud=(0xfff3d6,0xffdcb0,0xf0ab98,0xb98fae),haze=0xffdcae,grad=[(0,0xffe3a8),(5,0xffc98e),(13,0xf6a98e),(26,0xb996c0),(46,0x6d8ac8)],big=[(40,1100,560),(130,900,380),(200,1000,500),(300,1200,640)],land=[(70,4.4,0,360,(0xd99a92,0xe8b49a,0xc98a92),.5)]),
 'tea':dict(seed=24,cloud=(0xffffff,0xfdeeee,0xe6d3ea,0xb9b4dc),haze=0xfbe6e6,grad=[(0,0xfdeede),(5,0xf9dce0),(13,0xd6d2f0),(26,0x9fc4ee),(46,0x6ba6e2)],big=[(80,1000,480),(170,1200,600),(280,900,420),(350,700,320)],low=26),
 'hollow':dict(seed=25,stars=1,cloud=(0x6f86c0,0x5a70ae,0x43589a,0x2f4180),haze=0x32487e,grad=[(0,0x3a5a90),(5,0x2c4a86),(14,0x1f3672),(28,0x15265a),(46,0x0c1840)],big=[(30,900,360),(150,1000,420),(270,800,300)],high=3,land=[(80,6.,0,360,(0x1f3a62,0x274a72,0x1a3158),2.)]),
 'hush':dict(seed=26,cloud=(0xfff4e6,0xf3cfd8,0xb7a2d2,0x7a78b8),haze=0xd8b6d2,grad=[(0,0xffd9b8),(4,0xf3b2b6),(12,0xa88ac4),(25,0x5f68b4),(46,0x353f8c)],stars=0,big=[(20,1300,520),(90,1000,460),(160,1200,560),(230,1000,420),(300,1300,600)],low=34,high=4)}
if __name__=='__main__':
    F=[rock,dirt,bark,sand,cloth,check,stripe,biscuit,fur,moss,cloud,glaze,plaster,scale,glow]; J=[(f.__name__,f,()) for f in F]+[('sky-'+k,sky,(k,)) for k in SK]; w=sys.argv[1:]
    if w: J=[j for j in J if j[0] in w]
    with ProcessPoolExecutor(4) as p: [f.result() for f in [p.submit(j[1],*j[2]) for j in J]]; print('ok',len(J))
