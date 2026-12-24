"""The painter's water lines, traced from the painting for the river of the world: world/data/river.png and river.json.
   1. node world/checks/river_mask.js     which dots show open water (not covered by anything built, painted or counted): river-mask.bin
   2. python3 world/checks/make_river.py  the lines (needs numpy and Pillow)
   Red: nearness to the heart of a stroke; a dot of the picture for 2 along and 1 down of the painting. Green: 255 where the line is his own (`seen`); 0 where the river is
   hidden from us, and the place is filled with windows cut from his open water near by, set side by side (`reading`)."""
import glob, json, os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
X0,X1=15400,20900; H=1760
m=np.fromfile(os.path.join(HERE,'river-mask.bin'),np.uint8).reshape(440,-1); print({k:int((m==k).sum()) for k in range(4)}); W=m.shape[1]*4
im=Image.new('RGB',(W,H))
for c in range(X0//512,X1//512+1):
    for r in range(4):
        f=glob.glob(os.path.join(ROOT, f'site/tiles/painting/0/{c}_{r}.*'))
        if f: im.paste(Image.open(f[0]).convert('RGB'),(c*512-X0,r*512))
a=np.asarray(im,np.float32); L=a@np.array([.35,.5,.15],np.float32)
def conv(I,k):
    h,w=k.shape; F=np.fft.rfft2(I,s=(I.shape[0]+h,I.shape[1]+w)); G=np.fft.rfft2(k,s=(I.shape[0]+h,I.shape[1]+w)); R=np.fft.irfft2(F*G); return R[h//2:h//2+I.shape[0],w//2:w//2+I.shape[1]]
def gauss(s):
    n=int(3*s)*2+1; x=np.arange(n)-n//2; g=np.exp(-x*x/2/s/s); g/=g.sum(); return np.outer(g,g)
D=L-conv(L,gauss(14))
best=None; turn=None
for t in np.linspace(-80,80,17):
    th=np.radians(t); n=25; y,x=np.mgrid[-n//2+1:n//2+1,-n//2+1:n//2+1].astype(np.float32); u=x*np.cos(th)+y*np.sin(th); v=-x*np.sin(th)+y*np.cos(th)
    env=np.exp(-u*u/2/6.**2); k=env*(np.exp(-v*v/2/1.2**2)/1.2-np.exp(-v*v/2/3.2**2)/3.2); k-=k.mean(); k/=np.abs(k).sum()/2
    r=-conv(D,k[::-1,::-1])*(1-.45*abs(np.sin(th))**3); turn=np.full(L.shape,abs(t),np.float32) if best is None else np.where(r>best,np.float32(abs(t)),turn); best=r if best is None else np.maximum(best,r)
# ---- second part
def dil(b,n):
    b=b.copy()
    for _ in range(n):
        c=b.copy(); c[1:]|=b[:-1]; c[:-1]|=b[1:]; c[:,1:]|=b[:,:-1]; c[:,:-1]|=b[:,1:]; b=c
    return b
clean=~dil(m!=1,2); water=m>0; big=lambda q: np.repeat(np.repeat(q,4,0),4,1)[:H,:W]
for e in json.load(open(os.path.join(ROOT,'world/data/sections/bridge/census.json')))['entries']:
    if e.get('structure') in ('post','banner','gate-frame') or e['kind']=='object':
        a0,b0,a1,b1=e['box']; clean[max(0,b0//4-3):b1//4+4, max(0,(a0-X0)//4-3):(a1-X0)//4+4]=False
C=big(clean); Cf=C.astype(np.float32); w0=conv(Cf,gauss(40))+1e-3; rms=np.sqrt(np.maximum(conv(np.where(C,np.maximum(best,0),0)**2,gauss(40))/w0,1)); R=best/np.clip(rms,3,16)*8.6      # against the ink round about: some of the river is paler
up=((turn>62)&(R>13)&C).astype(np.float32); post=dil(conv(up,np.ones((15,15),np.float32))>17,16); C&=~post; valid0=C      # what stands upright in the water is no water line
lo,hi=(R>8.5)&C,(R>14)&C
keep=hi.copy()
for _ in range(70):
    n=dil(keep,1)&lo; 
    if (n==keep).all(): break
    keep=n
# the heart of every stroke: where it is darker than on either side of it; then, for every dot, how far the nearest one lies, on the river laid flat (DEEP: a dot of depth is that many dots long there)
G=conv(best.astype(np.float32),gauss(.8)); up1,dn1,l1,r1=np.roll(G,1,0),np.roll(G,-1,0),np.roll(G,1,1),np.roll(G,-1,1); heart=keep&(((turn>38)&(G>=l1)&(G>r1))|((turn<58)&(G>=up1)&(G>dn1)))
DEEP,FAR=2.2,14.; lab=heart.copy()
near=lambda b: sum(np.roll(np.roll(b,a,0),c,1).astype(np.int16) for a in (-1,0,1) for c in range(-9,10))
heart&=near(heart)>=9                                    # a speck is no stroke
# each stroke followed along as one smooth line, y by x: the middle of its ink, not the nearest whole dot, or close by it would go in steps
w_g=[np.roll(G,-q,0) for q in range(-2,3)]; top=np.maximum.reduce(w_g); ws=[np.maximum(v-.45*top,0) for v in w_g]; mid=sum(q*v for q,v in zip(range(-2,3),ws))/np.maximum(sum(ws),1e-6); tracks=[]; live=[]
for x in range(W):
    ys=np.nonzero(heart[:,x])[0]; pts=[]; 
    for g in np.split(ys,np.nonzero(np.diff(ys)>1)[0]+1) if len(ys) else []: pts.append(float(np.mean(g+mid[g,x])))
    for t in live: t['free']=True
    for y in pts:
        near_=[t for t in live if t['free'] and abs(t['y'][-1]-y)<=1.2+.5*(x-t['x'][-1])]
        if near_: t=min(near_,key=lambda t:abs(t['y'][-1]-y)); t['x'].append(x); t['y'].append(y); t['free']=False
        else: t={'x':[x],'y':[y],'free':False}; live.append(t); tracks.append(t)
    live=[t for t in live if x-t['x'][-1]<4]
tracks=[t for t in tracks if t['x'][-1]-t['x'][0]>=9]; print('strokes',len(tracks))
h2,w2=H,W//2; field=np.full((h2,w2),FAR,np.float32); off=np.zeros((h2,w2),np.float32)      # how far to the nearest stroke on the river laid flat; how many dots above (-) or below (+) it, for each dot of the picture
ROOM=13.; lines=[]                                       # on the river laid flat: six dots of the painting, up and down
for t in tracks:
    x0,x1=t['x'][0],t['x'][-1]; xs=np.arange(x0,x1+1); y=np.interp(xs,t['x'],t['y']); n=min(9,len(xs)//2); g=np.exp(-np.arange(-n,n+1)**2/2/4.**2); pad=np.concatenate([2*y[0]-y[n:0:-1],y,2*y[-1]-y[-2:-n-2:-1]]); lines.append((xs,np.convolve(pad,g/g.sum(),'valid')))
laid=[]
def clear_run(xs,y,F,room,sx,sy,least,steep=9.):                  # of a stroke, the longest piece that keeps this far from those already there: where two would meet, the later one stops short
    ok=F[np.clip(np.round(y/sy).astype(int),0,F.shape[0]-1),np.clip((xs/sx).astype(int),0,F.shape[1]-1)]>=room; ok&=np.abs(np.gradient(y))<steep; best=(0,0); a=None
    for k,v in enumerate(list(ok)+[False]):
        if v and a is None: a=k
        if not v and a is not None:
            if k-a>best[1]-best[0]: best=(a,k)
            a=None
    return (xs[best[0]:best[1]],y[best[0]:best[1]]) if best[1]-best[0]>=least else None
def lay(xs,y):                                           # one stroke into the picture
    q=clear_run(xs,y,field,ROOM,2,1,12,.3)
    if q is None: return
    rest=[(xs[xs<q[0][0]],y[xs<q[0][0]]),(xs[xs>q[0][-1]],y[xs>q[0][-1]])]; one(*q)
    for r in rest:
        if len(r[0])>=12: lay(*r)                       # what is left on either side of the longest piece
def one(xs,y):
    q=(xs,y); laid.append(q); x0,x1=xs[0],xs[-1]
    i0,i1=max(0,int((x0-FAR)//2)),min(w2-1,int((x1+FAR)//2)+1); X=np.arange(i0,i1+1)*2+.5; xc=np.clip(X,x0,x1); yl=np.interp(xc,xs,y); m_=np.interp(xc,xs,np.gradient(y)); r0,r1=max(0,int(yl.min())-7),min(h2-1,int(yl.max())+8)
    if r1<=r0 or i1<=i0: return
    dv=np.arange(r0,r1+1)[:,None]-yl[None,:]; dx=np.abs(X-xc)[None,:]
    d_=np.where(dx>0,np.hypot(dx,DEEP*dv),DEEP*np.abs(dv)/np.sqrt(1+(DEEP*m_[None,:])**2)); F=field[r0:r1+1,i0:i1+1]; b=d_<F; F[b]=d_[b]; off[r0:r1+1,i0:i1+1][b]=np.broadcast_to(dv,b.shape)[b]
valid=C[:,::2][:h2,:w2]; wat=big(dil(water,2))[:,::2][:h2,:w2]
rows=np.where(wat.any(1))[0]; print('rows',rows[0],rows[-1],'his share',float(valid.sum()/wat.sum()))
wet=wat; wat=np.zeros_like(wet); wat[rows[0]:rows[-1]+1]=True      # where he painted land the world may still have river: lines go everywhere, and show only where there is water
valid[:, (19900-X0)//2:]=False
valid&=conv(valid.astype(np.float32),np.ones((80,80),np.float32)/6400)>.42      # islands of open water among other things: too small to be sure of
lines.sort(key=lambda l:-len(l[0]))                      # the longest first: a short one that runs into it is left out
his=valid.copy(); hole=wat&~valid; mids=np.array([(l[0][len(l[0])//2]//2,l[1][len(l[1])//2]) for l in lines]).astype(int); inside=lambda x,y: 0<=x<w2 and 0<=y<h2 and valid[y,x]
for l,(a,b) in zip(lines,mids):
    if inside(a,b): lay(*l)
rg=np.random.default_rng(1101); bw,bh=150,112; f=14; ii=np.pad(valid.astype(np.int64).cumsum(0).cumsum(1),((1,0),(1,0))); full=(ii[bh:,bw:]-ii[:-bh,bw:]-ii[bh:,:-bw]+ii[:-bh,:-bw])==bw*bh; ys,xs=np.nonzero(full); print('windows of open water',len(ys))
use=np.zeros(len(ys))
for k,y in enumerate(range(0,h2-bh+1,bh-f)):
    for x in range(-(k%3)*47,w2,bw-f):
        x=min(max(x,0),w2-bw)
        if not hole[y:y+bh,x:x+bw].any(): continue
        c=rg.integers(len(ys),size=40); d=[abs(ys[q]-y)*.25+use[q]*400+rg.random()*60 for q in c]; q=c[int(np.argmin(d))]; near=(abs(ys-ys[q])<bh//2)&(abs(xs-xs[q])<bw//2); use[near]+=1
        for n in np.nonzero((mids[:,0]>=xs[q]+f//2)&(mids[:,0]<xs[q]+bw-f//2)&(mids[:,1]>=ys[q]+f//2)&(mids[:,1]<ys[q]+bh-f//2))[0]:      # whole strokes, none cut off at a window's edge
            a,b=mids[n][0]+x-xs[q],mids[n][1]+y-ys[q]
            if not inside(a,b) and inside(*mids[n]): lay(lines[n][0]+2*(x-xs[q]),lines[n][1]+(y-ys[q]))
out=np.where(wat,1-field/FAR,0)
top,bot=rows[0],rows[-1]+1; r=out[top:bot]; r=np.clip(r,0,1); q=(np.where(r>.62,np.round(r*21),np.round(r*21/4)*4)*12).clip(0,252).astype(np.uint8); g=(his[top:bot]*255).astype(np.uint8); a_=(wat[top:bot]*255).astype(np.uint8)
o=off[top:bot]; o=np.clip(128+np.round(np.clip(o,-2.3,2.3)*48/4)*4,1,255).astype(np.uint8); q,g,o=q[:,:-30],g[:,:-30],o[:,:-30]      # the last columns lie beyond the windows
# from high above his strokes would run together: river-far.png holds only his longest, wide apart. A dot of it is 4 along and 2 down.
FAR2,ROOM2=70.,58.; h3,w3=H//2,W//4; f3=np.full((h3,w3),FAR2,np.float32); o3=np.zeros((h3,w3),np.float32); n3=0
for xs,y in sorted(laid,key=lambda l:-len(l[0])):
    c=clear_run(xs,y,f3,ROOM2,4,2,34,.3)
    if c is None: continue
    n3+=1; xs,y=c; n=min(24,len(xs)//2); k=np.exp(-np.arange(-n,n+1)**2/2/9.**2); y=np.convolve(np.concatenate([2*y[0]-y[n:0:-1],y,2*y[-1]-y[-2:-n-2:-1]]),k/k.sum(),'valid'); x0,x1=xs[0],xs[-1]
    i0,i1=max(0,int((x0-FAR2)//4)),min(w3-1,int((x1+FAR2)//4)+1); X=np.arange(i0,i1+1)*4+1.5; xc=np.clip(X,x0,x1); yl=np.interp(xc,xs,y); r0,r1=max(0,int((yl.min()-34)/2)),min(h3-1,int((yl.max()+34)/2)); dv=(np.arange(r0,r1+1)*2+.5)[:,None]-yl[None,:]; d_=np.hypot(np.abs(X-xc)[None,:],DEEP*dv); F=f3[r0:r1+1,i0:i1+1]; b=d_<F; F[b]=d_[b]; o3[r0:r1+1,i0:i1+1][b]=dv[b]
print('long strokes for the view from above',n3); t2,b2=top//2,(bot+1)//2; q3=(np.round(np.clip(1-f3/FAR2,0,1)[t2:b2]*28)*9).astype(np.uint8); s3=np.clip(128+np.round(np.clip(o3[t2:b2],-10,10)*12/2)*2,1,255).astype(np.uint8); keep3=q.shape[1]//2
Image.fromarray(np.dstack([q3,np.zeros_like(q3),s3])[:,:keep3]).save(os.path.join(ROOT,'world/data/river-far.png'),optimize=True); print('far',os.path.getsize(os.path.join(ROOT,'world/data/river-far.png')))
Image.fromarray(np.dstack([q,g,o])).save(os.path.join(ROOT,'world/data/river.png'),optimize=True)
json.dump({'about':"The painter's water lines, traced from the painting by checks/make_river.py. river.png holds one dot for 2 along and 1 down of the painting, from dot x0, y0 on. Red: how near the heart of a stroke lies, 252 on it, 0 at `reach` dots or more, on the river laid flat (a dot of depth counts `deep` dots). Blue: how many dots above or below the nearest stroke the place lies, (blue - 128) / 48, up to 2.5: from it a line can be drawn thin and without steps however close one comes. river-far.png holds only his longest strokes, wide apart, for the view from high above: one dot for 4 along and 2 down, red out of 252 for `far_reach` dots, blue (blue - 128) / 12 dots. Green says whose line it is: his own where open water shows (seen), and where a boat, a tree or a person hides the river, or beyond the traced part, windows cut from his open water near by (reading). At the painted moment the lines lie as he painted them; that they drift once time runs is a reading.",'x0':X0,'y0':int(top),'dots_to_one':[2,1],'reach':FAR,'far_reach':FAR2,'deep':DEEP,'size':[int(q.shape[1]),int(q.shape[0])],'his_share':round(float(his.sum()/wet.sum()),3)},open(os.path.join(ROOT,'world/data/river.json'),'w'),indent=1)
print(open(os.path.join(ROOT,'world/data/river.json')).read(), os.path.getsize(os.path.join(ROOT,'world/data/river.png')))
