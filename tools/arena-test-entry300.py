import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1460,1461;old_v,new_v='1.0.299','1.0.300'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='8e0f86e4c373157504eabd825a62ab6d5afd6a513bc4e37080e916aa5fbd31d4','Wrong published Test299 predecessor'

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
files=["arena-gamepad-settings.js", "arena-tasarim.js", "blok-ustasi.html", "guncelleme.js", "index.html", "menu.js", "ortak.js", "oyun-giris.js", "super-pati.html", "sw.js", "tank-arena.js", "tank-savasi.html"]
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    expected={"arena-gamepad-settings.js": "6d92b2c3dd11f7b4a43f8f5f3dd89e5ec4dca904ba1233be1081a702db1f5505", "arena-tasarim.js": "54d7c59f06e176746918d5a46b63492455d0844ed99cafa80a00190d0d3fcfd3", "blok-ustasi.html": "67401026237e0d1bf982f1b984ae609e01830bba580623d80ebc93400a7f138a", "guncelleme.js": "049a2e6cc057cf6d07712ecae3f90bfaec300bb9c222074fe0b346c485535e92", "index.html": "6db00f51633f781bee1ca15ec45a043f39fa5e91008e4cf6d557cbd8c6c28f43", "menu.js": "945ec70be5d55233272501afa21f75428293bda08df47d6bee3c3799f7db0bc0", "ortak.js": "4bb4b9c6529c35050a2975939e32d12acf8be7488136b1a76ebf576fd8930dcc", "oyun-giris.js": "2d8bba39714594f8dccfa4eed23bc0e72ad814e6832b253776d967e39c06e006", "super-pati.html": "1787d167b0e05d24f9c3eec95efcd3e1279b4b670ef3b5d13c5f6941cac5f4a5", "sw.js": "ff3032a022c8b0a4811a50925443e993f2046cba1e2936710f9943730a010712", "tank-arena.js": "4e152abf314721b6b3a4f45623b7b82d911c13716b4fb0cd0df5ca39b44ae074", "tank-savasi.html": "590d0a87271b8852e3e3ae392d65a86bf68e3c10b448c4fcfbce58aedc5ca4e7"}
    assert set(expected)==set(files)
    for f in files:
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==expected[f],f
    present=set(zi.namelist());new={prefix+"arena-gamepad-settings.js"};assert set(changed)-present==new
    assert all(changed[n]!=zi.read(n) for n in changed if n in present)
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1460;',b'var TEST_BUILD = 1461;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-entry299',b'arena-entry300')
    with zipfile.ZipFile(out,'w',allowZip64=False,compression=zipfile.ZIP_DEFLATED) as zo:
        for info in zi.infolist():
            if not sig(info.filename):zo.writestr(copy(info),changed.get(info.filename,zi.read(info.filename)))
        for n in new:zo.writestr(n,changed[n])
    with zipfile.ZipFile(out) as zo:
        assert zo.testzip() is None
        assert set(zo.namelist())=={n for n in present if not sig(n)}|new
        actual={n for n in zo.namelist() if n not in present or zo.read(n)!=zi.read(n)}
        assert actual==set(changed),actual
        assert zo.read('resources.arsc')==zi.read('resources.arsc')
        assert all(zo.read(n)==zi.read(n) for n in zo.namelist() if n.endswith('.dex'))
        print('Exact signed Test299 predecessor; only owner-approved controller compatibility, cache, update metadata and manifest differ; native DEX unchanged.')
