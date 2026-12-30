import hashlib,zipfile,sys,re,shutil,struct
from pathlib import Path
from copy import copy
from collections import Counter
def sha(v):return hashlib.sha256(v).hexdigest()
base=Path(sys.argv[2]); action=sys.argv[1]
assert sha(base.read_bytes())=='c2f794c27b57db8120bc2398713cbf1a6a7826f9ef05b747d93e16b2c9f4713e'
def classes(a):
 u=lambda p:struct.unpack_from('<I',a,p)[0]
 so,to,co,cn=u(60),u(68),u(100),u(96)
 def st(i):
  p=u(so+4*i)
  while a[p]&128:p+=1
  p+=1
  return a[p:a.index(b'\0',p)].decode('utf-8',errors='replace')
 return [st(u(to+4*u(co+32*i))) for i in range(cn)]
def dex(n):return re.fullmatch(r'classes(?:\d+)?\.dex',n) is not None
def sig(n):return n.upper().startswith('META-INF/') and (n.upper().endswith(('.RSA','.DSA','.EC','.SF')) or n.upper()=='META-INF/MANIFEST.MF')
with zipfile.ZipFile(base) as old:
 custom=old.read('classes15.dex')
 assert sha(custom)=='cd1ea312890f4ac32cd43d6439503ce1417918922922b5b05b6422fc90635294'
 assert all(n.startswith('Lcom/fatihkoc/arena/mobile/') for n in classes(custom))
 assert b'Lcom/fatihkoc/arena/mobile/R$' not in custom
 if action=='extract':
  project=Path(sys.argv[3]);www=project/'www';res=project/'android/app/src/main/res'
  # Exact current web assets and Capacitor runtime/bridge metadata will be restored after Gradle packaging,
  # including Cordova/Capacitor asset files. The generated build only supplies SDK classes/resources.
  for f in list(res.glob('drawable*/splash.png'))+list(res.glob('mipmap*/ic_launcher*.png')):f.unlink()
  for n in old.namelist():
   if n.startswith('assets/public/') and not n.endswith('/'):
    f=www/n.removeprefix('assets/public/');f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(old.read(n))
   if re.fullmatch(r'res/(?:drawable[^/]*|mipmap[^/]*)/(?:splash|ic_launcher(?:_round|_foreground)?)\.png',n):
    f=res/n.removeprefix('res/');f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(old.read(n))
  # Preserve the exact adaptive icon structure chosen by previous ARENA release.
  for icon in ['ic_launcher','ic_launcher_round']:
   f=res/f'mipmap-anydpi-v26/{icon}.xml';f.parent.mkdir(parents=True,exist_ok=True)
   f.write_text('<?xml version="1.0" encoding="utf-8"?><adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ic_launcher_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>')
  print('Verified exact base and extracted assets/icons')
 elif action=='assemble':
  generated=Path(sys.argv[3]);out=Path(sys.argv[4])
  with zipfile.ZipFile(generated) as new:
   native_names=[n for n in new.namelist() if dex(n)]
   assert native_names
   newclasses=[c for n in native_names for c in classes(new.read(n))]
   assert len(newclasses)==len(set(newclasses)), 'Duplicate class in Gradle SDK scaffold'
   assert not set(newclasses).intersection(classes(custom)), 'Duplicate exact app class'
   for must in ['Lcom/getcapacitor/BridgeActivity;','Lcom/getcapacitor/community/admob/AdMob;','Lcom/google/android/gms/ads/MobileAds;','Lcom/unity3d/ads/UnityAds;','Lcom/google/ads/mediation/unity/UnityMediationAdapter;','Lcom/google/android/ump/UserMessagingPlatform;','Lcom/android/billingclient/api/BillingClient;','Lcom/fatihkoc/arena/mobile/ArenaUnityTestApplication;']:
    assert must in newclasses,must
   # Every previous Capacitor plugin class and native custom class is retained.
   for n in old.namelist():
    if dex(n):
     for c in classes(old.read(n)):
      if c.startswith(('Lcom/getcapacitor/','Lcom/capacitorjs/plugins/','Lio/capawesome/capacitorjs/plugins/')):
       # Synthetic/private implementations may change across patch versions, but public plugin entry classes must persist.
       if c in ('Lcom/getcapacitor/BridgeActivity;','Lcom/getcapacitor/Bridge;') or c.endswith(('AdMob;','Plugin;','SpeechRecognition;')):
        assert c in newclasses,c
   original_assets={n:old.read(n) for n in old.namelist() if n.startswith('assets/') and not n.endswith('/')}
   changes={'assets/public/guncelleme.js':original_assets['assets/public/guncelleme.js'].replace(b'var TEST_BUILD = 1487;',b'var TEST_BUILD = 1488;'),
            'assets/public/sw.js':original_assets['assets/public/sw.js'].replace(b'arena-pati326',b'arena-presence327')}
   for name in ('assets/public/hesap.js','assets/capacitor.plugins.json'):
    changes[name]=(Path(__file__).resolve().parent/'overlay'/name).read_bytes()
   assert all(original_assets[n]!=v for n,v in changes.items())
   idx=max(int(re.search(r'\d+',n).group()) if re.search(r'\d+',n) else 1 for n in native_names)+1
   dname=f'classes{idx}.dex'
   # Preserve original assets, except two version/cache strings; add new SDK resources/assets from Gradle.
   # The original web/Capacitor runtime has byte-identical game/reward behavior.
   with zipfile.ZipFile(out,'w',allowZip64=False,compression=zipfile.ZIP_DEFLATED) as zo:
    for info in new.infolist():
     n=info.filename
     if sig(n) or n in original_assets or n.startswith('assets/public/'):continue
     zo.writestr(copy(info),new.read(n))
    for n,v in original_assets.items():zo.writestr(n,changes.get(n,v),compress_type=zipfile.ZIP_DEFLATED)
    zo.writestr(dname,custom,compress_type=zipfile.ZIP_DEFLATED)
   with zipfile.ZipFile(out) as z:
    assert z.testzip() is None
    assert z.read(dname)==custom
    assert {n for n in original_assets if z.read(n)!=original_assets[n]}==set(changes)
    assert z.read('assets/capacitor.plugins.json')==changes['assets/capacitor.plugins.json']
    assert 'assets/fk-presence-test.json' in z.namelist()
    assert z.read('assets/fk-presence-test.json')==new.read('assets/fk-presence-test.json')
    assert 'Lcom/fk/presence/FkPresencePlugin;' in newclasses
    assert z.read('assets/public/ads.js')==old.read('assets/public/ads.js')
    # Existing official sample units only. No changed reward, game, menu, data or API Javascript.
    assert set(re.findall(rb'ca-app-pub-[0-9]+/[0-9]+',z.read('assets/public/ads.js')))=={b'ca-app-pub-3940256099942544/5224354917',b'ca-app-pub-3940256099942544/1033173712'}
    print(f'PASS exact old native custom class DEX as {dname}, all original assets identical except optional measurement UI, registry, version/cache; normal SDK resource merge')
