import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1458,1459;old_v,new_v='1.0.297','1.0.298'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='618e09c88be8d31944ef688cc1b07826e2557670a9a32c520124fede6d6c76a1','Wrong published Test297 predecessor'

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
files=["arena-local-gamepads.js","pati-local-duo.js","tetrix-snake-local-duo.js","tank-savasi.html","super-pati.html","blok-ustasi.html","mini-oyunlar.js","oyun-giris.js","tank-arena.js","gamepad.js","index.html","guncelleme.js","sw.js"]
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    expected={"arena-local-gamepads.js":"6593f286fa0f1eecb2603e262312a58f3677a2a8ee2bb9bedd233a8967ad4046","blok-ustasi.html":"466555584a973ca9a2aaf466bb6733a340e7f6ac4ae64d5a26b797fba64c8cd8","gamepad.js":"5a3cb8c757971780ac53599c53423a16d861d9c2b9c7b972ea323db2bbe1208e","guncelleme.js":"7ffa155ba709f701a6f02db71e557284a2074016955917ec615fb626e8894f95","index.html":"7398d0f7aa7003aef2661c87c3dcf8eea6aa53163e4e204d45f34fd0e521ea09","mini-oyunlar.js":"8aed9d0d8ad9e5624dab82d055c9051a3280b97a1e22411e24f86a3e3a20caf6","oyun-giris.js":"566580f071e8bb3cff2520c6256c7fb1709d688e5a3a697413ac58c103770299","pati-local-duo.js":"3aa9fbae6790ba347ad2c9a9855ac3a9221de110b9ae824ba6314a49475df15a","super-pati.html":"73cbcc3a8ae1217669539446a44ea349dd9b642bd03ce285bc8941ac2b5f9cbd","sw.js":"ace6f1c099d0b6a0c1733776bb07143ba6149b55e55716781ebac862eeef53f2","tank-arena.js":"da5186f338588d17c5d8adc4b2a312d8e17359395e31c4bdc9868619c019ec61","tank-savasi.html":"e5acd9063b8a860f22a301a236b25faa57e340200bf2cec38711c10e7e5c6447","tetrix-snake-local-duo.js":"572bd3889de5ae91ab2fc1ee733f36b53b1d19e047dbd640e6ff95740e941f2a"}
    assert set(expected)==set(files)
    for f in files:
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==expected[f],f
    present=set(zi.namelist());new={prefix+f for f in ("arena-local-gamepads.js","pati-local-duo.js","tetrix-snake-local-duo.js")};assert set(changed)-present==new
    assert all(changed[n]!=zi.read(n) for n in changed if n in present)
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1458;',b'var TEST_BUILD = 1459;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-entry297',b'arena-entry298')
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
        print('Exact signed Test297 predecessor; only owner-approved local controller modes, cache, update metadata and manifest differ; native DEX unchanged.')
