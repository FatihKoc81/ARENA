import os,sys,re
from kurgu import *
import efekt as E
from sahne import *
import sahne as SH
HIK=bool(os.environ.get('HIK')); SRC='/home/user/work/v2/src/'
CIK=('cikti2_h/' if HIK else 'cikti2/'); os.makedirs(CIK,exist_ok=True)
def bak(V,ts,ad):
    """önizleme: verilen anların kareleri tek sayfada"""
    import tempfile
    n=len(ts); g=int(os.environ.get('GEN','480')); h=g*16//9; T=Image.new('RGB',(g*min(4,n),h*((n+3)//4)))
    pid=[]; d=tempfile.mkdtemp()
    for i in range(4):
        p=os.fork()
        if p==0:
            try:
                for j,t in enumerate(ts):
                    if j%4==i: tek(V,round(t*30)).resize((g,h),Image.LANCZOS).save(f'{d}/{j}.png')
            except BaseException: import traceback; traceback.print_exc()
            os._exit(0)
        pid.append(p)
    for p in pid: os.waitpid(p,0)
    for j in range(n):
        if os.path.exists(f'{d}/{j}.png'): T.paste(Image.open(f'{d}/{j}.png'),((j%4)*g,(j//4)*h))
    T.save(ad,quality=90)
def tek(V,f):
    class Y: pass
    o=[]; eski=subprocess.Popen
    class S:
        def write(s,b): o.append(b)
        def close(s): pass
    class Pp:
        stdin=S()
        def wait(s): return 0
    ilk=[True]
    def P(cmd,*a,**k):
        if ilk[0] and '-crf' in cmd: ilk[0]=False; return Pp()
        return eski(cmd,*a,**k)
    subprocess.Popen=P
    # klipler sırayla okunduğundan ileri sarılır
    try: V.parca('x',f,f+1,17)
    finally: subprocess.Popen=eski
    return Image.frombytes('RGB',(W,H),o[0])
def bitir(V,M,ad):
    V.ozel.append(lambda im,t,f: im.paste(tane(im,f,3)))
    if os.environ.get('BAK'): bak(V,[float(x) for x in os.environ['BAK'].split(',')],f'v2/{ad}{"_h" if HIK else ""}_bak.jpg'); return
    M.yaz(f'ses/_{ad}2.wav'); V.cikar(CIK+ad+('-hikaye' if HIK else '-reklam')+'.mp4',f'ses/_{ad}2.wav',crf=18)
