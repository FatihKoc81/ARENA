import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1476,1477;old_v,new_v='1.0.315','1.0.316'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='90898a589faa829327df62d128942bcbd0c64d0896cdc4bbca5d48ae0380a43c','Wrong published Test315 predecessor'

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
files=['tts-bridge.js', 'tts-bridge-entry.js', 'guncelleme.js', 'sw.js', 'index.html']
old_expected={'tts-bridge.js': 'dabac6cb9f1072edd2aa506b3ea978e908735a787d3cd99f6e16c6d234eaa283', 'tts-bridge-entry.js': 'dabac6cb9f1072edd2aa506b3ea978e908735a787d3cd99f6e16c6d234eaa283', 'guncelleme.js': 'f66c8a80d0e504183eb8d110e1669fd875930e859369fb28f7d8e4047ecf6f03', 'sw.js': 'df2bede3cb20d77587081187214c294cf2ac5df6dcdd77cddcd1df20fb03edba', 'index.html': '8eab5212df50bd071040bc82946d67b58169ffe9fa8ccd63612c236f7682bfaa'}
new_files=[]
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1476;',b'var TEST_BUILD = 1477;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-jigsaw315',b'arena-tts316')
    assert changed[prefix+'index.html']==zi.read(prefix+'index.html').replace(b'tts-bridge.js?v=20261227-trstrict1',b'tts-bridge.js?v=tts316')
    assert hashlib.sha256(zi.read('classes13.dex')).hexdigest()=='aac05104b9bd5f66b3ec312d10aac49c99bddb9110ac9dfb822550792f7de659'
    changed['classes13.dex']=Path('classes13.dex').read_bytes()
    assert hashlib.sha256(changed['classes13.dex']).hexdigest()=='9a5a5c247e02d40e8b289eb4f33d658e054f6cd01a30847156525bbb987b31a0'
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
        print('Exact signed Test315 base: only Turkish voice guide, ArenaSes store/engine selection, cache/version metadata changed; all prior gameplay, gallery, other DEX, native ABI and resources byte-identical.')
