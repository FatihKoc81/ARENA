#!/usr/bin/env python3
"""Exact Play1462 base only, preserve native and all non-render features, no Play upload."""
import sys,zipfile,hashlib,re
from pathlib import Path
from copy import copy
base,out=map(Path,sys.argv[1:3]);P='base/assets/public/'
assert hashlib.sha256(base.read_bytes()).hexdigest()=='21522466a2a6ff58d9110c6871f7c9bff6a2756974921482909929d4d3eb0735'
Q=Path('tools/arena-play1463-render/quality.js').read_bytes()
def once(s,a,b):
 assert s.count(a)==1,(a,s.count(a));return s.replace(a,b,1)
def sig(n):return n.upper().startswith('META-INF/') and (n.upper().endswith(('.RSA','.DSA','.EC','.SF')) or n.upper()=='META-INF/MANIFEST.MF')
with zipfile.ZipFile(base) as z:
 read=lambda f:z.read(P+f).decode()
 changes={}
 def put(f,s):changes[P+f]=s.encode()
 changes[P+'arena-render-quality.js']=Q
 # Same Android closed aliases and cache version, with settings script available before any game scripts.
 i=read('index.html');assert i==read('arena-closed-1457.html')
 i=i.replace('arenaBuild=1462','arenaBuild=1463')
 i=once(i,'arena-owner-boot-1457.js?v=1462','arena-owner-boot-1457.js?v=1463')
 i=once(i,'<script>window.ARENA_PLAY=true;</script>','<script>window.ARENA_PLAY=true;</script><script src="arena-render-quality.js?v=1463"></script>')
 put('index.html',i);put('arena-closed-1457.html',i)
 # Truthful build marker, but do NOT re-arm the prior version's intentionally exact native ad sample gate.
 put('arena-owner-boot-1457.js',once(read('arena-owner-boot-1457.js'),"build:1462,version:'1.0.303-closed-test'","build:1463,version:'1.0.304-closed-test'"))
 put('sw.js',once(read('sw.js'),'arena-batak302','arena-render1463'))
 s=read('arena-gamepad-settings.js')
 assert s.count("page==='settings'?'Ayarlar':'Gamepad Plus'")==2;s=s.replace("page==='settings'?'Ayarlar':'Gamepad Plus'","page==='settings'?'Ayarlar':page==='render'?'Oyun çözünürlüğü':'Gamepad Plus'")
 s=once(s,"add('gamepad','Gamepad Plus','Aynı cihazda iki ayrı oyun kolu',()=>{page='gamepad';draw()})","add('gamepad','Gamepad Plus','Aynı cihazda iki ayrı oyun kolu',()=>{page='gamepad';draw()});add('render','Oyun çözünürlüğü',({low:'Düşük',medium:'Orta',high:'Yüksek'})[window.ArenaRenderQuality.get()],()=>{page='render';draw()})")
 s=once(s,"else {panel.append(el('p','ags-note','İki ayrı oyun kolu bağlayın.","else if(page==='render'){panel.append(el('p','ags-note','Yalnız oyunların çizim tamponunu değiştirir; yazılar, menüler ve oyun kuralları etkilenmez. Tercihinizi sonraki oyun açılışında uygular.'));[['low','Düşük','Varsayılan · Daha az çizim yükü'],['medium','Orta','Dengeli çizim'],['high','Yüksek','Özgün yüksek çözünürlük']].forEach(([id,title,sub])=>{add(id,title,sub,()=>{window.ArenaRenderQuality.set(id);draw()});const b=panel.lastElementChild;b.setAttribute('aria-pressed',String(window.ArenaRenderQuality.get()===id));if(window.ArenaRenderQuality.get()===id)b.style.borderColor='#67e8ba'});}\n else {panel.append(el('p','ags-note','İki ayrı oyun kolu bağlayın.")
 s=once(s,"if(page==='gamepad'&&!returnLobby)","if((page==='gamepad'||page==='render')&&!returnLobby)")
 put('arena-gamepad-settings.js',s)
 # Canvas buffers only. Last occurrence is a small UI chart, intentionally retains prior ratio.
 s=read('arena-oyunlar4.js');d='Math.min(2, W.devicePixelRatio || 1)';assert s.count(d)==4
 s=s.replace(d,'W.ArenaRenderQuality.dpr(2)',3)
 s=once(s,'t.h = Math.max(1, r.height); cv.width =','t.h = Math.max(1, r.height); t.dpr=d; cv.width =')
 put('arena-oyunlar4.js',s)
 put('canli-salon.js',once(read('canli-salon.js'),'Math.min(3, window.devicePixelRatio || 1)','window.ArenaRenderQuality.dpr(3)'))
 # Original DOM quiz text, layout, UI effects and already compact 3D preview are intentionally unchanged.
 s=read('yapboz.js');s=once(s,'var dpr = Math.min(2, W.devicePixelRatio || 1), res','var uiDpr = Math.min(2, W.devicePixelRatio || 1), dpr = W.ArenaRenderQuality.dpr(2), res')
 s=once(s,'af.clientWidth * dpr','af.clientWidth * uiDpr');s=once(s,'af.clientHeight * dpr','af.clientHeight * uiDpr');put('yapboz.js',s)
 s=read('tetrix-snake-local-duo.js');assert s.count('const sz=30,')==2
 put('tetrix-snake-local-duo.js',s.replace('const sz=30,','const sz=window.ArenaRenderQuality.tile(30),'))
 s=read('blok-ustasi.html');s=once(s,'</head>','<script src="arena-render-quality.js?v=1463"></script></head>')
 s=once(s,'Math.min(2.5,window.devicePixelRatio||1)','window.ArenaRenderQuality.dpr(2.5)')
 s=once(s,'tetrix-snake-local-duo.js?v=entry301','tetrix-snake-local-duo.js?v=render1463');put('blok-ustasi.html',s)
 s=read('super-pati.html');assert s==read('super-pati-closed-1457.html')
 s=once(s,'</head>','<script src="arena-render-quality.js?v=1463"></script></head>')
 s=once(s,'let VW=400,RS=2,TX=2','let VW=400,RS=window.ArenaRenderQuality.pixelScale(2),TX=RS')
 s=once(s,'dpr=window.devicePixelRatio||1,yeniRS=Math.max(2,Math.min(3,Math.ceil(ch*dpr/VH)))','dpr=window.ArenaRenderQuality.dpr(3),yeniRS=window.ArenaRenderQuality.pixelScale(Math.max(2,Math.min(3,Math.ceil(ch*dpr/VH))))')
 s=once(s,'pati-local-duo.js?v=299','pati-local-duo.js?v=render1463');put('super-pati.html',s);put('super-pati-closed-1457.html',s)
 put('pati-local-duo.js',once(read('pati-local-duo.js'),'super-pati.html?v=entry298','super-pati.html?v=render1463'))
 s=read('tank-savasi.html');assert s==read('tank-savasi-closed-1457.html')
 s=once(s,'</head>','<script src="arena-render-quality.js?v=1463"></script></head>')
 s=once(s,'S=32,Q=2,menuEl','S=32,Q=window.ArenaRenderQuality.fixedScale(2),menuEl')
 s=once(s,'dpr=Math.min(2,window.devicePixelRatio||1)','dpr=window.ArenaRenderQuality.dpr(2)');put('tank-savasi.html',s);put('tank-savasi-closed-1457.html',s)
 s=read('tank-arena-closed-1457.js')
 for a,b in [('tank-savasi-closed-1457.html?v=1462','tank-savasi-closed-1457.html?v=1463'),('super-pati-closed-1457.html?v=1462','super-pati-closed-1457.html?v=1463'),('blok-ustasi.html?v=entry301','blok-ustasi.html?v=render1463')]:s=once(s,a,b)
 put('tank-arena-closed-1457.js',s)
 m=z.read('base/manifest/AndroidManifest.xml');code=bytes.fromhex('76657273696f6e436f64651a043134363222020802289b84840832053a0330b60b')
 m2=once(m,code,code.replace(b'1462',b'1463').replace(bytes.fromhex('b60b'),bytes.fromhex('b70b')))
 m2=once(m2,b'1.0.303-closed-test',b'1.0.304-closed-test');assert len(m2)==len(m);changes['base/manifest/AndroidManifest.xml']=m2
 for k,v in changes.items():
  if k in z.namelist():assert z.read(k)!=v,k
 with zipfile.ZipFile(out,'w',allowZip64=False) as o:
  for item in z.infolist():
   if not sig(item.filename):o.writestr(copy(item),changes.get(item.filename,z.read(item.filename)))
  o.writestr(P+'arena-render-quality.js',Q,compress_type=zipfile.ZIP_DEFLATED)
 with zipfile.ZipFile(out) as o:
  assert o.testzip() is None
  assert set(o.namelist())=={n for n in z.namelist() if not sig(n)}|{P+'arena-render-quality.js'}
  assert {n for n in o.namelist() if n not in z.namelist() or o.read(n)!=z.read(n)}==set(changes)
  assert all(o.read(n)==z.read(n) for n in o.namelist() if n.endswith('.dex') or n.startswith('base/lib/') or n in [P+'ads.js',P+'arena-billing-closed-1457.js',P+'guncelleme.js'])
  for n in sorted(changes):print(hashlib.sha256(o.read(n)).hexdigest(),n)
 print('PASS original native/ads/billing/updater bytes; controlled render surfaces, settings, version and cache only.')
