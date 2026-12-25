# İfadelerin arasındaki boşlukları reklam ritmine göre ayarlar (yalnız sessizlik ekler/kısaltır): duzen.py dil giris.wav cikis.wav
import sys,wave,numpy as np
from hizala import bol,AD
sys.path.insert(0,'/home/user/is'); from olc import oku
EN={'hazir':(.28,.45),'oniki':(.1,.3),'ondort':(.45,.6),'soru':(.4,.55),'takas':(.42,.55),'sen':(.12,.3),'oda':(.55,.7),'pazar':(.12,.28),'iste':(.72,.85),'gun':(.6,.75),'vakit':(.14,.3),'ekip':(.72,.85),'ucretsiz':(.25,.35),'adres':(.2,.38)}
dil,g,c=sys.argv[1:4]; d,sr=oku(g); o,T,hz=bol(dil,g); d=np.concatenate([d,np.zeros(sr)]); P=[]; pay=.03
for i,(b,s) in enumerate(o):
    b0=o[i-1][1] if i else max(0,b-.05); s1=o[i+1][0] if i<14 else s+.35
    if i==0: P.append(d[int(b0*sr):int(s*sr)])
    else: P.append(d[int(b*sr):int(s*sr)])
    if i<14:
        a,u=EN[AD[i]]; bos=s1-s; h=min(max(bos,a),u); y=d[int(s*sr):int(s1*sr)]; n=int(h*sr); k=min(len(y),n)//2; P.append(np.concatenate([y[:k],np.zeros(n-2*k),y[len(y)-k:]])) # kuyruk ve nefes korunur
    else: P.append(d[int(s*sr):int(s1*sr)])
x=np.concatenate(P); w=wave.open(c,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close(); print('%.2f -> %.2f sn'%(T,len(x)/sr))
