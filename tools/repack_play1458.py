"""Transplant the verified, public UI/game deltas from a Test APK onto exact signed Play1457.
Run only after final Test SHA and package/cert are independently verified.
No Firebase, native dex, auth, payment, or updater payload copied from Test.
"""
from pathlib import Path
import hashlib,re,zipfile,sys,struct,zlib,ast
from copy import copy
BASE_SHA="8f04be663dbc8e146579081ea2071f2a5bc653373565a55dd63db28b9072f600"
P="base/assets/public/"
T="assets/public/"
base,test,out=map(Path,sys.argv[1:4])
expected=sys.argv[4]
assert hashlib.sha256(base.read_bytes()).hexdigest()==BASE_SHA
assert re.fullmatch("[a-f0-9]{64}",expected) and hashlib.sha256(test.read_bytes()).hexdigest()==expected
def once(s,a,b):
    assert s.count(a)==1, (str(a)[:150],s.count(a))
    return s.replace(a,b,1)
def splice(s,start,end,new):
    a=s.index(start);b=s.index(end,a);return s[:a]+new+s[b:]
def section(s,start,end):
    a=s.index(start);b=s.index(end,a);return s[a:b]
def sig(n):return n.upper().startswith("META-INF/") and (n.upper().endswith((".RSA",".DSA",".EC",".SF")) or n.upper()=="META-INF/MANIFEST.MF")
def rebind_closed_demo_gate(d):
    """Keep the exact existing gate and rebind only its two version literals.
    Source DEX sha and exact enabled() code audited; strict package/name/code,
    explicit consent, foreground, no-reward and SDK paths remain unchanged.
    """
    assert hashlib.sha256(d).hexdigest()=="926730798b15c2e4dd29b21c1ff0acf69ff34a49b12dc00c741b5e516cfe7ba9"
    assert d[:4]==b"dex\n" and d[12:32]==hashlib.sha1(d[32:]).digest()
    assert struct.unpack_from("<I",d,8)[0]==zlib.adler32(d[12:])&0xffffffff
    c=0x2b4398
    assert struct.unpack_from("<I",d,c+12)[0]==62
    ins=struct.unpack_from("<"+"H"*62,d,c+16)
    # Function enabled() fails for any other package; then compares versionCode
    # and versionName separately. The branches/conditions are never patched.
    assert ins[0x09:0x12]==(0x021a,0x857d,0x206e,0xf532,0x0012,0x020a,0x0239,0x0003,0x000f)
    assert ins[0x2b:0x3e]==(0x2281,0x0416,0x05b1,0x0231,0x0402,0x0239,0x000d,0x021a,0x0cda,0x1154,0x0047,0x206e,0xf532,0x0012,0x010a,0x0138,0x0003,0x1012,0x000f)
    at=c+16+2*0x2d
    v=b"1.0.298-closed-test"; vv=b"1.0.299-closed-test"
    assert d.count(v)==1 and d.index(v)==0x4d6859
    name_at=d.index(v)
    e=bytearray(d)
    struct.pack_into("<H",e,at,1458)
    e[name_at:name_at+len(v)]=vv
    assert {i for i in range(32,len(d)) if d[i]!=e[i]}=={at,name_at+6}
    e[12:32]=hashlib.sha1(e[32:]).digest()
    struct.pack_into("<I",e,8,zlib.adler32(e[12:])&0xffffffff)
    assert hashlib.sha1(e[32:]).digest()==e[12:32]
    assert struct.unpack_from("<I",e,8)[0]==zlib.adler32(e[12:])&0xffffffff
    print("Exact closed demo gate rebind only: package same, 1457/1.0.298 -> 1458/1.0.299, all other DEX bytes unchanged except headers.")
    return bytes(e)

with zipfile.ZipFile(base) as bz,zipfile.ZipFile(test) as tz:
    def pu(f):return bz.read(P+f).decode()
    def te(f):return tz.read(T+f).decode()
    changed={}
    def put(f,s):changed[P+f]=s.encode() if isinstance(s,str) else s
    # Play manifest identity: exact raw+compiled protobuf attributes, unchanged size.
    old=bz.read("base/manifest/AndroidManifest.xml")
    m=once(old,b"versionCode\x1a\x041457\x22\x02\x08\x02\x28\x9b\x84\x84\x08\x32\x05\x3a\x03\x30\xb1\x0b",
               b"versionCode\x1a\x041458\x22\x02\x08\x02\x28\x9b\x84\x84\x08\x32\x05\x3a\x03\x30\xb2\x0b")
    m=once(m,b"1.0.298-closed-test",b"1.0.299-closed-test")
    assert len(m)==len(old)
    changed["base/manifest/AndroidManifest.xml"]=m
    changed["base/dex/classes.dex"]=rebind_closed_demo_gate(bz.read("base/dex/classes.dex"))
    # Verified shared entrance design replaces old CSS, no Test-only updater or auth.
    for f in ("oyun-giris.js","oyun-giris-art.js","oyun-giris.css"):
        put(f,tz.read(T+f))
    put("oyun-giris-closed-1457.js",tz.read(T+"oyun-giris.js"))
    for n in tz.namelist():
        if n.startswith(T+"assets/entry-art/") and not n.endswith("/"):
            put(n[len(T):],tz.read(n))
    logos={n[len(T):] for n in tz.namelist() if n.startswith(T+"assets/game-logo/") and n.endswith(".webp")}
    approved_logos={"assets/game-logo/"+x+".webp" for x in ("blokKaydir","blokbulmaca","colorMemory","game2048","halkalar","hizliKarar","islem","matBulmaca","mathSprint","memory","okbulmaca","passaparola","rotasyon","solitaire","wordScramble","yapboz","kuleZipla")}
    assert logos==approved_logos, logos^approved_logos
    for f in sorted(logos):put(f,tz.read(T+f))
    # Keep explicit Play no-market-fallback gate in menu.
    old_menu=pu("menu.js"); closed_menu=pu("menu-closed-1457.js")
    old_start="home.addEventListener('click',e=>"
    old_end="\nview.addEventListener('click',e=>"
    generic_line=section(old_menu,old_start,old_end)
    closed_line=section(closed_menu,old_start,old_end)
    assert generic_line!=closed_line and once(old_menu,generic_line,closed_line)==closed_menu
    assert "if(window.ARENA_CLOSED_BUILD)" in closed_line or "ARENA_CLOSED_BUILD" in closed_line
    menu=te("menu.js");assert "kuleZipla:{name:'Helix Drop'" in menu
    assert all(x not in menu for x in ("aslanBalon","gununYarismasi","colorHunt","genelKultur"))
    put("menu.js",menu)
    put("menu-closed-1457.js",once(menu,generic_line,closed_line))
    # Play arena market UI missing guard must remain in both variants.
    old_tas=pu("arena-tasarim.js");assert old_tas==pu("arena-tasarim-closed-1457.js")
    guard=next(l for l in old_tas.splitlines() if "market_ui_missing" in l)
    ts=te("arena-tasarim.js")
    ordering=ast.literal_eval(re.search(r"var IZ_SIRA=(\[[^;]+\]);",ts).group(1))
    assert ordering[:4]==["bilardo","mangala","kuleZipla","passaparola"] and len(ordering)==21 and ordering[20]=="kartParti"
    ts=once(ts," if(k==='market'&&window.Ekonomi&&typeof Ekonomi.dukkan==='function')return Ekonomi.dukkan();",guard)
    put("arena-tasarim.js",ts);put("arena-tasarim-closed-1457.js",ts)
    # Final verified Test game launcher incl removal; preserve Play-specific
    # iframe filenames for the existing closed build wrappers.
    tk=te("tank-arena.js");assert "aslanBalon" not in tk
    put("tank-arena.js",tk)
    closed=re.sub(r"tank-savasi\.html\?v=[^']+","tank-savasi-closed-1457.html?v=1458",tk)
    closed=re.sub(r"super-pati\.html\?v=[^']+","super-pati-closed-1457.html?v=1458",closed)
    assert closed!=tk and "tank-savasi-closed-1457.html?v=1458" in closed and "super-pati-closed-1457.html?v=1458" in closed
    put("tank-arena-closed-1457.js",closed)
    # Mangala: take verified Test nameplate and score UI, retain 1457 stone
    # geometry (same diameter 2.05cqw/48 stones), prior spectator/game semantics.
    mg=te("arena-oyunlar4.js"); old_mg=pu("arena-oyunlar4.js")
    stones=section(old_mg,"  // One physical stone diameter","  function mgPen()")
    mg=splice(mg,"  function mgTaslar","  function mgPen()",stones)
    # Keep official 1457 online outcome semantics. Those messages are already
    # escaped and used by mgPen, avoid double HTML escape in new renderer.
    om=section(old_mg,"  function mgOnCiz(once)","    // Yeni hamle")
    mg=splice(mg,"  function mgOnCiz(once)","    // Yeni hamle",om)
    assert mg.count("esc(mg.msg)")==2
    mg=mg.replace("esc(mg.msg)", "mg.msg")
    assert "MG_TAS_CAPI = 2.05" in mg and "Math.min(n, 48)" in mg and "mgFit(" in mg
    put("arena-oyunlar4.js",mg)
    # Explicit daily contest removal and stale cache deny, not server deletion.
    for f in ("oyun-odasi.js","sw.js","mini-oyunlar.js","zorluk.js","zihin-meydani.js"):
        put(f,tz.read(T+f))
    for f in ("aslan-balon.html","aslan-balon-motor.js","assets/kart-ref/aslanBalon.webp","assets/game-art/oyun-aslanBalon.svg","gunun-yarismasi.js","assets/kart-ref/gununYarismasi.webp","assets/tasarim/kutu-gununYarismasi.webp","assets/kart3d/colorHunt.webp","assets/kart-ref/colorHunt.webp","assets/game-art/oyun-colorHunt.svg","assets/kart3d/genelKultur.webp","assets/kart-ref/genelKultur.webp","assets/zihin/genel.webp","assets/kart-ref/kuleZipla.webp"):
        assert P+f in bz.namelist() and T+f not in tz.namelist(),f
    removed={P+f for f in ("aslan-balon.html","aslan-balon-motor.js","assets/kart-ref/aslanBalon.webp","assets/game-art/oyun-aslanBalon.svg","gunun-yarismasi.js","assets/kart-ref/gununYarismasi.webp","assets/tasarim/kutu-gununYarismasi.webp","assets/kart3d/colorHunt.webp","assets/kart-ref/colorHunt.webp","assets/game-art/oyun-colorHunt.svg","assets/kart3d/genelKultur.webp","assets/kart-ref/genelKultur.webp","assets/zihin/genel.webp","assets/kart-ref/kuleZipla.webp")}
    # Both entry HTML aliases are equal and both required. Preserve owner boot,
    # closed billing, Play auth and all existing JS / assets. Only adjust cache.
    i=pu("index.html");assert i==pu("arena-closed-1457.html")
    i=once(i,re.search(r'<script src="gunun-yarismasi\.js[^"]*"></script>\n?',i).group(),"")
    tag=re.search(r'<script src="oyun-giris-closed-1457\.js[^"]*"></script>',i).group()
    i=once(i,tag,'<link id="ogCss" rel="stylesheet" href="oyun-giris.css?v=entry291&arenaBuild=1458">\n<script src="oyun-giris-art.js?v=entry291&arenaBuild=1458"></script>\n'+tag)
    i=i.replace("arenaBuild=1457","arenaBuild=1458")
    i=once(i,"arena-owner-boot-1457.js?v=1457","arena-owner-boot-1457.js?v=1458")
    assert i.count("ARENA_PLAY=true")==1 and "auth-closed-1457.js" in i and "arena-billing-closed-1457.js" in i
    assert "gunun-yarismasi.js" not in i
    put("index.html",i);put("arena-closed-1457.html",i)
    boot=pu("arena-owner-boot-1457.js")
    put("arena-owner-boot-1457.js",once(boot,"build:1457,version:'1.0.298-closed-test'","build:1458,version:'1.0.299-closed-test'"))
    # Dedicated Pati / Tank assets are only copied if final caller explicitly
    # asks --dedicated and confirmed tested. Play never copies Test Firebase.
    if "--dedicated" in sys.argv[5:]:
        for f in ("super-pati.html","tank-savasi.html","pati-online.js","assets/pati/menu-bg.webp","assets/tank/menu-bg.webp"):
            put(f,tz.read(T+f))
        put("super-pati-closed-1457.html",tz.read(T+"super-pati.html"))
        put("tank-savasi-closed-1457.html",tz.read(T+"tank-savasi.html"))
    # Ensure all original non-target payload entries are bitwise identical.
    bset=set(bz.namelist()); target=({n for n in bset if not sig(n)}-removed)|set(changed)
    with zipfile.ZipFile(out,"w",allowZip64=False,compression=zipfile.ZIP_DEFLATED) as oz:
        for info in bz.infolist():
            if not sig(info.filename) and info.filename not in removed:
                oz.writestr(copy(info),changed.get(info.filename,bz.read(info.filename)))
        for n in sorted(set(changed)-bset):oz.writestr(n,changed[n])
    with zipfile.ZipFile(out) as oz:
        assert oz.testzip() is None and set(oz.namelist())==target
        actual={n for n in target if n not in bset or oz.read(n)!=bz.read(n)}
        assert actual<=set(changed)
        for n in ("base/resources.pb","base/dex/classes2.dex","base/dex/classes3.dex",P+"firebase-config.js",P+"auth-closed-1457.js",P+"arena-billing-closed-1457.js",P+"guncelleme.js"):
            assert oz.read(n)==bz.read(n),n
        print("preserved all native/Play auth/payment/updater bytes except exact two gate literals and manifest; changed",len(actual),"removed",len(removed))
        print("\n".join(sorted(actual)))
