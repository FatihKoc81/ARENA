import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1480,1481;old_v,new_v='1.0.319','1.0.320'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='a9e24a80418e0ae9f88f05ff82e388f8eccffa02707dff25ede96cc4596e23c3','Wrong published Test319 predecessor'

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
files=['arena-local-gamepads.js', 'arena-oyunlar4.js', 'blok-ustasi.html', 'bulmaca-ek.js', 'canli-salon.js', 'gamepad.js', 'guncelleme.js', 'index.html', 'mini-oyunlar.js', 'super-pati.html', 'sw.js', 'tank-arena.js', 'tank-savasi.html']
old_expected={'arena-local-gamepads.js': '7f8dfe9f173f4e7bce7be3db7586eeab8a4725f31e818bc1802bcfc9063cd1b2', 'arena-oyunlar4.js': '57c44b8a5a4d7af5163463f58c5ac7073a85827fba87e8003049f8e4d6a64b0e', 'blok-ustasi.html': 'c813771c6e150dd99b04c3d1123f434acf07edfed7d8c4a64ca7c8332f3cd960', 'bulmaca-ek.js': '10012bbfb45e77332db45c9d7831cc1216df55e835553935dec2f7f2c21e41af', 'canli-salon.js': 'ed8eecc397e7a4f7a6a454d77a86cdd65d73a5906eb3fa0e3c4c7769e824ae61', 'gamepad.js': '5a3cb8c757971780ac53599c53423a16d861d9c2b9c7b972ea323db2bbe1208e', 'guncelleme.js': '861c13e5f11547c10cabb8a98153f8999f4d80ac2578f09c6f2b9988b0ee5fcf', 'index.html': '83b447d801050839fec7e605f5ae4881539e91ee6a1cea9f86d962303b86bb75', 'mini-oyunlar.js': 'e2137b6568ddd9b936242ebf0c25ff5f31cee1ceec9d33e471bc10116bf200bd', 'super-pati.html': '1787d167b0e05d24f9c3eec95efcd3e1279b4b670ef3b5d13c5f6941cac5f4a5', 'sw.js': '7bc3d7a5a9aeac5909e240308b9e9f63651e8bf9f73f2d97f30e1ca2848e3c53', 'tank-arena.js': 'b97cc3859cef92f886dfa1a8f0aaeaad8755bab500fb6be1a34df8d36dc8b772', 'tank-savasi.html': '590d0a87271b8852e3e3ae392d65a86bf68e3c10b448c4fcfbce58aedc5ca4e7'}
new_files=['arena-native-gamepad.js']
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1480;',b'var TEST_BUILD = 1481;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-bilardo319',b'arena-pad320')
    expected=zi.read(prefix+'index.html')
    for a,b in [('arena-local-gamepads.js?v=entry299','arena-native-gamepad.js?v=320"></script>\n<script src="arena-local-gamepads.js?v=pad320'),('gamepad.js?v=entry298','gamepad.js?v=pad320'),('arena-oyunlar4.js?v=bilardo319','arena-oyunlar4.js?v=pad320'),('canli-salon.js?v=match318','canli-salon.js?v=pad320'),('tank-arena.js?v=puzzles307','tank-arena.js?v=pad320'),('mini-oyunlar.js?v=jigsaw311','mini-oyunlar.js?v=pad320'),('bulmaca-ek.js?v=arrows317','bulmaca-ek.js?v=wood320')]:
        expected=expected.replace(a.encode(),b.encode())
    assert changed[prefix+'index.html']==expected
    assert hashlib.sha256(zi.read('classes13.dex')).hexdigest()=='9a5a5c247e02d40e8b289eb4f33d658e054f6cd01a30847156525bbb987b31a0'
    changed['classes13.dex']=Path('classes13.dex').read_bytes()
    assert hashlib.sha256(changed['classes13.dex']).hexdigest()=='cd1ea312890f4ac32cd43d6439503ce1417918922922b5b05b6422fc90635294'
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
        assert all(zo.read(n)==zi.read(n) for n in zi.namelist() if n.endswith('.dex') and n!='classes13.dex')
        assert zo.read('assets/capacitor.plugins.json')==zi.read('assets/capacitor.plugins.json')
        assert all(zo.read(n)==zi.read(n) for n in zi.namelist() if n.startswith('lib/'))
        print('Exact signed Test319 base: only native gamepad dispatch, JS gamepad consumers/controls, SlideKey palette/one-cell exit, cache/version metadata changed. Other DEX, gallery, ABI, resources unchanged; native patcher proves other classes identical.')
