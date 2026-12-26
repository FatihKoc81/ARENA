import hashlib, json, os, struct, sys, zipfile
from copy import copy
from pathlib import Path

src,out=map(Path,sys.argv[1:3]);old_code,new_code=1452,1453;old_v,new_v='1.0.291','1.0.292'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='cf77305c571a659de242aef2693c077a7eee091424c864f556f1a11b729e6a21','Wrong published predecessor'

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




def sig(n):return n.upper().startswith("META-INF/") and (n.upper().endswith((".RSA",".DSA",".EC",".SF")) or n.upper()=="META-INF/MANIFEST.MF")
prefix="assets/public/"
patch=Path("entry292-patch")
remove={prefix+"assets/kart-ref/kuleZipla.webp"}
with zipfile.ZipFile(src) as zi:
    changed={"AndroidManifest.xml":manifest_patch(zi.read("AndroidManifest.xml"))}
    for f in patch.rglob("*"):
        if f.is_file():changed[prefix+f.relative_to(patch).as_posix()]=f.read_bytes()
    present=set(zi.namelist())
    assert remove<=present
    assert set(changed)-present=={prefix+"assets/game-logo/kuleZipla.webp"},set(changed)-present
    # Existing gameplay engine text may change only the approved display name.
    assert changed[prefix+"arena-oyunlar4.js"]==zi.read(prefix+"arena-oyunlar4.js").replace("Kule Zıpla".encode(),"Helix Drop".encode())
    assert changed[prefix+"oyun-giris.js"]==zi.read(prefix+"oyun-giris.js").replace("Kule Zıpla".encode(),"Helix Drop".encode())
    assert changed[prefix+"guncelleme.js"]==zi.read(prefix+"guncelleme.js").replace(b"var TEST_BUILD = 1452;",b"var TEST_BUILD = 1453;")
    with zipfile.ZipFile(out,"w",allowZip64=False,compression=zipfile.ZIP_DEFLATED) as zo:
        for info in zi.infolist():
            if not sig(info.filename) and info.filename not in remove:zo.writestr(copy(info),changed.get(info.filename,zi.read(info.filename)))
        for n in changed.keys()-present:zo.writestr(n,changed[n])
    with zipfile.ZipFile(out) as zo:
        assert zo.testzip() is None
        assert set(zo.namelist())==({n for n in present if not sig(n)}-remove)|set(changed)
        actual={n for n in zo.namelist() if n not in present or zo.read(n)!=zi.read(n)}
        assert actual==set(changed),actual
        assert zo.read("resources.arsc")==zi.read("resources.arsc")
        assert all(zo.read(n)==zi.read(n) for n in zo.namelist() if n.endswith(".dex"))
        assert not any("aslanbalon" in n.lower() or "aslan-balon" in n.lower() or "gununyarismasi" in n.lower() or "gunun-yarismasi" in n.lower() or "colorhunt" in n.lower() or "genelkultur" in n.lower() or n.endswith("assets/zihin/genel.webp") for n in zo.namelist())
        print("Exact 291 predecessor; only approved catalogue order, approved logos/Helix label, test version changed. Native and other gameplay bytes unchanged.")
