import sys
from synth import *
def derbi(yol):
    B=60/128; bar=4*B; S=12*bar; P=Parca(S)   # 22.5 sn; gol vuruşu 7. ölçü başı
    ak=[[45,57,60,64],[41,53,57,60],[43,55,59,62],[40,52,56,59]]
    kz=[]
    for b in range(12):
        t=b*bar; A=ak[(b//1)%4] if b<10 else ak[0]
        if b<2: P.koy('ped',t,ped([x+12 for x in A[1:]],bar*1.15,.5,700+b*500,.3,.3))
        if 2<=b<6 or 7<=b<10:
            for q in range(8):
                if b>=4 or q%2==0: P.koy('bas',t+q*B/2,bas(A[0]-12 if q%4!=3 else A[0],B*.46,.9,500+b*90))
            for q in range(16): P.koy('arp',t+q*B/4,yayli(A[1+(q*2)%3]+12,B*.24,.5+.3*(q%4==0),1800+250*b),pan=.5*np.sin(q))
        if b in(2,3): dz=[0,2]
        elif 4<=b<6 or 7<=b<10: dz=[0,1,2,3]
        else: dz=[]
        for q in dz: P.koy('davul',t+q*B,kick(1)); kz.append(t+q*B)
        if 4<=b<6 or 7<=b<10:
            for q in(1,3): P.koy('davul',t+q*B,clap(.9)); P.koy('davul',t+q*B,snare(.5))
            for q in range(8): P.koy('zil',t+q*B/2+(B/2 if q%2==0 else 0)*0,hat(.35 if q%2 else .2),pan=.3)
            for q in range(4): P.koy('zil',t+(q+.5)*B,hat(.5,.18),pan=-.2)
        if b in(2,4,7,8,9): P.koy('brass',t,vurma([A[0],A[1],A[2],A[3],A[1]+12],bar*.45,.9)); 
        if b in(8,9): P.koy('brass',t+2.5*B,vurma([A[0],A[1],A[2],A[3]],B*.8,.7))
    P.koy('fx',2*bar-1.6,yukselis(1.6,.5)); P.koy('fx',4*bar-1.2,ters_zil(1.2,.6)); P.koy('fx',6*bar-.05,ters_zil(bar,.5)); P.koy('fx',6*bar,yukselis(bar,.9))
    for q in range(16): P.koy('davul',6*bar+q*B/4,snare(.25+.6*q/16,.14))
    for b in(0,2,7,10): P.koy('fx',b*bar,bom(.9 if b!=7 else 1.2)); P.koy('fx',b*bar,zil(2.4,.7))
    P.koy('brass',10*bar,vurma([33,45,57,60,64,69],2.6,1.2,4200)); P.koy('ped',10*bar,ped([45,52,57,61,64],bar*2,.8,1600,.02,1.8)); P.koy('davul',10*bar,kick(1.1))
    P.dus('bas',kz,.7); P.dus('arp',kz,.45); P.yanki('brass',1.8,.25); P.yanki('ped',2.5,.4); P.yanki('davul',.7,.08); P.yanki('arp',1.2,.2)
    return P.bitir(yol,{'bas':.75,'arp':.5,'brass':.85,'ped':.8,'davul':.95,'zil':.6,'fx':.7},.8)
def reset(yol,oyun):
    B=60/96; bar=4*B; S=10*bar; P=Parca(S)   # 25 sn
    d=38
    P.koy('ped',0,ped([26,38,39],10*bar,.55,260,2,2)); 
    sr=okuwav(oyun+'/rn_siren.wav'); sr=np.tile(sr,3); P.koy('siren',.0,sr[:n(2*bar+1.5)]*np.minimum(1,np.linspace(0,3,n(2*bar+1.5)))*np.minimum(1,np.linspace(6,0,n(2*bar+1.5))),.5)
    kh=okuwav(oyun+'/rn_heartbeat.wav')
    for b in range(10):
        t=b*bar
        if b<3 or b in(8,): 
            for q in(0,2): P.koy('kalp',t+q*B,kh,.9)
        if 1<=b<3: P.koy('ped',t,ped([62+(b%2),65,69],bar*1.1,.22,1500,.8,.8))
        if 3<=b<8:
            for q in range(16):
                m=[38,38,50,38,39,38,50,38,38,38,51,38,45,44,39,41][q]; P.koy('bas',t+q*B/4,bas(m,B*.23,.8+.3*(q%4==0),380+170*(b-3)))
            for q in(0,1.5,2,3.25) if b>3 else (0,2): P.koy('davul',t+q*B,kick(1,.5,130,40))
            for q in(1,3): P.koy('davul',t+q*B,snare(.9)); P.koy('davul',t+q*B,taiko(.5,80,.7))
            for q in range(8): P.koy('zil',t+q*B/2,hat(.35 if q%2 else .2),pan=-.3+.6*(q%2))
            if b>=5:
                for q in range(8): P.koy('yay',t+q*B/2,yayli([74,75,74,70,69,70,69,68][q],B*.4,.6,3200),pan=.35)
            P.koy('brass',t,vurma([26,38,45,50] if b%2 else [27,39,46,51],bar*.6,.8,1500+250*b))
    P.koy('fx',3*bar-2.2,yukselis(2.2,.8)); P.koy('fx',8*bar-1.2,ters_zil(1.2,.8))
    for b in(0,3,5,8): P.koy('fx',b*bar,bom(1.1,3.6,34))
    P.koy('brass',8*bar,vurma([26,38,45,50,53,57],3.4,1.2,2600)); P.koy('ped',8*bar,ped([38,45,50,53],2*bar,.7,900,.02,2.2))
    P.yanki('brass',2.6,.35); P.yanki('davul',1.1,.14); P.yanki('siren',3,.6,2600); P.yanki('yay',1.8,.3); P.yanki('kalp',1.2,.15); P.yanki('ped',2.5,.3)
    return P.bitir(yol,{'bas':.7,'brass':.9,'ped':.75,'davul':1,'zil':.5,'fx':.8,'siren':.75,'kalp':.9,'yay':.55},1.2)
def woe(yol):
    B=60/100; bar=4*B; S=11*bar; P=Parca(S)   # 26.4 sn, Hicaz (Re): Re Mib Fa# Sol La Sib Do Re
    H=[50,51,54,55,57,58,60,62,63,66,67,69,70]
    def zurna(m,s,v=1): x=saw(midi(m)*(1+.004*np.sin(2*np.pi*5.6*tt(s))).mean(),s); t=tt(s); x=yigin(midi(m),s,3,.004); return bant(x,650,3400,2)*adsr(s,.03,.08,.8,.08)*(1+.18*np.sin(2*np.pi*5.8*t))*v
    ez=[(0,7,1),(1,8,.5),(1.5,7,.5),(2,6,1),(3,5,.5),(3.5,4,.5),(4,5,1),(5,4,.5),(5.5,3,.5),(6,2,.75),(6.75,3,.25),(7,4,1)]
    for b in range(11):
        t=b*bar; yog=0 if b<1 else 1 if b<3 else 2 if b<6 else 3
        if b<9:
            for q in [[0],[0,2],[0,1.5,2,3,3.5],[0,.75,1.5,2,2.75,3,3.5]][yog]: P.koy('davul',t+q*B,taiko(1 if q in(0,2) else .65,58 if q in(0,2) else 74),pan=-.15 if q%1 else .1)
            if yog>=2:
                for q in range(16):
                    if q%4 or yog==3: P.koy('tok',t+q*B/4,davul_tok(.28+.25*(q%4==2)+.15*(yog==3)),pan=.35*(-1)**q)
                for q in(1,3): P.koy('zil',t+q*B,zil(.7,.4),pan=.2)
                kk=[38,39,38,36][b%4]
                for q in range(8): P.koy('yay',t+q*B/2,yayli(kk+[0,0,7,0,12,0,7,0][q]+12,B*.42,.8,1500+300*yog),pan=-.3); P.koy('yay',t+q*B/2,yayli(kk+[0,0,7,0,12,0,7,0][q],B*.42,.8,900),pan=.3)
            k=[[38,45,50,54],[39,46,51,55],[38,45,50,54],[36,43,48,51]][b%4]
            if yog>=1: P.koy('koro',t,ped([x+12 for x in k],bar*1.15,.35+.1*yog,900+250*yog,.25,.4))
            if yog>=2 : P.koy('brass',t,vurma(k,bar*.5,.8,1800+500*yog))
    for basla in(3,6): 
        for (q,i,s) in ez: P.koy('zurna',basla*bar+q*B,zurna(H[i]+12,s*B*.98,.9 if basla==6 else .7),pan=.1)
        if basla==6:
            for (q,i,s) in ez: P.koy('brass',basla*bar+q*B,vurma([H[i],H[i]-12],max(.3,s*B),.45,2400))
    for b in(0,3,6,9): P.koy('fx',b*bar,bom(1,3.6,36)); P.koy('fx',b*bar,zil(2.6,.7))
    P.koy('fx',3*bar-1.8,yukselis(1.8,.6)); P.koy('fx',6*bar-1.2,ters_zil(1.2,.7)); P.koy('fx',9*bar-1.6,yukselis(1.6,.8))
    for q in range(8): P.koy('davul',9*bar-bar/2+q*B/4,taiko(.4+.07*q,80,.5))
    P.koy('davul',9*bar,taiko(1.3,52,2)); P.koy('brass',9*bar,vurma([26,38,45,50,54,57,62],4,1.3,3400)); P.koy('koro',9*bar,ped([50,57,62,66,69],2*bar,.9,1800,.02,2.4))
    P.yanki('davul',1.6,.22,2600); P.yanki('brass',2.4,.35); P.yanki('koro',3,.5); P.yanki('zurna',1.8,.35); P.yanki('yay',1.5,.22); P.yanki('tok',1,.15)
    return P.bitir(yol,{'davul':1.05,'tok':.5,'zil':.5,'yay':.6,'koro':.85,'brass':.85,'zurna':.6,'fx':.75},1.4)
def fspeed(yol):
    B=60/140; bar=4*B; S=14*bar; P=Parca(S)   # 24 sn
    ak=[[33,57,60,64],[29,53,57,60],[36,55,60,64],[31,55,59,62]]; kz=[]
    for b in range(14):
        t=b*bar; A=ak[(b//1)%4]; ana=4<=b<7 or 8<=b<12
        if b<4: P.koy('ped',t,ped([x+(12 if b%2 else 0) for x in A[1:]],bar*1.1,.5,500+450*b,.05,.25))
        if b<4 or ana:
            for q in range(16): P.koy('arp',t+q*B/4,yayli(A[1+[0,1,2,1][q%4]]+12+(12 if q%8>4 else 0),B*.22,.55,900+500*min(b,6)),pan=.6*np.sin(q*.8))
        if ana:
            for q in(0,1,2,3): P.koy('davul',t+q*B,kick(1)); kz.append(t+q*B)
            for q in(1,3): P.koy('davul',t+q*B,clap(1)); P.koy('davul',t+q*B,snare(.45))
            for q in range(16): P.koy('zil',t+q*B/4,hat(.32 if q%4==2 else .15),pan=.4*(-1)**q)
            for q in range(16):
                if q%4: x=yigin(midi(A[0]+12),B*.24,5,.012); P.koy('bas',t+q*B/4,np.tanh(suzgec(x,lambda z,q=q,b=b:500+1400*np.exp(-z*16)+120*b)*2)*adsr(B*.24,.003,.04,.8,.02),.55)
            P.koy('brass',t,vurma([A[0]+12]+A[1:],B*1.4,.8,3600)); P.koy('brass',t+1.5*B,vurma([A[0]+12]+A[1:],B*.7,.6,3000))
        if b in(2,3):
            for q in(0,1,2,3): P.koy('davul',t+q*B,kick(.7)); kz.append(t+q*B)
    for a,z in((3,4),(7,8)):
        P.koy('fx',a*bar,yukselis(bar,1)); 
        for q in range(16): P.koy('davul',a*bar+q*B/4,snare(.2+.6*q/16,.12))
    for b in(0,4,8,12): P.koy('fx',b*bar,bom(1.1,2.8,40)); P.koy('fx',b*bar,zil(2,.8))
    P.koy('brass',12*bar,vurma([33,45,57,60,64,69],3,1.2,4500)); P.koy('ped',12*bar,ped([45,57,60,64,71],2*bar,.8,1800,.02,2)); 
    P.dus('bas',kz,.8,.2); P.dus('arp',kz,.5,.25); P.dus('ped',kz,.5); P.yanki('brass',1.4,.22); P.yanki('arp',1.4,.25); P.yanki('ped',2.2,.4); P.yanki('davul',.6,.07)
    return P.bitir(yol,{'davul':1,'bas':.6,'arp':.5,'brass':.7,'ped':.75,'zil':.55,'fx':.7},1.2)
if __name__=="__main__":
    a=sys.argv[1]; (reset(f'ses/{a}.wav','kayit/r-ses') if a=='reset' else globals()[a](f'ses/{a}.wav'))
