# Seslendirmeyi 15 ifadeye böler: hizala.py tr|en ses.wav zaman.json [bas_bosluk]  (sessizlik aralıkları + hece oranı, dinamik programlama)
import sys,re,json,numpy as np
sys.path.insert(0,'/home/user/is'); from olc import oku
IF={'tr':["Uygulaman hazır.","Ama Google Play önce on iki testçi istiyor.","Hem de on dört gün boyunca.","Peki, on iki kişiyi nereden bulacaksın?","PlayTest'te takasla!","Sen bir geliştiricinin uygulamasını test et,","o da seninkini etsin.","Pazardan bir uygulama seç,","takas iste.","Kim hangi gün test etmiş, gün gün gör.","Takasa vaktin yoksa,","hazır ekip iste.","PlayTest ücretsiz.","Adres ekranda.","İlk takasını bugün başlat!"],
'en':["Your app is ready.","But first, Google Play wants twelve testers,","for fourteen days straight.","So where do you find twelve people?","On PlayTest, you swap!","You test another developer's app,","and they test yours.","Pick an app from the market,","and ask for a swap.","See who tested, day by day.","No time to swap?","Ask for a ready-made team.","PlayTest is free for Android.","Get it at the link on your screen,","and start your first swap today!"]}
AD=['hazir','oniki','ondort','soru','takas','sen','oda','pazar','iste','gun','vakit','ekip','ucretsiz','adres','basla']
def hece(s,d):
    s=s.lower().replace('i̇','i'); 
    if d=='tr': s=s.replace('google','gugıl').replace('playtest','pleytest').replace('play','pley'); return len(re.findall('[aeıioöuü]',s))
    s=re.sub(r"\b(\w+[^aeiou\W])e\b",r"\1",s); return len(re.findall('[aeiouy]+',s))
def bol(dil,wav,ifadeler=None):
    d,sr=oku(wav); d=np.concatenate([np.zeros(int(.2*sr)),d,np.zeros(int(.4*sr))]); h=int(.01*sr); e=np.array([np.sqrt((d[i:i+h*2]**2).mean()) for i in range(0,len(d)-2*h,h)]); db=20*np.log10(e/np.percentile(e,97)+1e-6); ses=db>-34
    k=np.where(ses)[0]; bas,son=k[0],k[-1]+2; G=[]; i=bas
    while i<son:
        if not ses[i]:
            j=i
            while j<son and not ses[j]: j+=1
            if j-i>=4: G.append((i,j))
            i=j
        else: i+=1
    I=ifadeler or IF[dil]; H=np.array([hece(s,dil)+.6 for s in I],float); n=len(I); konus=(son-bas)-sum(j-i for i,j in G if j-i>12); hz=konus/H.sum()
    N=[(bas,bas)]+G+[(son,son)]; m=len(N); C=np.full((n+1,m),1e9); P=np.zeros((n+1,m),int); C[0,0]=0
    for a in range(1,n+1):
        for q in range(a,m):
            if a<n and q==m-1: continue
            if a==n and q!=m-1: continue
            for p in range(a-1,q):
                sure=N[q][0]-N[p][1]; ic=sum(max(0,(j-i)-12) for i,j in N[p+1:q]); be=H[a-1]*hz; c=C[a-1,p]+((sure-ic*.6-be)/be)**2*3-((.05*min(60,N[q][1]-N[q][0])-(1.2 if N[q][1]-N[q][0]<24 else 0) if I[a-1][-1] in '.!?' else .02*min(30,N[q][1]-N[q][0])) if a<n else 0)
                if c<C[a,q]: C[a,q]=c; P[a,q]=p
    q=m-1; o=[]
    for a in range(n,0,-1): p=P[a,q]; o.append((float(N[p][1]*.01-.2),float(N[q][0]*.01-.2))); q=p
    return o[::-1],len(d)/sr,hz
if __name__=='__main__':
    dil,wav,cik=sys.argv[1:4]; on=float(sys.argv[4]) if len(sys.argv)>4 else .35; o,T,hz=bol(dil,wav); k=on-o[0][0]; z={}
    for a,(b,s),i in zip(AD,o,IF[dil]): z[a]=round(b+k,3); print('%-9s %5.2f-%5.2f  %.1f hece/sn  %s'%(a,b+k,s+k,hece(i,dil)/(s-b),i))
    def ic(ad,kelime): # ifadenin içindeki kelimenin yaklaşık başı
        i=AD.index(ad); s=IF[dil][i]; n=s.index(kelime); b,e=o[i]; return round(b+k+(e-b)*(hece(s[:n],dil) if n else 0)/hece(s,dil),3)
    d,sr=oku(wav); h=int(.01*sr); e=np.array([np.sqrt((d[i:i+2*h]**2).mean()) for i in range(0,len(d)-2*h,h)]); ses=20*np.log10(e/np.percentile(e,97)+1e-6)>-34; BB=[i*.01+k for i in range(7,len(ses)) if ses[i] and not ses[i-6:i].any()]
    yasla=lambda t: round(min(BB+[t+9],key=lambda q:abs(q-t)),3) if min(abs(q-t) for q in BB)<.36 else t # kelime başına oturt
    z['oniki12']=ic('oniki','on iki' if dil=='tr' else 'twelve'); z['ondort14']=ic('ondort','on dört' if dil=='tr' else 'fourteen'); z['gungun']=ic('gun','gün gün' if dil=='tr' else 'day by')
    z['oniki12']=yasla(z['oniki12']); z['gungun']=yasla(z['gungun'])
    z['bitis']=round(o[-1][1]+k,3); z['son']=round(o[-1][1]+k+.12,3); z['T']=round(z['son']+1.9,2); z['kayma']=round(k,3); json.dump(z,open(cik,'w'),indent=1); print(z)
