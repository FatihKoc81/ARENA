from ortak2 import *
K='kayit/'; b=2.4; S=26.4; f=lambda k:k/30; V=Video(S)
R='eq=contrast=1.07:gamma=1.08:saturation=1.1,unsharp=5:5:0.5'
def kl(ad,k,h=1.0): return Klip(f'{K}w-T-{ad}/t_{ad}.mp4',f(k),h,renk=R)
src=open('woe.py').read(); exec(src[src.index("XI,YI="):src.index("V.plan(0,2*b")])  # harita ve yazı yardımcıları

us=perde(.5,.2,950,600)
def fl(X,Y,t,L,taban=1.0):
    a=np.full(X.shape+(3,),taban,'f4')
    for i,(x,y,r,g) in enumerate(L): v=.5+.22*math.sin(t*9.3+i*2)+.16*math.sin(t*17.1+i)+.1*math.sin(t*29+i*3); e=np.exp(-(((X-x)/r)**2+((Y-y)/r)**2))*v*g; a+=e[:,:,None]*np.array((.8,.42,.12),'f4')
    return a
KOR=Parca(80,'kor',(255,150,65),5,1.0); TOZ=Parca(60,'toz',(255,225,170),6,.9)
dumf=lambda x,y,rx,ry:(lambda X,Y:np.exp(-(((X-x)/rx)**2+((Y-y)/ry)**2)))
# kale
kale=ac(SRC+'5f103f'); 
def KALE(k,sure,**a): return Sahne(kale,k,sure,derin=der((850,900,520,560,1.0),(1150,2300,600,700,.9)),kay=(-30,-46),isik=lambda X,Y,t,u:fl(X,Y,t,[(905,1015,90,1.6),(1030,1015,90,1.6)],1.12)+(.35*np.exp(-(((X-1500+500*u)/600)**2+((Y-250)/420)**2)))[:,:,None],parca=[TOZ],sisler=[((150,130,110),.42,46,-3,dumf(500,1250,900,260)),((200,150,100),.25,24,0,dumf(768,300,1200,330))],vin=.4,**a)
V.plan(0,1.25*b,KALE([(0,800,1750,.76),(1,840,1010,1.02)],1.25*b),1,1)
V.plan(1.25*b,2.25*b,Harita(.4,2.05,int(b*FPS)),1,1,perde=perde(.55,.3,900,500))
# divan
div=ac(SRC+'07216b')
isn=lambda X,Y,t:.55*np.clip(np.sin((X*.8+Y*.62)/150+.5*math.sin(t*.7))*.5+.5,0,1)*np.exp(-((X-420+ (Y-420)*-.75)/420)**2)*(Y<1500)
V.plan(2.25*b,3.5*b,Sahne(div,[(0,800,1000,.80),(1,870,1330,1.35)],1.25*b,derin=der((1400,650,170,420,1.6),(370,1000,130,260,1.3),(870,1500,520,130,.5)),kay=(-40,30),isik=lambda X,Y,t,u:fl(X,Y,t,[(1400,700,230,.7),(370,1080,150,.9),(1040,1140,130,.9),(580,1270,100,.9)],1.35)+isn(X,Y,t)[:,:,None]*np.array((1,.85,.6)),bloom=.45,parca=[TOZ],sisler=[((190,150,90),.38,14,-4,dumf(450,650,700,600))],vin=.35),1,1)
# kuşatma: toptan surlara
kus=ac(SRC+'1bbc49'); top=(1330,2230); 
def topisik(X,Y,t,u):
    a=fl(X,Y,t,[(330,2520,150,1.1),(1480,2620,150,1.1),(1130,300,260,1.0),(1230,2130,90,1.0),(1000,620,160,.6)],1.1); p=1.6*math.exp(-t/.12); return a+p*np.exp(-(((X-1290)/520)**2+((Y-2180)/520)**2))[:,:,None]*np.array((1,.75,.4))
def dum2(X,Y): return np.exp(-(((X-900)/800)**2+((Y-700)/230)**2))+.7*np.exp(-(((X-1000)/330)**2+((Y-180)/260)**2))
V.plan(3.5*b,5*b,Sahne(kus,[(0,980,2130,1.32),(.22,960,2000,1.2),(.72,760,900,.95),(1,820,640,1.12)],1.5*b,derin=der((1150,2350,560,330,1.6),(250,1900,420,420,1.1),(800,400,700,330,.4)),kay=(0,60),isik=topisik,bloom=.35,parca=[KOR],sisler=[((205,170,140),.5,38,-12,dum2),((150,110,80),.25,60,-4,dumf(760,1500,900,300))],vin=.35,sars=lambda t:(17*math.exp(-t*3.2)*math.sin(t*50),20*math.exp(-t*3.2)*math.cos(t*43))),1,1)
# meydan
mey=ac(SRC+'dd5ac5')
V.plan(5*b,6*b,Sahne(mey,[(0,760,1040,.86),(1,800,900,1.22)],b,derin=der((760,700,900,170,1.0),(760,1700,1100,700,1.5)),kay=(-36,40),isik=lambda X,Y,t,u:fl(X,Y,t,[],1.12)+(.4*np.exp(-(((X-1130)/500)**2+((Y-350)/380)**2)))[:,:,None],bloom=.5,parca=[TOZ,Parca(40,'kor',(255,170,90),12,.8)],sisler=[((190,150,105),.62,90,-5,dumf(768,840,1100,220)),((160,120,80),.34,120,-3,dumf(768,1300,1200,420))],vin=.35,sars=lambda t:(4*math.sin(t*7),5*math.sin(t*9))),1,1,perde=perde(.62,.1,1150,500))
# deniz: dalgalar hareketli
den=ac(SRC+'d8dea0')
def dal(X,Y,t): g=np.clip((Y-690)/900,0,1); gem=np.exp(-((Y-560)/170)**2); return 7*g*np.sin(Y*.012+X*.006+t*2.2)+3*gem*np.sin(t*1.4+X*.002),16*g*np.sin(Y*.016-t*2.6+X*.004)+5*gem*np.sin(t*1.7+X*.0035)
V.plan(6*b,7*b,Sahne(den,[(0,560,1000,.86),(1,960,900,1.18)],b,isik=lambda X,Y,t,u:fl(X,Y,t,[(820,600,230,1.2),(560,640,90,1.6 if (t*2)%1<.3 else .2),(1240,620,110,1.8 if (t*1.7+.5)%1<.25 else .2)],1.15),dalga=dal,bloom=.45,parca=[KOR],sisler=[((170,110,80),.45,40,-6,dumf(800,480,900,260))],vin=.35),1,1)
# oyundan savaşlar
c=7*b; g=.625*b
def ark(ad):
    i=ac(G+f'akinci/www/img/g_{ad}.jpg').crop((60,30,315,480)).resize((W+120,H+213),Image.BICUBIC).filter(ImageFilter.GaussianBlur(24)); return i.crop((60,100,60+W,100+H)).point(lambda v:int(v*.72))
for i,ad in enumerate(('ok','top','tank','fuze')): V.plan(c+i*g,c+(i+1)*g,Sahne(ark(ad).resize((1240,2204)),[(0,620,1102,.9),(1,620,1102,1.0)],g,parca=[KOR],vin=.5),1,1,perde=perde(.35,.35,1000,800))
def cer(ad):
    w=700 if not HIK else 600; i=buyut(ac(G+f'akinci/www/img/g_{ad}.jpg'),w/360); w,h=i.size; T_=Image.new('RGBA',(w+200,h+200)); s_=Image.new('L',T_.size); ImageDraw.Draw(s_).rounded_rectangle((90,100,w+110,h+130),40,fill=230); T_.putalpha(s_.filter(ImageFilter.GaussianBlur(32)))
    d=ImageDraw.Draw(T_); d.rounded_rectangle((86,86,w+113,h+113),34,fill=(74,46,18,255)); d.rounded_rectangle((89,89,w+110,h+110),31,fill=(226,180,92,255)); d.rounded_rectangle((95,95,w+104,h+104),26,fill=(64,38,16,255)); m=Image.new('L',(w,h)); ImageDraw.Draw(m).rounded_rectangle((0,0,w-1,h-1),20,fill=255); T_.paste(i,(100,100),m); return T_
CR=[cer(x) for x in ('ok','top','tank','fuze')]
def kartc(im,t,fr):
    if c<=t<c+4*g:
        i=min(3,int((t-c)/g)); u=t-c-i*g; o=out(u/.3); yon=1 if i%2 else -1; k=CR[i]; cy_=1200 if not HIK else 1085
        pr=math.exp(-u/.16)*.5; k2_=k if pr<.02 else Image.merge('RGBA',[ch.point(lambda v:min(255,int(v*(1+pr)))) if j<3 else ch for j,ch in enumerate(k.split())])
        k2_=k2_.rotate(yon*(-7*(1-o)-1.2+u*1.2),Image.BICUBIC); koy(im,k2_,540+yon*(1-o)*900,cy_,1,1+.04*u)
V.ozel.append(kartc)
e0=c+4*g
# kapanış
V.plan(e0,S+1,Sahne(kus,[(0,768,760,1.05),(1,768,1010,.80)],S-e0+.5,derin=der((800,400,700,330,.6),(700,1700,900,500,1.3)),kay=(0,40),isik=lambda X,Y,t,u:fl(X,Y,t,[(1130,300,260,1.0),(330,2520,150,1.1),(1230,2130,90,1.0)],.8+.5*math.exp(-t/.3)),bloom=.3,parca=[KOR],sisler=[((205,170,140),.4,38,-12,dum2)],vin=.5),1,1,perde=perde(.3,.75,900,1250) if not HIK else perde(.35,.7,900,1500))
L=Image.open(G+'akinci/www/img/logo.webp').convert('RGBA'); L=L.resize((950,int(950*L.height/L.width)),Image.LANCZOS); P=110; al=Image.new('L',(L.width+2*P,L.height+2*P)); al.paste(L.getchannel('A'),(P,P)); al=al.filter(ImageFilter.GaussianBlur(34)).point(lambda q:min(255,int(q*1.7))); sh=Image.new('RGBA',al.size,(0,0,0,255)); sh.putalpha(al); sh.alpha_composite(L,(P,P)); L=sh
V.yaz(.35,1.25*b,Y('yil',1.1),540,430,'ac'); V.yaz(1.25*b+.15,2.25*b,Y('devlet'),540,480,'yuksel')
V.yaz(2.25*b+.05,2.875*b,Y('koy'),540,430,'cak'); V.yaz(2.875*b,3.5*b,Y('taht'),540,430,'cak')
V.yaz(3.5*b+.1,5*b,Y('sur'),540,420,'cak'); V.yaz(5*b,6*b,Y('meydan'),540,420,'cak'); V.yaz(6*b,7*b,Y('deniz'),540,420,'cak')
for i,(a,q) in enumerate((('c1300','ok'),('c1453','top'),('c1916','tank'),('c1950','fuze'))): V.yaz(c+i*g,c+(i+1)*g,Y(a,1.15),540,400,'cak'); V.yaz(c+i*g+.12,c+(i+1)*g,Y(q),540,590,'yuksel')
yy=(1130,1430,1560) if not HIK else (760,1040,1175)
V.yaz(e0,S+1,L,540,yy[0],'ac',cik=0,gs=.5); V.yaz(e0+.9,S+1,Y('slogan'),540,yy[1],'yuksel',cik=0); V.yaz(e0+1.5,S+1,Y('android'),540,yy[2],'yuksel',cik=0)
for q in (3.5*b,e0): V.flas(q,.8,.3,(255,240,205))
for t in (1.25*b,2.25*b,5*b,6*b,c,c+g,c+2*g,c+3*g): V.flas(t,.35,.15,(255,240,205))
M=E.Miks('ses/woe.wav',S,.8); r=E.pencere
for t in (1.25*b,2.25*b,2.875*b,3.5*b,5*b,6*b,c,c+g,c+2*g,c+3*g,e0): M.ek(t-.25,E.vinc(.45),.28)
M.ek(3.5*b,E.topAtis(),1,.3,.35); M.ek(3.5*b+.9,E.patlama(2),.5,.2); M.ek(3.5*b+2.0,E.topAtis(),.7,.3); M.ek(3.5*b+2.5,E.patlama(2),.5)
M.ek(5*b,r(E.kilic(2.3,12)),.55); M.ek(5*b+.9,E.oklar(),.5,.3)
M.ek(6*b,r(E.deniz(2.4)),.8); M.ek(6*b+.2,E.topAtis(),.7,-.4,.2); M.ek(6*b+1.2,E.topAtis(),.6,.4)
M.ek(c,r(E.kilic(1.4)),.4); M.ek(c+.1,E.oklar(26,.9),.7); M.ek(c+g,E.topAtis(),.9,0,.3); M.ek(c+g+.7,E.topAtis(),.6,.4); M.ek(c+2*g+.05,E.makineli(12),.55,-.3); M.ek(c+2*g+.8,E.patlama(1.6),.6)
M.ek(c+3*g,E.nitro(.8),.35); M.ek(c+3*g+.62,E.patlama(2.6),1,0,.4); M.ek(e0,E.patlama(2),.4)
bitir(V,M,'World-of-Empires')
