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
dist=np.full(L.shape,FAR,np.float32)
for a in range(-6,7):
    for c in range(-14,15):
        d=float(np.hypot(c,a*DEEP))
        if d>=FAR: continue
        b=np.roll(np.roll(heart,a,0),c,1); dist[b]=np.minimum(dist[b],d)
h2,w2=H,W//2; ink=1-dist[:,:w2*2].reshape(H,w2,2).mean(2)/FAR; valid=C[:,::2][:h2,:w2]; wat=big(dil(water,2))[:,::2][:h2,:w2]
rows=np.where(wat.any(1))[0]; print('rows',rows[0],rows[-1],'his share',float(valid.sum()/wat.sum()))
wet=wat; wat=np.zeros_like(wet); wat[rows[0]:rows[-1]+1]=True      # where he painted land the world may still have river: lines go everywhere, and show only where there is water
valid[:, (19900-X0)//2:]=False
valid&=conv(valid.astype(np.float32),np.ones((80,80),np.float32)/6400)>.42      # islands of open water among other things: too small to be sure of
his=valid.copy(); hole=wat&~valid; out=np.where(valid,ink,0)
rg=np.random.default_rng(1101); bw,bh=150,112; f=14; ii=np.pad(valid.astype(np.int64).cumsum(0).cumsum(1),((1,0),(1,0))); full=(ii[bh:,bw:]-ii[:-bh,bw:]-ii[bh:,:-bw]+ii[:-bh,:-bw])==bw*bh; ys,xs=np.nonzero(full); print('windows of open water',len(ys))
wy=np.minimum(np.minimum(np.arange(bh)+1,bh-np.arange(bh))/f,1); wx=np.minimum(np.minimum(np.arange(bw)+1,bw-np.arange(bw))/f,1); w_=np.outer(wy,wx)
num=np.zeros_like(out); den=np.full_like(out,1e-6); use=np.zeros(len(ys))
for k,y in enumerate(range(0,h2-bh+1,bh-f)):
    for x in range(-(k%3)*47,w2,bw-f):
        x=min(max(x,0),w2-bw)
        if not hole[y:y+bh,x:x+bw].any(): continue
        c=rg.integers(len(ys),size=40); d=[abs(ys[q]-y)*.25+use[q]*400+rg.random()*60 for q in c]; q=c[int(np.argmin(d))]; near=(abs(ys-ys[q])<bh//2)&(abs(xs-xs[q])<bw//2); use[near]+=1
        P=ink[ys[q]:ys[q]+bh,xs[q]:xs[q]+bw]; num[y:y+bh,x:x+bw]=np.where(w_>.99,np.maximum(num[y:y+bh,x:x+bw],P),np.maximum(num[y:y+bh,x:x+bw],np.where(w_>.5,P,0))); den[y:y+bh,x:x+bw]=np.maximum(den[y:y+bh,x:x+bw],w_)
fill=np.clip(num,0,1); soft=conv(his.astype(np.float32),gauss(3)); out=np.where(his,ink,np.where(wat,fill,0))
top,bot=rows[0],rows[-1]+1; r=out[top:bot]; q=(np.round(np.clip(r,0,1)*21)*12).astype(np.uint8); g=(his[top:bot]*255).astype(np.uint8); a_=(wat[top:bot]*255).astype(np.uint8)
q,g=q[:,:-30],g[:,:-30]      # the last columns lie beyond the windows
Image.fromarray(np.dstack([q,g,np.zeros_like(q)])).save(os.path.join(ROOT,'world/data/river.png'),optimize=True)
json.dump({'about':"The painter's water lines, traced from the painting by checks/make_river.py. river.png holds one dot for 2 along and 1 down of the painting, from dot x0, y0 on. Red: how near the heart of a stroke lies, 252 on it, 0 at `reach` dots or more, on the river laid flat (a dot of depth counts `deep` dots). Green says whose line it is: his own where open water shows (seen), and where a boat, a tree or a person hides the river, or beyond the traced part, windows cut from his open water near by (reading). At the painted moment the lines lie as he painted them; that they drift once time runs is a reading.",'x0':X0,'y0':int(top),'dots_to_one':[2,1],'reach':FAR,'deep':DEEP,'size':[int(q.shape[1]),int(q.shape[0])],'his_share':round(float(his.sum()/wet.sum()),3)},open(os.path.join(ROOT,'world/data/river.json'),'w'),indent=1)
print(open(os.path.join(ROOT,'world/data/river.json')).read(), os.path.getsize(os.path.join(ROOT,'world/data/river.png')))
