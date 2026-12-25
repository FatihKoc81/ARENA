import numpy as np,sys,glob,os,json
sys.path.insert(0,'/home/user/is'); from olc import oku,f0
def mel(d,sr,nb=40):
    N=1024;H=int(sr*.01);w=np.hanning(N); F=np.array([np.abs(np.fft.rfft(d[i:i+N]*w))**2 for i in range(0,len(d)-N,H)]); f=np.fft.rfftfreq(N,1/sr)
    m=lambda x:2595*np.log10(1+x/700); im=lambda x:700*(10**(x/2595)-1); e=im(np.linspace(m(90),m(7600),nb+2)); B=np.maximum(0,np.minimum((f[None]-e[:-2,None])/(e[1:-1]-e[:-2])[:,None],(e[2:,None]-f[None])/(e[2:]-e[1:-1])[:,None])); return np.log(F@B.T+1e-9)
def dct(M,n=16): k=np.arange(M.shape[1]); return np.array([(M*np.cos(np.pi*q*(k+.5)/M.shape[1])).sum(1) for q in range(1,n+1)]).T/np.sqrt(M.shape[1]/2)
def kirp(d,sr,a=None,b=None):
    if a is not None: d=d[int(a*sr):int(b*sr)]
    e=np.convolve(d**2,np.ones(240)/240,'same'); k=np.where(e>e.max()*1e-3)[0]; return d[k[0]:k[-1]]
def bicim(d,sr): # LPC ile formantlar (sesli kareler)
    x=d-np.concatenate([[0],d[:-1]])*.97; o=12; out=[]; st=int(.025*sr*1)
    # 11 kHz'e indir
    r=sr/11000; n=int(len(x)/r); X=np.fft.rfft(x); X=X[:n//2+1]; y=np.fft.irfft(X,n)*n/len(x); s=11000; N=int(.03*s); e=np.array([(y[i:i+N]**2).mean() for i in range(0,len(y)-N,110)])
    for j,i in enumerate(range(0,len(y)-N,110)):
        if e[j]<np.percentile(e,55): continue
        q=y[i:i+N]*np.hamming(N); R=np.correlate(q,q,'full')[N-1:N+o]; R[0]*=1.0001
        from numpy.linalg import solve
        T=np.array([[R[abs(a-b)] for b in range(o)] for a in range(o)]); 
        try: a=solve(T,R[1:o+1])
        except Exception: continue
        rt=np.roots(np.concatenate([[1],-a])); rt=rt[rt.imag>0]; fr=np.angle(rt)*s/2/np.pi; bw=-np.log(np.abs(rt))*s/np.pi; g=np.sort(fr[(fr>200)&(bw<450)]); 
        if len(g)>=4: out.append(g[:4])
    return np.median(np.array(out),0) if out else np.zeros(4)
def oz(d,sr):
    a=f0(d,sr); g=a[:,1]>a[:,1].max()*.06; p=a[g&(a[:,2]>0)][:,2]; M=mel(d,sr); en=M.max(1); S=M[en>np.percentile(en,40)]; L=S.mean(0); L=L-L.mean()
    return dict(f0=np.median(p),yay=12*np.log2(np.percentile(p,90)/np.percentile(p,10)),sure=len(d)/sr,ltas=L,mfcc=dct(M),form=bicim(d,sr))
def dtw(A,B):
    A=A-A.mean(0);B=B-B.mean(0); D=np.sqrt(((A[:,None]-B[None])**2).sum(2)); C=np.full((len(A)+1,len(B)+1),1e18); C[0,0]=0
    for i in range(1,len(A)+1):
        for j in range(max(1,int(i*len(B)/len(A))-60),min(len(B),int(i*len(B)/len(A))+60)+1): C[i,j]=D[i-1,j-1]+min(C[i-1,j],C[i,j-1],C[i-1,j-1])
    return C[-1,-1]/(len(A)+len(B))
if __name__=='__main__':
    d,sr=oku('/home/user/is/ref.wav'); R=oz(kirp(d,sr,5.1,7.5),sr); print('REF f0 %.0f yayılım %.1f sure %.2f form %s'%(R['f0'],R['yay'],R['sure'],R['form'].round()))
    o=[]
    for f in sorted(glob.glob(sys.argv[1])):
        d,s=oku(f); q=oz(kirp(d,s),s); df=12*np.log2(q['f0']/R['f0']); lt=np.sqrt(((q['ltas']-R['ltas'])**2).mean()); vt=np.mean(np.log(q['form'][1:]/R['form'][1:]))*100 if q['form'].all() else 99
        o.append((abs(df)*.35+lt*1.2+abs(vt)*.12+abs(np.log(q['sure']/R['sure']))*1.5,os.path.basename(f)[:-4],q['f0'],df,q['yay'],q['sure'],lt,vt,dtw(q['mfcc'],R['mfcc'])))
    for r in sorted(o): print('%5.2f %-16s f0 %3.0f (%+.1f yt) yay %4.1f sure %.2f ltas %.2f form %%%+.1f dtw %.2f'%r)
