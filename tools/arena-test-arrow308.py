import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1468,1469;old_v,new_v='1.0.307','1.0.308'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='8310b42e105e07116bed21b9a3e62d5f24a735d27a0bb0e31141196cb44f8784','Wrong published Test307 predecessor'

def manifest_patch(data):
    m = bytearray(data)
    def u16(a): return struct.unpack_from("<H",m,a)[0]
    def u32(a): return struct.unpack_from("<I",m,a)[0]
    assert u16(0)==3 and u32(4)==len(m), "Android binary XML expected"
    st = {}
    version_refs = None
    pos=u16(2)
    while pos<len(m):
        typ, hdr, size=struct.unpack_from("<HHI",m,pos)
        assert size>=hdr>=8 and pos+size<=len(m)
        if typ==1:
            count, styles, flags, starts, _ = struct.unpack_from("<IIIII",m,pos+8)
            utf8=bool(flags&256)
            for i in range(count):
                p=pos+starts+u32(pos+hdr+i*4)
                if utf8:
                    def l8(j):
                        x=m[j]
                        return (((x&127)<<8)|m[j+1], j+2) if x&128 else (x,j+1)
                    n,p=l8(p); bl,p=l8(p)
                    value=bytes(m[p:p+bl]).decode("utf-8")
                    st[i]=(value,p,bl,"utf-8")
                else:
                    n=u16(p); p+=2
                    if n&32768: n=((n&32767)<<16)|u16(p);p+=2
                    st[i]=(bytes(m[p:p+n*2]).decode("utf-16le"),p,n*2,"utf-16le")
        elif typ==0x102:
            ext=pos+hdr
            name=st[u32(ext+4)][0]
            if name=="manifest":
                astart, asize, acount=struct.unpack_from("<HHH",m,ext+8)
                assert asize>=20
                attrs={}
                for i in range(acount):
                    a=ext+astart+i*asize
                    attrs[st[u32(a+4)][0]]=a
                pkg=attrs["package"]
                idx=u32(pkg+16)
                assert st[idx][0]=="com.fatihkoc.arena.mobile.test", "Wrong package"
                ca=attrs["versionCode"]
                assert m[ca+15] in (0x10,0x11) and u32(ca+16)==old_code, "Wrong old version code"
                struct.pack_into("<I",m,ca+16,new_code)
                va=attrs["versionName"]; assert m[va+15]==3
                idx=u32(va+16)
                v,start,n,enc=st[idx]
                assert v==old_v and len(new_v.encode(enc))==n
                m[start:start+n]=new_v.encode(enc)
                version_refs=True
        pos+=size
    assert version_refs, "Manifest attributes missing"
    return bytes(m)

def sig(n):return n.upper().startswith('META-INF/') and (n.upper().endswith(('.RSA','.DSA','.EC','.SF')) or n.upper()=='META-INF/MANIFEST.MF')
import re
files=['bulmaca-ek.js', 'mini-oyunlar.js', 'arena-fx.js', 'menu.js', 'oyun-giris.js', 'guncelleme.js', 'sw.js', 'index.html']
old_expected={'bulmaca-ek.js': '293210e96695528306c9c914f78e88f2f03a36890d36b55d567ee02a416e043b', 'mini-oyunlar.js': '65e1227f70ab8b26adbebcd2ca98df933e9da2fcd382de811d0d10cf0582d249', 'arena-fx.js': '4b35aa98ad3e45fd08261ce0a8f1babd903b021c88e116ac2025b2009b01def0', 'menu.js': 'ae8cc56b19ceb038ed86d01e63f5843df7b3882c12a0e45a0db47df67d0446f8', 'oyun-giris.js': '55079626c584611e03801655ce9fd576e4429e9081fcb50f93261e2ac1c2e559', 'guncelleme.js': 'f363cb39a402f7217e863dd14123d38457e41472b3bcbe2aa64fb26954a9a711', 'sw.js': 'a9a44f163fff73561bf70925de0b442ba533ada74b7e06e573d72d7a15b2bd6c', 'index.html': 'cf154906cfcda6694173bdc4a2a92099b0e6aa5f835d9740c10436437514eed3'}
new_expected={'bulmaca-ek.js': '61327c68a97c24bc019842ab354468d6937b51660c712a946fd91f24897ae8a9', 'mini-oyunlar.js': 'ee750d8c20d7f3268c5a647b7718f9454ecc62ee3031653e00c0e8547241439c', 'arena-fx.js': '2a9024bf202772904178d3807b4108e6db0510a839ce3661605462f8f0ef6c86', 'menu.js': 'b9e6a936711c4f8ded8ac296f8a4bc773c7dc1e1875d4440cbe737432df20f4f', 'oyun-giris.js': '1187969f74da7ad7eef3c903a8509787b2356672d06e31091496529c4601577d', 'guncelleme.js': 'c8327483e425aeca36bd117fae7fbe79ffb4efb2086c27e0a5021c0b83273a75', 'sw.js': '375c7a4ea45f8a04c8bc6a2a8bb502c1bf02f0bc92715d6781674c8363a7db85', 'index.html': '343cde195b3eee54fce9c0634c08108cedf640b2e60fd8ab922285f191444b1e'}

prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==new_expected[f],f
    old_index=zi.read(prefix+'index.html')
    for f in ['bulmaca-ek.js','menu.js','oyun-giris.js','guncelleme.js','mini-oyunlar.js','arena-fx.js']:
        old_index,n=re.subn(rb'src="'+re.escape(f.encode())+rb'\?v=[^"]+"',b'src="'+f.encode()+b'?v=arrows308"',old_index)
        assert n==1,(f,n)
    assert old_index==changed[prefix+'index.html']
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1468;',b'var TEST_BUILD = 1469;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-puzzles307',b'arena-arrows308')
    assert hashlib.sha256(zi.read(prefix+'assets/game-logo/okbulmaca.webp')).hexdigest()=='d4204587e796b146df3b323b1b193ef3f1cda45ec602ff75f248aec3a0fe637e'
    assert hashlib.sha256(zi.read(prefix+'assets/game-art/oyun-okbulmaca.svg')).hexdigest()=='996b2838741fd73ab5146426723aa412554211aaca93974d4defcfc465da8256'
    present=set(zi.namelist())
    assert set(changed)<=present
    assert all(changed[n]!=zi.read(n) for n in changed)
    with zipfile.ZipFile(out,'w',allowZip64=False,compression=zipfile.ZIP_DEFLATED) as zo:
        for info in zi.infolist():
            if not sig(info.filename):zo.writestr(copy(info),changed.get(info.filename,zi.read(info.filename)))
    with zipfile.ZipFile(out) as zo:
        assert zo.testzip() is None
        assert set(zo.namelist())=={n for n in present if not sig(n)}
        assert {n for n in zo.namelist() if zo.read(n)!=zi.read(n)}==set(changed)
        assert zo.read('resources.arsc')==zi.read('resources.arsc')
        assert all(zo.read(n)==zi.read(n) for n in zi.namelist() if n.endswith('.dex'))
        assert zo.read('assets/capacitor.plugins.json')==zi.read('assets/capacitor.plugins.json')
        print('Exact signed Test307 base; only Ok Labirenti gameplay/progression, its entry description, shared Turkish success effect, Renk Sırası group drag, cache/version assets and manifest differ. All DEX/native/resources/other APK content byte-identical.')
