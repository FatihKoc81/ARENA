from kurgu import *
import efekt as E
K='kayit/'; b=2.5; S=25; f=lambda k:k/30; X='.'
def y_(ad,ic,yedek): return K+ad+'/'+ic+'.mp4' if os.path.exists(K+ad+'/'+ic+'.mp4') else yedek
V=Video(S); us=perde(.55,.25,900,600); al=perde(.15,.6,500,900)
kl=lambda y,k,h=1.0,r='eq=contrast=1.08:gamma=1.08':Klip(y,f(k),h,renk=r)
se=K+'R-sehir/sehir.mp4'; ce=K+'R-cete/cete.mp4'; om=y_('R-omuz','catisma',ce); mo=y_('R-molotof','catisma',ce); ka=y_('R-karsi','catisma',ce); bo=y_('R-kasap','catisma',ce); sf=y_('R-safak','sehir',se)
V.plan(0,b,kl(se,0,.9),1.0,1.05,perde=us); V.plan(b,2*b,kl(se,68,1),1.0,1.05,perde=us)
V.plan(2*b,3*b,kl(ce,0,1),1.0,1.05,cy=.5,perde=us); V.plan(3*b,4*b,kl(ce,75,1),1.05,1.16,cy=.45,perde=us,sars=6)
V.plan(4*b,5*b,kl(om,OM:=4,1),1.0,1.05,cy=.6,perde=us); V.plan(5*b,6*b,kl(mo,60,1),1.0,1.05,cy=.6,perde=us)
V.plan(6*b,6.5*b,kl(ka,KA:=15,1),1.0,1.06,cy=.6,perde=us); V.plan(6.5*b,7*b,kl(bo,18,1),1.0,1.1,cy=.5,perde=us)
lg=Image.open(G+'reset-night/docs/art-direction/01-logo.jpg').convert('RGB'); kr=lg.crop((160,0,864,572)); g=kr.resize((1080,877),Image.LANCZOS)
Zk=Image.new('RGB',(W,H)); m=Image.new('L',g.size,0); ImageDraw.Draw(m).rectangle((90,60,g.width-90,g.height-60),fill=255); m=m.filter(ImageFilter.GaussianBlur(48)); Zk.paste(g,((W-g.width)//2,400),m); Z=Resim(np.asarray(Zk))
arka=Resim(np.asarray(Image.new('RGB',(W,H),(9,5,7))))
V.plan(7*b,7.5*b,arka); V.plan(7.5*b,8*b,kl(sf,20,1.2,'eq=contrast=1.04'),1.0,1.05,perde=perde(.4,.1,800,500)); V.plan(8*b,S,Z,1.0,1.06,cy=.42)
tk=y_('R-tel','catisma',None)
if tk:
    tel=Klip(tk,f(42),1.0,(1920,1080),renk='eq=contrast=1.06:gamma=1.15')
    def telf(im,t,fr):
        if 7*b<=t<7.5*b: u=t-7*b; koy(im,telefon(tel.kare(int(round(u*FPS))),960),W/2+(1-out(u/.35))*900,980,min(1,(7.5*b-t)/.1),.97+.03*u)
    V.ozel.append(telf)
rg=np.random.default_rng(5); kv=[(rg.uniform(0,W),rg.uniform(0,H),rg.uniform(40,150),rg.uniform(-60,60),rg.uniform(1.2,3.4),rg.uniform(0,6)) for _ in range(46)]
def kivil(im,t,fr):  # uçuşan kıvılcımlar
    if t<8*b and not 3*b<=t<4*b: return
    k=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(k)
    for x,y,vy,vx,r,fz in kv: yy=(y-vy*t*2)%H; xx=(x+vx*t+30*math.sin(t*1.7+fz))%W; o=int(200*(.5+.5*math.sin(t*5+fz))); d.ellipse((xx-r,yy-r,xx+r,yy+r),fill=(255,150,70,o))
    im.paste(k,(0,0),k)
V.ozel.append(kivil)
A='anton'; T=lambda m,px=230,r=(255,255,255),r2=None:yazi(m,A,px,r,r2,1.2); kir=(255,52,40); k2=(170,12,12)
V.yaz(.3,b-.05,T('YILDA',170),540,400,'yuksel'); V.yaz(.7,b-.05,T('BİR GECE',250),540,610,'ac')
V.yaz(b+.1,2*b,T('KURAL YOK',270,kir,k2),540,520,'cak')
V.yaz(2*b+.1,3*b,T('KAPILARI KİLİTLE',200),540,480,'yuksel'); V.yaz(3*b,4*b,T('ÇETE GELİYOR',250,kir,k2),540,480,'cak')
V.yaz(4*b,5*b,T('SAVUN',330),540,470,'cak'); V.yaz(5*b,6*b,T('KARŞILIK VER',240,(255,214,90),(255,90,20)),540,470,'cak')
V.yaz(6*b,6.5*b,T('KAÇIŞ YOK',260),540,470,'cak'); V.yaz(6.5*b,7*b,T('KASAP GELDİ',220,kir,k2),540,330,'cak')
V.yaz(7*b,7.5*b,T('TELEFONUNDA OYNA',180),540,480,'kay'); V.yaz(7.5*b,8*b,T('ŞAFAĞA KADAR',170),540,380,'kay'); V.yaz(7.5*b+.35,8*b,T('DAYAN',290),540,625,'cak')
V.yaz(8*b+.7,S+1,T('GECE ÇÖKTÜ.',120,(235,232,228)),540,1330,'yuksel',cik=0); V.yaz(8*b+1.3,S+1,T('HAYATTA KAL.',150,kir,(200,20,16)),540,1480,'yuksel',cik=0); V.yaz(8*b+2.0,S+1,yazi('ANDROID OYUNU','barlow3',56,(190,184,180),harf=12),540,300,'yuksel',cik=0)
for q in (3,8): V.flas(q*b,.8,.3,(255,60,40) if q==3 else (255,255,255))
for q in (1,2,4,5,6,6.5,7,7.5): V.flas(q*b,.35,.14)
M=E.Miks('ses/reset.wav',S,.8); ow=lambda a:E.okuwav('kayit/r-ses/rn_%s.wav'%a)
for t in ATES if (ATES:=globals().get('ATES')) else [4*b+.17,4*b+.97,4*b+2.27]: M.ek(t,ow('shotgun'),.9,.2,.4)
M.ek(5*b,ow('glass'),.6); M.ek(5*b+.05,ow('explosion'),.7,0,.4); M.ek(5*b+.1,ow('fire'),.5)
M.ek(6*b+.4,ow('reload'),.7); M.ek(6*b+.13,ow('shotgun'),.9); M.ek(6*b+.93,ow('shotgun'),.8); M.ek(6.5*b,ow('swing'),.6); M.ek(8*b,ow('logo_hit'),.8); M.ek(2*b+.2,ow('wind'),.4)
for q in (1,2,3,4,5,6,6.5,7,7.5): M.ek(q*b-.25,E.vinc(.45),.3)
M.yaz('ses/_reset.wav'); V.cikar('cikti/RESET-NIGHT-reklam.mp4','ses/_reset.wav')
