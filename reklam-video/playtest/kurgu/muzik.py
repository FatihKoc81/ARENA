# PlayTest reklam müziği ve efektleri: zaman.json'a göre kurulur. python3 muzik.py zaman.json muzik.wav efekt.wav
import sys,json
from synth import *
z=json.load(open(sys.argv[1])); T=z['T']; D=z['takas']-.04
# damla (logo) tam ölçü başına gelsin: tempo 104-126 arasında seçilir
bpm,bar0=min(((240*b/D,b) for b in (3,4,5) if 100<=240*b/D<=130),key=lambda q:abs(q[0]-116)) if any(100<=240*b/D<=130 for b in(3,4,5)) else (116,int(D/(240/116)))
B=60/bpm; bar=4*B; kay=D-bar0*bar
print('tempo %.1f, giriş ölçüsü %d'%(bpm,bar0))
def tin(m,s=.9,v=1,par=1.0): # marimba/çan arası parlak tını
    t=tt(s); f=midi(m); y=np.sin(2*np.pi*f*t+1.1*par*np.exp(-t*14)*np.sin(2*np.pi*f*3.0*t))*np.exp(-t*5.2)+.28*np.sin(2*np.pi*f*4*t)*np.exp(-t*17)+.1*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*42); a=np.minimum(1,t/.002); return y*a*v*.6
def tel(m,s=.55,v=1,hi=3000): y=yigin(midi(m),s,3,.005); y=suzgec(y,lambda q:420+hi*1.7*np.exp(-q*10)); return y*adsr(s,.003,.18,.25,.08)*v*.75
def ped2(notalar,s,v=1,hi=1300,a=.25,r=.5):
    L=sum(yigin(midi(m),s,6,.010) for m in notalar)/len(notalar)**.7; return bant(L,140,hi,2)*adsr(s,a,.1,1,r)*v
def sik(v=1): t=tt(.18); return (bant(noise(.18),1400,5200)*np.exp(-t*55)*2+np.sin(2*np.pi*1900*t)*np.exp(-t*80)*.5)*v
def sallama(v=1): t=tt(.09); return bant(noise(.09),6000)*np.sin(np.pi*np.minimum(1,t/.09))**1.5*v*.5
P=Parca(T)
# Re majör: Bm9 G Em A | D A/C# Bm G
gir=[[47,59,62,66,69],[43,59,62,67,69],[40,59,62,64,67],[45,57,61,64,69]]; ana=[[38,57,62,66,69],[37,57,61,64,69],[35,59,62,66,69],[43,59,62,67,71]]
pen=[62,64,66,69,71,74,76,78,81,83,86,88]
kz=[]
for b in range(-1,bar0):   # gerilim: kısık ped, nabız, saat gibi tık
    t=kay+b*bar; A=gir[b%4]; 
    if t+bar<=0: continue
    P.koy('ped',max(0,t),ped2(A[1:],bar*1.12,.8,650+260*max(0,b),.2,.35)); P.koy('bas',max(0,t),bas(A[0]-12 if A[0]>42 else A[0],bar*.9,.55,260))
    for q in range(8):
        if t+q*B/2>=0: P.koy('tel',t+q*B/2,tel(A[1+[0,2,1,3,2,1,3,2][q]],.4,.5+.12*b,900+500*max(b,0)),pan=.45*np.sin(q*1.7))
    for q in range(4):
        if b>=1 and t+q*B>=0: P.koy('davul',t+q*B,kick(.5,.35,110,44)); 
        if b>=0: P.koy('zil',t+q*B+B/2,sallama(.6),pan=.3)
P.koy('fx',D-1.5,yukselis(1.5,.55,400,8000)); P.koy('fx',D-.9,ters_zil(.9,.5))
N=int((T-D)/bar)+1; son=z['son']
for b in range(N):         # açılan bölüm
    t=D+b*bar; A=ana[b%4]
    if t>=son: break
    bit=z['ucretsiz']-.25; kes=lambda q:t+q*B<son-.05
    P.koy('ped',t,ped2(A[1:],min(bar*1.1,T-t),.62,1500+200*(b%2),.06,.35)); 
    for q,m,u in((0,A[0],1.4),(1.5,A[0],.45),(2,A[0]+12,.45),(2.5,A[0],.9),(3.5,A[0]+7,.45)):
        if kes(q): P.koy('bas',t+q*B,bas(m if m>35 else m+12,B*u,.9,520))
    for q in range(16):
        if kes(q/4) and q%4 in(0,2,3): P.koy('tel',t+q*B/4,tel(A[1+(q*3)%4]+12,.35,.34+.16*(q%4==0),2600),pan=.55*np.sin(q*2.1))
    mel=[[(0,81),(.75,78),(1.5,76),(2.5,74),(3,76)],[(0,76),(1,73),(1.75,76),(2.5,81)],[(0,78),(.75,74),(1.5,78),(2.5,83),(3.25,81)],[(0,79),(1,78),(1.75,74),(3,76)]][b%4]
    for q,m in mel:
        if kes(q): P.koy('can',t+q*B,tin(m,1.1,.62),pan=.18); P.koy('can',t+q*B,tin(m-12,.9,.3),pan=-.25)
    for q in range(4):
        if kes(q): P.koy('davul',t+q*B,kick(.95,.4,135,46)); kz.append(t+q*B)
        if q%2 and kes(q): P.koy('davul',t+q*B,clap(.55),pan=.05); P.koy('davul',t+q*B,sik(.4),pan=-.1)
    for q in range(8):
        if kes(q/2): P.koy('zil',t+q*B/2,sallama(.95 if q%2 else .45),pan=.35*(-1)**q)
    for q in(.5,2.5):
        if kes(q): P.koy('zil',t+q*B,hat(.18,.05),pan=-.3)
P.koy('fx',D,bom(.8,2.4,41)); P.koy('fx',D,zil(1.8,.45))
for k in('pazar','gun','vakit','ucretsiz'): P.koy('fx',z[k]-.75,ters_zil(.7,.3))
P.koy('davul',son,kick(1,.5,135,44)); P.koy('ped',son,ped2([50,57,62,66,69,74],T-son+.2,.9,1900,.01,.9)); P.koy('bas',son,bas(38,1.2,1,480)); 
for i,m in enumerate([74,78,81,86]): P.koy('can',son+i*.055,tin(m,1.8,.75),pan=-.3+.2*i)
P.dus('bas',kz,.6,.22); P.dus('ped',kz,.45,.26); P.dus('tel',kz,.3,.2)
P.yanki('ped',2.4,.35); P.yanki('can',1.9,.3); P.yanki('tel',1.4,.22); P.yanki('davul',.6,.07); P.yanki('fx',1.6,.15)
P.bitir(sys.argv[2],{'ped':.75,'bas':.44,'tel':.85,'can':1.25,'davul':.62,'zil':1.0,'fx':.5},.5,.85)
# ---- efektler
F=Parca(T)
def pop(m,v=1): t=tt(.16); f=midi(m)*(1+.55*np.exp(-t*60)); ph=2*np.pi*np.cumsum(f)/SR; return np.sin(ph)*np.exp(-t*26)*np.minimum(1,t/.0015)*v
def fis(s=.55,v=1,a=500,b=5200): # hava sesi
    t=tt(s)/s; c=lambda q:a*(b/a)**(np.sin(np.pi*min(1,q/s)*.85)); return suzgec(bant(noise(s),180),c)*np.sin(np.pi*t**.7)**2*v
def tik(v=1): t=tt(.05); return (np.sin(2*np.pi*2300*t)*np.exp(-t*150)+bant(noise(.05),2500,9000)*np.exp(-t*220))*v
def parmak(v=1): t=tt(.12); return (np.sin(2*np.pi*(320+500*np.exp(-t*90))*t)*np.exp(-t*45)+bant(noise(.12),1500,7000)*np.exp(-t*160)*.7)*v
F.koy('fx',z['hazir'],pop(62,.55)); F.koy('fx',z['hazir']+.02,fis(.4,.25))
for i in range(12): F.koy('pop',z['oniki12']+i*.058,pop(pen[i],.42),pan=.6*np.sin(i*np.pi/6))
for i in range(14): F.koy('pop',z['ondort14']-.12+i*.05,tik(.3+.01*i),pan=-.6+i*.09)
for i in range(12): F.koy('pop',z['soru']+.1+i*.05,tik(.16),pan=.6*np.sin(i*np.pi/6))
F.koy('fx',z['takas']-.42,fis(.6,.7,300,7000)); 
for i,m in enumerate([74,81,86]): F.koy('can',z['takas']+.32+i*.09,tin(m,1.2,.38),pan=-.2+.2*i)
F.koy('fx',z['sen']-.35,fis(.5,.4)); F.koy('fx',z['sen']+.25,fis(.7,.5,600,4200),pan=.3); F.koy('pop',z['sen']+.93,pop(69,.55),pan=-.35); F.koy('fx',z['oda']+.05,fis(.7,.5,600,4200),pan=-.3); F.koy('pop',z['oda']+.73,pop(74,.55),pan=.35)
F.koy('fx',z['pazar']-.42,fis(.6,.6,300,6000)); F.koy('fx',z['iste']-.45,fis(.35,.3,900,5000)); F.koy('pop',z['iste']+.28,parmak(.8),pan=.2)
for i,m in enumerate([78,83]): F.koy('can',z['iste']+.62+i*.085,tin(m,.9,.4))
F.koy('fx',z['gun']-.32,fis(.62,.6,300,6000)); bit=min(z['vakit']-.7,z['gun']+3.4)
for i in range(14): F.koy('pop',z['gun']+.75+(bit-z['gun']-.75)*(i+.1)/14,pop([62,64,66,69,71,74,76][i%7]+(12 if i>6 else 0),.26),pan=-.5+i*.075)
for i,m in enumerate([81,86,90]): F.koy('can',bit+i*.07,tin(m,1.,.34))
F.koy('fx',z['vakit']-.32,fis(.62,.6,300,6000)); 0
for i in range(12): F.koy('pop',z['ekip']+.1+i*.06,pop(pen[i],.4),pan=.6*np.sin(i*np.pi/6))
F.koy('fx',z['ucretsiz']-.34,fis(.65,.7,300,7000)); F.koy('can',z['adres']-.02,tin(74,.9,.3)); F.koy('pop',z['adres'],pop(69,.45))
F.yanki('pop',.9,.16); F.yanki('can',1.8,.3); F.yanki('fx',1.2,.12)
M=sum(F.k[a]*g for a,g in {'fx':.55,'pop':.8,'can':.7}.items())[:,:n(T)]; M=np.tanh(M*.9); yazwav(sys.argv[3],M); print('efekt tepe %.2f'%abs(M).max())
