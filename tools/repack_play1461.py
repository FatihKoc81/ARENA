"""Exact Test297→approved Test300 shared game delta atop normal Play1460.
Preserve all closed owner/consent/mediation, native routes and Play updater.
Only source-approved controller/UI files and exact version literals merge.
"""
import hashlib,sys,re,struct,zlib,zipfile,difflib
from pathlib import Path
from copy import copy
P='base/assets/public/';T='assets/public/'
base,prior,source,out=map(Path,sys.argv[1:5]); mode=sys.argv[5]
sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha(base.read_bytes())=='b84299f68c89f1d05e6c01ea8e011f3d3167a0ea143784bbacf43068989b095a'
assert sha(prior.read_bytes())=='618e09c88be8d31944ef688cc1b07826e2557670a9a32c520124fede6d6c76a1'
if source.is_dir():
 assert mode=='PROVISIONAL_NOT_SIGN'; newset={str(x.relative_to(source)) for x in source.rglob('*') if x.is_file()};nb=lambda f:(source/f).read_bytes()
else:
 assert re.fullmatch('[a-f0-9]{64}',mode) and sha(source.read_bytes())==mode
 new=zipfile.ZipFile(source);newset={n[len(T):] for n in new.namelist() if n.startswith(T) and not n.endswith('/')};nb=lambda f:new.read(T+f)
expected_paths={'arena-gamepad-settings.js','arena-local-gamepads.js','tetrix-snake-local-duo.js','pati-local-duo.js','arena-tasarim.js','blok-ustasi.html','gamepad.js','guncelleme.js','index.html','menu.js','mini-oyunlar.js','ortak.js','oyun-giris.js','super-pati.html','sw.js','tank-arena.js','tank-savasi.html'}
expected={}
if len(sys.argv)>6:
 for line in Path(sys.argv[6]).read_text().splitlines():
  h,n=line.split('  ');assert re.fullmatch('[a-f0-9]{64}',h) and n not in expected;expected[n]=h
 assert set(expected)==expected_paths

def once(s,a,b):
 assert s.count(a)==1,(str(a)[:120],s.count(a));return s.replace(a,b,1)
def sig(n):return n.upper().startswith('META-INF/') and (n.upper().endswith(('.RSA','.DSA','.EC','.SF')) or n.upper()=='META-INF/MANIFEST.MF')
def rebind(d):
 assert sha(d)=='152aff01aed11e03bc656627eae0a35f20165556cef62ea3023816e23775e920'
 assert d[:4]==b'dex\n' and d[12:32]==hashlib.sha1(d[32:]).digest() and struct.unpack_from('<I',d,8)[0]==zlib.adler32(d[12:])&0xffffffff
 c=0x2b4398;assert struct.unpack_from('<I',d,c+12)[0]==62
 ins=struct.unpack_from('<'+'H'*62,d,c+16)
 assert ins[0x09:0x12]==(0x021a,0x857d,0x206e,0xf532,0x0012,0x020a,0x0239,0x0003,0x000f)
 assert ins[0x2b:0x3e]==(0x2281,0x0416,1460,0x0231,0x0402,0x0239,0x000d,0x021a,0x0cda,0x1154,0x0047,0x206e,0xf532,0x0012,0x010a,0x0138,0x0003,0x1012,0x000f)
 at=c+16+2*0x2d;v=b'1.0.301-closed-test';vv=b'1.0.302-closed-test';assert d.count(v)==1 and d.index(v)==0x4d6859
 nam=d.index(v);e=bytearray(d);struct.pack_into('<H',e,at,1461);e[nam:nam+len(v)]=vv
 assert {i for i in range(32,len(d)) if d[i]!=e[i]}=={at,nam+6}
 e[12:32]=hashlib.sha1(e[32:]).digest();struct.pack_into('<I',e,8,zlib.adler32(e[12:])&0xffffffff)
 assert e[12:32]==hashlib.sha1(e[32:]).digest() and struct.unpack_from('<I',e,8)[0]==zlib.adler32(e[12:])&0xffffffff
 return bytes(e)
def menu_settings(v):
 v=once(v,b"if(k==='settings'||k==='profile'||k==='login')return account();",b"if(k==='settings')return window.ArenaGamepadSettings.open();if(k==='profile'||k==='login')return account();")
 return once(v,b"else if(k==='settings')account();",b"else if(k==='settings')window.ArenaGamepadSettings.open();")
def design_settings(v):return once(v,b"if(k==='settings'||k==='profile'||k==='login')return H.account();",b"if(k==='settings')return window.ArenaGamepadSettings.open();if(k==='profile'||k==='login')return H.account();")
def aliases_tank(s,version):
 for f in ('tank-savasi','super-pati'):
  found=re.findall(rb'\b'+f.encode()+rb'\.html\?v=[^\x27"]+',s);assert len(found)==1,(f,found)
  s=once(s,found[0],(f+'-closed-1457.html?v='+str(version)).encode())
 return s
with zipfile.ZipFile(base) as bz,zipfile.ZipFile(prior) as old:
 bset=set(bz.namelist());oldset={n[len(T):] for n in old.namelist() if n.startswith(T) and not n.endswith('/')};assert not oldset-newset
 actual=(newset-oldset)|{n for n in oldset&newset if old.read(T+n)!=nb(n)}
 assert actual==expected_paths,(actual^expected_paths,sorted(actual))
 for f,h in expected.items():assert sha(nb(f))==h,f
 changes={};pb=lambda f:bz.read(P+f);ob=lambda f:old.read(T+f)
 def put(f,v):changes[P+f]=v
 m=bz.read('base/manifest/AndroidManifest.xml');code=b'versionCode\x1a\x041460\x22\x02\x08\x02\x28\x9b\x84\x84\x08\x32\x05\x3a\x03\x30\xb4\x0b'
 m2=once(m,code,code.replace(b'1460',b'1461').replace(b'\xb4\x0b',b'\xb5\x0b'));m2=once(m2,b'1.0.301-closed-test',b'1.0.302-closed-test');assert len(m2)==len(m)
 changes['base/manifest/AndroidManifest.xml']=m2;changes['base/dex/classes.dex']=rebind(bz.read('base/dex/classes.dex'))
 cross={'guncelleme.js','index.html','menu.js','arena-tasarim.js','oyun-giris.js','tank-arena.js','tank-savasi.html','super-pati.html'}
 for f in actual-cross:
  assert f not in oldset or pb(f)==ob(f),(f,'unexpected Play variant')
  put(f,nb(f))
 # Apply exact approved settings-only deltas to both generic and separately guarded Play aliases.
 assert menu_settings(ob('menu.js'))==nb('menu.js') and design_settings(ob('arena-tasarim.js'))==nb('arena-tasarim.js')
 for f,transform in [('menu.js',menu_settings),('arena-tasarim.js',design_settings)]:
  alias=f.replace('.js','-closed-1457.js');put(f,transform(pb(f)));put(alias,transform(pb(alias)))
 assert b'ARENA_CLOSED_BUILD' in changes[P+'menu-closed-1457.js'] and b'market_ui_missing' in changes[P+'arena-tasarim-closed-1457.js']
 for f in ['oyun-giris.js','tank-savasi.html','super-pati.html']:
  alias=f.replace('.js','-closed-1457.js').replace('.html','-closed-1457.html');assert pb(f)==ob(f) and pb(alias)==ob(f),f
  put(f,nb(f));put(alias,nb(f))
 assert pb('tank-arena.js')==ob('tank-arena.js');assert pb('tank-arena-closed-1457.js')==aliases_tank(ob('tank-arena.js'),1460)
 put('tank-arena.js',nb('tank-arena.js'));put('tank-arena-closed-1457.js',aliases_tank(nb('tank-arena.js'),1461))
 assert b'arena-pati-close-ack' in nb('tank-arena.js') and b'gamepadPlus=1' in nb('tank-arena.js') and b'ip-ustasi.html?v=entry296&direct=1' in nb('tank-arena.js')
 # Merge script additions/cache tags into exact Play index while never replacing Test account, updater or native auth boot.
 assert pb('index.html')==pb('arena-closed-1457.html');i=pb('index.html').decode().replace('arenaBuild=1460','arenaBuild=1461');i=once(i,'arena-owner-boot-1457.js?v=1460','arena-owner-boot-1457.js?v=1461')
 oo=ob('index.html').decode().splitlines(keepends=True);nn=nb('index.html').decode().splitlines(keepends=True)
 alias_map={'menu.js':'menu-closed-1457.js','arena-tasarim.js':'arena-tasarim-closed-1457.js','oyun-giris.js':'oyun-giris-closed-1457.js','tank-arena.js':'tank-arena-closed-1457.js'}
 pattern=r'<script src="([^?\"]+)\?([^\"]+)"></script>\s*'
 old_tags={m.group(1):m.group(2) for l in oo if (m:=re.fullmatch(pattern,l))};new_tags={m.group(1):m.group(2) for l in nn if (m:=re.fullmatch(pattern,l))}
 assert not set(old_tags)-set(new_tags);added=set(new_tags)-set(old_tags);changed={f for f in old_tags if old_tags[f]!=new_tags[f]}
 assert added=={'arena-local-gamepads.js','tetrix-snake-local-duo.js','arena-gamepad-settings.js'} and changed=={'ortak.js','mini-oyunlar.js','tank-arena.js','guncelleme.js','menu.js','arena-tasarim.js','oyun-giris.js','gamepad.js'}
 assert [l for l in oo if not re.fullmatch(pattern,l)]==[l for l in nn if not re.fullmatch(pattern,l)],'unexpected inline or HTML delta'
 for f in changed-{'guncelleme.js'}:
  name=alias_map.get(f,f);matches=re.findall(r'<script src="'+re.escape(name)+r'\?[^\"]+"></script>',i);assert len(matches)==1,f
  i=once(i,matches[0],'<script src="'+name+'?'+new_tags[f]+'&arenaBuild=1461"></script>')
 for files,anchor in [(['arena-local-gamepads.js','tetrix-snake-local-duo.js'],'mini-oyunlar.js'),(['arena-gamepad-settings.js'],'menu-closed-1457.js')]:
  tags=''.join('<script src="'+f+'?'+new_tags[f]+'&arenaBuild=1461"></script>\n' for f in files)
  match=re.findall(r'<script src="'+re.escape(anchor)+r'\?[^\"]+"></script>',i);assert len(match)==1
  i=once(i,match[0],tags+match[0])
 assert i.count('ARENA_PLAY=true')==1 and 'ARENA_TEST=true' not in i and 'auth-closed-1457.js' in i and 'arena-billing-closed-1457.js' in i and 'arena-owner-boot-1457.js?v=1461' in i and 'guncelleme.js?v=20261223-rotation288' in i
 put('index.html',i.encode());put('arena-closed-1457.html',i.encode())
 put('arena-owner-boot-1457.js',once(pb('arena-owner-boot-1457.js'),b"build:1460,version:'1.0.301-closed-test'",b"build:1461,version:'1.0.302-closed-test'"))
 target={n for n in bset if not sig(n)}|set(changes)
 with zipfile.ZipFile(out,'w',allowZip64=False,compression=zipfile.ZIP_DEFLATED) as oz:
  for info in bz.infolist():
   if not sig(info.filename):oz.writestr(copy(info),changes.get(info.filename,bz.read(info.filename)))
  for n in sorted(set(changes)-bset):oz.writestr(n,changes[n])
 with zipfile.ZipFile(out) as oz:
  assert oz.testzip() is None and set(oz.namelist())==target
  changed={n for n in target if n not in bset or oz.read(n)!=bz.read(n)};assert changed<=set(changes)
  for n in ('base/resources.pb','base/dex/classes2.dex','base/dex/classes3.dex',P+'firebase-config.js',P+'auth-closed-1457.js',P+'arena-billing-closed-1457.js',P+'guncelleme.js',P+'arena-solo-market.js'):
   assert oz.read(n)==bz.read(n),n
  for f in actual-{'arena-tasarim.js','index.html','guncelleme.js'}:assert oz.read(P+f)==nb(f),f
  assert oz.read(P+'super-pati-closed-1457.html')==nb('super-pati.html') and oz.read(P+'tank-savasi-closed-1457.html')==nb('tank-savasi.html')
  print('Approved shared delta',len(actual),'files; exact unchanged closed privacy/auth/mediation/billing/updater/resources and native routes. Changed',len(changed),'entries.')
  print('DEX',sha(oz.read('base/dex/classes.dex')),'AAB',sha(out.read_bytes()))
  Path(str(out)+'.payload.sha256').write_text(''.join(sha(nb(f))+'  '+f+'\n' for f in sorted(actual)))
