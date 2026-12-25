import numpy as np,sys,wave
def oku(p):
    w=wave.open(p); sr=w.getframerate(); d=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768
    if w.getnchannels()==2: d=d.reshape(-1,2).mean(1)
    return d,sr
def f0(d,sr):
    N=int(.04*sr);H=int(.01*sr);out=[]
    lo,hi=int(sr/400),int(sr/65)
    for i in range(0,len(d)-2*N,H):
        x=d[i:i+N*2]; e=np.sqrt((x**2).mean())
        x=x-x.mean(); X=np.fft.rfft(x*np.hanning(len(x)),4*N); 
        ac=np.fft.irfft(np.abs(X)**2)[:hi+1]
        w=np.fft.rfft(np.hanning(len(x)),4*N); wc=np.fft.irfft(np.abs(w)**2)[:hi+1]
        r=(ac/ (ac[0]+1e-12))/(wc/wc[0]+1e-9)
        k=lo+np.argmax(r[lo:hi]); 
        # en kısa güçlü tepe
        for kk in range(lo+1,k):
            if r[kk]>.88*r[k] and r[kk]>=r[kk-1] and r[kk]>=r[kk+1]: k=kk;break
        out.append((i/sr,e,sr/k if r[k]>.6 else 0))
    return np.array(out)
if __name__=='__main__':
    d,sr=oku(sys.argv[1]); a=f0(d,sr)
    for t in np.arange(0,len(d)/sr,.2):
        m=(a[:,0]>=t)&(a[:,0]<t+.2); v=a[m]; p=v[v[:,2]>0][:,2]
        print(f"{t:4.1f} rms {20*np.log10(v[:,1].mean()+1e-9):6.1f} f0 {np.median(p) if len(p) else 0:5.0f} n{len(p)}")
