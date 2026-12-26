import hashlib, json, os, struct, sys, zipfile
from copy import copy
from pathlib import Path

src,out=map(Path,sys.argv[1:3]);old_code,new_code=1449,1450;old_v,new_v='1.0.288','1.0.289'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='299282f780038471860658bfe660445086f966a1877464bd5a3bc6dc16b5a549','Wrong published predecessor'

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


# This tool uses only independently registered Test configuration from protected environment.
# APK already carries the same web OAuth client, project, sender and public Android client API key.
# Preserve Google SDK, native auth, web source and all Play identities; replace only this wrong
# Android app identifier within the exact verified Test APK's compiled resource table.
raw=os.environ.get('ARENA_TEST_FIREBASE_CONFIG','')
assert raw,'Missing approved dedicated Test Firebase config'
cfg=json.loads(raw)
assert cfg['project_info']['project_id']=='arena-mobile-1453'
clients=cfg.get('client',[])
assert len(clients)==1 and clients[0]['client_info']['android_client_info']['package_name']=='com.fatihkoc.arena.mobile.test'
client=clients[0]
new_app=client['client_info']['mobilesdk_app_id']
assert new_app=='1:869287234944:android:fbb8b29033b1caeb7ac565'
assert any(o['client_type']==1 and o['android_info']['package_name']=='com.fatihkoc.arena.mobile.test' and o['android_info']['certificate_hash'].lower().replace(':','')=='3d3a3b511a1fff42b148b98ab5bdc31feb58a93e' for o in client['oauth_client'])
web_client=next(o['client_id'] for o in client['oauth_client'] if o['client_type']==3)
old_app='1:869287234944:android:3f565ec16e4210307ac565'
def replace_one(b,old,new):
    assert b.count(old)==1,'Unexpected compiled resource multiplicity'
    assert len(old)==len(new),'Compiled resource length mismatch'
    return b.replace(old,new)
def fingerprint(x):return hashlib.sha256(x).digest()
def sig(n):return n.upper().startswith('META-INF/') and (n.upper().endswith(('.RSA','.DSA','.EC','.SF')) or n.upper()=='META-INF/MANIFEST.MF')
with zipfile.ZipFile(src) as zi:
    resources=zi.read('resources.arsc')
    # No logging actual Firebase values. Confirm that no other generated client config is changed.
    for val in (web_client,client['api_key'][0]['current_key'],cfg['project_info']['project_number'],cfg['project_info']['project_id']):
        assert val.encode() in resources or val.encode('utf-16le') in resources,'Base Firebase resources differ; full rebuild required'
    assert old_app.encode() in resources and new_app.encode() not in resources
    changed={'AndroidManifest.xml':manifest_patch(zi.read('AndroidManifest.xml')),
             'resources.arsc':replace_one(resources,old_app.encode(),new_app.encode()),
             'assets/public/guncelleme.js':replace_one(zi.read('assets/public/guncelleme.js'),b'var TEST_BUILD = 1449;',b'var TEST_BUILD = 1450;'),
             'assets/public/index.html':replace_one(zi.read('assets/public/index.html'),b'guncelleme.js?v=20261223-rotation288',b'guncelleme.js?v=20261225-firebase289')}
    with zipfile.ZipFile(out,'w',allowZip64=False) as zo:
        for info in zi.infolist():
            if not sig(info.filename):zo.writestr(copy(info),changed.get(info.filename,zi.read(info.filename)))
    with zipfile.ZipFile(out) as zo:
        assert zo.testzip() is None
        assert set(zo.namelist())=={n for n in zi.namelist() if not sig(n)}
        actual={n for n in zo.namelist() if fingerprint(zo.read(n))!=fingerprint(zi.read(n))}
        assert actual==set(changed),actual
        assert old_app.encode() not in zo.read('resources.arsc') and new_app.encode() in zo.read('resources.arsc')
        assert all(fingerprint(zo.read(n))==fingerprint(zi.read(n)) for n in zo.namelist() if n.endswith('.dex'))
        print('Only Test manifest/version, incorrect compiled Firebase APK app identifier, and Test updater metadata changed. All DEX and remaining APK payload byte-identical.')
