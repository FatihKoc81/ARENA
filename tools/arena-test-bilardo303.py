import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1463,1464;old_v,new_v='1.0.302','1.0.303'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='6974975bd4a4f8c244b22269608945096eab330e765fdc8acf4b11f05e2e5e3d','Wrong published Test302 predecessor'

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
files=['oyun-odasi.js', 'index.html', 'sw.js', 'guncelleme.js']
old_expected={'oyun-odasi.js': '5d60bdedd85d69ac979236ff6a336609265a4be46085d13562488fcefc768697', 'index.html': '7567fbf35c7e67f8ce0e8ada3bd181899b36f701f466ec588e0e12fcd8530534', 'sw.js': 'a809d19906d801ac570bdeb6163dd3d43c81d09310857ca1e9b88ad8b968aeb9', 'guncelleme.js': 'b62b02efa0386e7715323eb9eaf0f7335bb0fb459b7ce6977bfa3a16e45c2704'}
new_expected={'oyun-odasi.js': 'f1740c267c7c53e81c15b86b3291902008cf0e9d0aa36c51ad059e1bc795c72c', 'index.html': '9ceb9b679b4741c169fb49968ab7b8b5f21a05d68a8d2dbbd8b1921c10c62940', 'sw.js': '4d1767d4cd7c392527674038830284f75324702e0a15512ee775e5b6a1c110f6', 'guncelleme.js': '32c4f4195a9540dbe4a455e9f1c94006380efc4cfec34c9c43225a03dd613087'}

prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==new_expected[f],f
    assert changed[prefix+'index.html']==zi.read(prefix+'index.html').replace(b'oyun-odasi.js?v=batak302',b'oyun-odasi.js?v=bilardo303')
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1463;',b'var TEST_BUILD = 1464;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-batak302',b'arena-bilardo303')
    present=set(zi.namelist())
    assert set(changed)<=present
    assert all(changed[n]!=zi.read(n) for n in changed)
    with zipfile.ZipFile(out,'w',allowZip64=False,compression=zipfile.ZIP_DEFLATED) as zo:
        for info in zi.infolist():
            if not sig(info.filename):zo.writestr(copy(info),changed.get(info.filename,zi.read(info.filename)))
    with zipfile.ZipFile(out) as zo:
        assert zo.testzip() is None
        assert set(zo.namelist())=={n for n in present if not sig(n)}
        actual={n for n in zo.namelist() if zo.read(n)!=zi.read(n)}
        assert actual==set(changed),actual
        assert zo.read('resources.arsc')==zi.read('resources.arsc')
        assert all(zo.read(n)==zi.read(n) for n in zi.namelist() if n.endswith('.dex'))
        assert zo.read('assets/capacitor.plugins.json')==zi.read('assets/capacitor.plugins.json')
        print('Exact Test302 source; changed only Bilardo quick match, cache/version metadata and binary manifest, all DEX and other APK content byte-identical.')
