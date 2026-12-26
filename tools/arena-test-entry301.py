import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1461,1462;old_v,new_v='1.0.300','1.0.301'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='92d727698ecedfc9077f959fd9ecffb31e17e86bd37b74e3de574b598bb7f523','Wrong published Test300 predecessor'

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
files=["blok-ustasi.html", "guncelleme.js", "index.html", "sw.js", "tank-arena.js", "tetrix-snake-local-duo.js"]
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    expected={"blok-ustasi.html": "c813771c6e150dd99b04c3d1123f434acf07edfed7d8c4a64ca7c8332f3cd960", "guncelleme.js": "0cc0cb317bd4cb0350cd5e8f8ae2a3c3f608c265beebb8e142b40cbd896d2634", "index.html": "9d7bbeafdbccb75d047199977c57e89c3679728d27217c9ee91bd1dbd6ccb7b3", "sw.js": "d1c044dac9bd46877ef0c0423f7f110e889dd164d6f796b039d9745dfd86b862", "tank-arena.js": "da5f388b5158ea8451ca05073dcbfa8df68fe3f44d8e15f41fd0f4834ad13d70", "tetrix-snake-local-duo.js": "bce02e23e936c1c72628017c68b049874b78a0001e5c7b18afdc784707fe5d13"}
    assert set(expected)==set(files)
    for f in files:
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==expected[f],f
    present=set(zi.namelist());new=set();assert set(changed)-present==new
    assert all(changed[n]!=zi.read(n) for n in changed if n in present)
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1461;',b'var TEST_BUILD = 1462;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-entry300',b'arena-entry301')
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
        print('Exact signed Test300 predecessor; only owner-approved controller compatibility, cache, update metadata and manifest differ; native DEX unchanged.')
