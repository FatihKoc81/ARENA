import numpy as np, wave
SR=48000
rng=np.random.default_rng(7)
def n(s): return int(round(s*SR))
def tt(s): return np.arange(n(s))/SR
def noise(s): return rng.standard_normal(n(s))*.35
def bant(x,lo=None,hi=None,o=4):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=np.ones_like(f)
    if lo: g*=1/np.sqrt(1+(lo/np.maximum(f,1e-3))**(2*o))
    if hi: g*=1/np.sqrt(1+(f/hi)**(2*o))
    return np.fft.irfft(X*g,len(x))
def suzgec(x,hi,win=2048,o=3):  # zamanla değişen alçak geçiren: hi(t) fonksiyon
    h=win//2; w=np.hanning(win+1)[:-1]; y=np.zeros(len(x)+win*2); xp=np.concatenate([np.zeros(h),x,np.zeros(win*2)]); f=np.fft.rfftfreq(win,1/SR)
    for i in range(0,len(x)+h,h):
        c=hi(max(0,(i-h)/SR)); g=1/np.sqrt(1+(f/max(c,20))**(2*o)); y[i:i+win]+=np.fft.irfft(np.fft.rfft(xp[i:i+win]*w)*g,win)
    return y[h:h+len(x)]
def adsr(s,a=.01,d=.1,sus=.7,r=.1):
    N=n(s); e=np.full(N,float(sus)); A=min(n(a),N); e[:A]=np.linspace(0,1,A,endpoint=False) if A else 1
    D=min(n(d),N-A); e[A:A+D]=np.linspace(1,sus,D); R=min(n(r),N); e[N-R:]*=np.linspace(1,0,R); return e
def saw(f,s,ph=None):
    t=tt(s); p=(f*t+(rng.random() if ph is None else ph))%1.0; dt=f/SR; y=2*p-1
    a=p<dt; b=p>1-dt; q=p[a]/dt; y[a]-=q+q-q*q-1; q=(p[b]-1)/dt; y[b]-=q*q+q+q+1; return y
def yigin(f,s,k=5,det=.006): return sum(saw(f*(1+det*(i-(k-1)/2)/((k-1)/2 or 1)),s) for i in range(k))/k
def midi(m): return 440*2**((m-69)/12)
def kick(v=1,s=.45,f0=150,f1=46):
    t=tt(s); ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*38))/SR; y=np.sin(ph)*np.exp(-t*7.5); y+=bant(noise(s),1500,7000)*np.exp(-t*160)*.6; return np.tanh(y*1.7)*v
def snare(v=1,s=.32):
    t=tt(s); return np.tanh((bant(noise(s),900,9000)*np.exp(-t*17)*2.0+np.sin(2*np.pi*190*t)*np.exp(-t*24)*.7)*1.3)*v*.8
def clap(v=1):
    s=.3;t=tt(s); e=sum(np.where(t>=d,np.exp(-(t-d)*(120 if d<.025 else 18)),0) for d in(0,.011,.022,.03)); return bant(noise(s),900,6500)*e*v*1.5
def hat(v=1,s=.06): t=tt(s); return bant(noise(s),7500)*np.exp(-t*(90 if s<.1 else 14))*v*.9
def taiko(v=1,f=62,s=1.3):
    t=tt(s); ph=2*np.pi*np.cumsum(f*(1+.9*np.exp(-t*26)))/SR; y=np.sin(ph)*np.exp(-t*4.2)+.35*np.sin(ph*1.59)*np.exp(-t*9)+bant(noise(s),120,1400)*np.exp(-t*30)*1.4; return np.tanh(y*1.5)*v*.8
def davul_tok(v=1): t=tt(.25); return (bant(noise(.25),500,3200)*np.exp(-t*38)*1.6+np.sin(2*np.pi*310*t)*np.exp(-t*45)*.6)*v
def bom(v=1,s=3.2,f=38): t=tt(s); ph=2*np.pi*np.cumsum(f*(1+2.4*np.exp(-t*9)))/SR; return np.tanh((np.sin(ph)*np.exp(-t*1.5)+bant(noise(s),40,900)*np.exp(-t*5)*1.6)*1.5)*v*.85
def yukselis(s,v=1,lo=300,hi=9000): t=tt(s)/s; x=noise(s); y=suzgec(x,lambda q:lo*(hi/lo)**min(1,q/s)); return bant(y,200)*t**2.2*v*1.6
def ters_zil(s=1.2,v=1): t=tt(s)/s; return bant(noise(s),4000)*t**4*v
def zil(s=2.2,v=1): t=tt(s); return bant(noise(s),4500)*np.exp(-t*2.4)*v*.7
def vurma(notalar,s=.5,v=1,parlak=3200):  # orkestral üfleme vuruşu
    y=sum(yigin(midi(m),s,5,.007) for m in notalar)/len(notalar)**.6; y=suzgec(y,lambda q:250+parlak*np.exp(-q*5)*min(1,q*30+.2)); return y*adsr(s,.008,.12,.75,.12)*v*.9
def yayli(m,s,v=1,parlak=2600): y=yigin(midi(m),s,5,.008); return bant(y,120,parlak,2)*adsr(s,.012,.06,.7,min(.06,s/3))*v*.5
def ped(notalar,s,v=1,hi=900,a=.8,r=1.0): y=sum(yigin(midi(m),s,7,.011) for m in notalar)/len(notalar); return bant(y,60,hi,2)*adsr(s,a,.1,1,r)*v
def bas(m,s,v=1,hi=600): y=saw(midi(m),s)*.6+np.sin(2*np.pi*midi(m)*tt(s))*.7; return np.tanh(suzgec(y,lambda q:hi*(.4+.8*np.exp(-q*9)))*1.5)*adsr(s,.004,.08,.7,.03)*v*.6
class Parca:
    def __init__(s,sure): s.sure=sure; s.k={}
    def kat(s,ad):
        if ad not in s.k: s.k[ad]=np.zeros((2,n(s.sure)+n(4)))
        return s.k[ad]
    def koy(s,ad,t,x,g=1,pan=0):
        B=s.kat(ad); i=n(t)
        if i<0: x=x[-i:]; i=0
        m=min(len(x),B.shape[1]-i)
        if m>0: B[0,i:i+m]+=x[:m]*g*np.cos((pan+1)*np.pi/4)*1.414; B[1,i:i+m]+=x[:m]*g*np.sin((pan+1)*np.pi/4)*1.414
    def yanki(s,ad,sure=2.0,isl=.25,hi=5000,pre=.02):
        B=s.k[ad]; L=n(sure)
        for c in(0,1):
            ir=bant(rng.standard_normal(L),150,hi)*np.exp(-np.arange(L)/SR*6.9/sure); ir/=np.sqrt((ir**2).sum()); ir=np.concatenate([np.zeros(n(pre)),ir]); N=B.shape[1]+len(ir); N2=1<<(N-1).bit_length()
            B[c]+=isl*np.fft.irfft(np.fft.rfft(B[c],N2)*np.fft.rfft(ir,N2),N2)[:B.shape[1]]
    def dus(s,ad,zaman,mik=.6,geri=.28):  # sidechain
        g=np.ones(s.kat(ad).shape[1]); N=n(geri); e=1-mik*(1-np.linspace(0,1,N)**.6)
        for z in zaman:
            i=n(z); m=min(N,len(g)-i)
            if m>0: g[i:i+m]=np.minimum(g[i:i+m],e[:m])
        s.k[ad]*=g
    def bitir(s,yol,kazanc={},cik=.25,tepe=.92):
        M=sum(B*kazanc.get(a,1) for a,B in s.k.items())[:,:n(s.sure)]; f=n(cik); M[:,-f:]*=np.linspace(1,0,f)
        M/=np.percentile(np.abs(M),99.7)*1.02; M=np.tanh(M*1.05)*tepe; yazwav(yol,M); return M
def yazwav(yol,M):
    w=wave.open(yol,'wb'); w.setnchannels(M.shape[0]); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(M.T,-1,1)*32700).astype('<i2').tobytes()); w.close()
def okuwav(yol):
    w=wave.open(yol); c=w.getnchannels(); r=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768; x=x.reshape(-1,c).mean(1)
    if r!=SR: x=np.interp(np.arange(int(len(x)*SR/r))*r/SR,np.arange(len(x)),x)
    return x
