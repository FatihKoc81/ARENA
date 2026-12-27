import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1465,1466;old_v,new_v='1.0.304','1.0.305'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='053058faf79fb18e84ad9b2d7b062a6ba893c375bd4340b83f7e61f9cf5a4eeb','Wrong published Test304 predecessor'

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
files=['ip-ustasi.js', 'ip-ustasi.html', 'tank-arena.js', 'index.html', 'sw.js', 'guncelleme.js']
old_expected={'ip-ustasi.js': 'ed4788b1f5cec8fbc28f6ce4133aeba26bedac61795db32b75a0a697311b0453', 'ip-ustasi.html': '8179b6cb6773611f514b1831f4ad5dd049a76bcf2b83fede28f6585799d70106', 'tank-arena.js': 'a36c64a9365fe59ed635b06a774dc8399a90f06a25f0feef0b3102a085f6b903', 'index.html': '3450ac14d7aefa504b687c3549a3bd3bf139745e680f7d23e21de50df65ad56c', 'sw.js': '8bd61cd1df4a00d50e628835e9337fbeb9ca7c81b77761ec0a0c6b3b2fba100f', 'guncelleme.js': '90f7721ab2d35066cef732eb55f6f13a193bd95eca6597a7581e78af184b54e6'}
new_expected={'ip-ustasi.js': '80688071c7c68971a02c05f98b83115f5d51f731248815799bdc3e48f1fdfbb0', 'ip-ustasi.html': 'f88558e4cd710a16e52d793c85741d5f746eee1e0874e0f19b2891fd4ccc031a', 'tank-arena.js': 'c4a344e1b9af203137b3f0c04a48258a4176d757ba745eae7b54ca3551506557', 'index.html': '9d98989f35de23ba38eb54fd4be342a3ca66ececeb75e088d316b6ce003a8b51', 'sw.js': 'f7136b8175b3f50bae854f661df53b6ea8bcdaf3597336dcb7d5c53f9b11d7f2', 'guncelleme.js': '3e6832c3d19e3f87d009ec660e3a9492f566f52f3143b3012defd62ce5043d79'}

prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==new_expected[f],f
    old_index=zi.read(prefix+'index.html')
    for f in ['tank-arena.js','guncelleme.js']:
        old_index,n=re.subn(rb'src="'+re.escape(f.encode())+rb'\?v=[^"]+"',b'src="'+f.encode()+b'?v=rope305"',old_index)
        assert n==1,(f,n)
    assert old_index==changed[prefix+'index.html']
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1465;',b'var TEST_BUILD = 1466;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-campaign304',b'arena-rope305')
    assert changed[prefix+'tank-arena.js']==zi.read(prefix+'tank-arena.js').replace(b'ip-ustasi.html?v=entry304',b'ip-ustasi.html?v=entry305')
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
        print('Exact signed Test304 base; only Ip Ustasi gameplay/visual, its iframe/cache/version assets and manifest differ. All DEX/native/resources/other APK content byte-identical.')
