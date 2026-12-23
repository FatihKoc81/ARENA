from kurgu import *
import efekt as E, json
K='kayit/'; b=2.4; S=26.4; f=lambda k:k/30
V=Video(S); us=perde(.5,.25,950,600); R='eq=contrast=1.05:gamma=1.05:saturation=1.05'
def kl(ad,k,h=1.0): return Klip(f'{K}w-T-{ad}/t_{ad}.mp4',f(k),h,renk=R)
XI,YI=2250.5,660.2
ZS=[min(2.6,max(640/2106,.34*1.3**i)) for i in range(9)]
class Harita:  # oyunun haritası: farklı yakınlıktaki gerçek görüntüler arasında kesintisiz yakınlaşma
    def __init__(s,z0,z1,n): s.z0,s.z1,s.n=z0,z1,n; s.im={}
    def mer(s,z): return XI,min(max(YI,320/z),2106-320/z)
    def al(s,i):
        if i not in s.im: s.im[i]=Image.open(f'{K}w-harita/h_{i}.jpg').convert('RGB')
        return s.im[i]
    def kes(s,i,z):
        x,y=s.mer(z); X,Y=s.mer(ZS[i]); k=ZS[i]*3; w,h=360/z*k/3*1.0,640/z*k/3
        w,h=(360/z)*k,(640/z)*k; cx=540+(x-X)*k; cy=960+(y-Y)*k; return s.al(i).transform((W,H),Image.AFFINE,(w/W,0,cx-w/2,0,h/H,cy-h/2),Image.BICUBIC)
    def kare(s,n):
        u=n/s.n; u=.5*u+.5*sm(u); z=s.z0*(s.z1/s.z0)**u; i=max(j for j in range(9) if ZS[j]<=z*1.0001); A=s.kes(i,z)
        if i<8:
            fr=math.log(z/ZS[i])/math.log(ZS[i+1]/ZS[i])
            if fr>.5: # sonraki görüntü daha yakın: ortası net, kenarı dışta kalır
                x,y=s.mer(z); X,Y=s.mer(ZS[i+1]); r=z/ZS[i+1]; w,h=int(W*r),int(H*r); B=s.al(i+1).resize((w,h),Image.BICUBIC); m=Image.new('L',(w,h),0); e=int(60*r); ImageDraw.Draw(m).rectangle((e,e if Y-320/ZS[i+1]>1 else -9,w-e,h-e),fill=int(255*(fr-.5)*2)); m=m.filter(ImageFilter.GaussianBlur(e*.45)); A.paste(B,(int(540+(X-x)*z*3-w/2),int(960+(Y-y)*z*3-h/2)),m)
        return np.asarray(A)
def Y(ad,ol=1.0):  # oyunun kendi yazı tipiyle hazırlanmış yazı, kenarı yumuşatılmış
    i=Image.open(f'{K}w-yazi/y_{ad}.png').convert('RGBA'); a=np.asarray(i).copy(); h,w=a.shape[:2]; p=48; rx=np.clip(np.minimum(np.arange(w),w-1-np.arange(w))/p,0,1); ry=np.clip(np.minimum(np.arange(h),h-1-np.arange(h))/p,0,1); a[...,3]=(a[...,3]*np.minimum(rx[None],ry[:,None])).astype('u1'); i=Image.fromarray(a)
    if i.width*ol>1010: ol=1010/i.width
    return i.resize((int(i.width*ol),int(i.height*ol)),Image.LANCZOS)
V.plan(0,2*b,Harita(.34,2.05,int(2*b*FPS)),1,1,perde=perde(.6,.3,900,500))
V.plan(2*b,2.5*b,Resim(K+'w-foto/f_yarat_00000.jpg'),1.0,1.045,cy=.2,perde=perde(.0,1.0,500,760)); V.plan(2.5*b,3*b,Resim(K+'w-foto/f_kisi_osmanli_00000.jpg'),1.0,1.045,cy=.2,perde=perde(.0,1.0,500,760))
V.plan(3*b,4*b,kl('kusatma',14),1.0,1.07,cy=.3,perde=us,sars=6); V.plan(4*b,5*b,kl('meydan',4),1.0,1.05,cy=.6,perde=us); V.plan(5*b,6*b,kl('deniz',30),1.0,1.05,cy=.6,perde=us)
c=6*b; g=.75*b
V.plan(c,c+g,kl('meydan',84),1.05,1.1,cy=.7,perde=us); V.plan(c+g,c+2*g,(kl('kusatmayakin',55) if os.path.exists(K+'w-T-kusatmayakin/t_kusatmayakin.mp4') else kl('kusatma',100)),*((1.0,1.06) if os.path.exists(K+'w-T-kusatmayakin/t_kusatmayakin.mp4') else (1.45,1.55)),cy=.45,perde=us); V.plan(c+2*g,c+3*g,kl('tank',22),1.0,1.05,cy=.6,perde=us); V.plan(c+3*g,c+4*g,kl('fuze',6),1.0,1.05,cy=.45,perde=us)
V.plan(9*b,S,kl('gece',2,.8),1.0,1.12,cy=.35,perde=perde(.35,.6,1500,1000),koyu=.85)
L=Image.open(G+'akinci/www/img/logo.webp').convert('RGBA'); L=L.resize((980,int(980*L.height/L.width)),Image.LANCZOS); P=90; al=Image.new('L',(L.width+2*P,L.height+2*P)); al.paste(L.getchannel('A'),(P,P)); al=al.filter(ImageFilter.GaussianBlur(26)).point(lambda q:min(255,int(q*1.5))); sh=Image.new('RGBA',al.size,(0,0,0,255)); sh.putalpha(al); sh.alpha_composite(L,(P,P)); L=sh
V.yaz(.35,2*b,Y('yil',1.1),540,430,'ac'); V.yaz(1.2,2*b,Y('devlet'),540,620,'yuksel')
V.yaz(2*b,2.5*b,Y('koy'),540,1470,'cak'); V.yaz(2.5*b,3*b,Y('taht'),540,1470,'cak')
for i,a in enumerate(('sur','meydan','deniz')): V.yaz((3+i)*b,(4+i)*b,Y(a),540,420,'cak')
for i,(a,q) in enumerate((('c1300','ok'),('c1453','top'),('c1916','tank'),('c1950','fuze'))): V.yaz(c+i*g,c+(i+1)*g,Y(a,1.15),540,400,'cak'); V.yaz(c+i*g+.12,c+(i+1)*g,Y(q),540,590,'yuksel')
V.yaz(9*b,S+1,L,540,800,'ac',cik=0,gs=.5); V.yaz(9*b+.9,S+1,Y('slogan'),540,1110,'yuksel',cik=0); V.yaz(9*b+1.6,S+1,Y('android'),540,1240,'yuksel',cik=0)
for q in (3,9): V.flas(q*b,.8,.3,(255,240,205))
for t in (2*b,2.5*b,4*b,5*b,c,c+g,c+2*g,c+3*g): V.flas(t,.35,.15,(255,240,205))
M=E.Miks('ses/woe.wav',S,.8); r=E.pencere
M.ek(.0,E.vinc(4.6),.18); 
for t in (2*b,2.5*b,3*b,4*b,5*b,c,c+g,c+2*g,c+3*g): M.ek(t-.25,E.vinc(.45),.28)
M.ek(3*b,E.topAtis(),.9,-.3,.35); M.ek(3*b+.25,E.patlama(2),.5,.2); M.ek(3*b+1.3,E.topAtis(),.7,.3); M.ek(3*b,r(E.kilic(2.2)),.3)
M.ek(4*b,r(E.kilic(2.3,12)),.55); M.ek(4*b+.9,E.oklar(),.5,.3)
M.ek(5*b,r(E.deniz(2.4)),.8); M.ek(5*b+.2,E.topAtis(),.7,-.4,.2); M.ek(5*b+1.2,E.topAtis(),.6,.4)
M.ek(c,r(E.kilic(1.6)),.4); M.ek(c+.1,E.oklar(26,.9),.7); M.ek(c+g,E.topAtis(),.9,0,.3); M.ek(c+g+.7,E.topAtis(),.6,.4); M.ek(c+2*g+.05,E.makineli(12),.55,-.3); M.ek(c+2*g+.8,E.patlama(1.6),.6); M.ek(c+2*g+1.0,E.makineli(8),.4,.4)
M.ek(c+3*g,E.nitro(.8),.35); M.ek(c+3*g+.62,E.patlama(2.6),1,0,.4)
M.yaz('ses/_woe.wav'); V.cikar('cikti/World-of-Empires-reklam.mp4','ses/_woe.wav')
