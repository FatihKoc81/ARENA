#!/usr/bin/env python3
"""An asset-only update of the user's already signed ARENA Test APK.
The workflow validates the original hash/signer/package before and after.
No authentication, advertising, billing, or game code changes.
"""
import sys, struct, zipfile, hashlib, pathlib, re
from copy import copy
from pathlib import Path
src, asset, out = map(Path, sys.argv[1:])
OLD_HASH = "49ae41906f7e57401beac5cc068e4c0425bc13f2f588a4a1a677175ffc08549b"
assert hashlib.sha256(src.read_bytes()).hexdigest() == OLD_HASH, "Unexpected base APK"
old_v, new_v = "1.0.279", "1.0.280"
old_code, new_code = 1438, 1439
asset_path = "assets/public/assets/tasarim/gezinme5.webp"
js_path = "assets/public/arena-tasarim.js"
html_path = "assets/public/index.html"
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
with zipfile.ZipFile(src) as zi:
    newasset=asset.read_bytes()
    assert newasset.startswith(b"RIFF") and newasset[8:12]==b"WEBP"
    assert hashlib.sha256(zi.read(asset_path)).hexdigest()=="252d978dff3811c8ade15000d354b29ecf2a85c4b72a618a3a41380df54522d6"
    js=zi.read(js_path); assert js.count(b"gezinme5.webp?v=1")==1
    html=zi.read(html_path); assert html.count(b"arena-tasarim.js?v=20261220-balon")==1
    changed={asset_path:newasset, js_path:js.replace(b"gezinme5.webp?v=1",b"gezinme5.webp?v=20261223-nav"),
      html_path:html.replace(b"arena-tasarim.js?v=20261220-balon",b"arena-tasarim.js?v=20261223-nav"),
      "AndroidManifest.xml":manifest_patch(zi.read("AndroidManifest.xml"))}
    def sig(n):
        return n.upper().startswith("META-INF/") and (n.upper().endswith((".RSA",".DSA",".EC",".SF")) or n.upper()=="META-INF/MANIFEST.MF")
    with zipfile.ZipFile(out,"w",allowZip64=False) as zo:
        for info in zi.infolist():
            if sig(info.filename): continue
            zo.writestr(copy(info),changed.get(info.filename,zi.read(info.filename)))
    with zipfile.ZipFile(out) as zo:
        assert zo.testzip() is None
        assert set(zo.namelist())=={n for n in zi.namelist() if not sig(n)}
        actual={n for n in zo.namelist() if zo.read(n)!=zi.read(n)}
        assert actual==set(changed), actual
        assert b"ARENA_TEST=true" in zo.read(html_path)
        for n in sorted(actual):print("Changed:",n)
print("Verified asset-only update: same package, version 1.0.280 / 1439; no Firebase or other native code change.")
