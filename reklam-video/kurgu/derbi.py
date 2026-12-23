from kurgu import *
import efekt as E
R='huesaturation=saturation=-0.22:colors=r+y:strength=1,eq=contrast=1.07:gamma=1.24:saturation=1.06'
K='kayit/'; b=1.875; f=lambda k:k/30; S=12*b
v=os.path.exists(K+'D-g11/gol.mp4'); A,ka=(K+('D-g11b' if os.path.exists(K+'D-g11b/gol.mp4') else 'D-g11')+'/gol.mp4',35) if v else (K+'d-g11/gol.mp4',0)
v=os.path.exists(K+'D-g36/gol.mp4'); C,kc=(K+'D-g36/gol.mp4',98) if v else (K+'d-g36/gol.mp4',0)
V=Video(S); alt=perde(.1,.55,500,800); us=perde(.6,.15,1000,500); kl=lambda y,k,h=1.0:Klip(y,f(k),h,renk=R)
V.plan(0,2*b,kl(K+'d-intro1/intro.mp4',2,.95),1.0,1.05,perde=perde(.35,.3,900,700))
V.plan(2*b,3*b,kl(K+'d-intro1/intro.mp4',122,1),1.0,1.04,perde=alt)
V.plan(3*b,4*b,kl(K+'d-intro1/intro.mp4',186,1),1.0,1.04,perde=alt)
V.plan(4*b,5*b,kl(K+'d-g11/gol.mp4',34,1),1.3,1.36,cx=.62,cy=.72,perde=us)
V.plan(5*b,6*b,kl(A,42,1),1.12,1.2,cx=.55,cy=.7,perde=us)
V.plan(6*b,7*b,kl(A,98,1.07),1.0,1.08,cy=.4,perde=us)
V.plan(7*b,7.5*b,kl(A,158,1),1.06,1.14,cy=.35,sars=10)
V.plan(7.5*b,8.25*b,kl(A,223,1),1.0,1.04,perde=perde(.0,.6,500,800))
V.plan(8.25*b,9*b,kl(C,238-kc,1),1.0,1.05,perde=perde(.0,.6,500,800))
# telefon + logo
bg=Image.open(G+'derbi/native/assets/home_bg_blur.jpg').convert('RGB'); w=int(bg.height*W/H); bg=bg.crop(((bg.width-w)//2,0,(bg.width+w)//2,bg.height)).resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(14)).point(lambda q:int(q*.95)); Z=Resim(np.asarray(bg))
V.plan(9*b,12*b,Z,1.0,1.08)
tel=Klip(K+'d-tel/gol.mp4',f(66),1.0,(1920,1080),renk=R) if os.path.exists(K+'d-tel/gol.mp4') else Klip(K+'d-g11/gol.mp4',f(66),1.0,(1920,1080),(0,500,1080,608))
def telf(im,t,fr):
    if 9*b<=t<10*b:
        u=(t-9*b); T=telefon(tel.kare(int(round(u*FPS))),940); koy(im,T,W/2+(1-out(u/.4))*900,985,min(1,(10*b-t)/.12),.97+.02*u)
V.ozel.append(telf)
L=Image.open(G+'derbi/native/assets/logo_cut.png').convert('RGBA').resize((900,865),Image.LANCZOS); a=np.asarray(L).copy(); a[...,3]=(a[...,3]*np.clip((865-np.arange(865))/90,0,1)[:,None]*np.clip((900-np.arange(900))/40,0,1)[None]).astype('u1'); L=Image.fromarray(a)
def parilti(im,t,fr):
    if t>=10*b:
        u=t-10*b; g=Image.new('L',(135,240)); ImageDraw.Draw(g).ellipse((67-60,100-60,67+60,100+60),fill=int(120*min(1,u*3))); g=g.filter(ImageFilter.GaussianBlur(22)).resize((W,H),Image.BICUBIC); im.paste((40,110,255),(0,0),g)
V.ozel.append(parilti)
B='barlow'; w_=(255,255,255); kr=(255,46,46); mv=(70,170,255); T=lambda m,px=230,r=w_,r2=None:yazi(m,B,px,r,r2,1.1)
V.yaz(.35,2*b-.05,T('BU AKŞAM',150),540,560,'kay'); V.yaz(.94,2*b-.05,T('DERBİ VAR',250,w_,(150,200,255)),540,735,'cak')
V.yaz(2*b,3*b,T('İKİ TAKIM',220,w_,(120,190,255)),540,1420,'kay'); V.yaz(3*b,4*b,T('TEK KAZANAN',220,w_,(255,140,140)),540,1420,'kaysag')
V.yaz(4*b,5*b,T('TOPU KAP',240),540,470,'cak'); V.yaz(5*b,6*b,T('ATAĞA KALK',230),540,470,'cak'); V.yaz(6*b+b*.5,7*b,T('VUR!',330,w_,(255,90,60)),540,480,'cak')
V.yaz(7*b,7.5*b,T('GOOOL!',330,(255,240,140),(255,150,20)),540,1400,'cak',cik=0); V.yaz(7.5*b,9*b-.02,T('GOOOL!',330,(255,240,140),(255,150,20)),540,1400,'yok')
V.yaz(9*b,10*b,T('LİG • KUPA',170),540,350,'kay'); V.yaz(9*b+.2,10*b,T('PENALTILAR',170),540,525,'kaysag'); V.yaz(9*b+.45,10*b,yazi('Oyun kolu ve dokunmatik kontrol','barlow2',74,(225,235,255)),540,1400,'yuksel')
V.yaz(10*b,S+1,L,540,800,'ac',cik=0); V.yaz(10*b+.55,S+1,T('Bu maç senin.',150),540,1380,'yuksel',cik=0); V.yaz(10*b+1.0,S+1,yazi('ANDROID OYUNU','barlow2',66,(190,215,255),harf=10),540,1500,'yuksel',cik=0)
for q in (2,3,4,5,7,7.5,8.25,9): V.flas(q*b,.85 if q==7 else .4,.3 if q==7 else .16)
V.flas(10*b,.9,.35)
M=E.Miks('ses/derbi.wav',S,.72)
cs=lambda t: .25 if t<7.5 else .25+.45*min(1,(t-7.5)/5) if t<13.05 else 1.0 if t<17 else max(.15,.9-(t-17)*.4)
M.ek(0,E.tribun(S,cs),.42)
M.ek(.1,E.duduk(.35),.0); M.ek(4*b-.55,E.duduk(.5),.28)
for q in (2,3,4,5,7.5,8.25,9): M.ek(q*b-.25,E.vinc(.5),.35)
for t in (4*b+.35,4*b+1.15,5*b+.3,5*b+1.0): M.ek(t,E.vurus(),.45)
M.ek(6*b+.12,E.vurus(),1.1); M.ek(7*b,E.file_(),.8); M.ek(7*b,E.vurus(),.6)
M.yaz('ses/_derbi.wav'); os.makedirs('cikti',exist_ok=True); V.cikar('cikti/DERBI-reklam.mp4','ses/_derbi.wav')
