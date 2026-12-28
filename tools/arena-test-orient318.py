import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1478,1479;old_v,new_v='1.0.317','1.0.318'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='cb1e02c4598fcf98aba47692a918c110168fd1fa1032be3e197faa12273e3240','Wrong published Test317 predecessor'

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
files=['menu.js', 'masa.js', 'ortak.js', 'oyun-odasi.js', 'canli-salon.js', 'salon-lobi.js', 'oyun-giris.js', 'arena-quickmatch.js', 'arena-oyunlar4.js', 'guncelleme.js', 'sw.js', 'index.html']
old_expected={'menu.js': 'b9e6a936711c4f8ded8ac296f8a4bc773c7dc1e1875d4440cbe737432df20f4f', 'masa.js': '50d30edbae4ba621b66378e006f5881e82acc83426d4f5cfc88073065429205b', 'ortak.js': '4bb4b9c6529c35050a2975939e32d12acf8be7488136b1a76ebf576fd8930dcc', 'oyun-odasi.js': 'a0839bbaa33239bc448f7ec16e5461a3c0b2884a7e7a64c8c7f7d666c7b5c8b7', 'canli-salon.js': 'cfd765a6c5bc7e646ba82476cf865df025bfadca7810411b95cfe09965474e38', 'salon-lobi.js': '6a95c263ef5ae1ee3940359e3aa613963c9c8ab56f68c8b05a185082c8231428', 'oyun-giris.js': '1187969f74da7ad7eef3c903a8509787b2356672d06e31091496529c4601577d', 'arena-quickmatch.js': '84ef36eddf433ada9f206c0ca2093a7e26022a729907fd259d6b62828fe4a327', 'arena-oyunlar4.js': '9bea071eff6e8a6587c5419161dda4b3cac785fc70fff9c414e7164837ebb2e0', 'guncelleme.js': 'ede83d1ede5a65bc32a9b7a6633fe3f998716a834fae4be1cda66ad01c562d76', 'sw.js': 'ba9f186ba94277a98d6b0733d066a3b11a867be78dfbdb32554c3af969490403', 'index.html': '547774ea3ba32df5a81b148d2363fa279ec5aa0058981f60ec579543292077dd'}
new_files=['arena-orientation.js']
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1478;',b'var TEST_BUILD = 1479;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-arrows317',b'arena-orient318')
    expected=zi.read(prefix+'index.html')
    for f,v,new in [('ortak.js','entry300','orient318'),('masa.js','20261217-pk','orient318'),('menu.js','sort310','orient318'),('arena-oyunlar4.js','puzzles307','match318'),('canli-salon.js','20261219-zr','match318'),('arena-quickmatch.js','315','match318'),('oyun-odasi.js','puzzles307','match318'),('salon-lobi.js','entry296','match318'),('oyun-giris.js','sort310','match318')]:
        expected=expected.replace((f+'?v='+v).encode(),(f+'?v='+new).encode())
    expected=expected.replace(b'<script src="arena-tasarim.js?v=quickmatch315"></script>',b'<script src="arena-tasarim.js?v=quickmatch315"></script>\n<script src="arena-orientation.js?v=318"></script>')
    assert changed[prefix+'index.html']==expected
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
        print('Exact signed Test317 base: only orientation lifecycle, two-player matchmaking modules and cache/version metadata changed. Original Arrows generator, TTS, gallery, ABI, DEX and resources byte-identical.')
