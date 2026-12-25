import sys; sys.path[:0]=['/home/user/is','/home/user/is/s']
from kiyas import *; from hizala import bol,IF
def par(f,dil):
    x,s=oku(f); o,_,_=bol(dil,f); return [dct(mel(np.concatenate([x[max(0,int((a-.03)*s)):int((b+.05)*s)],np.zeros(200)]),s),13) for a,b in o],o
dil=sys.argv[1]; F=sys.argv[2:]; P=[par(f,dil) for f in F]; n=len(F)
print('ifade'.ljust(30),' '.join(f.split('/')[-1][:9].ljust(9) for f in F),'(her okumanın ötekilere ortalama uzaklığı / süre)')
for k in range(15):
    D=np.zeros((n,n))
    for a in range(n):
        for b in range(a+1,n): D[a,b]=D[b,a]=dtw(P[a][0][k],P[b][0][k])
    print(IF[dil][k][:29].ljust(30),' '.join(('%.1f/%.2f'%(D[a].sum()/(n-1),P[a][1][k][1]-P[a][1][k][0])).ljust(9) for a in range(n)))
