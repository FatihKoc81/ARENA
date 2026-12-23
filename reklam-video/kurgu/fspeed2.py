from ortak2 import *
b=60/140*4; S=14*b; V=Video(S); f=lambda k:k/30; K='kayit/'
GA=G+'f-speed/godot/assets/ui/'
def araba(ad,kutu,ek=()):
    im=sil(ac(SRC+ad),kutu)
    for k in ek: im=bulan(im,k,6)
    h=im.size[1]; s=1410/h; return uzat(buyut(im,s),260,250,.3,.3),s
def pan(ad,kutu,x0,x1,z0,z1,sure,ek=(),isik=None,cy=(960,960),parca=(),**k):
    T,s=araba(ad,kutu,ek); w=T.size[0]; d=der((w*.5,1000,w*.42,430,1.0),(w*.5,1500,w*.6,300,.6))
    return Sahne(T,[(0,x0*s,cy[0],z0),(1,x1*s,cy[1],z1)],sure,derin=d,kay=(46 if x1>x0 else -46,0),isik=isik,bloom=.75,parca=parca,sisler=[((120,130,150),.22,60,-6,lambda X,Y:np.clip((Y-1150)/500,0,1))],**k)
TOZ=Parca(45,'toz',(200,210,230),3,.8)
# 1) karanlık garaj: önce farlar, sonra ışık süpürür
T,s=araba('0235b3',(990,18,1672,165)); w=T.size[0]
a=np.asarray(T,'f4'); L=a.max(2); far=np.zeros(L.shape,'f4')
for x0,y0,x1,y1 in ((690,425,1070,560),(1430,430,1620,540)): far[int(y0*s+260):int(y1*s+260),int(x0*s):int(x1*s)]=1
fm=Image.fromarray((far*255).astype('u1')).filter(ImageFilter.GaussianBlur(14)); fa=np.asarray(fm,'f4')/255*np.clip((L-120)/90,0,1)
hz=np.asarray(Image.fromarray((fa*255).astype('u1')).resize((w//8,T.size[1]//8)).filter(ImageFilter.GaussianBlur(14)).resize(T.size,Image.BICUBIC),'f4')/255
kd=Image.fromarray(np.clip(a*.035+a*fa[:,:,None]*1.1+hz[:,:,None]*np.array((120,150,200))*.9,0,255).astype('u1')); kk=Image.fromarray((a*.02).astype('u1'))
class Far:
    def __init__(s,A,B): s.A=A; s.B=B
    def kare(s,n):
        t=n/30; v=.55 if t<.08 else (.12 if t<.16 else 1)
        A=Image.fromarray(s.A.kare(n)); return np.asarray(A) if v==1 else np.asarray(Image.blend(Image.fromarray(s.B.kare(n)),A,v))
dd=der((w*.5,1000,w*.42,430,1.0)); kam=[(0,1010*s,1000,1.12),(1,930*s,960,.98)]
acl=lambda X,Y,t,u:np.clip(((t-1.55)*2600-(w-X)*.8-(Y-300)*.3)/500,0,1)
A=Sahne(T,kam,2*b,derin=dd,kay=(-40,0),koyu=kd,acil=acl,isik=supur(w+900,-200,240,.4,1.12,.55,1.6,3.6),parca=[TOZ],sisler=[((120,130,150),.2,50,-6,lambda X,Y:np.clip((Y-1150)/500,0,1))])
V.plan(0,2*b,Far(A,Sahne(kk,kam,2*b,derin=dd,kay=(-40,0))),1,1)
# 2) dört araç
V.plan(2*b,3*b,pan('936def',(80,30,640,175),560,1130,.98,1.06,b,isik=supur(200,3300,260,.4,.95,.6,0,b)),1,1,sars=10)
V.plan(3*b,4*b,pan('e36b9c',(205,20,790,205),1150,520,1.02,1.02,b,isik=supur(3100,0,260,.4,1.0,.6,0,b)),1,1,sars=8)
V.plan(4*b,4.75*b,pan('d2ae36',(1215,18,1774,165),700,1260,1.0,1.05,.75*b,ek=[(1408,480,1492,515)],isik=supur(300,3300,260,.4,1.0,.55,0,.75*b)),1,1,sars=12)
V.plan(4.75*b,5.5*b,pan('5f7a3a',(215,15,820,215),980,430,1.02,1.0,.75*b,ek=[(1090,395,1190,450),(1085,690,1180,745)],isik=supur(2900,0,260,.4,.95,.45,0,.75*b)),1,1,sars=8)
# 3) garaj: oyundaki araç kartları
def kart(ad,ust=0):
    im=buyut(ac(GA+f'cars_art/{ad}.jpg'),1.5); return im   # 1152x648
KA=[kart(x) for x in ('goliath','heritage72','trailforge')]
def garaj(im,t,fr):
    t0,t1=5.5*b,7*b
    if not t0<=t<t1: return
    u=t-t0; im.paste((8,9,12),(0,0,W,H)); d=ImageDraw.Draw(im); y=0
    for i,k in enumerate(KA):
        g=out((u-.11*i)/.36); yon=1 if i%2 else -1; x=int(-36+yon*(1-g)*1200+yon*(u*14-10)); yy=i*640; L=.72+.6*math.exp(-((u-.45-.42*i)/.2)**2); q=k.crop((0,4,1152,640)); 
        if abs(L-1)>.01: q=q.point(lambda v:min(255,int(v*L)))
        im.paste(q,(x,yy)); 
    for i in (1,2): d.rectangle((0,i*640-3,W,i*640+3),fill=(225,30,30))
V.ozel.append(garaj)
# 4) kokpit
c=ac(SRC+'a5b812').crop((782,585,1672,941)); C=uzat(buyut(c,3.2),420,420,.12,.25); V.plan(7*b,8*b,Sahne(C,[(0,1150,970,1.0),(1,1010,960,1.16)],b,derin=der((1000,960,560,480,1)),kay=(-30,0),isik=supur(3600,0,300,.3,.85,.5,0,b),bloom=.5,parca=[TOZ]),1,1)
# 5) oyundan görüntü
R='eq=contrast=1.06:gamma=1.12:saturation=1.08,unsharp=5:5:0.6'
HI=Parca(80,'hiz',(255,235,210),9,.8)
class Ust:
    def __init__(s,k,p): s.k=k; s.p=p
    def kare(s,n): return np.asarray(ImageChops.screen(Image.fromarray(s.k.kare(n)),s.p.kat(n/30)))
us=perde(.45,.35,900,600)
V.plan(8*b,9.25*b,Klip(K+'F-takip/takip.mp4',f(4),1,renk=R),1.12,1.2,cy=.62,perde=us,sars=14)
V.plan(9.25*b,10*b,Klip(K+'F-yagmur/takip.mp4',f(30),1,renk='eq=contrast=1.05:gamma=1.25:saturation=1.1,unsharp=5:5:0.6'),1.12,1.18,cy=.62,perde=us,sars=8)
V.plan(10*b,11*b,Ust(Klip(K+'F-takip/takip.mp4',f(50),1.12,renk=R),HI),1.12,1.22,cy=.62,perde=us,sars=16)
V.plan(11*b,12*b,Klip(K+'F-takip/takip.mp4',0,.5,renk=R+',gblur=sigma=28,eq=brightness=-0.10'),1.15,1.25,perde=perde(.4,.5,1900,900))
tel=Klip(K+'F-tel/takip.mp4',f(4),1.0,(1920,1080),renk='eq=gamma=1.08')
def telf(im,t,fr):
    if 11*b<=t<12*b: u=t-11*b; koy(im,telefon(tel.kare(int(round(u*FPS))),970),W/2+(1-out(u/.35))*900,930,1,.97+.03*u)
V.ozel.append(telf)
# 6) kapanış: oyunun ana ekranı
hb=ac(GA+'home/home_bg.jpg').crop((225,0,1893,672)); hs=1.3; HB=uzat(buyut(hb,hs),760,800 if not HIK else 1500,.3,.1,ust_n=26); cx=(1058-225)*hs
CY=1290 if not HIK else 1690
sul=lambda X,Y,t:(6*np.sin(Y*.035+t*5)*np.clip((Y-1560)/160,0,1),2.5*np.sin(X*.02+t*4)*np.clip((Y-1560)/160,0,1))
V.plan(12*b,S+1,Sahne(HB,[(0,cx,1300,1.15),(.35,cx,CY,.9),(1,cx,CY,.86)] if not HIK else [(0,cx,1500,1.0),(.35,cx,CY,.79),(1,cx,CY,.76)],2*b+.5,derin=der((cx,760+720*.93,430,230,1)),kay=(0,18),isik=supur(-600,3200,300,.5,.95,.4,.3,2.4),bloom=.6,parca=[Parca(60,'kor',(255,140,70),4,.8,alt=1.0)],dalga=sul,vin=.3),1,1,sars=16)
B='barlow'; T=lambda m,px=230,r=(255,255,255),r2=None:yazi(m,B,px,r,r2,1.3); tr=(255,176,60)
V.yaz(.35,2*b,T('KARANLIKTA',190),540,370,'kay'); V.yaz(1.55,2*b,T('BİR CANAVAR VAR',165,(255,235,235),(255,60,50)),540,545,'cak')
V.yaz(2*b,4*b,T('HANGİSİ',250),540,420,'cak'); V.yaz(4*b,5.5*b,T('SENİN?',320,(255,235,200),tr),540,440,'cak')
V.yaz(5.5*b+.15,7*b,T('GARAJINI KUR',215,(255,255,255),(255,210,170)),540,640,'cak')
V.yaz(7*b,8*b,T('DİREKSİYONA GEÇ',175),540,400,'kay')
V.yaz(8*b,9.25*b,T('GAZA BAS',270),540,430,'cak'); V.yaz(9.25*b,10*b,T('YAĞMURDA',230,(225,245,255),(110,190,255)),540,430,'cak')
V.yaz(10*b,11*b,T('SON',230),540,340,'cak'); V.yaz(10*b+.2,11*b,T('HIZ',340,(255,235,200),tr),540,600,'cak')
V.yaz(11*b,12*b,T('YARIŞ SENDE',210),540,480,'kay')
yy=1500 if not HIK else 1030
V.yaz(12*b+.8,S+1,T('Yarış başlasın.',140),540,yy,'yuksel',cik=0); V.yaz(12*b+1.2,S+1,yazi('ANDROID OYUNU','barlow2',62,(255,214,170),harf=10),540,yy+(110 if not HIK else 92),'yuksel',cik=0)
for q in (3,4.75,7,9.25,11): V.flas(q*b,.35,.14)
for q in (2,4,5.5,8,10,12): V.flas(q*b,.75,.26)
M=E.Miks('ses/fspeed.wav',S,.8); rng=np.random.default_rng(2)
M.ek(.12,E.patlama(.6),.25); M.ek(1.5,E.pencere(E.motor(lambda t:40+(75*max(0,math.sin(t*4))**3),2*b-1.5),.06,.12),.5)
for a0,a1,fn,g in [(2,4,lambda t:45+90*sm(t/3),.35),(4,5.5,lambda t:70+80*sm(t/2),.35),(7,8,lambda t:45+110*sm(t/1.7),.45),(8,9.25,lambda t:80+60*sm(t/2),.55),(9.25,10,lambda t:95+40*t,.45),(10,11,lambda t:105+60*sm(t/1.6),.6),(11,12,lambda t:90+50*t,.35)]: s_=(a1-a0)*b; M.ek(a0*b,E.pencere(E.motor(fn,s_),.06,.12),g)
M.ek(10*b,E.nitro(b),.45,0,.3)
for q in (2,4,8,10,12): M.ek(q*b,E.patlama(1.8),.4)
M.ek(9.25*b,E.pencere(E.bant(rng.standard_normal(E.n(.75*b)),1200,8000),.1,.2),.05)
for q in (2,3,4,4.75,5.5,7,8,9.25,10,11,12): M.ek(q*b-.25,E.vinc(.5),.35)
bitir(V,M,'F-SPEED')
