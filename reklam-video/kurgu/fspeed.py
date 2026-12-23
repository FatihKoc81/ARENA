from kurgu import *
import efekt as E, re
K='kayit/'; b=60/140*4; S=14*b; f=lambda k:k/30; V=Video(S)
R='eq=contrast=1.06:gamma=1.12:saturation=1.05'; us=perde(.5,.2,950,600); al=perde(.25,.6,700,800)
var=lambda ad:os.path.exists(f'{K}{ad}/{IC[ad]}.mp4'); IC={'F-tan':'tanitim','F-takip':'takip','F-yagmur':'takip','F-on':'kamera','F-nitro':'kamera','F-drone':'kamera','F-yan':'kamera'}
def kl(ad,k,h=1.0,r=R): 
    if not var(ad): print('YOK',ad); ad='F-takip'
    return Klip(f'{K}{ad}/{IC[ad]}.mp4',f(k),h,renk=r)
P=[] # (t0,t1,ad,kare,hız,z0,z1,cy,perde)
NI='F-nit1' if os.path.exists(K+'F-nit1/takip.mp4') else 'F-nit2'; IC.update({'F-nit1':'takip','F-nit2':'takip'})
P+=[(0,1.5,'F-tan',8,1,1,1.05,.6,us),(1.5,2.45,'F-tan',85,1,1,1.04,.6,us),(2.45,4,'F-tan',150,.965,1,1.03,.6,us),(4,6,'F-takip',4,1,1,1.05,.6,us),(6,7,'F-drone',56,1,1.05,1.1,.7,us),(7,8,'F-yagmur',30,1,1,1.05,.6,us),(8,8.86,'F-nit2',5,1,1,1.05,.6,us),(8.86,10,'F-nitro',30,1,1,1.06,.6,us),(10,11,'F-drone',2,1,1.05,1.1,.7,us)]
RK={'F-tan':'eq=contrast=1.05:gamma=1.38:saturation=1.05','F-drone':'eq=contrast=1.05:gamma=1.35:saturation=1.1','F-yagmur':'eq=contrast=1.05:gamma=1.22:saturation=1.08'}
for t0,t1,ad,k,h,z0,z1,cy,pr in P: V.plan(t0*b,t1*b,kl(ad,k,h,RK.get(ad,R)),z0,z1,cy=cy,perde=pr,sars=8 if t0 in(4,8,8.86) else 0)
arka=Klip(K+'F-takip/takip.mp4',0,.5,renk=R+',gblur=sigma=28,eq=brightness=-0.12'); V.plan(11*b,S,arka,1.15,1.25,perde=perde(.5,.6,1900,900))
tel=Klip(K+'F-tel/takip.mp4',f(4),1.0,(1920,1080),renk='eq=gamma=1.06')
def telf(im,t,fr):
    if 11*b<=t<12*b: u=t-11*b; koy(im,telefon(tel.kare(int(round(u*FPS))),970),W/2+(1-out(u/.35))*900,940,min(1,(12*b-t)/.1),.97+.03*u)
V.ozel.append(telf)
L=Image.open(G+'f-speed/godot/assets/ui/logo.png').convert('RGBA'); L=L.resize((960,int(960*L.height/L.width)),Image.LANCZOS); Pd=80; a=Image.new('L',(L.width+2*Pd,L.height+2*Pd)); a.paste(L.getchannel('A'),(Pd,Pd)); a=a.filter(ImageFilter.GaussianBlur(24)).point(lambda q:min(255,int(q*1.4))); sh=Image.new('RGBA',a.size,(0,0,0,255)); sh.putalpha(a); sh.alpha_composite(L,(Pd,Pd)); L=sh
B='barlow'; T=lambda m,px=230,r=(255,255,255),r2=None:yazi(m,B,px,r,r2,1.2); tr=(255,176,60); kr=(255,60,40); mv=(120,225,255)
V.yaz(.25,2.45*b,T('MOTORLAR',200),540,400,'kay'); V.yaz(.6,2.45*b,T('HAZIR',270,(255,235,200),tr),540,600,'cak')
V.yaz(2.45*b,4*b,T('6 ARAÇ',230),540,400,'kaysag'); V.yaz(2.45*b+.4,4*b,T('1 BİRİNCİ',230,(255,235,200),tr),540,610,'kaysag')
V.yaz(4*b,6*b,T('GAZA BAS',270),540,440,'cak')
V.yaz(6*b,7*b,T('GECE',300,(225,235,255),(120,150,255)),540,440,'cak'); V.yaz(7*b,8*b,T('YAĞMUR',290,(225,245,255),(110,190,255)),540,440,'cak')
V.yaz(8*b,10*b,T('NİTROYU',200),540,360,'cak'); V.yaz(8*b+.3,10*b,T('PATLAT',290,(235,250,255),(60,170,255)),540,615,'cak')
V.yaz(10*b,11*b,T('15 ARAÇ',210),540,390,'kay'); V.yaz(10*b+.25,11*b,T('5 PİST',230,(255,235,200),tr),540,590,'kaysag')
V.yaz(11*b,12*b,T('DİREKSİYON SENDE',170),540,480,'kay')
V.yaz(12*b,S+1,L,540,800,'ac',cik=0); V.yaz(12*b+.6,S+1,T('Yarış başlasın.',150),540,1130,'yuksel',cik=0); V.yaz(12*b+1.1,S+1,yazi('ANDROID OYUNU','barlow2',66,(255,214,170),harf=10),540,1260,'yuksel',cik=0)
for q in (1.5,2.45,6,7,8.86,10,11): V.flas(q*b,.4,.15)
for q in (4,8,12): V.flas(q*b,.85,.3)
M=E.Miks('ses/fspeed.wav',S,.78)
def hz(ad,k0,h):
    if not var(ad): ad='F-takip'
    v=[float(re.search(r'devir=(\d+)',x).group(1)) for x in open(f'{K}{ad}/gunluk.txt') if 'KARE' in x]; return lambda t: 38+min(1,v[min(len(v)-1,int(k0+t*30*h))]/7500)*150
g_=[(0,2,lambda t:42+ (70*max(0,math.sin(t*3.2))**3 if t<3.1 else 60),.35),(2,4,lambda t:45+90*sm((t-1.6)/1.6),.4),(4,6,hz('F-takip',4,1),.5),(6,8,hz('F-yagmur',4,1),.45),(8,10,lambda t:95+75*sm(t/3.2),.6),(10,11,lambda t:110+40*t,.45),(11,12,hz('F-tel',4,1) if 0 else (lambda t:90+50*t),.35)]
for a0,a1,fn,g in g_: s=(a1-a0)*b; M.ek(a0*b,E.pencere(E.motor(fn,s),.06,.12),g)
M.ek(8*b,E.nitro(2*b),.45,0,.3); M.ek(4*b,E.patlama(1.6),.35); M.ek(8*b,E.patlama(2),.5)
rng=np.random.default_rng(2); M.ek(6*b,E.pencere(E.bant(rng.standard_normal(E.n(2*b)),1200,8000),.2,.2),.05)
for q in (1.5,2.45,4,6,7,8,10,11,12): M.ek(q*b-.25,E.vinc(.5),.35)
M.yaz('ses/_fspeed.wav'); V.cikar('cikti/F-SPEED-reklam.mp4','ses/_fspeed.wav')
