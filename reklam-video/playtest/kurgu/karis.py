# Ses + müzik + efekt karışımı. Müzik, konuşma sürerken sesin 13 LU altına iner; bitiş -14 LUFS, tepe -1,5 dBTP
import sys,json,subprocess as sp,re,numpy as np,os
from synth import SR,n,yazwav,okuwav
ses,m,e,z,c=sys.argv[1:6]; z=json.load(open(z)); T=z['T']; g=os.path.dirname(c)
def lufs(yol,secim=''):
    o=sp.run(['ffmpeg','-hide_banner','-i',yol,'-af',(secim+',' if secim else '')+'ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',o)[-1]),float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',o)[-1])
# 1) ses: alt kesim, boğukluk azaltma, parlaklık, iki kademe yumuşak sıkıştırma, sabit kazançla -16 LUFS
sp.run(['ffmpeg','-v','error','-y','-i',ses,'-af','aresample=48000:resampler=swr:filter_size=64,highpass=f=80,equalizer=f=240:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1.1:g=1.8,treble=g=2:f=8500,acompressor=threshold=-24dB:ratio=2.2:attack=8:release=140,acompressor=threshold=-12dB:ratio=4:attack=2:release=60','-ac','1',g+'/v1.wav'],check=True)
v=okuwav(g+'/v1.wav'); N=n(T); V=np.zeros(N); k=n(max(0,z['kayma'])); V[k:k+len(v)]=v[:N-k]; yazwav(g+'/v2.wav',V[None]); V*=10**((-16-lufs(g+'/v2.wav')[0])/20)
def st(y):
    import wave; w=wave.open(y); x=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).T/32768; o=np.zeros((2,N)); q=min(N,x.shape[1]); o[:,:q]=x[:,:q]; return o
M,F=st(m),st(e); M*=10**((-19-lufs(m)[0])/20)
# 2) zarf: konuşma varken müzik kısılır (önden 60 ms, geri dönüş 450 ms)
h=480; en=np.array([np.sqrt((V[i:i+h]**2).mean()) for i in range(0,N,h)]); on=(en>.012).astype(float); on=np.convolve(on,np.ones(18),'same')>0; q=np.zeros(len(on)); y=0
for i,b in enumerate(np.concatenate([on[5:],np.zeros(5,bool)])): y+=(b-y)*(.22 if b else .035); q[i]=y
q=np.interp(np.arange(N)/h,np.arange(len(q)),q); M*=10**(-10.5*q/20)
# konuşma bandını müzikte biraz aç
X=np.fft.rfft(M,axis=1); f=np.fft.rfftfreq(N,1/SR); X*=10**((-3.5*np.exp(-((np.log2(np.maximum(f,1)/2300))**2)/1.1))/20); M=np.fft.irfft(X,N,axis=1)
A=V[None]+M+F*10**(-6.5/20); yazwav(g+'/k1.wav',np.clip(A/2,-1,1)); s0=lufs(g+'/k1.wav')[0]+6.02
sp.run(['ffmpeg','-v','error','-y','-i',g+'/k1.wav','-af',f'volume={6.02-14-s0:.2f}dB,alimiter=limit=0.80:attack=3:release=60:level=false:asc=1','-ar','48000',c],check=True)
yazwav(g+'/k-m.wav',M); yazwav(g+'/k-v.wav',V[None]); yazwav(g+'/k-e.wav',F*10**(-6.5/20))
sus=q>.8; r=lambda x:10*np.log10((x[...,sus]**2).mean()+1e-12)
print('ses LUFS %.1f, müzik %.1f, efekt %.1f | konuşurken ses-müzik farkı %.1f dB, ses-efekt %.1f dB | son %.1f LUFS tepe %.1f'%(lufs(g+'/k-v.wav')[0],lufs(g+'/k-m.wav')[0],lufs(g+'/k-e.wav')[0],r(V)-r(M),r(V)-r(F*10**(-6.5/20)),*lufs(c)))
