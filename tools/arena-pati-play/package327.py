"""ARENA Test 326 tabanı + bu daldaki Süper Pati (▼ tuşu) -> 1.0.327 / 1488 imzasız paket. Yalnız Pati ve sürüm/önbellek anahtarları değişir."""
import re, struct, sys, zipfile
from copy import copy
from pathlib import Path
base, out = map(Path, sys.argv[1:3])
VC = int(sys.argv[3]) if len(sys.argv) > 3 else 1488
VN = sys.argv[4] if len(sys.argv) > 4 else '1.0.327'
TAG = 'pati' + VN.split('.')[-1]
P = 'assets/public/'
ASSETS = ['adim.webp','bitki.webp','gece.webp','izci.webp','kar.webp','kaya.webp','kesif.webp','kor.webp','kum.webp','vadi.webp','yol.mp3']
def one(s, a, b):
    assert s.count(a) == 1, (a, s.count(a)); return s.replace(a, b)
def manifest(d):
    a = '1.0.326'.encode('utf-16le'); b = VN.encode('utf-16le'); assert len(VN) == 7
    old = struct.pack('<I', 1487); new = struct.pack('<I', VC)
    assert d.count(a) == 1, 'versionName'
    assert d.count(b'\x08\x00\x00\x10' + old) == 1, 'versionCode'
    return d.replace(b'\x08\x00\x00\x10' + old, b'\x08\x00\x00\x10' + new).replace(a, b)

ORIENT_A = " function request(orientation){\n"
ORIENT_B = (" // Süper Pati (sahip 2027-01-01): telefon ters yatay tutulunca ekran da döner.\n"
 " let yan=null,yanAday=null,yanT=0;const PATI='#arenaIframeLayer[data-arena-iframe=\"superPati\"]';\n"
 " function yanYonu(){return yan==='landscape-secondary'&&currentSurface()===PATI?'landscape-secondary':null}\n"
 " W.addEventListener('devicemotion',e=>{const g=e.accelerationIncludingGravity;if(!g||typeof g.x!=='number')return;const x=g.x,y=Math.abs(g.y||0);"
 "let a=null;if(x>6.5&&y<5)a='landscape-primary';else if(x<-6.5&&y<5)a='landscape-secondary';if(!a){yanAday=null;return}"
 "if(a!==yanAday){yanAday=a;yanT=Date.now();return}if(a!==yan&&Date.now()-yanT>350){yan=a;if(currentSurface()===PATI){lastRequested=null;schedule(true)}}});\n"
 " function request(orientation){\n  if(orientation==='landscape'&&yanYonu())orientation=yanYonu();\n")
def is_sig(n):
    u = n.upper(); return u.startswith('META-INF/') and (u.endswith(('.RSA','.DSA','.EC','.SF')) or u == 'META-INF/MANIFEST.MF')
with zipfile.ZipFile(base) as z:
    gunc = z.read(P + 'guncelleme.js').decode()
    assert len(re.findall(r'var TEST_BUILD = \d+;', gunc)) == 1
    gunc = re.sub(r'var TEST_BUILD = \d+;', 'var TEST_BUILD = %d;' % VC, gunc)
    ch = {
        'AndroidManifest.xml': manifest(z.read('AndroidManifest.xml')),
        P + 'super-pati.html': Path('super-pati.html').read_bytes(),
        P + 'tank-arena.js': one(z.read(P + 'tank-arena.js').decode(), 'super-pati.html?v=pati326', 'super-pati.html?v=' + TAG).encode(),
        P + 'pati-local-duo.js': one(z.read(P + 'pati-local-duo.js').decode(), 'super-pati.html?v=pati326', 'super-pati.html?v=' + TAG).encode(),
        P + 'index.html': one(z.read(P + 'index.html').decode(), 'tank-arena.js?v=pati326', 'tank-arena.js?v=' + TAG).encode(),
        P + 'sw.js': one(z.read(P + 'sw.js').decode(), 'arena-pati326', 'arena-' + TAG).encode(),
        P + 'guncelleme.js': gunc.encode(),
        P + 'arena-orientation.js': one(z.read(P + 'arena-orientation.js').decode(), ORIENT_A, ORIENT_B).encode(),
    }
    add = {P + 'assets/pati/' + a: Path('assets/pati', a).read_bytes() for a in ASSETS}
    assert all(n not in z.namelist() for n in add)
    with zipfile.ZipFile(out, 'w', allowZip64=False) as o:
        for i in z.infolist():
            if not is_sig(i.filename):
                o.writestr(copy(i), ch.get(i.filename, z.read(i.filename)))
        for n, d in add.items():
            o.writestr(n, d, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)
    with zipfile.ZipFile(out) as o:
        assert o.testzip() is None
        assert {n for n in o.namelist() if n not in add and o.read(n) != z.read(n)} == set(ch)
        assert all(o.read(n) == z.read(n) for n in o.namelist() if n.endswith('.dex') or n.startswith('lib/'))
print('PASS', VN, VC, ': yalnız Süper Pati, 11 varlık, sürüm ve önbellek anahtarları değişti; DEX ve yerel kitaplıklar aynı.')
