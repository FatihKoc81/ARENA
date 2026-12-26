import hashlib, json, os, struct, sys, zipfile
from copy import copy
from pathlib import Path

src,out=map(Path,sys.argv[1:3]);old_code,new_code=1451,1452;old_v,new_v='1.0.290','1.0.291'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='99e51e8b1d25ba855507af41a2935c3928587be585ce46153ba11f0b9c6ab1dd','Wrong published predecessor'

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
patch=Path("entry291-daily")
prefix="assets/public/"
remove={prefix+p for p in ["gunun-yarismasi.js","assets/kart-ref/gununYarismasi.webp","assets/tasarim/kutu-gununYarismasi.webp","assets/kart3d/colorHunt.webp","assets/kart-ref/colorHunt.webp","assets/game-art/oyun-colorHunt.svg","assets/kart3d/genelKultur.webp","assets/kart-ref/genelKultur.webp","assets/zihin/genel.webp"]}
with zipfile.ZipFile(src) as zi:
    changed={"AndroidManifest.xml":manifest_patch(zi.read("AndroidManifest.xml"))}
    for f in patch.rglob("*"):
        if f.is_file():changed[prefix+f.relative_to(patch).as_posix()]=f.read_bytes()
    present=set(zi.namelist())
    assert remove<=present,remove-present
    # Optional additive dedicated-game assets are explicitly supplied on the reviewed candidate branch.
    extra=Path("entry291-dedicated")
    if extra.exists():
        for f in extra.rglob("*"):
            if f.is_file():changed[prefix+f.relative_to(extra).as_posix()]=f.read_bytes()
    old=zi.read(prefix+"guncelleme.js")
    assert old.count(b"var TEST_BUILD = 1451;")==1
    changed[prefix+"guncelleme.js"]=old.replace(b"var TEST_BUILD = 1451;",b"var TEST_BUILD = 1452;")
    assert all(n.startswith(prefix) for n in set(changed)-present)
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
        print("Exact Test291 patch: native Firebase/Dex unchanged; Aslan and daily quiz absent. Authorized game-specific changes only.")
