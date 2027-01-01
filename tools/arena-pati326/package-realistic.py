"""Create a NEW unsigned copy of exact Test326. Original APK/manifest and keys untouched."""
import hashlib, sys, zipfile
from pathlib import Path
from copy import copy

base, out = map(Path, sys.argv[1:3])
root=Path.cwd()
public='assets/public/'
game=public+'super-pati.html'
assets=['adim.webp','bitki.webp','gece.webp','izci.webp','kar.webp','kaya.webp','kesif.webp','kor.webp','kum.webp','vadi.webp','yol.mp3']
def is_sig(n):
    n=n.upper()
    return n.startswith('META-INF/') and (n.endswith(('.RSA','.DSA','.EC','.SF')) or n=='META-INF/MANIFEST.MF')
def git_blob(data):
    return hashlib.sha1(('blob %d\0'%len(data)).encode()+data).hexdigest()
with zipfile.ZipFile(base) as z:
    assert z.testzip() is None
    original=z.read(game)
    assert git_blob(original)=='02ef62f25a26447fcfb2000ee8c64ffbc5c33fc2', 'Unexpected baseline Pati bytes'
    replacement=(root/'super-pati.html').read_bytes()
    assert replacement!=original
    add={public+'assets/pati/'+a:(root/'assets/pati'/a).read_bytes() for a in assets}
    assert all(n not in z.namelist() for n in add)
    with zipfile.ZipFile(out,'w',allowZip64=False) as o:
        for i in z.infolist():
            if not is_sig(i.filename):
                o.writestr(copy(i),replacement if i.filename==game else z.read(i.filename))
        for n,data in add.items():
            o.writestr(n,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
    with zipfile.ZipFile(out) as o:
        assert o.testzip() is None
        assert set(o.namelist())=={n for n in z.namelist() if not is_sig(n)}|set(add)
        assert {n for n in o.namelist() if n not in add and o.read(n)!=z.read(n)}=={game}
        assert o.read('AndroidManifest.xml')==z.read('AndroidManifest.xml')
        assert o.read(game)==replacement
        assert all(o.read(n)==data for n,data in add.items())
    print('PASS: only Pati webpage and its 11 new assets changed; original AndroidManifest.xml, DEX, native libraries and all other apps/games unchanged.')
    print('BASE_APK_BYTES',base.stat().st_size,'UNSIGNED_APK_BYTES',out.stat().st_size,'NEW_ASSET_BYTES',sum(map(len,add.values())))
