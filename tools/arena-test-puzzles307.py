import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1466,1468;old_v,new_v='1.0.305','1.0.307'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='bfce1465e9e94caba0c675bae8d1e8144185bff59dd3e45bcce8e49638c01e86','Wrong published Test305 predecessor'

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
files=['arena-oyunlar4.js', 'menu.js', 'arena-tasarim.js', 'oyun-giris-art.js', 'oyun-giris.js', 'oyun-odasi.js', 'assets/game-art/oyun-renkYolu.svg', 'ip-ustasi.js', 'ip-ustasi.html', 'tank-arena.js', 'index.html', 'sw.js', 'guncelleme.js']
old_expected={'arena-oyunlar4.js': '7eb4c2cb1279a2f90a76dc676f633d8aa24678874fd828b8034d77854b0962fe', 'menu.js': '737da66143239aa81fe4be3bbe2455a039eda9363f7c52144138840883913726', 'arena-tasarim.js': '2c370e23204c35f7e2115842232fb66c94e958ca42ec4d45bc380d12865e8ea3', 'oyun-giris-art.js': 'e0b98f58cb45ec9ac3aecfaf862790228e9a2df99cb849cfc3f48346bb46255a', 'oyun-giris.js': '0d94ff54819167711a5b90222138b32e22a77a1584e405f3fee813caf91818b5', 'oyun-odasi.js': '0044935d4e70eca8c8b5008991cbe81cdc74a5d6e61cc54a39641cad1c691bf0', 'assets/game-art/oyun-renkYolu.svg': '0c6c2e489eb90f2398002c065e9cbb07bf5d8d351a0e187e98708d132d44a19d', 'ip-ustasi.js': '80688071c7c68971a02c05f98b83115f5d51f731248815799bdc3e48f1fdfbb0', 'ip-ustasi.html': 'f88558e4cd710a16e52d793c85741d5f746eee1e0874e0f19b2891fd4ccc031a', 'tank-arena.js': 'c4a344e1b9af203137b3f0c04a48258a4176d757ba745eae7b54ca3551506557', 'index.html': '9d98989f35de23ba38eb54fd4be342a3ca66ececeb75e088d316b6ce003a8b51', 'sw.js': 'f7136b8175b3f50bae854f661df53b6ea8bcdaf3597336dcb7d5c53f9b11d7f2', 'guncelleme.js': '3e6832c3d19e3f87d009ec660e3a9492f566f52f3143b3012defd62ce5043d79'}
new_expected={'arena-oyunlar4.js': '9bea071eff6e8a6587c5419161dda4b3cac785fc70fff9c414e7164837ebb2e0', 'menu.js': 'ae8cc56b19ceb038ed86d01e63f5843df7b3882c12a0e45a0db47df67d0446f8', 'arena-tasarim.js': '0ed93e3cbe2f82069ca7cd2ddbef52cb5785bd82941af19783ca8b9f93f33d71', 'oyun-giris-art.js': '85136c07ebef9cfd549979707cfb2486d4710d1840d9976b2e5e46cc3abc4db9', 'oyun-giris.js': '55079626c584611e03801655ce9fd576e4429e9081fcb50f93261e2ac1c2e559', 'oyun-odasi.js': 'fb7717fa4c7130a23634c8d87f693e9198ba7f45d991b6b7e7a71f0f45bb59cd', 'assets/game-art/oyun-renkYolu.svg': '80776ecf2078f8e743c70ab1f5ed006db859b9631f73d360d7ce7bdce100e8ae', 'ip-ustasi.js': 'b997f2b2154809f99e9c42264a1639ce962c6d71b3ad74ceccf6e3a07aa6834c', 'ip-ustasi.html': '07c5b3817241e0a1f415e343ae9e836468aff2bbb9dfe5e2ca3b30c570cf9d38', 'tank-arena.js': '085a1285466f2f27ad609d97a7c2dfbb03df9a78150c7fe4005ced405d490319', 'index.html': 'cf154906cfcda6694173bdc4a2a92099b0e6aa5f835d9740c10436437514eed3', 'sw.js': 'a9a44f163fff73561bf70925de0b442ba533ada74b7e06e573d72d7a15b2bd6c', 'guncelleme.js': 'f363cb39a402f7217e863dd14123d38457e41472b3bcbe2aa64fb26954a9a711'}

prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==new_expected[f],f
    old_index=zi.read(prefix+'index.html')
    for f in ['arena-oyunlar4.js','menu.js','arena-tasarim.js','oyun-giris-art.js','oyun-giris.js','oyun-odasi.js','guncelleme.js','tank-arena.js']:
        old_index,n=re.subn(rb'src="'+re.escape(f.encode())+rb'\?v=[^"]+"',b'src="'+f.encode()+b'?v=puzzles307"',old_index)
        assert n==1,(f,n)
    assert old_index==changed[prefix+'index.html']
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1466;',b'var TEST_BUILD = 1468;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-rope305',b'arena-puzzles307')
    assert changed[prefix+'tank-arena.js']==zi.read(prefix+'tank-arena.js').replace(b'ip-ustasi.html?v=entry305',b'ip-ustasi.html?v=entry307')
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
        print('Exact signed Test305 base; only Renk Yolu gameplay/original icon/display routes and Ip Ustasi neutral game-only rope UI, relevant cache/version assets and manifest differ. All DEX/native/resources/other APK content byte-identical.')
