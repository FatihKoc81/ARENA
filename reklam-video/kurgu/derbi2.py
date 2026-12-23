from ortak2 import *
b=1.875; S=12*b; V=Video(S); f=lambda k:k/30; K='kayit/'; DA=G+'derbi/native/assets/'
# --- logo görselinden yazısız stadyum + top
src=ac(G+'derbi/branding/derbi_logo_source.png')
def cerceve(im,ic=46,r=240):   # yuvarlak çerçeveyi koyu gökyüzüyle kapat
    M=Image.new('L',im.size,255); ImageDraw.Draw(M).rounded_rectangle((ic,ic,1254-ic,1254-ic),r,fill=0); M=M.filter(ImageFilter.GaussianBlur(9)).point(lambda v:min(255,int(v*1.6))); d=Image.new('RGB',im.size,(3,8,22)); return Image.composite(d,im,M)
hb=ac(DA+'home_bg.jpg')
def stadyum():   # ana ekranın kendi tribün ve ışıkları, yazısız ve düğmesiz
    a=np.asarray(hb,'f4')[95:652]; n=335; sol=a[:,:315].copy(); sag=a[:,1597:][:,::-1].copy(); q=sag.shape[1]
    for r,k,w in ((sol,100,315),(sag,96,q)):
        t=np.concatenate([r[n:,:k],r[n:,:k][:,::-1]]*3,1)[:,:w]; g=np.clip((np.arange(w)-k*.6)/(k*.4),0,1)[None,:,None]; r[n:]=r[n:]*(1-g)+t*g
        # geçişte ince karartı
    def son(r):
        w=r.shape[1]; g=np.clip(1-(np.arange(w)-w*.5)/(w*.5),0,1)[None,:,None]**1.3; return r*g
    Wd=1254; o=1.585; H_=int(557*o); T=np.zeros((H_,Wd,3),'f4'); y=np.linspace(0,1,H_)[:,None,None]; x=np.abs(np.linspace(-1,1,Wd))[None,:,None]
    T+=np.array((4,9,24))*(1-y)+np.array((26,52,104))*y*(1-.3*x)
    for r,yon in ((son(sol),1),(son(sag),-1)):
        i=np.asarray(buyut(Image.fromarray(np.clip(r,0,255).astype('u1')),o).resize((int(r.shape[1]*o*1.12),H_)),'f4'); w=min(Wd,i.shape[1]); i=i[:,:w]
        if yon==1: T[:,:w]=np.maximum(T[:,:w],i)
        else: T[:,Wd-w:]=np.maximum(T[:,Wd-w:],i[:,::-1])
    # uzak tribün: bulanık ışık noktaları
    r=np.random.default_rng(4); B_=Image.new('RGB',(Wd,H_)); d=ImageDraw.Draw(B_)
    for _ in range(1500):
        x_=r.uniform(150,Wd-150); e_=abs(x_-Wd/2)/(Wd/2); yy=H_*(r.uniform(.60-.18*e_,.93)); rr=r.uniform(1.5,4.5); c_=[(70,110,200),(200,60,60),(190,190,210),(120,130,170),(210,170,90)][r.integers(5)]; k=r.uniform(.25,1); d.ellipse((x_-rr,yy-rr,x_+rr,yy+rr),fill=tuple(int(v*k) for v in c_))
    B_=B_.filter(ImageFilter.GaussianBlur(3.2)); T=np.maximum(T,np.asarray(B_,'f4')*1.5)
    T*=1.18; u_=np.clip(np.arange(H_)/110,0,1)[:,None,None]**1.2; T=np.array((5,11,28))*(1-u_)+T*u_
    return Image.fromarray(np.clip(T,0,255).astype('u1'))
sty=stadyum(); alt_=cerceve(src); tm=Image.new('RGB',(1254,1254),(5,11,28)); tm.paste(sty.filter(ImageFilter.GaussianBlur(2.2)),(0,56))
# top ve çim logo görselinden; yazı ve ışık çizgisi üstte kalmasın diye maske
m=Image.new('L',(1254,1254)); d=ImageDraw.Draw(m); d.rectangle((0,935,1254,1254),fill=255); m=m.filter(ImageFilter.GaussianBlur(9)); m2=Image.new('L',m.size); ImageDraw.Draw(m2).ellipse((382,856,870,1344),fill=255); m2=m2.filter(ImageFilter.GaussianBlur(1.6)); m=ImageChops.lighter(m,m2); tm.paste(alt_,(0,0),m)
s=1.6; BA=uzat(buyut(tm,s),40,360,.6,.2); bx,by=626*s,1010*s+40
TOZ=Parca(60,'toz',(210,225,255),6,.8); HI=Parca(90,'hiz',(210,230,255),9,.9)
proj=[(110*s,170*s+40),(1140*s,170*s+40)]
def lamba(X,Y,t,ac_=1.0):
    a=np.zeros(X.shape,'f4')
    for i,(x,y) in enumerate(proj): a+=np.exp(-(((X-x)/520)**2+((Y-y)/520)**2))*.8
    return a*ac_
def acilis(X,Y,t,u):
    v=0 if t<.25 else (.9 if t<.32 else .15 if t<.42 else 1.0 if t<.5 else .5 if t<.56 else 1.0); return np.stack([.16+v*(.94+lamba(X,Y,t)*k) for k in (.8,.9,1.1)],2)
dt=der((bx,by,300,280,1.3),(bx,by+330,1100,170,1.0))
sis1=[((110,140,190),.5,46,-5,lambda X,Y:np.clip((Y-500)/500,0,1)*np.clip((1800-Y)/600,0,1))]
V.plan(0,2*b,Sahne(BA,[(0,560,900,1.0),(.38,660,960,1.0),(1,bx,1350,1.25)],2*b,derin=dt,kay=(-50,0),isik=acilis,bloom=.6,parca=[TOZ],sisler=sis1,vin=.35),1,1)
# --- oyuncular
cim=buyut(hb.crop((0,768,570,841)),2.2).point(lambda v:int(v*.8)); ST0=Image.new('RGB',(1254,883+160)); ST0.paste(sty,(0,0)); ST0.paste(cim.crop((0,0,1254,160)),(0,883)); ST0=ST0.filter(ImageFilter.GaussianBlur(3)); ST=uzat(buyut(ST0,1.6),60,330,.9,.2,alt_n=90)
def oyuncu(ad,seritsiz=False):
    i=Image.open(DA+ad).convert('RGBA'); a=np.asarray(i).copy()
    if seritsiz: # yandaki beyaz şeritleri forma rengine çevir
        r=a[560:,90:290,:3].astype('f4'); mn=r.min(2); L=r.mean(2,keepdims=True); m=(np.clip((mn-48)/30,0,1)*np.clip((62-(r.max(2)-mn))/20,0,1))[:,:,None]; hedef=np.array((14,34,120),'f4')*(.45+L/330); a[560:,90:290,:3]=np.clip(r*(1-m)+hedef*m,0,255).astype('u1')
    # alt kenar karanlığa karışsın
    h=a.shape[0]; g=np.clip((800-np.arange(h))/270,0,1); a[...,:3]=(a[...,:3]*(.06+.94*g[:,None,None])).astype('u1'); a[...,3]=(a[...,3]*np.clip((860-np.arange(h))/150,0,1)[:,None]).astype('u1')
    al=Image.fromarray(a[...,3]).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7)); i=Image.fromarray(a[...,:3]); o=1.34; w,hh=int(i.size[0]*o),int(i.size[1]*o); r=buyut(i,o).resize((w,hh)).convert('RGBA'); r.putalpha(al.resize((w,hh),Image.LANCZOS)); return r
MV=oyuncu('hero_home.png',True); KZ=oyuncu('hero_away.png')
def hale(k,renk,g=26):
    a=k.getchannel('A').filter(ImageFilter.GaussianBlur(g)).point(lambda v:int(v*.75)); kx=np.clip(np.minimum(np.arange(k.size[0]),k.size[0]-1-np.arange(k.size[0]))/90,0,1); a=Image.fromarray((np.asarray(a)*kx[None]).astype('u1')); r=Image.new('RGBA',k.size,renk+(0,)); r.putalpha(a); return r
MH=hale(MV,(40,120,255)); KH=hale(KZ,(255,40,40))
def parlat(k,p,g=130,guc=.55):   # oyuncunun üstünden geçen ışık
    a=np.asarray(k,'f4').copy(); X=np.arange(a.shape[1])[None]+np.arange(a.shape[0])[:,None]*.35; m=1+guc*np.exp(-((X-p)/g)**2); a[...,:3]*=m[...,None]; return Image.fromarray(np.clip(a,0,255).astype('u1'))
def koyk(im,k,h,x,y,ol,op=1): koy(im,h,x,y,op,ol*1.03); koy(im,k,x,y,op,ol)
stis=lambda r:(lambda X,Y,t,u:np.stack([.8+.5*np.exp(-(((Y-300)/500)**2))*k+.25*math.exp(-t/.2) for k in r],2))
V.plan(2*b,3*b,Sahne(ST,[(0,760,990,1.0),(1,700,990,1.05)],b,isik=stis((.6,.9,1.6)),bloom=.6,parca=[TOZ],vin=.5),1,1)
V.plan(3*b,4*b,Sahne(ST,[(0,935,990,1.0),(1,935,990,1.1)],b,isik=stis((1.1,.9,1.2)),bloom=.6,parca=[TOZ],vin=.5),1,1)
KRV=Parca(60,'kor',(120,180,255),21,.8,bolge=(0,.5)); KRK=Parca(60,'kor',(255,90,60),22,.8,bolge=(.5,1))
HY=110 if HIK else 0
def takimlar(im,t,fr):
    if 2*b<=t<3*b:
        u=t-2*b; o=out(u/.45); koyk(im,parlat(MV,-200+u*900),MH,628-(1-o)*700+u*14,1180-HY,1.0+.03*u)
    elif 3*b<=t<4*b:
        u=t-3*b; o=out(u/.4); koyk(im,parlat(KZ,1100-u*700),KH,790+(1-o)*700-u*8,1150-HY,.86+.02*u); koyk(im,parlat(MV,-100+u*700),MH,270-(1-o)*300+u*8,1170-HY,.86+.02*u)
        a=ImageChops.screen(im,KRV.kat(t)); im.paste(ImageChops.screen(a,KRK.kat(t)))
    else: return
    g=perde(0,.95,10,760); im.paste(g,(0,0),g)
V.ozel.append(takimlar)
# --- topa yakın plan
V.plan(5.25*b,6*b,Sahne(BA,[(0,bx-60,by-60,2.1),(1,bx+40,by-90,1.55)],.75*b,derin=dt,kay=(70,0),isik=supur(300,2600,260,.5,1.0,.7,0,b),bloom=.4,parca=[TOZ,HI],vin=.4,sars=lambda t:(10*math.exp(-t*4)*math.sin(t*45),12*math.exp(-t*4)*math.cos(t*40))),1,1)
# --- maç: geniş plan
R='huesaturation=saturation=-0.45:colors=r+y:strength=1,colorbalance=bs=.10:bm=.06:rs=-.05,eq=contrast=1.16:gamma=1.22:saturation=1.12,unsharp=5:5:0.7'
kl=lambda k,h=1.0:Klip(K+'D-g11b/gol.mp4',f(k),h,renk=R); us=perde(.55,.3,950,600)
V.plan(6*b,7*b,kl(89),1.02,1.12,cx=.5,cy=.4,perde=us); V.plan(7*b,7.25*b,kl(136),1.06,1.16,cx=.2,cy=.3,sars=14)
# --- gol: konfeti
rk=np.random.default_rng(8); KF=[(rk.uniform(-60,W+60),rk.uniform(-H,0),rk.uniform(420,820),rk.uniform(-70,70),rk.uniform(10,22),rk.uniform(0,6.3),rk.uniform(4,11),[(40,130,255),(255,50,50),(255,214,80),(255,255,255)][rk.integers(4)]) for _ in range(230)]
def konfeti(im,t,t0,guc=1.0):
    d=ImageDraw.Draw(im); u=t-t0
    for x,y,vy,vx,r,fz,w_,c_ in KF:
        yy=y+H*.75+vy*u; xx=x+vx*u+30*math.sin(u*2.4+fz)
        if -30<yy<H+30: a=u*w_+fz; k=abs(math.cos(a))*.9+.1; q=.55+.45*abs(math.sin(a)); ca,sa=math.cos(fz+u),math.sin(fz+u); p=[(xx+(ca*dx*r-sa*dy*r*k*.6),yy+(sa*dx*r+ca*dy*r*k*.6)) for dx,dy in ((-1,-1),(1,-1),(1,1),(-1,1))]; d.polygon(p,fill=tuple(int(v*q) for v in c_))
flas_=[(rk.uniform(0,1870),rk.uniform(600,1250),rk.uniform(0,1),rk.uniform(5,11)) for _ in range(26)]
def cosku(X,Y,t,u):
    a=np.full(X.shape,.95,'f4')+lamba(X,Y,t)*(1.0+.3*math.sin(t*9))
    for x,y,fz,h_ in flas_: 
        if (t*h_*.35+fz)%1<.09: a+=1.5*np.exp(-(((X-x)/60)**2+((Y-y)/60)**2))
    return a
V.plan(7.25*b,8.5*b,Sahne(BA,[(0,bx,1050,1.12),(1,bx,1010,1.0)],1.25*b,derin=dt,kay=(40,0),isik=cosku,bloom=.6,parca=[TOZ],vin=.3),1,1)
V.ozel.append(lambda im,t,fr: konfeti(im,t,7.25*b) if 7.25*b<=t<8.5*b else None)
# --- menü kartları
def kes(x0,y0,x1,y1,eg=0):
    i=buyut(hb.crop((x0,y0,x1,y1)),1.42); w,h=i.size; m=Image.new('L',(w*2,h*2)); e=eg*1.42*2; ImageDraw.Draw(m).polygon([(max(0,e)+14,8),(2*w-14+min(0,e),8),(2*w-14,2*h-10),(14,2*h-10)] if 1 else [],fill=255); m=m.filter(ImageFilter.GaussianBlur(12)).point(lambda v:min(255,max(0,int((v-100)*2.6)))).resize((w,h),Image.LANCZOS); i=i.convert('RGBA'); i.putalpha(m); return i
KR=[(kes(110,430,480,654,32),(30,130,255)),(kes(468,430,784,652,18),(60,130,255)),(kes(788,430,1100,652,6),(255,200,40)),(kes(1102,430,1428,652,-12),(255,40,40))]
V.plan(4*b,5.25*b,Sahne(ST,[(0,935,990,1.05),(1,935,990,1.0)],1.25*b,isik=lambda X,Y,t,u:np.full_like(X,.8),bloom=.5,parca=[TOZ],vin=.5),1,1)
def kartlar(im,t,fr):
    if not 4*b<=t<5.25*b: return
    u=t-4*b
    for i,(k,c_) in enumerate(KR):
        o=out((u-.12-.2*i)/.32)
        if o<=0: continue
        x=(297,783)[i%2]; y=(790 if not HIK else 760)+(i//2)*(345 if not HIK else 325); yon=-1 if i%2==0 else 1; ol=474/k.size[0]*(1+.015*u); g=hale(Image.new('RGBA',(k.size[0]+120,k.size[1]+120)),c_) if 0 else None
        a=Image.new('L',(k.size[0]+140,k.size[1]+140)); a.paste(k.getchannel('A'),(70,70)); a=a.filter(ImageFilter.GaussianBlur(26)).point(lambda v:int(v*(.5+.2*math.sin(t*6+i)))); g=Image.new('RGBA',a.size,c_+(0,)); g.putalpha(a)
        koy(im,g,x+yon*(1-o)*800,y,min(1,o*1.4),ol); pr=.7*math.exp(-max(0,u-.32-.2*i)/.14); kk=k if pr<.03 else Image.merge('RGBA',[ch.point(lambda v:min(255,int(v*(1+pr)))) if j<3 else ch for j,ch in enumerate(k.split())]); koy(im,kk,x+yon*(1-o)*800,y,min(1,o*1.4),ol)
V.ozel.append(kartlar)
# --- telefonda ana ekran
V.plan(8.5*b,10*b,Sahne(ST,[(0,1100,990,1.0),(1,950,990,1.05)],1.5*b,isik=stis((.8,1,1.35)),bloom=.6,parca=[TOZ],vin=.5),1,1)
TL=telefon(np.asarray(hb),970)
def telf(im,t,fr):
    if 8.5*b<=t<10*b:
        u=t-8.5*b; o=out(u/.4); k=TL.rotate(-5*(1-o)-1.5+u,Image.BICUBIC,expand=True); koy(im,k,W/2+(1-o)*1000,930 if not HIK else 860,1,.98+.02*u)
V.ozel.append(telf)
# --- kapanış: oyunun logosu, stadyumda
LS=1.5; kn=cerceve(src,34,250); M_=Image.new('L',(1254,1254)); ImageDraw.Draw(M_).rounded_rectangle((14,20,1240,1215),380,fill=255); M_=M_.filter(ImageFilter.GaussianBlur(34)); px_=300 if HIK else 0; kp=tm.resize((1254+2*px_,1254)).filter(ImageFilter.GaussianBlur(16)).point(lambda v:int(v*.5)); kp.paste(kn,(px_,0),M_); kn=kp; KN=uzat(buyut(kn,LS),620,700 if not HIK else 1900,.35,.15,ust_n=30,alt_n=60); lx=(627+px_)*LS; cyk=(620+600*LS+60) if not HIK else 2225
def isl(X,Y,t,u): 
    p=-300+px_*LS+(t-.35)*1500; return .95+.75*math.exp(-t/.25)+.55*np.exp(-(((X+(Y-620)*.4)-p)/170)**2)+.12*np.sin(t*7)*np.exp(-(((Y-620-200*LS)/300)**2))
V.plan(10*b,S+1,Sahne(KN,[(0,lx,cyk,.78),(.12,lx,cyk,.585),(1,lx,cyk,.61)] if not HIK else [(0,lx,cyk,.6),(.12,lx,cyk,.44),(1,lx,cyk,.452)],2*b+.4,derin=der((lx,620+1010*LS,400,330,1.2)),kay=(0,16),isik=isl,bloom=.4,parca=[TOZ],vin=.3),1,1,sars=16)
V.ozel.append(lambda im,t,fr: konfeti(im,t,10*b+.05) if 10*b<=t and 0 else None)
B='barlow'; w_=(255,255,255); T=lambda m,px=230,r=w_,r2=None:yazi(m,B,px,r,r2,1.25)
V.yaz(.5,2*b-.05,T('BU AKŞAM',160),540,390,'kay'); V.yaz(.94,2*b-.05,T('DERBİ VAR',250,w_,(150,200,255)),540,575,'cak')
ty=1400 if not HIK else 1105
V.yaz(2*b,3*b,T('İKİ TAKIM',235,w_,(120,190,255)),540,ty,'kay'); V.yaz(3*b,4*b,T('TEK KAZANAN',225,w_,(255,140,140)),540,ty,'kaysag')
V.yaz(5.25*b,6*b,T('TOPU AL',270),540,430,'cak'); V.yaz(6*b+.2,7*b,T('VUR!',340,w_,(255,90,60)),540,440,'cak')
V.yaz(7*b,7.25*b,T('GOOOL!',330,(255,240,140),(255,150,20)),540,700,'cak',cik=0); V.yaz(7.25*b,8.5*b,T('GOOOL!',330,(255,240,140),(255,150,20)),540,700,'yok')
V.yaz(4*b,5.25*b,T('MAÇINI SEÇ',230),540,440,'cak')
V.yaz(8.5*b+.1,10*b,T('MAÇ CEBİNDE',215),540,450,'kay'); V.yaz(8.5*b+.5,10*b,yazi('Dokunmatik ya da oyun kolu','barlow2',76,(225,235,255)),540,1185 if HIK else 1290,'yuksel')
y1,y2=(1560,1675) if not HIK else (1120,1212)
V.yaz(10*b+.6,S+1,T('Bu maç senin.',140 if not HIK else 96),540,y1,'yuksel',cik=0); V.yaz(10*b+1.0,S+1,yazi('ANDROID OYUNU','barlow2',62 if not HIK else 44,(190,215,255),harf=10),540,y2,'yuksel',cik=0)
for q in (2,3,4,5.25,6,8.5): V.flas(q*b,.4,.16)
V.flas(7*b,.85,.3); V.flas(10*b,.9,.35)
M=E.Miks('ses/derbi.wav',S,.72)
cs=lambda t: .25 if t<7.5 else .25+.45*min(1,(t-7.5)/5) if t<13.05 else 1.0 if t<17 else max(.15,.9-(t-17)*.4)
M.ek(0,E.tribun(S,cs),.42); M.ek(.25,E.patlama(.8),.3); M.ek(5.25*b-.4,E.duduk(.4),.28)
for q in (2,3,4,5.25,6,8.5): M.ek(q*b-.25,E.vinc(.5),.35)
for i in range(4): M.ek(4*b+.12+.2*i,E.vinc(.25),.25)
for t in (5.25*b+.02,5.25*b+.6): M.ek(t,E.vurus(),.6)
M.ek(6*b+.38,E.vurus(),1.1); M.ek(7*b,E.file_(),.8); M.ek(7*b,E.vurus(),.6)
bitir(V,M,'DERBI')
