#!/usr/bin/env python3
"""Build isolated 324 from exact signed Test323; no unrelated DEX/native/resource changes."""
import hashlib,re,struct,sys,zipfile
from pathlib import Path
from copy import copy
base=Path(sys.argv[1]);out=Path(sys.argv[2]);root=Path.cwd()
sha=lambda b:hashlib.sha256(b).hexdigest()
blob=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert sha(base.read_bytes())=='0b0fddc38dd2d89d2ab17daa0e366caa2a56e7390c6686cdeab569917d9dcb4a'
def one(s,a,b):
 assert s.count(a)==1, (a,s.count(a))
 return s.replace(a,b)
def manifest(data):
 # Preserve all AXML attributes and string pool indices; same-size version metadata only.
 assert data.count('1.0.323'.encode('utf-16le'))==1
 old=struct.pack('<I',1484); new=struct.pack('<I',1485)
 assert data.count(old)==1
 off=8; found=False
 while off<len(data):
  typ,hdr,size=struct.unpack_from('<HHI',data,off)
  assert size>0
  if typ==0x0102 and old in data[off:off+size]:
   node=data[off:off+size]
   assert b'\x08\x00\x00\x10'+old in node
   found=True
  off+=size
 assert found and off==len(data)
 return data.replace(old,new).replace('1.0.323'.encode('utf-16le'),'1.0.324'.encode('utf-16le'))
def is_sig(n):return n.upper().startswith('META-INF/') and (n.upper().endswith(('.RSA','.DSA','.EC','.SF')) or n.upper()=='META-INF/MANIFEST.MF')
with zipfile.ZipFile(base) as z:
 p='assets/public/'
 a=z.read(p+'ads.js');settings=z.read(p+'arena-gamepad-settings.js');e=z.read(p+'ekonomi.js');b=z.read(p+'arena-billing-license.js')
 assert blob(a)=='6744d3fc36c9d437eded699c8d642133f3c0f73b'
 assert blob(settings)=='1c511ccbbdfad959d0e88956c008673bff933d27'
 assert blob(e)=='7fb7812fa13572f84278899fa3dac08388af53ef'
 assert blob(b)=='a8df74f841406c52b5c8bc775ee9b13adfe0930a'
 es=e.decode(); bs=b.decode()
 es=one(es,'dukkan(geri, ok ? "+" + ODUL_ALTIN + " 🪙 kazandın" : "");','dukkan(geri, ok ? "+" + ODUL_ALTIN + " 🪙 kazandın" : "Reklam açılamadı veya tamamlanmadı. Ödül eklenmedi. Ayrıntı: Ayarlar → Reklamlar.");')
 # Preserve checkout and balance mutation gates; verified server wallet can establish ad access without checkout.
 bs=one(bs,'state=null,listenerStarted=false,epoch=0','state=null,adWallet=null,listenerStarted=false,epoch=0')
 bs=one(bs,'function close(){state=null;epoch++;}','function close(){state=null;adWallet=null;epoch++;}')
 bs=one(bs,'var a=await call("/config"),l=await plugin.listProducts();\n   if(l.checkoutEnabled!==true||current()?.uid!==u.uid||e!==epoch)return;\n   var w=wallet(await call("/balance"));\n   if(current()?.uid!==u.uid||e!==epoch)return;','var w=wallet(await call("/balance"));\n   if(current()?.uid!==u.uid||e!==epoch)return;\n   if(typeof w.adFree==="boolean")adWallet={uid:u.uid,wallet:w};\n   var a=await call("/config"),l=await plugin.listProducts();\n   if(l.checkoutEnabled!==true||current()?.uid!==u.uid||e!==epoch)return;')
 bs=one(bs,'}catch{if(e===epoch)close();}','}catch{if(e===epoch)state=null;}')
 bs=one(bs,' function adFree(){',' function adEntitlement(){var u=current(),w=available()?state.wallet:adWallet&&u&&adWallet.uid===u.uid?adWallet.wallet:null;if(!u||u.isAnonymous||!w||typeof w.adFree!=="boolean")return "unknown";return w.adFree===true&&Math.max(w.premiumUntil,w.ultraUntil)>Date.now()?"ad-free":"allow";}\n function adFree(){')
 bs=one(bs,'{available,open,refresh,adFree,ultraVoice:','{available,open,refresh,adFree,adEntitlement,ultraVoice:')
 newads=(root/'ads.js').read_bytes()
 assert set(re.findall(rb'ca-app-pub-[0-9]+/[0-9]+',newads))=={b'ca-app-pub-3940256099942544/5224354917',b'ca-app-pub-3940256099942544/1033173712'}
 idx=z.read(p+'index.html').decode()
 idx=one(idx,'arena-billing-license.js"','arena-billing-license.js?v=324"')
 idx=one(idx,'ekonomi.js?v=20261223-market-preview','ekonomi.js?v=adstatus324')
 idx=one(idx,'ads.js?v=20261218-hata','ads.js?v=adstatus324')
 idx=one(idx,'arena-gamepad-settings.js?v=entry300','arena-gamepad-settings.js?v=adstatus324')
 tet=z.read(p+'blok-ustasi.html');tank=z.read(p+'tank-arena.js')
 assert blob(tet)=='f5d68cd99516f5dc72d63c9e9521c564249c494e'
 assert blob(tank)=='590975decef3f73c42fe77c68582a1602881da62'
 ts=tet.decode(); ks=tank.decode()
 ts=one(ts,"function anaMenu(){if(basladi&&!bitti&&(satir>0||skor>0)){bitti=true;sonucIsle(false)}basladi=false;katman.classList.add('gizli');panel.innerHTML='';modlariKur();sayfaGoster('ana')}","function anaMenu(){if(basladi&&!bitti&&(satir>0||skor>0)){bitti=true;sonucIsle(false)}basladi=false;katman.classList.add('gizli');panel.innerHTML='';if(parent!==window){arenaDon();return}modlariKur();sayfaGoster('ana')}")
 ts=one(ts,"if(m==='duraklat'){devam();return}if(m==='son'){anaMenu();return}","if(m==='duraklat'){anaMenu();return}if(m==='son'){anaMenu();return}")
 ts=one(ts,"if(sayfa==='oyun'){if(basladi&&!bitti)duraklatAc();else anaMenu();return}arenaDon()","if(sayfa==='oyun'){anaMenu();return}arenaDon()")
 ks=one(ks,'blok-ustasi.html?v=pad320&direct=1','blok-ustasi.html?v=back324&direct=1')
 idx=one(idx,'tank-arena.js?v=pati322','tank-arena.js?v=back324')
 changes={'AndroidManifest.xml':manifest(z.read('AndroidManifest.xml')),p+'ads.js':newads,p+'arena-gamepad-settings.js':(root/'arena-gamepad-settings.js').read_bytes(),p+'ekonomi.js':es.encode(),p+'arena-billing-license.js':bs.encode(),p+'index.html':idx.encode(),p+'blok-ustasi.html':ts.encode(),p+'tank-arena.js':ks.encode(),p+'sw.js':one(z.read(p+'sw.js').decode(),'arena-unity323','arena-adstatus324').encode(),p+'guncelleme.js':one(z.read(p+'guncelleme.js').decode(),'var TEST_BUILD = 1484;','var TEST_BUILD = 1485;').encode()}
 assert all(z.read(n)!=v for n,v in changes.items())
 with zipfile.ZipFile(out,'w',allowZip64=False) as o:
  for i in z.infolist():
   if not is_sig(i.filename):o.writestr(copy(i),changes.get(i.filename,z.read(i.filename)))
 with zipfile.ZipFile(out) as o:
  assert o.testzip() is None
  assert set(o.namelist())=={n for n in z.namelist() if not is_sig(n)}
  assert {n for n in o.namelist() if o.read(n)!=z.read(n)}==set(changes)
  assert all(o.read(n)==z.read(n) for n in o.namelist() if n.endswith('.dex') or n.startswith('lib/'))
 print('PASS exact Test323 original native resources/Unity SDK and data preserved, only approved ad UI/access/version assets changed')
 # Extract precisely packaged JS for build fixture tests; no production deploy.
 for n in [p+'ads.js',p+'arena-billing-license.js',p+'ekonomi.js',p+'arena-gamepad-settings.js']:
  f=Path('packaged-tests')/Path(n).name;f.parent.mkdir(exist_ok=True);f.write_bytes(changes[n])
