import hashlib,sys,struct,zipfile
from copy import copy
from pathlib import Path
src,out=map(Path,sys.argv[1:3]);old_code,new_code=1455,1456;old_v,new_v='1.0.294','1.0.295'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='2cc633680c9d7e9ec77d8c4f0aadf1f76a457e057a25565a3e0cdbe51dd69793','Wrong published Test294 predecessor'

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
files=['arena-oyunlar4.js', 'arena-tasarim.css', 'arena-tasarim.js', 'arena.js', 'blok-ustasi.html', 'guncelleme.js', 'index.html', 'menu.js', 'mini-oyunlar.js', 'oyun-giris.js', 'oyun-odasi.js', 'sw.js', 'tank-arena.js', 'zorluk.js']
prefix='assets/public/'
with zipfile.ZipFile(src) as zi:
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml'))}
    for f in files:changed[prefix+f]=Path(f).read_bytes()
    present=set(zi.namelist());new=set();assert set(changed)-present==new
    assert all(changed[n]!=zi.read(n) for n in changed if n in present)
    helix=zi.read(prefix+'arena-oyunlar4.js')
    for old_helix,new_helix in [(b'  var KZ = {\n    DILIM: 12,\n    kat: function (i, sev, son) {\n      var d = []; for (var k = 0; k < 12; k++) d.push(son ? 3 : 1);\n      if (son) return d;\n      var bas = rastgele(12), bos = sev < 3 ? 3 : 2 + rastgele(2);\n      for (k = 0; k < bos; k++) d[(bas + k) % 12] = 0;\n      if (i > 0) {\n        var teh = Math.min(5, 1 + Math.floor(sev / 2) + rastgele(2)), dene = 0;\n        while (teh > 0 && dene++ < 50) { var j = rastgele(12); if (d[j] === 1 && d[(j + 11) % 12] !== 0 && d[(j + 1) % 12] !== 0) { d[j] = 2; teh--; } }\n      }\n      return d;\n    },\n    seviye: function (sev) { var n = 14 + sev * 3, a = []; for (var i = 0; i < n; i++) a.push(KZ.kat(i, sev, i === n - 1)); return a; },\n    dilim: function (aci) { var t = Math.PI * 2; aci = ((aci % t) + t) % t; return Math.floor(aci / (t / 12)) % 12; }\n  };', b'  var KZ = {\n    DILIM: 12,\n    // Gentle initial challenge, then a smooth bounded hazard curve and a longer tower every level.\n    // Preserve a contiguous gap of at least two sectors and a safe normal sector on each side.\n    profil: function (sev, tier) {\n      sev = Math.max(1, Math.floor(Number(sev) || 1)); tier = Math.max(.76, Math.min(1.42, Number(tier) || 1));\n      var p = (sev - 1) * tier;\n      return { kat: Math.min(600, Math.max(17, Math.floor(18 + p * 3 + (tier - 1) * 3))),\n        dar: Math.min(.94, .18 * tier + .72 * (1 - Math.exp(-p / 8))),\n        tehlike: Math.min(5, 1.8 + .2 * tier + 2.8 * (1 - Math.exp(-p / 11))) };\n    },\n    kat: function (i, sev, son, tier) {\n      var d = []; for (var k = 0; k < 12; k++) d.push(son ? 3 : 1);\n      if (son) return d;\n      var profil = KZ.profil(sev, tier), bas = rastgele(12);\n      // Balanced stagger gives the stage a steady difficulty profile without random sudden spikes.\n      var q = ((i * 0.618033988749895) % 1), bos = i === 0 || q >= profil.dar ? 3 : 2;\n      for (k = 0; k < bos; k++) d[(bas + k) % 12] = 0;\n      if (i > 0) {\n        var teh = Math.floor(profil.tehlike) + ((((i * 0.7548776662466927) % 1) < profil.tehlike % 1) ? 1 : 0), aday = [];\n        for (k = 0; k < 12; k++) if (d[k] === 1 && d[(k + 11) % 12] !== 0 && d[(k + 1) % 12] !== 0) aday.push(k);\n        while (teh-- > 0 && aday.length) d[aday.splice(rastgele(aday.length), 1)[0]] = 2;\n      }\n      return d;\n    },\n    seviye: function (sev, tier) { var n = KZ.profil(sev, tier).kat, a = []; for (var i = 0; i < n; i++) a.push(KZ.kat(i, sev, i === n - 1, tier)); return a; },\n    dilim: function (aci) { var t = Math.PI * 2; aci = ((aci % t) + t) % t; return Math.floor(aci / (t / 12)) % 12; }\n  };'), (b'KZ.seviye(yrAktif("kuleZipla") ? sev : Math.max(1, sev + ZR("kuleZipla", [-2, 0, 2, 4])))', b'KZ.seviye(sev, yrAktif("kuleZipla") ? 1 : ZR("kuleZipla", [.76, 1, 1.22, 1.42]))'), (b'kz.rot += (e.clientX - son) * 0.012', b'kz.rot -= (e.clientX - son) * 0.012')]:
        assert helix.count(old_helix)==1;helix=helix.replace(old_helix,new_helix)
    assert changed[prefix+'arena-oyunlar4.js']==helix
    index=zi.read(prefix+'index.html')
    for old_cache,new_cache in [(b'arena-tasarim.css?v=20261218-tasarim', b'arena-tasarim.css?v=entry295'), (b'zorluk.js?v=entry294', b'zorluk.js?v=entry295'), (b'mini-oyunlar.js?v=entry293', b'mini-oyunlar.js?v=entry295'), (b'tank-arena.js?v=entry294', b'tank-arena.js?v=entry295'), (b'arena-oyunlar4.js?v=entry293', b'arena-oyunlar4.js?v=entry295'), (b'menu.js?v=entry294', b'menu.js?v=entry295'), (b'arena-tasarim.js?v=entry294', b'arena-tasarim.js?v=entry295'), (b'oyun-odasi.js?v=entry294', b'oyun-odasi.js?v=entry295'), (b'oyun-giris.js?v=entry294', b'oyun-giris.js?v=entry295')]:index=index.replace(old_cache,new_cache)
    assert changed[prefix+'index.html']==index
    assert changed[prefix+'arena-tasarim.css']==zi.read(prefix+'arena-tasarim.css')+b'\n/* Tetrix approved artwork: fill only its own home card, without another inset. The label remains the existing live title. */\n#azHome .az-oyunk[data-az-oyun="tetrisPro"] .az-ok-res{left:0;right:0;top:0;bottom:25%}\n#azHome .az-oyunk[data-az-oyun="tetrisPro"] .az-ok-res.svg img{inset:0;width:100%;height:100%;object-fit:cover;object-position:center bottom;transform:none;border-radius:0}\n\n/* The five owner-approved square logo cards fill their own artwork area; no secondary inset. */\n#azHome .az-oyunk:is([data-az-oyun="halkalar"],[data-az-oyun="ipUstasi"],[data-az-oyun="renkYolu"],[data-az-oyun="blokbulmaca"],[data-az-oyun="blokKaydir"]) .az-ok-res{left:0;right:0;top:0;bottom:25%}\n#azHome .az-oyunk:is([data-az-oyun="halkalar"],[data-az-oyun="ipUstasi"],[data-az-oyun="renkYolu"],[data-az-oyun="blokbulmaca"],[data-az-oyun="blokKaydir"]) .az-ok-res.svg img{inset:0;width:100%;height:100%;object-fit:cover;object-position:center center;transform:none;border-radius:0}\n'
    assert changed[prefix+'guncelleme.js']==zi.read(prefix+'guncelleme.js').replace(b'var TEST_BUILD = 1455;',b'var TEST_BUILD = 1456;')
    assert changed[prefix+'sw.js']==zi.read(prefix+'sw.js').replace(b'arena-entry294',b'arena-entry295')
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
        print('Exact signed 294 predecessor; only requested Helix direction, Tetrix board/card fit, five logo card fits, exact three retired active games and version/cache bytes differ. Native/other game bytes unchanged.')
