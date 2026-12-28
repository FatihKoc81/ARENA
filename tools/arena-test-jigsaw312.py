import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1472,1473;old_v,new_v='1.0.311','1.0.312'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='d52b84737489d2a08ec02416ec9a99d9cbc9beef39eee1c9f7747d765a846670','Wrong published Test311 predecessor'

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
files=['yapboz.js', 'guncelleme.js', 'sw.js', 'index.html']
old_expected={'yapboz.js': 'd27bd542bb2e43f43288bc338010b4c486dbc857f9575427e9e591871f91e50e', 'guncelleme.js': '1ddfa84b6e6cf0363bcfe4a790b2671a3bc3845b8636a8f07591d9b6fa3b2001', 'sw.js': '2d27306da1cf5ae4d67635edd1dc56d6f1fa0d1525d91fce9f7512d886092f81', 'index.html': '711e34275445c1c85213873ba111d8840e07428f4c232c2e1438315570bf5ec2'}
new_expected={'yapboz.js': '440a55647ea12446523f94ed3bc6d5b71492ba88d9df1660a16c896e5bcb4dad', 'guncelleme.js': 'eb7a3ee2d66476915edc865d9675f3e238b2d57f8a01d0479bf4b69a16e3c400', 'sw.js': '1534033ba60e9ae6a477f90d737909a8b86f695dc96325616d73f29f653ad11e', 'index.html': '5f178927328717337b9dd967a23d0a07020b521efa3a1705dfdd72c16866eb6b'}
new_files={'yapboz-raster312.js': 'c68c834a4d303a338ad59a38213e0ca8c3efc8217ef57ffca7b75caf8b236dac', 'yapboz-raster312b.js': 'ad1b7067c83057e6803d58ae31e96d7e5cd5c7ad01d501b6d08e23a0cd7eb2ab'}

prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==new_expected[f],f
    old_index=zi.read(prefix+'index.html')
    for f in ['yapboz.js','guncelleme.js']:
        old_index,n=re.subn(rb'src="'+re.escape(f.encode())+rb'\?v=[^"]+"',b'src="'+f.encode()+b'?v=jigsaw312"',old_index)
        assert n==1,(f,n)
    old_index=old_index.replace(b'<script src="yapboz.js?v=jigsaw312"></script>',b'<script src="yapboz-raster312.js?v=312"></script>\n<script src="yapboz-raster312b.js?v=312"></script>\n<script src="yapboz.js?v=jigsaw312"></script>')
    assert old_index==changed[prefix+'index.html']
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1472;',b'var TEST_BUILD = 1473;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-jigsaw311',b'arena-jigsaw312')
    assert hashlib.sha256(zi.read(prefix+'assets/game-logo/okbulmaca.webp')).hexdigest()=='d4204587e796b146df3b323b1b193ef3f1cda45ec602ff75f248aec3a0fe637e'
    assert hashlib.sha256(zi.read(prefix+'assets/game-art/oyun-okbulmaca.svg')).hexdigest()=='996b2838741fd73ab5146426723aa412554211aaca93974d4defcfc465da8256'
    assert hashlib.sha256(zi.read(prefix+"assets/game-logo/yapboz.webp")).hexdigest()=="80e5d16e3597b7c111670408aca61167e4a2a719d2d3d552d65f6d4d0ad6106f"
    present=set(zi.namelist())
    assert set(changed)<=present
    assert all(changed[n]!=zi.read(n) for n in changed)
    added={}
    for f,expected in new_files.items():
        assert prefix+f not in present
        data=Path(f).read_bytes()
        assert hashlib.sha256(data).hexdigest()==expected
        added[prefix+f]=data
    with zipfile.ZipFile(out,'w',allowZip64=False,compression=zipfile.ZIP_DEFLATED) as zo:
        for info in zi.infolist():
            if not sig(info.filename):zo.writestr(copy(info),changed.get(info.filename,zi.read(info.filename)))
        for n,data in added.items():zo.writestr(n,data,compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(out) as zo:
        assert zo.testzip() is None
        assert set(zo.namelist())=={n for n in present if not sig(n)}|set(added)
        assert {n for n in zo.namelist() if n in present and zo.read(n)!=zi.read(n)}==set(changed)
        assert all(zo.read(n)==data for n,data in added.items())
        assert zo.read('resources.arsc')==zi.read('resources.arsc')
        assert all(zo.read(n)==zi.read(n) for n in zi.namelist() if n.endswith('.dex'))
        assert zo.read('assets/capacitor.plugins.json')==zi.read('assets/capacitor.plugins.json')
        assert all(zo.read(n)==zi.read(n) for n in zi.namelist() if n.startswith('lib/'))
        print('Exact signed Test311 base; only high-resolution Yapboz gallery, two original offline raster scripts and cache/version differ. ABI, minSdk (other manifest attrs exact), DEX/native/resources and all other APK content byte-identical.')
