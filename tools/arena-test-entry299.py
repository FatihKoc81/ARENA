import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1459,1460;old_v,new_v='1.0.298','1.0.299'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='51cc97e0a7c7dc4c14dc61f3ffd857ed0d4ae5cd221446064776474e64898617','Wrong published Test298 predecessor'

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
files=["arena-local-gamepads.js", "blok-ustasi.html", "guncelleme.js", "index.html", "pati-local-duo.js", "super-pati.html", "sw.js", "tank-arena.js", "tank-savasi.html", "tetrix-snake-local-duo.js"]
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    expected={"arena-local-gamepads.js":"7f8dfe9f173f4e7bce7be3db7586eeab8a4725f31e818bc1802bcfc9063cd1b2","blok-ustasi.html":"fcd113becd378fbda9015021ac04b03c49789a29a28ed099972c941df798ad21","guncelleme.js":"b38accfdb76ae302ec73acbd022402af265cd95089e80802b622bdc316845ba8","index.html":"351df2de24e977ad78da2530ad8189193371d313d8c69b293c1a958c397768b5","pati-local-duo.js":"cb75faaebf09b4012db63259fb55f52c5c8ac24a1c7868c2f10db27395449abf","super-pati.html":"bf810287313667bbe99b838de226ab6feb39aa36c2c0b1f2c948f2c37a2a1303","sw.js":"12319a404d6dff2ec2f2913c83eb1399b0203a61742838d7a064d434840c656f","tank-arena.js":"c40956326d4d89f47394b10ffef0abd3a01d24415bfe7fce1143c749e5abd5d6","tank-savasi.html":"f3963197c7c69cb5e8bbf4a25ad3b86c0190619c0afa7ead54e04dc47b038f8f","tetrix-snake-local-duo.js":"0147c3b2ef98c876d1e4a32fcb8af4d105d56daebc83f47caaeb518dfbec32ff"}
    assert set(expected)==set(files)
    for f in files:
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==expected[f],f
    present=set(zi.namelist());new=set();assert set(changed)-present==new
    assert all(changed[n]!=zi.read(n) for n in changed if n in present)
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1459;',b'var TEST_BUILD = 1460;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-entry298',b'arena-entry299')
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
        print('Exact signed Test298 predecessor; only owner-approved controller compatibility, cache, update metadata and manifest differ; native DEX unchanged.')
