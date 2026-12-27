#!/usr/bin/env python3
import hashlib, re, sys, zipfile, difflib
from pathlib import Path
from copy import copy
P='base/assets/public/'; T='assets/public/'
base,prior,final,dex,out=map(Path,sys.argv[1:6])
sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha(base.read_bytes())=='a81e10280a6175c38da6fbfc640aac3c1561c1b335745e9d86c5a233e390f153'
assert sha(prior.read_bytes())=='8bf52a3e9c247ee1a86145c90999dc944d942929dc279ff2789a62e8794b7f39'
assert sha(final.read_bytes())=='6974975bd4a4f8c244b22269608945096eab330e765fdc8acf4b11f05e2e5e3d'
assert sha(dex.read_bytes())=='a859c459cff46a0b609c5a3c138bff3f92951d4ff47dbdc2407ae9ccd83b63fd'
def once(s,a,b):
 assert s.count(a)==1,(a,s.count(a));return s.replace(a,b,1)
def sig(n):return n.upper().startswith('META-INF/') and (n.upper().endswith(('.RSA','.DSA','.EC','.SF')) or n.upper()=='META-INF/MANIFEST.MF')
with zipfile.ZipFile(base) as b, zipfile.ZipFile(prior) as old, zipfile.ZipFile(final) as new:
 oldset={n[len(T):] for n in old.namelist() if n.startswith(T) and not n.endswith('/')}
 newset={n[len(T):] for n in new.namelist() if n.startswith(T) and not n.endswith('/')}
 assert oldset==newset
 diff={n for n in oldset if old.read(T+n)!=new.read(T+n)}
 assert diff=={'guncelleme.js','index.html','masa-gercek.js','oyun-odasi.js','sesli-yarisma.js','sw.js','tts-bridge-entry.js','tts-bridge.js'},diff
 pb=lambda f:b.read(P+f);ob=lambda f:old.read(T+f);nb=lambda f:new.read(T+f)
 changes={}
 for f in diff-{'guncelleme.js','index.html'}:
  assert pb(f)==ob(f),f
  changes[P+f]=nb(f)
 # Preserve normal Play-only updater, OAuth, consent, billing, checked ad gate and closed aliases.
 tags={'tts-bridge.js':('20261126-ses4','20261227-trstrict1'),'sesli-yarisma.js':('20261127-whisper1','20261227-trstrict1'),'masa-gercek.js':('20261219-zr','batak302'),'oyun-odasi.js':('entry295','batak302')}
 def text_delta(s,normal):
  for f,(a,c) in tags.items():
   extra='&arenaBuild=1461' if normal else ''
   s=once(s,'<script src="'+f+'?v='+a+extra+'"></script>','<script src="'+f+'?v='+c+extra+'"></script>')
  s=once(s,' if(!("speechSynthesis"in window)||!("SpeechSynthesisUtterance"in window))return;',' if(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())return;\n if(!("speechSynthesis"in window)||!("SpeechSynthesisUtterance"in window))return;')
  s=once(s,'  const say=text=>new Promise(resolve=>{const u=new SpeechSynthesisUtterance(text);u.lang="tr-TR";u.rate=.80;u.pitch=1;u.volume=1;if(tr)u.voice=tr;','  if(!tr)return;\n  const say=text=>new Promise(resolve=>{const u=new SpeechSynthesisUtterance(text);u.lang="tr-TR";u.rate=.80;u.pitch=1;u.volume=1;u.voice=tr;')
  if normal:
   s=s.replace('arenaBuild=1461','arenaBuild=1462')
   s=once(s,'arena-owner-boot-1457.js?v=1461','arena-owner-boot-1457.js?v=1462')
  return s
 assert text_delta(ob('index.html').decode(),False).encode()==nb('index.html'),'unexpected Test index delta'
 assert pb('index.html')==pb('arena-closed-1457.html')
 i=text_delta(pb('index.html').decode(),True)
 assert i.count('ARENA_PLAY=true')==1 and 'ARENA_TEST=true' not in i and 'auth-closed-1457.js' in i and 'arena-billing-closed-1457.js' in i and 'arena-owner-boot-1457.js?v=1462' in i and 'guncelleme.js?v=20261223-rotation288' in i
 changes[P+'index.html']=changes[P+'arena-closed-1457.html']=i.encode()
 changes[P+'arena-owner-boot-1457.js']=once(pb('arena-owner-boot-1457.js'),b"build:1461,version:'1.0.302-closed-test'",b"build:1462,version:'1.0.303-closed-test'")
 # All normal-only iframe version cache tags rebind, not a functional change.
 if P+'tank-arena-closed-1457.js' in b.namelist():
  r=pb('tank-arena-closed-1457.js')
  for f in ['super-pati','tank-savasi']:
   r=once(r,(f+'-closed-1457.html?v=1461').encode(),(f+'-closed-1457.html?v=1462').encode())
  changes[P+'tank-arena-closed-1457.js']=r
 m=b.read('base/manifest/AndroidManifest.xml');code=b'versionCode\x1a\x041461\x22\x02\x08\x02\x28\x9b\x84\x84\x08\x32\x05\x3a\x03\x30\xb5\x0b'
 m2=once(m,code,code.replace(b'1461',b'1462').replace(b'\xb5\x0b',b'\xb6\x0b'));m2=once(m2,b'1.0.302-closed-test',b'1.0.303-closed-test');assert len(m2)==len(m)
 changes['base/manifest/AndroidManifest.xml']=m2
 assert sha(b.read('base/dex/classes.dex'))=='a73a42bc1f35f52958787dc18d89c3d97f2cabbd1e2ad1d6bfef1e69c322ddc4'
 changes['base/dex/classes.dex']=dex.read_bytes()
 names={n for n in b.namelist() if not sig(n)};assert set(changes)<=names
 with zipfile.ZipFile(out,'w',allowZip64=False,compression=zipfile.ZIP_DEFLATED) as o:
  for info in b.infolist():
   if not sig(info.filename):o.writestr(copy(info),changes.get(info.filename,b.read(info.filename)))
 with zipfile.ZipFile(out) as o:
  assert o.testzip() is None and set(o.namelist())==names
  changed={n for n in names if b.read(n)!=o.read(n)}
  assert changed==set(changes),(changed^set(changes))
  assert o.read(P+'guncelleme.js')==pb('guncelleme.js')
  for f in diff-{'guncelleme.js','index.html'}: assert o.read(P+f)==nb(f)
  for n in sorted(changed): print(sha(o.read(n)),n)
 print('AAB',sha(out.read_bytes()),out.stat().st_size)
