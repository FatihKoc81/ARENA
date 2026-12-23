# Instagram hikâyesi sürümleri: yazı, logo ve telefon görüntüsü güvenli alanda (üst %14, alt %35, yan %6 boş: x 65-1015, y 269-1248)
import re
K=open('kurgu.py').read()
for a,b in [("genis=940","genis=880"),("'-preset','medium','-crf',str(crf),'-maxrate','14M','-bufsize','20M'","'-preset','slow','-crf',os.environ.get('CRF','23'),'-maxrate','12M','-bufsize','18M','-g','60','-flags','+cgop'"),("'1:a','-c:v','copy',yol]","'1:a','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart','-use_editlist','0',yol]")]:
    assert a in K,a; K=K.replace(a,b)
open('kurgu_h.py','w').write(K)
D={
'derbi':[("540,560,'kay'","540,405,'kay'"),("540,735,'cak'","540,585,'cak'"),("540,1420,'kay')","540,390,'kay')"),("540,1420,'kaysag'","540,390,'kaysag'"),
 ("intro.mp4',122,1),1.0,1.04,perde=alt","intro.mp4',122,1),1.0,1.04,perde=us"),("intro.mp4',186,1),1.0,1.04,perde=alt","intro.mp4',186,1),1.0,1.04,perde=us"),
 ("540,1400,'cak',cik=0","540,1095,'cak',cik=0"),("540,1400,'yok'","540,1095,'yok'"),("540,350,'kay'","540,375,'kay'"),("540,525,'kaysag'","540,530,'kaysag'"),("540,1400,'yuksel')","540,1195,'yuksel')"),
 ("u*FPS))),940)","u*FPS))),860)"),("*900,985","*900,880"),("'barlow2',74","'barlow2',68"),
 ("L=Image.fromarray(a)","L=Image.fromarray(a).resize((730,702),Image.LANCZOS)"),("L,540,800","L,540,640"),("T('Bu maç senin.',150),540,1380","T('Bu maç senin.',130),540,1075"),("harf=10),540,1500","harf=10),540,1190")],
'reset':[("resize((1080,877)","resize((960,780)"),("(W-g.width)//2,400","(W-g.width)//2,300"),("u*FPS))),960)","u*FPS))),860)"),("*900,980","*900,850"),
 ("'KASAP GELDİ',220,kir,k2),540,330","'KASAP GELDİ',175,kir,k2),540,370"),("540,480,'kay'","540,420,'kay'"),("540,380,'kay'","540,390,'kay'"),
 ("'GECE ÇÖKTÜ.',120","'GECE ÇÖKTÜ.',105"),("540,1330","540,1010"),("'HAYATTA KAL.',150","'HAYATTA KAL.',135"),("540,1480","540,1150"),("540,300,'yuksel'","540,318,'yuksel'")],
'woe':[("Y('koy'),540,1470","Y('koy'),540,395"),("Y('taht'),540,1470","Y('taht'),540,395"),("(980,int(980*","(880,int(880*"),("540,800,'ac'","540,640,'ac'"),("540,1110","540,900"),("540,1240","540,1030")],
'fspeed':[("540,360,'cak'","540,390,'cak'"),("540,615,'cak'","540,645,'cak'"),("540,480,'kay'","540,430,'kay'"),("u*FPS))),970)","u*FPS))),860)"),("*900,940","*900,860"),("(960,int(960*","(860,int(860*"),("540,800,'ac'","540,640,'ac'"),("540,1130","540,900"),("540,1260","540,1030")]}
for ad,R in D.items():
    s=open(ad+'.py').read().replace('from kurgu import','from kurgu_h import').replace("'cikti/","'cikti_h/").replace("-reklam.mp4","-hikaye.mp4")
    for a,b in R:
        assert a in s,(ad,a); s=s.replace(a,b)
    if ad=='woe':  # oyun ekranları dik telefon çerçevesinde
        a=s.index("V.plan(2*b,2.5*b,"); e=s.index("\n",a)
        s=s[:a]+"""EK=[Image.open(K+'w-foto/'+q).convert('RGB').crop((0,0,1080,1165)) for q in ('f_yarat_00000.jpg','f_kisi_osmanli_00000.jpg')]
AR=[Resim(np.asarray(q.resize((108,192)).filter(ImageFilter.GaussianBlur(5)).resize((W,H),Image.BICUBIC).point(lambda v:int(v*.55)))) for q in EK]; TF=[telefon(np.asarray(q),640) for q in EK]
V.plan(2*b,2.5*b,AR[0]); V.plan(2.5*b,3*b,AR[1])
def telf(im,t,fr):
    if 2*b<=t<3*b: i=int(t>=2.5*b); u=t-(2+.5*i)*b; koy(im,TF[i],W/2,852+(1-out(u/.3))*500,1,.97+.03*u)
V.ozel.append(telf)"""+s[e:]
    open(ad+'_h.py','w').write(s)
