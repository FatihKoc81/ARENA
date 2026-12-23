"""Durağan yüksek kaliteli görselden canlı sahne: derinlik kayması, ışık, sis, kıvılcım, yağmur."""
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops
W,H=1080,1920; q=8; LW,LH=W//q,H//q
LX,LY=np.meshgrid((np.arange(LW)+.5)*q,(np.arange(LH)+.5)*q)
def sm(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def ac(p): return Image.open(p).convert('RGB')
def keskin(im,r=1.6,g=90,e=2): return im.filter(ImageFilter.UnsharpMask(r,g,e))
def buyut(im,s):
    # kademeli büyütme + keskinleştirme; tek seferde büyütmekten daha temiz kenar verir
    w,h=im.size; T=(round(w*s),round(h*s))
    if s>2.2: # sıkıştırma izlerini yumuşat, sonra ölçülü keskinleştir
        im=im.resize((w*2,h*2),Image.LANCZOS); y=im.filter(ImageFilter.MedianFilter(3)); im=Image.blend(im,y,.6); im=keskin(im,2.0,55,3); return keskin(im.resize(T,Image.BICUBIC),2.6,45,3)
    while im.size[0]*1.5<T[0]: im=keskin(im.resize((int(im.size[0]*1.45),int(im.size[1]*1.45)),Image.LANCZOS),1.3,70,2)
    return keskin(im.resize(T,Image.LANCZOS),1.4,60,2)
def uzat(im,ust,alt,ust_k=.25,alt_k=.25,yan=0,ust_n=0,alt_n=0):
    """üste ve alta aynalı, giderek bulanık ve koyu devam ekler"""
    w,h=im.size; T=Image.new('RGB',(w,h+ust+alt)); T.paste(im,(0,ust))
    def parca(kaynak,n,k):
        a=kaynak.resize((w,n),Image.BICUBIC) if kaynak.size[1]<n else kaynak.crop((0,0,w,n))
        a=a.filter(ImageFilter.GaussianBlur(22)); g=np.linspace(1,k,n)[:,None,None]; return Image.fromarray((np.asarray(a,'f4')*g).astype('u1'))
    if ust: b=parca(im.crop((0,0,w,ust_n or min(h//3,ust))).transpose(Image.FLIP_TOP_BOTTOM),ust,ust_k).transpose(Image.FLIP_TOP_BOTTOM); T.paste(b,(0,0))
    if alt: b=parca(im.crop((0,h-(alt_n or min(h//3,alt)),w,h)).transpose(Image.FLIP_TOP_BOTTOM),alt,alt_k); T.paste(b,(0,ust+h))
    # ek yerlerini yumuşat
    for y in ([ust] if ust else [])+([ust+h] if alt else []):
        n=70; y0,y1=max(0,y-n),min(T.size[1],y+n); b=T.crop((0,y0,w,y1)).filter(ImageFilter.GaussianBlur(16)); yy=np.arange(y1-y0)+y0; m=np.clip(1-np.abs(yy-y)/n,0,1)**1.3; T.paste(b,(0,y0),Image.fromarray((np.broadcast_to(m[:,None],(y1-y0,w))*255).astype('u1')))
    return T
_r=np.random.default_rng(11)
def _sis():
    a=np.zeros((512,512),'f4')
    for o in (4,8,16,32,64):
        n=_r.random((o,o)).astype('f4'); n=np.pad(n,2,mode='wrap'); k=512//o; i=Image.fromarray(n).resize(((o+4)*k,)*2,Image.BICUBIC); a+=np.asarray(i)[2*k:2*k+512,2*k:2*k+512]*(4/o)
    a-=a.min(); a/=a.max(); return np.clip((a-.35)*1.9,0,1)
SIS=_sis()
def sis(t,vx=40,vy=-8,ol=1.0,faz=0):
    def al(dx,dy,s):
        x=(LX*s*ol/4+dx).astype(int)%512; y=(LY*s*ol/4+dy).astype(int)%512; return SIS[y,x]
    return .5*al(-vx*t/4+faz,-vy*t/4,1)+.5*al(-vx*t/7+200+faz,-vy*t/6+90,1.7)
class Parca:
    """kıvılcım / kar tozu / yağmur"""
    def __init__(s,n=90,tip='kor',renk=(255,150,60),tohum=1,guc=1.0,bolge=(0,1),alt=1.0):
        r=np.random.default_rng(tohum); s.tip=tip; s.renk=renk; s.g=guc; s.n=n; s.b=bolge; s.alt=alt
        s.p=r.random((n,6))
    def kat(s,t):
        k=2; im=Image.new('L',(W//k,H//k)); d=ImageDraw.Draw(im); w,h=W//k,H//k
        for a,b,c,e,f,g in s.p:
            if s.tip=='kor':
                om=1.6+2.6*c; u=((t/om)+b)%1; x=(s.b[0]+(s.b[1]-s.b[0])*a)*w+math.sin(t*(1+2*e)+g*6.3)*18+u*70*(e-.3); y=h*s.alt*(1.03-u*(.55+.6*f)); v=math.sin(math.pi*u)**.7*(.55+.45*math.sin(t*17*c+g*9)); r=.6+2.1*e*e; L=3+7*c
                dx=70*(e-.3)/om/30*1.5+math.cos(t*(1+2*e)+g*6.3)*.5; d.line((x,y,x-dx*2,y+L*.6),fill=int(255*max(0,v)),width=max(1,int(r*1.6)))
            elif s.tip=='yagmur':
                hz=1.7+.8*c; u=(t*hz+b)%1; x=(a*1.3-.1)*w+u*-60; y=u*(h+160)-80; L=26+34*c; d.line((x,y,x+L*.11,y-L),fill=int(70+110*e*c),width=1)
            elif s.tip=='toz':
                x=((a+t*.012*(e-.5)*4)%1)*w; y=((b-t*.02*(.3+f))%1)*h; v=.35+.35*math.sin(t*1.7*c+g*9); r=.8+2.4*e**3; d.ellipse((x-r,y-r,x+r,y+r),fill=int(200*max(0,v)))
            elif s.tip=='hiz':
                hz=2.4+1.8*c; u=(t*hz+b)%1; an=a*6.283; r0=(.18+u*u*1.1)*h*.8; r1=r0+40+230*u; cx,cy=w/2,h*.46; v=u*(.35+.5*e); d.line((cx+math.cos(an)*r0,cy+math.sin(an)*r0,cx+math.cos(an)*r1,cy+math.sin(an)*r1),fill=int(170*v),width=1)
        if s.tip!='yagmur': gl=im.filter(ImageFilter.GaussianBlur(5)).point(lambda v:min(255,int(v*2.2))); im=ImageChops.lighter(im,gl)
        a=im.resize((W,H),Image.BILINEAR); return Image.merge('RGB',[a.point(lambda v,c=c:int(v*c/255*s.g)) for c in s.renk])
def der(*b):
    """derinlik: (x,y,rx,ry,deger) tuval koordinatında yumuşak tepeler; deger yakınlık"""
    def f(X,Y):
        z=np.zeros_like(X,dtype='f4')
        for x,y,rx,ry,v in b: z=np.maximum(z,v*np.exp(-(((X-x)/rx)**2+((Y-y)/ry)**2)**2))
        return z
    return f
class Sahne:
    """tuval: PIL RGB; kam: [(u,cx,cy,zoom)] ; derin: der(...); kay: derinlik kayması (px) (x,y)
    isik(X,Y,t,u)->(LH,LW[,3]) çarpan; koyu: karanlık tuval + ac(X,Y,t,u)->0..1 karışım; ek(im,t,u)"""
    def __init__(s,tuval,kam,sure,derin=None,kay=(0,0),isik=None,koyu=None,acil=None,ek=None,parca=(),sisler=(),dalga=None,vin=.45,bloom=.0,sars=None):
        s.T=tuval; s.kam=kam; s.n=sure*30; s.der=derin; s.kay=kay; s.isik=isik; s.koyu=koyu; s.acil=acil; s.ek=ek; s.parca=parca; s.sis=sisler; s.dalga=dalga; s.sars=sars
        s.vin=1-vin*np.clip((((LX-W/2)/(W*.75))**2+((LY-H/2)/(H*.62))**2),0,1.3)[:,:,None]
        s.bl=None
        if bloom:
            k=tuval.resize((tuval.size[0]//4,tuval.size[1]//4),Image.BILINEAR); a=np.asarray(k,'f4'); L=a.max(2,keepdims=True); a=a*np.clip((L-175)/70,0,1)*bloom; s.bl=Image.fromarray(a.astype('u1')).filter(ImageFilter.GaussianBlur(9))
    def kamera(s,u):
        k=s.kam
        for i in range(len(k)-1):
            a,b=k[i],k[i+1]
            if u<=b[0] or i==len(k)-2:
                v=(u-a[0])/(b[0]-a[0]); v=min(1.2,max(0,v)); return [a[j]+(b[j]-a[j])*v for j in (1,2,3)]
        return k[0][1:]
    def don(s,T,cx,cy,z,u,t,wh=(W,H),bol=1.0,ince=True):
        w,h=wh; ox,oy=cx/bol-(w/2)/(z*(w/W)*bol),cy/bol-(h/2)/(z*(w/W)*bol); st=1/(z*(w/W)*bol)
        if s.der is None and s.dalga is None: return T.transform(wh,Image.AFFINE,(st,0,ox,0,st,oy),Image.BICUBIC)
        gx,gy=(18,32) if s.dalga is None else (24,64); xs=np.linspace(0,w,gx+1).round().astype(int); ys=np.linspace(0,h,gy+1).round().astype(int)
        PX,PY=np.meshgrid(ox+xs*st,oy+ys*st); CX,CY=PX*bol,PY*bol; dx=np.zeros_like(CX); dy=np.zeros_like(CX)
        if s.der is not None: Z=s.der(CX,CY); dx+=s.kay[0]*(u-.5)*Z; dy+=s.kay[1]*(u-.5)*Z
        if s.dalga is not None: a,b=s.dalga(CX,CY,t); dx=dx+a; dy=dy+b
        PX=PX-dx/bol; PY=PY-dy/bol; m=[]
        for j in range(gy):
            for i in range(gx): m.append(((int(xs[i]),int(ys[j]),int(xs[i+1]),int(ys[j+1])),(PX[j,i],PY[j,i],PX[j+1,i],PY[j+1,i],PX[j+1,i+1],PY[j+1,i+1],PX[j,i+1],PY[j,i+1])))
        return T.transform(wh,Image.MESH,m,Image.BICUBIC)
    def kare(s,n):
        t=n/30; u=n/max(1,s.n); cx,cy,z=s.kamera(u)
        if s.sars: a,b=s.sars(t); cx+=a; cy+=b
        # kamera tuvalin dışına taşmasın (derinlik kaymasına pay bırakılır)
        tw,th=s.T.size; z=max(z,W/(tw-8),H/(th-8)); px=abs(s.kay[0])*.5+(9 if s.dalga else 3); py=abs(s.kay[1])*.5+(20 if s.dalga else 3)
        def sin_(c,yari,boy,p): p=min(p,max(0,boy/2-yari)); return min(max(c,yari+p),boy-yari-p)
        cx=sin_(cx,W/2/z,tw,px); cy=sin_(cy,H/2/z,th,py)
        im=s.don(s.T,cx,cy,z,u,t); X=cx+(LX-W/2)/z; Y=cy+(LY-H/2)/z
        if s.koyu is not None:
            L=np.clip(s.acil(X,Y,t,u),0,1)
            if L.min()<.995: k=s.don(s.koyu,cx,cy,z,u,t); im=Image.composite(im,k,Image.fromarray((L*255).astype('u1')).resize((W,H),Image.BILINEAR))
        G=s.vin
        if s.isik is not None:
            i=s.isik(X,Y,t,u); G=G*(i if i.ndim==3 else i[:,:,None])
        G=np.broadcast_to(np.clip(G,0,2),(LH,LW,3)); g=Image.fromarray((G*127.5).astype('u1')).resize((W,H),Image.BILINEAR)
        im=Image.fromarray(np.clip(np.asarray(im,'u2')*np.asarray(g,'u2')//127,0,255).astype('u1'))
        if s.bl is not None: im=ImageChops.screen(im,s.don(s.bl,cx,cy,z,u,t,(W//4,H//4),4.0).resize((W,H),Image.BILINEAR))
        for (rk,guc,vx,vy,fn) in s.sis:
            a=sis(t,vx,vy)*guc
            if fn is not None: a=a*fn(X,Y)
            a=np.clip(a,0,1)[:,:,None]*np.array(rk,'f4'); im=ImageChops.screen(im,Image.fromarray(a.astype('u1')).resize((W,H),Image.BICUBIC))
        for p in s.parca: im=ImageChops.screen(im,p.kat(t))
        if s.ek: im=s.ek(im,t,u) or im
        return np.asarray(im)
def supur(p0,p1,gen=260,aci=.45,taban=.5,guc=1.1,t0=0,t1=1.0):
    """tuval boyunca kayan ışık bandı"""
    def f(X,Y,t,u):
        v=(t-t0)/(t1-t0); p=p0+(p1-p0)*v; return taban+guc*np.exp(-(((X+Y*aci)-p)/gen)**2)
    return f
def tane(im,f,g=5):
    r=np.random.default_rng(f%7); a=r.normal(0,g,(480,270)); n=Image.fromarray(np.clip(a+128,0,255).astype('u1')).resize((W,H),Image.BILINEAR); return ImageChops.add(im,Image.merge('RGB',(n,)*3),1,-128)
def sil(im,kutu,tuy=14,gur=2.5):
    """kutuyu kenarlarından içeri doğru yumuşak doldurur (logo/yazı kaldırma)"""
    x0,y0,x1,y1=kutu; a=np.asarray(im,'f4').copy(); w,h=x1-x0,y1-y0; y0m,y1m=max(1,y0),min(a.shape[0]-1,y1); x0m,x1m=max(1,x0),min(a.shape[1]-1,x1)
    def yum(v,k): 
        k=max(3,k); K=np.ones(k)/k; p=np.pad(v,((k,k),(0,0)),mode='edge'); return np.stack([np.convolve(p[:,c],K,'same') for c in range(3)],1)[k:-k]
    ys,xs=y1m-y0m,x1m-x0m
    sol=yum(np.median(a[y0m:y1m,max(0,x0m-8):x0m+1],1),15); sag=yum(np.median(a[y0m:y1m,x1m-1:min(a.shape[1],x1m+8)],1),15); us=yum(np.median(a[max(0,y0m-8):y0m+1,x0m:x1m],0),25); al=yum(np.median(a[y1m-1:y1m+8,x0m:x1m],0),25)
    U=np.linspace(0,1,xs)[None,:,None]; Vv=np.linspace(0,1,ys)[:,None,None]
    A=sol[:,None]*(1-U)+sag[:,None]*U; B=us[None]*(1-Vv)+al[None]*Vv; dx=np.minimum(U,1-U)*xs; dy=np.minimum(Vv,1-Vv)*ys; wA=1/(dx+4); wB=1/(dy+4); D=(A*wA+B*wB)/(wA+wB); D+=np.random.default_rng(5).normal(0,gur,(ys,xs,1))
    M=Image.new('L',im.size); ImageDraw.Draw(M).rectangle((x0m+tuy//2,y0m if y0m<=1 else y0m+tuy//2,x1m-tuy//2,y1m-tuy//2),fill=255); M=M.filter(ImageFilter.GaussianBlur(tuy/3)); F=a.copy(); F[y0m:y1m,x0m:x1m]=D
    return Image.composite(Image.fromarray(np.clip(F,0,255).astype('u1')),im,M)
def bulan(im,kutu,r=5):
    M=Image.new('L',im.size); ImageDraw.Draw(M).ellipse(kutu,fill=255); M=M.filter(ImageFilter.GaussianBlur(3)); return Image.composite(im.filter(ImageFilter.GaussianBlur(r)),im,M)
