from synth import *
def hiz(x,r): i=np.arange(0,len(x)-1,r); return np.interp(i,np.arange(len(x)),x)
def tribun(s,cosku):  # cosku(t)->0..1 ; oyundaki sfx.gd kalabalığı gibi süzülmüş gürültü + uğultu kümeleri
    N=n(s); w=rng.standard_normal(N); c=np.array([cosku(t) for t in np.linspace(0,s,200)]); C=np.interp(np.linspace(0,s,N),np.linspace(0,s,200),c)
    a=bant(w,180,900,2)*.55; b=bant(rng.standard_normal(N),500,2600,2)*.4; m=np.zeros(N)
    for k in range(70):  # tek tek bağıran sesler: "oooo"
        d=rng.uniform(.7,1.8); st=rng.uniform(-.3,max(.1,s-.4)); f=rng.uniform(170,420); t=tt(d); v=np.sin(2*np.pi*np.cumsum(f*(1+.10*np.sin(np.pi*t/d)+.015*np.sin(2*np.pi*5*t)))/SR); y=np.tanh(v*3)*np.sin(np.pi*t/d)**.7; y=bant(y,350,1500,2); i=max(0,n(st)) if st>0 else 0; q=min(len(y),N-i); m[i:i+q]+=y[:q]*.10
    tr=(.72+.28*np.sin(2*np.pi*.23*np.arange(N)/SR+1)); return (a*(.25+.9*C)*tr+b*C**1.3*1.1+m*C*1.1)
def vurus(): t=tt(.2); return np.tanh((np.sin(2*np.pi*(70*t+1.5*(1-np.exp(-t*40))))*.9+bant(noise(.2),1200)*np.exp(-t*90)*1.6)*np.exp(-t*22)*2)
def duduk(s=.5): t=tt(s); return np.sin(2*np.pi*2900*t+np.sin(2*np.pi*32*t)*6)*.45*np.minimum(1,t*40)*np.minimum(1,(s-t)*30)
def file_(): t=tt(.5); return bant(noise(.5),1800,9000)*np.exp(-t*11)*np.minimum(1,t*60)*1.5
def vinc(s=.45,v=1): t=tt(s)/s; x=noise(s); return bant(suzgec(x,lambda q:600+5000*np.sin(np.pi*min(1,q/s))),300)*np.sin(np.pi*t)**2*v*1.3   # kesmelerde "vuuş"
def topAtis(): t=tt(1.6); return np.tanh((bant(noise(1.6),None,500)*np.exp(-t*5)*4+np.sin(2*np.pi*(35*t+4*(1-np.exp(-t*9))))*np.exp(-t*4)*1.2)*1.3)
def patlama(s=2.4): t=tt(s); return np.tanh((bant(noise(s),None,700)*np.exp(-t*3)*5+np.sin(2*np.pi*(30*t+5*(1-np.exp(-t*8))))*np.exp(-t*2.6)*1.3+bant(noise(s),1500,6000)*np.exp(-t*14)*1.2)*1.2)
def oklar(k=18,s=.7):
    y=np.zeros(n(s+.4))
    for i in range(k): t=tt(.22); a=bant(noise(.22),2400)*np.exp(-t*22)*.5; j=n(rng.uniform(0,s)); y[j:j+len(a)]+=a
    return y
def makineli(k=14,ar=.075):
    y=np.zeros(n(k*ar+.5))
    for i in range(k): t=tt(.3); a=bant(noise(.3),300,2600)*np.exp(-t*30)*2+bant(noise(.3),None,400)*np.exp(-t*12)*1.4; j=n(i*ar); y[j:j+len(a)]+=a
    return np.tanh(y)
def kilic(s,yog=9):
    y=np.zeros(n(s+.5))
    for i in range(int(s*yog)): t=tt(.35); f=rng.uniform(1800,4200); a=(np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*1.47*t)+.4*np.sin(2*np.pi*f*2.1*t))*np.exp(-t*rng.uniform(14,30))*rng.uniform(.04,.14); j=n(rng.uniform(0,s)); y[j:j+len(a)]+=a
    return y+bant(rng.standard_normal(len(y)),200,1100,2)*.12*(1+.3*np.sin(np.arange(len(y))/SR*9))
def deniz(s): return bant(rng.standard_normal(n(s)),100,900,2)*.3*(1+.5*np.sin(np.arange(n(s))/SR*2.2))
def motor(hz_, s, yuk=1.0):  # hz_(t): ateşleme frekansı ; oyundaki engine_audio.gd formülü
    N=n(s); t=np.arange(N)/SR; f=np.interp(t,np.linspace(0,s,300),[hz_(x) for x in np.linspace(0,s,300)]); p=np.cumsum(f)/SR; ph=p%1; sw=ph*2-1; pu=np.where(ph<.3,1,-.4); sub=np.sin(np.pi*2*p*.5); sub2=np.sin(np.pi*2*p*.25)
    r=sw*.45+pu*.25*yuk+sub*.5+sub2*.25; r=bant(np.tanh(r*1.6),50,3400,2); g=bant(rng.standard_normal(N),80,900,1)*.12; return r*.8+g*(.6+.4*sw)
def nitro(s): t=tt(s); return bant(noise(s),900,9000)*np.minimum(1,t*9)*np.minimum(1,(s-t)*5)*1.6
class Miks:
    def __init__(s,muzik,sure,mk=.8):
        w=wave.open(muzik); x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float).reshape(-1,2).T/32768; s.N=n(sure); s.m=np.zeros((2,s.N)); q=min(s.N,x.shape[1]); s.m[:,:q]=x[:,:q]*mk; s.e=np.zeros((2,s.N))
    def ek(s,t,x,g=1,pan=0,dus=0):
        i=n(t); 
        if i<0: x=x[-i:]; i=0
        q=min(len(x),s.N-i)
        if q<=0: return
        s.e[0,i:i+q]+=x[:q]*g*np.cos((pan+1)*np.pi/4)*1.414; s.e[1,i:i+q]+=x[:q]*g*np.sin((pan+1)*np.pi/4)*1.414
        if dus: z=np.ones(s.N); L=min(n(.5),s.N-i); z[i:i+L]=1-dus*(1-np.linspace(0,1,L)**.7); s.m*=z
    def yaz(s,yol,cik=.5):
        M=s.m+s.e; f=n(cik); M[:,-f:]*=np.linspace(1,0,f); f=n(.02); M[:,:f]*=np.linspace(0,1,f); M=np.tanh(M*1.1)*.93; yazwav('/tmp/_m.wav',M)
        import subprocess; subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/_m.wav','-af','loudnorm=I=-14:TP=-2:LRA=9,aresample=48000,alimiter=limit=0.7:attack=2:release=60:level=0','-ar','48000',yol],check=True)
def pencere(x,gir=.05,cik=.1): a=n(gir); b=n(cik); x=x.copy(); x[:a]*=np.linspace(0,1,a); x[-b:]*=np.linspace(1,0,b); return x
