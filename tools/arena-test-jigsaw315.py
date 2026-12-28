import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1475,1476;old_v,new_v='1.0.314','1.0.315'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='f5325a87f622bd1729ea7edff101e5a434048426d5069293fe25703f605f4338','Wrong published Test314 predecessor'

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
files=['arena-tasarim.js','yapboz.js', 'kelimelerim.js', 'guncelleme.js', 'sw.js', 'index.html']
old_expected={'arena-tasarim.js':'0ed93e3cbe2f82069ca7cd2ddbef52cb5785bd82941af19783ca8b9f93f33d71','yapboz.js': 'f5226352905dfec63fecd8970935df011838f6c518c53514da55b44f64eafc9f', 'kelimelerim.js': '54e9c2ad4004e3f12ea686533b9a0f8752529adcd712ed76b6d0a3f4d2a2e452', 'guncelleme.js': '1f2273508e06aecaa4e38f6440eb0ae03bc6aef63aef6542b3be3dbee52de7a8', 'sw.js': '28e14fb4e40f3ffe151d3d6bf301bc8047e95dcf7200b03d258d2183289594b9', 'index.html': 'db319571972d06a96cce3c96c9a232fba1f572b9d763bba222c745d130937199'}
new_files=['arena-quickmatch.js']
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1475;',b'var TEST_BUILD = 1476;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-jigsaw314',b'arena-jigsaw315')
    assert changed[prefix+'index.html']==zi.read(prefix+'index.html').replace(b'yapboz.js?v=jigsaw313',b'yapboz.js?v=jigsaw315').replace(b'kelimelerim.js?v=20261104a',b'kelimelerim.js?v=hedef315').replace(b'<script src="arena-tasarim.js?v=puzzles307"></script>',b'<script src="arena-quickmatch.js?v=315"></script>\n<script src="arena-tasarim.js?v=quickmatch315"></script>')
    present=set(zi.namelist())
    assert set(changed)<=present
    assert all(changed[n]!=zi.read(n) for n in changed)
    added={}
    for f in new_files:
        assert prefix+f not in present
        data=Path(f).read_bytes()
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
        print('Exact signed Test314 base: only Yapboz gestures, Hedef Sayı presentation, quick matchmaking route and cache/version metadata changed. Gallery assets, ABI, DEX and resources byte-identical.')
