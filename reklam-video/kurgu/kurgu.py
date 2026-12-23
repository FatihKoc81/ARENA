import numpy as np, subprocess, sys, os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
W,H,FPS=1080,1920,30
G='/home/claude/fatihkoc81/'
F={'barlow':G+'f-speed/godot/assets/fonts/BarlowCondensed-BlackItalic.ttf','barlow2':G+'f-speed/godot/assets/fonts/BarlowCondensed-BoldItalic.ttf','anton':G+'reset-night/godot/assets/fonts/Anton-Regular.ttf','barlow3':G+'reset-night/godot/assets/fonts/BarlowCondensed-SemiBold.ttf'}
_f={}
def font(a,p):
    if (a,p) not in _f: _f[a,p]=ImageFont.truetype(F[a],p)
    return _f[a,p]
def sm(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def out(x): x=min(1,max(0,x)); return 1-(1-x)**4
def geri(x): x=min(1,max(0,x)); c=1.6; return 1+(c+1)*(x-1)**3+c*(x-1)**2
def yazi(metin,fn,px,renk=(255,255,255),renk2=None,golge=1,kon=0,konr=(0,0,0),genis=940,harf=0):
    """tek satır; sığmazsa küçülür. renk2 verilirse dikey geçiş"""
    while True:
        f=font(fn,px); w=f.getlength(metin)+harf*(len(metin)-1)
        if w<=genis: break
        px-=2
    b=f.getbbox(metin,stroke_width=kon); P=40; im=Image.new('L',(int(w)+P*2+kon*2,b[3]-b[1]+P*2)); d=ImageDraw.Draw(im); o=(P-b[0],P-b[1])
    def ciz(dd,sw):
        if harf:
            x=o[0]
            for h in metin: dd.text((x,o[1]),h,font=f,fill=255,stroke_width=sw); x+=f.getlength(h)+harf
        else: dd.text(o,metin,font=f,fill=255,stroke_width=sw)
    ciz(d,0)
    if renk2:
        gr=np.linspace(0,1,im.size[1]-2*P)[:,None,None]; gr=np.concatenate([np.zeros((P,1,1)),gr,np.ones((P,1,1))]); a=(np.array(renk)*(1-gr)+np.array(renk2)*gr); kat=Image.fromarray(np.broadcast_to(a,(im.size[1],im.size[0],3)).astype('uint8'))
    else: kat=Image.new('RGB',im.size,renk)
    S=Image.new('RGBA',im.size,(0,0,0,0))
    if golge:
        g=im.filter(ImageFilter.GaussianBlur(14)).point(lambda v:min(255,int(v*1.25*golge))); S.putalpha(g)
    if kon:
        k=Image.new('L',im.size); ciz(ImageDraw.Draw(k),kon); S.paste(Image.new('RGBA',im.size,konr+(255,)),(0,0),k)
    ust=kat.convert('RGBA'); ust.putalpha(im); return Image.alpha_composite(S,ust)
class Klip:
    """ffmpeg ile kareleri sırayla verir; bas: kaynak saniyesi, hiz: oynatma hızı, kesit: (x,y,w,h) kaynakta"""
    def __init__(s,yol,bas=0,hiz=1.0,wh=(W,H),kesit=None,renk=None):
        s.wh=wh; s.hiz=hiz; s.i=-1; s.k=None; vf=[]
        if kesit: vf.append('crop=%d:%d:%d:%d'%(kesit[2],kesit[3],kesit[0],kesit[1]))
        if renk: vf.append(renk)
        vf.append(f'scale={wh[0]}:{wh[1]}:flags=lanczos'); s.cmd=(['ffmpeg','-v','quiet','-ss',f'{bas:.3f}','-i',yol,'-vf',','.join(vf),'-f','rawvideo','-pix_fmt','rgb24','-']); s.p=None
    def oku(s):
        if s.p is None: s.p=subprocess.Popen(s.cmd,stdout=subprocess.PIPE,bufsize=10**8)
        b=s.p.stdout.read(s.wh[0]*s.wh[1]*3)
        if len(b)<s.wh[0]*s.wh[1]*3: return False
        s.k2=np.frombuffer(b,'u1').reshape(s.wh[1],s.wh[0],3); return True
    def kare(s,n):  # n: klip içi çıkış karesi
        h=n*s.hiz; i=int(h); fr=h-i
        while s.i<i+(1 if fr>1e-3 else 0):
            s.once=getattr(s,'k2',None)
            if not s.oku(): s.bitti=True; break
            s.i+=1
        if fr>1e-3 and s.i==i+1 and s.once is not None and s.hiz<1: a=s.once.astype('f4')*(1-fr)+s.k2*fr; return a.astype('u1')
        return s.k2
class Resim:
    def __init__(s,yol,wh=(W,H)): s.k=np.asarray(Image.open(yol).convert('RGB').resize(wh,Image.LANCZOS) if isinstance(yol,str) else yol)
    def kare(s,n): return s.k
def yakinlas(a,z,cx=.5,cy=.5,dx=0,dy=0):
    if abs(z-1)<1e-3 and not dx and not dy: return Image.fromarray(a)
    h,w=a.shape[:2]; cw,ch=w/z,h/z; x=min(max(0,(w-cw)*cx+dx),w-cw); y=min(max(0,(h-ch)*cy+dy),h-ch)
    return Image.fromarray(a).transform((w,h),Image.AFFINE,(cw/w,0,x,0,ch/h,y),Image.BICUBIC)
def perde(ust=.0,alt=.0,ust_y=700,alt_y=800,renk=(0,0,0)):
    y=np.arange(H); a=np.zeros(H); a+=ust*np.clip(1-y/ust_y,0,1)**1.2; a=np.maximum(a,alt*np.clip((y-(H-alt_y))/alt_y,0,1)**1.1); m=Image.fromarray((np.broadcast_to(a[:,None],(H,W))*255).astype('u1')); r=Image.new('RGBA',(W,H),renk+(0,)); r.putalpha(m); return r
def koy(im,kat,cx,cy,op=1.0,ol=1.0,rot=0):
    if op<=0: return
    if ol!=1: kat=kat.resize((max(1,int(kat.size[0]*ol)),max(1,int(kat.size[1]*ol))),Image.BILINEAR)
    if op<1: kat=kat.copy(); kat.putalpha(kat.getchannel('A').point(lambda v:int(v*op)))
    im.paste(kat,(int(cx-kat.size[0]/2),int(cy-kat.size[1]/2)),kat)
def telefon(kare,gen=1000):  # yatay oyun ekranı, telefon çerçevesinde
    h=int(gen*kare.shape[0]/kare.shape[1]); c=26; T=Image.new('RGBA',(gen+2*c,h+2*c),(0,0,0,0)); d=ImageDraw.Draw(T); d.rounded_rectangle((0,0,gen+2*c-1,h+2*c-1),56,fill=(18,19,23,255),outline=(120,124,134,255),width=3)
    e=Image.fromarray(kare).resize((gen,h),Image.LANCZOS); m=Image.new('L',(gen,h)); ImageDraw.Draw(m).rounded_rectangle((0,0,gen-1,h-1),34,fill=255); T.paste(e,(c,c),m); return T
class Video:
    def __init__(s,sure): s.n=int(round(sure*FPS)); s.pl=[]; s.ya=[]; s.fl=[]; s.ozel=[]
    def plan(s,t0,t1,kaynak,z0=1.0,z1=1.06,cx=.5,cy=.5,perde=None,sars=0,bulanik=0,koyu=1.0): s.pl.append((round(t0*FPS),round(t1*FPS),kaynak,z0,z1,cx,cy,perde,sars,bulanik,koyu))
    def yaz(s,t0,t1,kat,x,y,gir='kay',cik=.18,gs=.32,**k): s.ya.append((t0,t1,kat,x,y,gir,cik,gs))
    def flas(s,t,g=.7,sure=.22,renk=(255,255,255)): s.fl.append((t,g,sure,renk))
    def cikar(s,yol,ses,crf=17,n=os.cpu_count()):
        if os.environ.get('SES'):
            os.rename(yol,yol+'.e.mp4'); subprocess.run(['ffmpeg','-v','error','-y','-i',yol+'.e.mp4','-i',ses,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',yol],check=True); os.remove(yol+'.e.mp4'); print(yol,'ses yenilendi'); return
        # kareler parça parça, ayrı süreçlerde çizilir; sonra birleştirilir
        sn=[round(i*s.n/n) for i in range(n+1)]; pid=[]; ps=[f'{yol}.{i}.mp4' for i in range(n)]
        for i in range(n):
            p=os.fork()
            if p==0:
                try: s.parca(ps[i],sn[i],sn[i+1],crf); os._exit(0)
                except BaseException: import traceback; traceback.print_exc(); os._exit(1)
            pid.append(p)
        kod=[os.waitpid(p,0)[1] for p in pid]; open(yol+'.txt','w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in ps))
        subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',yol+'.txt','-i',ses,'-map','0:v','-map','1:a','-c:v','copy',yol],check=True)
        for p in ps+[yol+'.txt']: os.remove(p)
        print(yol,kod,os.path.getsize(yol))
    def parca(s,yol,f0,f1,crf):
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','medium','-crf',str(crf),'-maxrate','14M','-bufsize','20M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709',yol],stdin=subprocess.PIPE)
        rg=np.random.default_rng(3)
        for f in range(f0,f1):
            t=f/FPS; im=None
            for (a,b,k,z0,z1,cx,cy,pr,sa,bl,ko) in s.pl:
                if a<=f<b:
                    u=(f-a)/max(1,b-a); dx=dy=0
                    if sa: q=sa*math.exp(-(f-a)/9); dx,dy=rg.normal(0,q,2)
                    z=z0+(z1-z0)*u+(.02 if sa else 0); im=yakinlas(k.kare(f-a),z,cx,cy,dx,dy)
                    if bl: im=im.resize((W//8,H//8)).filter(ImageFilter.GaussianBlur(bl)).resize((W,H),Image.BICUBIC)
                    if ko!=1: im=im.point(lambda v:int(v*ko))
                    if pr is not None: im.paste(pr,(0,0),pr)
            if im is None: im=Image.new('RGB',(W,H))
            for fn in s.ozel: fn(im,t,f)
            for (t0,t1,kat,x,y,gir,cik,gs) in s.ya:
                if t0<=t<t1:
                    u=(t-t0)/gs; op=min(1,u*1.6)*min(1,(t1-t)/cik if cik else 1); ol=1; xx,yy=x,y
                    if gir=='kay': xx=x-(1-out(u))*160
                    elif gir=='kaysag': xx=x+(1-out(u))*160
                    elif gir=='cak': ol=1+.9*(1-out(u))
                    elif gir=='yuksel': yy=y+(1-out(u))*70
                    elif gir=='ac': ol=.82+.18*geri(u)
                    koy(im,kat,xx,yy,op,ol*(1+.012*(t-t0)))
            for (tf,g,su,r) in s.fl:
                if tf<=t<tf+su: im=Image.blend(im,Image.new('RGB',(W,H),r),g*(1-(t-tf)/su))
            p.stdin.write(im.tobytes())
        p.stdin.close(); p.wait()
