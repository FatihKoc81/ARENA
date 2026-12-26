import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1457,1458;old_v,new_v='1.0.296','1.0.297'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='fc3666875e24a421330de5d8e2de13b29e293278093c412fd80e1b419a698a05','Wrong published Test296 predecessor'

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
files=["arena-tasarim.css","arena-tasarim.js","menu.js","oyun-giris-art.js","index.html","guncelleme.js","sw.js","assets/game-art/oyun-halkalar.svg","assets/tasarim/home-castle-297.png"]
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:changed[prefix+f]=Path(f).read_bytes()
    present=set(zi.namelist());new={prefix+"assets/tasarim/home-castle-297.png"};assert set(changed)-present==new
    assert hashlib.sha256(changed[prefix+"assets/tasarim/home-castle-297.png"]).hexdigest()=="5142f175d33ef52e5916629a36299a234db9f06be1d8e806149bc8fcaf744e9c"
    assert hashlib.sha256(changed[prefix+"arena-tasarim.css"]).hexdigest()=="78fd83751fe5cd7de892c02d447eaececf65bda84ed00ef4619216e77a2093ae"
    assert hashlib.sha256(changed[prefix+"arena-tasarim.js"]).hexdigest()=="00e79fa8cdcebcc1184ffbadda1b3cb6b353162085a844092ea02f9807f991e2"
    assert hashlib.sha256(changed[prefix+"menu.js"]).hexdigest()=="e071dbe5997d5fa7640ef926ba3290cf32970e6780e8381ca6598656df01c58f"
    assert hashlib.sha256(changed[prefix+"oyun-giris-art.js"]).hexdigest()=="e0b98f58cb45ec9ac3aecfaf862790228e9a2df99cb849cfc3f48346bb46255a"
    assert hashlib.sha256(changed[prefix+"assets/game-art/oyun-halkalar.svg"]).hexdigest()=="d230b2847bc52ebc90cbad2a42015df381e2ebbfb08e793cc4a14fa4a67db71e"
    assert changed[prefix+"arena-tasarim.css"].startswith(zi.read(prefix+"arena-tasarim.css"))
    assert changed[prefix+"index.html"]==zi.read(prefix+"index.html").replace(b"arena-tasarim.css?v=entry295",b"arena-tasarim.css?v=entry297").replace(b"guncelleme.js?v=entry296",b"guncelleme.js?v=entry297").replace(b"arena-tasarim.js?v=entry295",b"arena-tasarim.js?v=entry297").replace(b"menu.js?v=entry295",b"menu.js?v=entry297").replace(b"oyun-giris-art.js?v=294",b"oyun-giris-art.js?v=entry297")
    assert all(changed[n]!=zi.read(n) for n in changed if n in present)
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1457;',b'var TEST_BUILD = 1458;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-entry296',b'arena-entry297')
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
        print('Exact signed Test296 predecessor; only approved seamless background, home ordering, shared exact Halkalar icon, caches and manifest differ. All game mechanics and native DEX unchanged.')
