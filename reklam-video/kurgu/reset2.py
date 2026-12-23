from ortak2 import *
b=2.5; S=25; V=Video(S); _y=V.yaz; V.yaz=(lambda a,b_,k,x,y,g='kay',**o:_y(a,b_,k,x,y+(24 if y<700 else 0),g,**o)) if HIK else _y; AD=G+'reset-night/docs/art-direction/'; UI=G+'reset-night/godot/assets/ui/menu/'
# --- sokak sahnesi: ekran göstergeleri ve bayrak temizlendi
q=ac(AD+'02-sokak-yakin-dovus.jpg'); q=sil(q,(660,0,1024,92),20,3); q=sil(q,(28,508,176,548),10,2); q=sil(q,(858,508,1000,540),10,2); q=sil(q,(0,0,122,60),10,3); q=sil(q,(652,122,680,178),6,3); q=sil(q,(685,136,708,212),6,3)
s=2.45; U=330; ST=uzat(buyut(q,s),U,330,.12,.2,ust_n=60); P=lambda x,y:(x*s,y*s+U)
fx,fy=P(888,285)
def ates(X,Y,t,r=520,g=1.0,x=None,y=None):
    x=fx if x is None else x; y=fy if y is None else y; v=.5+.22*math.sin(t*9.1)+.16*math.sin(t*17.3+1)+.1*math.sin(t*31); e=np.exp(-(((X-x)/r)**2+((Y-y)/r)**2))*v*g
    return np.stack([1+e*.75,1+e*.38,1+e*.1],2)
lam=lambda X,Y,t:np.exp(-(((X-P(665,85)[0])/240)**2+((Y-P(665,85)[1])/500)**2))*(.35 if (t*7)%5<.25 else 0)
isk=lambda X,Y,t,u:ates(X,Y,t)-lam(X,Y,t)[:,:,None]
D=der((*P(240,380),420,760,1.0),(*P(560,430),420,150,1.0),(*P(740,300),380,230,.35))
KOR=Parca(90,'kor',(255,140,55),7,1.0,bolge=(.25,1.0)); KOR2=Parca(120,'kor',(255,140,55),8,1.0); YAG=Parca(170,'yagmur',(150,170,200),4,.55)
SISM=[((92,104,122),.42,70,-6,lambda X,Y:np.clip((Y-700)/500,0,1)*np.clip((1900-Y)/500,0,1)),((110,60,30),.3,-30,-30,lambda X,Y:np.exp(-(((X-fx)/600)**2+((Y-fy+150)/500)**2)))]
def sok(k,sure,kay=(-60,0),**a): return Sahne(ST,k,sure,derin=D,kay=kay,isik=isk,bloom=.8,parca=[KOR,YAG],sisler=SISM,vin=.6,**a)
sar=lambda g:(lambda t:(g*math.sin(t*1.9)+g*.4*math.sin(t*5.1),g*.7*math.cos(t*1.5)))
V.plan(0,b,sok([(0,P(735,0)[0],1000,1.0),(1,P(725,0)[0],1050,1.16)],b,sars=sar(5)),1,1)
V.plan(b,2*b,sok([(0,P(300,0)[0],1000,1.0),(1,P(470,0)[0],1000,1.0)],b,kay=(90,0),sars=sar(6)),1,1)
# --- dört bölüm
m=ac(AD+'03-mod-sahneleri.jpg')
def dort(x,y,yz,hd,ek=()):
    i=m.crop((x,y,x+510,y+284)); 
    for k in [yz,hd]+list(ek): i=sil(i,k,10,2)
    return i
Q1=dort(0,0,(8,0,186,48),(16,252,100,276)); Q2=dort(514,2,(8,0,156,46),(16,250,100,274),[(230,122,306,158)]); Q3=dort(0,290,(8,0,288,42),(16,250,110,274),[(434,232,476,270)]); Q4=dort(514,290,(8,0,360,44),(16,250,100,274),[(400,244,496,266)])
def panel(Q,ax,ay,ar): 
    G_=buyut(Q,2.75); return G_,(ax*2.75,ay*2.75,ar*2.75)
PH=636 if not HIK else 500
PN=[panel(Q1,395,120,120),panel(Q2,250,140,170),panel(Q3,110,60,150)]; YZ=None
def paneller(im,t,fr):
    t0,t1=2*b,3.5*b
    if not t0<=t<t1: return
    u=t-t0; im.paste((4,5,7),(0,0,W,H)); d=ImageDraw.Draw(im)
    for i,(g,(ax,ay,ar)) in enumerate(PN):
        o=out((u-.42*i)/.35)
        if o<=0: continue
        z=1.0+.045*u; w,h=1080/z,PH/z; cx=g.size[0]*.5+(-22+16*u)*(1 if i%2 else -1); cy=g.size[1]*.52
        p=g.transform((1080,PH),Image.AFFINE,(w/1080,0,min(max(0,cx-w/2),g.size[0]-w),0,h/PH,min(max(0,cy-h/2),g.size[1]-h)),Image.BICUBIC)
        gx,gy=np.meshgrid(np.arange(0,1080,8)+4,np.arange(0,PH,6)+3); v=.5+.25*math.sin(t*(8+i)+i)+.18*math.sin(t*19+i*2); X=gx/1080*w+cx-w/2; Y=gy/PH*h+cy-h/2
        e=np.exp(-(((X-ax)/ar)**2+((Y-ay)/ar)**2))*v; vur=.9*math.exp(-max(0,u-.42*i-.1)/.18); c=(.6,.32,.1) if i!=1 else (.35,.4,.5)
        L=np.stack([1.12+vur+e*k for k in c],2); L=Image.fromarray(np.clip(L*127/2,0,255).astype('u1')).resize((1080,PH),Image.BILINEAR); p=Image.fromarray(np.clip(np.asarray(p,'f4')*np.asarray(L,'f4')/63.5,0,255).astype('u1'))
        im.paste(p,(int((1-o)*1100*(1 if i%2 else -1)),2+i*(PH+4)))
        koy(im,ETK[i],300 if i!=1 else 780,2+i*(PH+4)+((560 if i else 520) if not HIK else (420,420,95)[i]),min(1,(u-.42*i)/.3))
    im.paste(ImageChops.screen(im,KOR2.kat(t)))
V.ozel.append(paneller)
A='anton'; T=lambda m_,px=230,r=(255,255,255),r2=None:yazi(m_,A,px,r,r2,1.3); kir=(255,52,40); k2=(170,12,12)
ETK=[T('EVİNİ SAVUN',92),T('İÇERİYİ ARA',92),T('BAHÇEYİ TUT',92)]
# --- maskeli saldırgan
q4s=5.0; q4=uzat(buyut(Q4,q4s),260,260,.15,.15); 
V.plan(3.5*b,4.25*b,Sahne(q4,[(0,300*q4s,960,.98),(.25,298*q4s,950,1.04),(1,300*q4s,930,1.22)],.75*b,derin=der((160*q4s,150*q4s+260,520,800,1),(310*q4s,130*q4s+260,240,480,.8)),kay=(-60,0),isik=lambda X,Y,t,u:np.full_like(X,1.25+.5*math.exp(-t/.15)),parca=[KOR2],vin=.6,sars=lambda t:(16*math.exp(-t*2)*math.sin(t*47)+5*math.sin(t*8),14*math.exp(-t*2)*math.cos(t*41)+4*math.cos(t*7))),1,1)
# --- taraf seç: oyunun menü kartları, ıslak sokakta
cb=ac(UI+'characters.jpg').crop((556,0,1262,790)); cb=sil(cb,(160,150,500,735),60,2); CB=uzat(buyut(cb,1.7),300,300,.3,.3)
V.plan(4.25*b,6.5*b,Sahne(CB,[(0,600,960,1.0),(1,600,960,1.12)],2.25*b,isik=lambda X,Y,t,u:ates(X,Y,t,500,.5,600,900)*.8,bloom=.8,parca=[YAG,KOR2],sisler=[((90,100,120),.4,60,-5,lambda X,Y:np.clip((Y-900)/500,0,1))]),1,1)
def kartoku(a):
    i=Image.open(UI+f'home/{a}.png').convert('RGBA'); w=1000; h=int(i.size[1]*w/i.size[0]); al=i.getchannel('A').resize((w,h),Image.LANCZOS); r=buyut(i.convert('RGB'),w/i.size[0]).resize((w,h)); r.putalpha(al); return r
KT={a:kartoku(a) for a in ('card_savunma','card_taarruz','card_ekip','card_hikaye')}
def kartkoy(im,k,x,y,op,ol,par,renk):
    g=Image.new('L',(k.size[0]+160,k.size[1]+160)); g.paste(k.getchannel('A'),(80,80)); g=g.filter(ImageFilter.GaussianBlur(34)).point(lambda v:int(v*par)); s_=Image.new('RGBA',g.size,renk+(0,)); s_.putalpha(g); koy(im,s_,x,y,op,ol); koy(im,k,x,y,op,ol)
def kartlar(im,t,fr):
    if 4.25*b<=t<5.5*b:
        u=t-4.25*b
        for i,(a,c) in enumerate((('card_savunma',(40,120,255)),('card_taarruz',(255,30,30)))):
            o=out((u-.25-.5*i)/.38); 
            if o>0: kartkoy(im,KT[a],540+(1-o)*1000*(-1 if i==0 else 1),760+i*270,min(1,o*1.5),(1 if not HIK else .95)+.02*u,.55+.25*math.sin(t*5+i*2),c)
    elif 5.5*b<=t<6.5*b:
        u=t-5.5*b
        for i,(a,c) in enumerate((('card_hikaye',(255,120,30)),('card_ekip',(200,30,30)))):
            o=out((u-.1-.45*i)/.38)
            if o>0: kartkoy(im,KT[a],540+(1-o)*1000*(1 if i==0 else -1),825+i*290,min(1,o*1.5),(1 if not HIK else .95)+.02*u,.55+.25*math.sin(t*5+i*2),c)
V.ozel.append(kartlar)
V.plan(6.5*b,8*b,sok([(0,P(470,0)[0],1130,1.3),(1,P(560,0)[0],1040,1.0)],1.5*b,kay=(110,0),sars=sar(7)),1,1)
# --- logo
lg=ac(AD+'01-logo.jpg'); LG=uzat(buyut(lg,1.62),760,1100,.2,.2,ust_n=40); ly=1160 if not HIK else 1490
dum=lambda X,Y:np.clip((Y-1100)/600,0,1)
V.plan(8*b,S+1,Sahne(LG,[(0,830,ly,1.05),(.12,830,ly,.84),(1,830,ly,.9)],2*b,isik=lambda X,Y,t,u:ates(X,Y,t,700,.8,830,1700)*(1.25+.9*math.exp(-t/.25)),bloom=.5,parca=[KOR2,Parca(60,'kor',(255,120,40),15,1)],sisler=[((130,72,40),.34,24,-34,dum),((70,75,85),.3,-30,-10,None)],vin=.35),1,1,sars=18)
V.yaz(.3,b-.05,T('YILDA',170),540,370,'yuksel'); V.yaz(.7,b-.05,T('BİR GECE',250),540,585,'ac')
V.yaz(b+.1,2*b,T('KURAL YOK',270,kir,k2),540,400,'cak')
V.yaz(3.5*b,4.25*b,T('GELİYORLAR',250,kir,k2),540,430,'cak')
V.yaz(4.25*b+.05,5.5*b,T('TARAFINI SEÇ',210),540,450,'cak'); V.yaz(5.5*b,6.5*b,T('TEK BAŞINA',165),540,365,'kay'); V.yaz(5.5*b+.45,6.5*b,T('YA DA EKİPLE',170,(255,214,150),(255,120,40)),540,540,'kaysag')
V.yaz(6.5*b+.1,8*b,T('ŞAFAĞA KADAR',180),540,370,'yuksel'); V.yaz(6.5*b+.9,8*b,T('DAYAN',330,kir,k2),540,610,'cak')
y1,y2,y3=(1400,1550,1680) if not HIK else (-900,1085,1205)
V.yaz(8*b+.8,S+1,T('GECE ÇÖKTÜ.',110,(235,232,228)),540,y1,'yuksel',cik=0); V.yaz(8*b+1.4,S+1,T('HAYATTA KAL.',145 if not HIK else 120,kir,(200,20,16)),540,y2,'yuksel',cik=0); V.yaz(8*b+2.0,S+1,yazi('ANDROID OYUNU  •  SİNEMATİK TANITIM','barlow3',44,(190,184,180),harf=5),540,y3,'yuksel',cik=0)
for q in (3.5,8): V.flas(q*b,.8,.3,(255,60,40) if q==3.5 else (255,255,255))
for q in (1,2,4.25,5.5,6.5): V.flas(q*b,.35,.14)
M=E.Miks('ses/reset.wav',S,.8); ow=lambda a:E.okuwav('kayit/r-ses/rn_%s.wav'%a)
M.ek(.2,ow('wind'),.4); M.ek(0,ow('fire'),.35); M.ek(b+.1,ow('swing'),.6)
for i in range(3): M.ek(2*b+.42*i,E.patlama(1.2),.35)
M.ek(2*b+.9,ow('shotgun'),.7,-.2,.3); M.ek(2*b+1.9,ow('glass'),.55); M.ek(2*b+2.0,ow('explosion'),.55,0,.3); M.ek(2*b+2.05,ow('fire'),.45)
M.ek(3.5*b,ow('swing'),.8); M.ek(3.5*b+.9,ow('swing'),.6); M.ek(4.25*b+.25,ow('reload'),.7); M.ek(4.25*b+.8,ow('reload'),.6); M.ek(6.5*b,ow('wind'),.4); M.ek(6.5*b+.9,E.patlama(2),.5); M.ek(8*b,ow('logo_hit'),.8)
for q in (1,2,3.5,4.25,5.5,6.5): M.ek(q*b-.25,E.vinc(.45),.3)
bitir(V,M,'RESET-NIGHT')
