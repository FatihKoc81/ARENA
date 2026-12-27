import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1462,1463;old_v,new_v='1.0.301','1.0.302'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='8bf52a3e9c247ee1a86145c90999dc944d942929dc279ff2789a62e8794b7f39','Wrong published Test301 predecessor'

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
files=['masa-gercek.js', 'oyun-odasi.js', 'index.html', 'guncelleme.js', 'sw.js', 'tts-bridge.js', 'tts-bridge-entry.js', 'sesli-yarisma.js']
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    assert hashlib.sha256(zi.read('classes13.dex')).hexdigest()=='c98f584521913e8bccc979d0d6681bd01a873733d89d137ee3eb17770f405492','Wrong native TTS predecessor'
    changed['classes13.dex']=Path('native-patches/arena-tts302/classes13.dex').read_bytes()
    assert hashlib.sha256(changed['classes13.dex']).hexdigest()=='aac05104b9bd5f66b3ec312d10aac49c99bddb9110ac9dfb822550792f7de659','Wrong strict native TTS guard'
    expected={'masa-gercek.js': '0e6bbc4287144d5562bcb173140ce8c2543dc48f9cceefd3ca75663fed7868ab', 'oyun-odasi.js': '5d60bdedd85d69ac979236ff6a336609265a4be46085d13562488fcefc768697', 'index.html': '7567fbf35c7e67f8ce0e8ada3bd181899b36f701f466ec588e0e12fcd8530534', 'guncelleme.js': 'b62b02efa0386e7715323eb9eaf0f7335bb0fb459b7ce6977bfa3a16e45c2704', 'sw.js': 'a809d19906d801ac570bdeb6163dd3d43c81d09310857ca1e9b88ad8b968aeb9', 'tts-bridge.js': 'dabac6cb9f1072edd2aa506b3ea978e908735a787d3cd99f6e16c6d234eaa283', 'tts-bridge-entry.js': 'dabac6cb9f1072edd2aa506b3ea978e908735a787d3cd99f6e16c6d234eaa283', 'sesli-yarisma.js': 'e0865faba075919b8c4e3fe865b2ed57f4bb26a804071ba7ff12eff157f979f8'}
    assert set(expected)==set(files)
    for f in files:
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==expected[f],f
    present=set(zi.namelist());new=set();assert set(changed)-present==new
    assert all(changed[n]!=zi.read(n) for n in changed if n in present)
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1462;',b'var TEST_BUILD = 1463;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-entry301',b'arena-batak302')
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
        assert all(zo.read(n)==zi.read(n) for n in zo.namelist() if n.endswith('.dex') and n!='classes13.dex')
        print('Exact signed Test301 predecessor; only approved Batak room/seat, strict Turkish voice, cache, update metadata and manifest differ; other native DEX unchanged.')
