import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1473,1474;old_v,new_v='1.0.312','1.0.313'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='4c244eb8451979574ff31e1481c4d228067f54ff851de7a8aa67bc278be28627','Wrong published Test312 predecessor'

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
import json
files=['yapboz.js','guncelleme.js','sw.js','index.html','ip-ustasi.js','ip-ustasi.html','tank-arena.js']
old_expected={'index.html':'5f178927328717337b9dd967a23d0a07020b521efa3a1705dfdd72c16866eb6b','ip-ustasi.html':'07c5b3817241e0a1f415e343ae9e836468aff2bbb9dfe5e2ca3b30c570cf9d38','ip-ustasi.js':'b997f2b2154809f99e9c42264a1639ce962c6d71b3ad74ceccf6e3a07aa6834c','tank-arena.js':'085a1285466f2f27ad609d97a7c2dfbb03df9a78150c7fe4005ced405d490319','sw.js':'1534033ba60e9ae6a477f90d737909a8b86f695dc96325616d73f29f653ad11e','guncelleme.js':'eb7a3ee2d66476915edc865d9675f3e238b2d57f8a01d0479bf4b69a16e3c400','yapboz.js':'440a55647ea12446523f94ed3bc6d5b71492ba88d9df1660a16c896e5bcb4dad'}
credits=json.loads(Path('assets/jigsaw313/credits.json').read_text())
assert len(credits)>=68 and len({p['id'] for p in credits})==len(credits)
assert all(p.get('author') and p.get('source') and p.get('license_url') and (p['license'].startswith(('CC BY','CC0')) or p['license']=='Public domain') for p in credits)
new_files=['yapboz-photos313.js','arena-level313.css','assets/jigsaw313/credits.json']
for p in credits:new_files.extend(['assets/jigsaw313/'+p['file'],'assets/jigsaw313/'+p['thumb']])
assert len(new_files)==len(set(new_files))
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1473;',b'var TEST_BUILD = 1474;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-jigsaw312',b'arena-jigsaw313')
    assert changed[prefix+'tank-arena.js']==zi.read(prefix+'tank-arena.js').replace(b'ip-ustasi.html?v=entry307',b'ip-ustasi.html?v=entry313')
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
        print('Exact signed Test312 base; only allowlisted photo gallery, completion styling, rope input, and cache/version differ. Other games, ABI, DEX/native/resources byte-identical.')
