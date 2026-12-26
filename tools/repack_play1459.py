"""Merge exact approved Test292→294 public game changes onto signed Play1458.
No Test native packages/auth/Firebase/billing/updater. Original Play-only game
geometry and safety guards are retained. Input artifact identities pinned.
"""
import hashlib,sys,re,struct,zlib,zipfile,subprocess,tempfile
from pathlib import Path
from copy import copy
P="base/assets/public/"; T="assets/public/"
base,prior,test,out=map(Path,sys.argv[1:5]); final_sha=sys.argv[5]
assert hashlib.sha256(base.read_bytes()).hexdigest()=="ce987dd0864dab65ba1e07bad3a0a8186dbea2719242db299ed8d9de9917ac73"
assert hashlib.sha256(prior.read_bytes()).hexdigest()=="a839bcb3d1dd36e8146c0ff49b7f0514eafae2938dcee770ea03f12bedc01f6e"
assert re.fullmatch("[a-f0-9]{64}",final_sha) and hashlib.sha256(test.read_bytes()).hexdigest()==final_sha
expected={}
for line in Path(sys.argv[6]).read_text().splitlines():
    h,n=line.split("  ");assert re.fullmatch("[a-f0-9]{64}",h);expected[n]=h
assert len(expected)==27
def once(s,a,b):
    assert s.count(a)==1,(str(a)[:120],s.count(a))
    return s.replace(a,b,1)
def sig(n):return n.upper().startswith("META-INF/") and (n.upper().endswith((".RSA",".DSA",".EC",".SF")) or n.upper()=="META-INF/MANIFEST.MF")
def merge(play,old,new,f):
    if play==old:return new
    if old==new:return play
    with tempfile.TemporaryDirectory() as td:
        paths=[Path(td)/i for i in ("play","old","new")]
        for pa,bt in zip(paths,(play,old,new)):pa.write_bytes(bt)
        r=subprocess.run(["git","merge-file","--diff3","-p",*map(str,paths)],capture_output=True)
        assert r.returncode==0,(f,r.returncode,r.stdout[:500])
        return r.stdout
def rebind(d):
    assert hashlib.sha256(d).hexdigest()=="5f07143c0e0c4258a9c2fe3b83c805bece6d95ec58b525e4eb5e5748455db11d"
    assert d[:4]==b"dex\n" and d[12:32]==hashlib.sha1(d[32:]).digest()
    assert struct.unpack_from("<I",d,8)[0]==zlib.adler32(d[12:])&0xffffffff
    c=0x2b4398; assert struct.unpack_from("<I",d,c+12)[0]==62
    ins=struct.unpack_from("<"+"H"*62,d,c+16)
    assert ins[0x09:0x12]==(0x021a,0x857d,0x206e,0xf532,0x0012,0x020a,0x0239,0x0003,0x000f)
    assert ins[0x2b:0x3e]==(0x2281,0x0416,1458,0x0231,0x0402,0x0239,0x000d,0x021a,0x0cda,0x1154,0x0047,0x206e,0xf532,0x0012,0x010a,0x0138,0x0003,0x1012,0x000f)
    at=c+16+2*0x2d;v=b"1.0.299-closed-test";vv=b"1.0.300-closed-test"
    assert d.count(v)==1 and d.index(v)==0x4d6859
    nam=d.index(v);e=bytearray(d);struct.pack_into("<H",e,at,1459);e[nam:nam+len(v)]=vv
    assert {i for i in range(32,len(d)) if d[i]!=e[i]}=={at,nam+4,nam+5,nam+6}
    e[12:32]=hashlib.sha1(e[32:]).digest();struct.pack_into("<I",e,8,zlib.adler32(e[12:])&0xffffffff)
    assert hashlib.sha1(e[32:]).digest()==e[12:32]
    assert zlib.adler32(e[12:])&0xffffffff==struct.unpack_from("<I",e,8)[0]
    print("Exact gate only, 1458/1.0.299→1459/1.0.300, strict package/consent/version/no-reward untouched.")
    return bytes(e)
with zipfile.ZipFile(base) as bz,zipfile.ZipFile(prior) as old,zipfile.ZipFile(test) as new:
    bset=set(bz.namelist());aset={x[len(T):] for x in old.namelist() if x.startswith(T) and not x.endswith("/")};nset={x[len(T):] for x in new.namelist() if x.startswith(T) and not x.endswith("/")}
    assert not aset-nset
    actual=(nset-aset)|{n for n in aset&nset if old.read(T+n)!=new.read(T+n)}
    assert actual==set(expected),(actual^set(expected))
    for f,h in expected.items():assert hashlib.sha256(new.read(T+f)).hexdigest()==h,f
    changes={}
    def pb(f):return bz.read(P+f)
    def ob(f):return old.read(T+f)
    def nb(f):return new.read(T+f)
    def put(f,v):changes[P+f]=v
    m=bz.read("base/manifest/AndroidManifest.xml")
    code=b"versionCode\x1a\x041458\x22\x02\x08\x02\x28\x9b\x84\x84\x08\x32\x05\x3a\x03\x30\xb2\x0b"
    m2=once(m,code,code.replace(b"1458",b"1459").replace(b"\xb2\x0b",b"\xb3\x0b"));m2=once(m2,b"1.0.299-closed-test",b"1.0.300-closed-test");assert len(m2)==len(m)
    changes["base/manifest/AndroidManifest.xml"]=m2
    changes["base/dex/classes.dex"]=rebind(bz.read("base/dex/classes.dex"))
    for f in actual:
        if f in ("guncelleme.js","index.html","menu.js","arena-tasarim.js","tank-arena.js","oyun-giris.js"):continue
        if f in ("arena-oyunlar3.js","arena-oyunlar4.js"):
            put(f,merge(pb(f),ob(f),nb(f),f))
        else:
            assert f not in aset or pb(f)==ob(f),(f,"unexpected existing Play difference")
            put(f,nb(f))
    assert b"MG_TAS_CAPI = 2.05" in changes[P+"arena-oyunlar4.js"] and b"Math.min(n, 48)" in changes[P+"arena-oyunlar4.js"]
    assert b"if (cozum) for (var i = group.length - 2" in changes[P+"arena-oyunlar3.js"]
    # Both normal+closed aliases: public menu guard remains, all new routes match.
    for f,alias in (("menu.js","menu-closed-1457.js"),("arena-tasarim.js","arena-tasarim-closed-1457.js"),("oyun-giris.js","oyun-giris-closed-1457.js")):
        v=merge(pb(f),ob(f),nb(f),f);put(f,v)
        av=merge(pb(alias),ob(f),nb(f),alias);put(alias,av)
    assert b"market_ui_missing" in changes[P+"arena-tasarim-closed-1457.js"] and b"ARENA_CLOSED_BUILD" in changes[P+"menu-closed-1457.js"]
    tk=nb("tank-arena.js");assert b"ip-ustasi.html?v=entry294&direct=1" in tk
    put("tank-arena.js",tk)
    closed=once(tk,b"tank-savasi.html?v=entry291",b"tank-savasi-closed-1457.html?v=1459")
    closed=once(closed,b"super-pati.html?v=entry291",b"super-pati-closed-1457.html?v=1459")
    put("tank-arena-closed-1457.js",closed)
    # Only update cache queries in existing Play-specific entry HTML; never copy
    # Test's ARENA_TEST marker, Test update bridge, billing/auth/config.
    index=pb("index.html");assert index==pb("arena-closed-1457.html")
    i=index.decode();i=i.replace("arenaBuild=1458","arenaBuild=1459");i=once(i,"arena-owner-boot-1457.js?v=1458","arena-owner-boot-1457.js?v=1459")
    old_tags={m.group(1):m.group(2) for m in re.finditer(r'<script src="([^?"]+)\?([^"]+)"></script>',ob("index.html").decode())}
    new_tags={m.group(1):m.group(2) for m in re.finditer(r'<script src="([^?"]+)\?([^"]+)"></script>',nb("index.html").decode())}
    for f in new_tags:
        if f=="guncelleme.js" or old_tags.get(f)==new_tags[f]:continue
        alias={"menu.js":"menu-closed-1457.js","arena-tasarim.js":"arena-tasarim-closed-1457.js","oyun-giris.js":"oyun-giris-closed-1457.js","tank-arena.js":"tank-arena-closed-1457.js"}.get(f,f)
        patt=r'<script src="'+re.escape(alias)+r'\?[^"]+"></script>'
        match=re.findall(patt,i);assert len(match)==1,(f,match)
        i=once(i,match[0],'<script src="'+alias+'?'+new_tags[f]+'&arenaBuild=1459"></script>')
    assert i.count("ARENA_PLAY=true")==1 and "ARENA_TEST=true" not in i and "auth-closed-1457.js" in i and "arena-billing-closed-1457.js" in i
    put("index.html",i.encode());put("arena-closed-1457.html",i.encode())
    put("arena-owner-boot-1457.js",once(pb("arena-owner-boot-1457.js"),b"build:1458,version:'1.0.299-closed-test'",b"build:1459,version:'1.0.300-closed-test'"))
    target={n for n in bset if not sig(n)}|set(changes)
    with zipfile.ZipFile(out,"w",allowZip64=False,compression=zipfile.ZIP_DEFLATED) as oz:
        for info in bz.infolist():
            if not sig(info.filename):oz.writestr(copy(info),changes.get(info.filename,bz.read(info.filename)))
        for n in sorted(set(changes)-bset):oz.writestr(n,changes[n])
    with zipfile.ZipFile(out) as oz:
        assert oz.testzip() is None and set(oz.namelist())==target
        changed={n for n in target if n not in bset or oz.read(n)!=bz.read(n)}
        assert changed<=set(changes)
        for n in ("base/resources.pb","base/dex/classes2.dex","base/dex/classes3.dex",P+"firebase-config.js",P+"auth-closed-1457.js",P+"arena-billing-closed-1457.js",P+"guncelleme.js"):
            assert oz.read(n)==bz.read(n),n
        for f in actual-set(["arena-oyunlar3.js","arena-oyunlar4.js","arena-tasarim.js","index.html","guncelleme.js"]):
            assert oz.read(P+f)==nb(f),f
        print("Approved 27 delta hashes verified; exact public game data parity except explicit Play-only native/HTML/market/geometry. Changed",len(changed),"entries.")
        print("Native DEX SHA256",hashlib.sha256(oz.read("base/dex/classes.dex")).hexdigest())
