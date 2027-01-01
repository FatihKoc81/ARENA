#!/bin/bash
# Test sayfaları: önce (main) ve sonra (bu dal); içeriye yalnız ekran görüntüsü için okuma kancası eklenir.
set -e
git show origin/distribution/arena-test-pati-326:tank-savasi.html > /tmp/tank-once.html
cp tank-savasi.html /tmp/tank-sonra.html
KANCA='window.__T={get g(){return typeof govde=="function"?{govde,kule,namluS}:null},get s(){return typeof sprite=="function"?sprite:null},get p(){return players[0]},get k(){return keys}};function tankCiz('
for f in once sonra; do
  python3 - "$f" "$KANCA" <<'PY'
import sys
f,k=sys.argv[1],sys.argv[2]
p='/tmp/tank-%s.html'%f;s=open(p).read()
assert s.count('function tankCiz(')==1
open('tank-%s.html'%f,'w').write(s.replace('function tankCiz(',k))
PY
done
