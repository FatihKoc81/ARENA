import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1464,1465;old_v,new_v='1.0.303','1.0.304'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='8b50c052ede349781359fe680aa499558997e3e8008de0ac1f21c142a0809aa0','Wrong published Test303 predecessor'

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
files=['menu.js', 'arena-oyunlar2.js', 'arena-oyunlar3.js', 'arena-oyunlar4.js', 'mini-oyunlar.js', 'arena.js', 'oyun-odasi.js', 'arena-tasarim.js', 'zorluk.js', 'oyun-giris.js', 'tank-arena.js', 'ip-ustasi.js', 'ip-ustasi.html', 'index.html', 'sw.js', 'guncelleme.js']
old_expected={'menu.js': '945ec70be5d55233272501afa21f75428293bda08df47d6bee3c3799f7db0bc0', 'arena-oyunlar2.js': 'acf272355265783f07d3127e89ed556a325bb1b47d5eba3bcbd249a3feea9561', 'arena-oyunlar3.js': '29a5fd5b02e7723055d58111aaed22e2a7c513452e398c2906324cce42ae9a5c', 'arena-oyunlar4.js': '6a6fe4ef71900ee7ea2e0e2ac4264685cc6eaa7418e0d09f9cc938a266492eee', 'mini-oyunlar.js': '8aed9d0d8ad9e5624dab82d055c9051a3280b97a1e22411e24f86a3e3a20caf6', 'arena.js': '2285c69966f3b7af6bd6979c95ea0dd3f28718d358f656793501783649c1f6dc', 'oyun-odasi.js': 'f1740c267c7c53e81c15b86b3291902008cf0e9d0aa36c51ad059e1bc795c72c', 'arena-tasarim.js': '54d7c59f06e176746918d5a46b63492455d0844ed99cafa80a00190d0d3fcfd3', 'zorluk.js': 'c4029c12b8228b83734448faa74bdba1ceca9406ba02b2d24413e323186d1e2c', 'oyun-giris.js': '2d8bba39714594f8dccfa4eed23bc0e72ad814e6832b253776d967e39c06e006', 'tank-arena.js': 'da5f388b5158ea8451ca05073dcbfa8df68fe3f44d8e15f41fd0f4834ad13d70', 'ip-ustasi.js': '0146d5c882222f4a06b716e3bedfecb07dc6f68c8f846b49a8914aa4e9cb0e55', 'ip-ustasi.html': '4717dfa91ee3f3da7ad49ffbaf930e20ba5483b5e8692735c21dffb7f23f14e6', 'index.html': '9ceb9b679b4741c169fb49968ab7b8b5f21a05d68a8d2dbbd8b1921c10c62940', 'sw.js': '4d1767d4cd7c392527674038830284f75324702e0a15512ee775e5b6a1c110f6', 'guncelleme.js': '32c4f4195a9540dbe4a455e9f1c94006380efc4cfec34c9c43225a03dd613087'}
new_expected={'menu.js': '737da66143239aa81fe4be3bbe2455a039eda9363f7c52144138840883913726', 'arena-oyunlar2.js': '831606f9156af0e31dd9c20f16bd52358245cf0e06fa8688160a7029e9fcc729', 'arena-oyunlar3.js': '125c8e6fe3b0106de3331861b909f824c7c91202ab53d8581b65d9455b82bce8', 'arena-oyunlar4.js': '7eb4c2cb1279a2f90a76dc676f633d8aa24678874fd828b8034d77854b0962fe', 'mini-oyunlar.js': '65e1227f70ab8b26adbebcd2ca98df933e9da2fcd382de811d0d10cf0582d249', 'arena.js': '2a9646ac128001b71851373b4e3ef59354e00412cd090da01583430695f84bcd', 'oyun-odasi.js': '19c30a2f4e9684b2925d19fdec6380837cbfe69f32c35938b3c87d0331d0478d', 'arena-tasarim.js': '2c370e23204c35f7e2115842232fb66c94e958ca42ec4d45bc380d12865e8ea3', 'zorluk.js': '758d74c77267802411a5948d9360078920d42f0c64ddd9cc4eb15e9c7fa119fe', 'oyun-giris.js': '0d94ff54819167711a5b90222138b32e22a77a1584e405f3fee813caf91818b5', 'tank-arena.js': 'a36c64a9365fe59ed635b06a774dc8399a90f06a25f0feef0b3102a085f6b903', 'ip-ustasi.js': 'ed4788b1f5cec8fbc28f6ce4133aeba26bedac61795db32b75a0a697311b0453', 'ip-ustasi.html': '8179b6cb6773611f514b1831f4ad5dd049a76bcf2b83fede28f6585799d70106', 'index.html': '3450ac14d7aefa504b687c3549a3bd3bf139745e680f7d23e21de50df65ad56c', 'sw.js': '8bd61cd1df4a00d50e628835e9337fbeb9ca7c81b77761ec0a0c6b3b2fba100f', 'guncelleme.js': '90f7721ab2d35066cef732eb55f6f13a193bd95eca6597a7581e78af184b54e6'}

prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:
        assert hashlib.sha256(zi.read(prefix+f)).hexdigest()==old_expected[f],f
        changed[prefix+f]=Path(f).read_bytes()
        assert hashlib.sha256(changed[prefix+f]).hexdigest()==new_expected[f],f
    old_index=zi.read(prefix+'index.html')
    for f in ['menu.js','arena-oyunlar2.js','arena-oyunlar3.js','arena-oyunlar4.js','mini-oyunlar.js','arena.js','oyun-odasi.js','arena-tasarim.js','zorluk.js','oyun-giris.js','tank-arena.js','guncelleme.js']:
        old_index,n=re.subn(rb'src="'+re.escape(f.encode())+rb'\?v=[^"]+"',b'src="'+f.encode()+b'?v=campaign304"',old_index)
        assert n==1,(f,n)
    assert old_index==changed[prefix+'index.html']
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1464;',b'var TEST_BUILD = 1465;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-bilardo303',b'arena-campaign304')
    present=set(zi.namelist())
    assert set(changed)<=present
    assert all(changed[n]!=zi.read(n) for n in changed)
    with zipfile.ZipFile(out,'w',allowZip64=False,compression=zipfile.ZIP_DEFLATED) as zo:
        for info in zi.infolist():
            if not sig(info.filename):zo.writestr(copy(info),changed.get(info.filename,zi.read(info.filename)))
    with zipfile.ZipFile(out) as zo:
        assert zo.testzip() is None
        assert set(zo.namelist())=={n for n in present if not sig(n)}
        assert {n for n in zo.namelist() if zo.read(n)!=zi.read(n)}==set(changed)
        assert zo.read('resources.arsc')==zi.read('resources.arsc')
        assert all(zo.read(n)==zi.read(n) for n in zi.namelist() if n.endswith('.dex'))
        assert zo.read('assets/capacitor.plugins.json')==zi.read('assets/capacitor.plugins.json')
        print('Exact signed Test303 base; only approved two retired game entry/registration/routing changes, two 1000-level campaigns, rope UI and cache/version assets and manifest differ. All DEX/native/resources/other APK content byte-identical.')
