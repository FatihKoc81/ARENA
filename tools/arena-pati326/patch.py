#!/usr/bin/env python3
"""Only the Pati campaign, cache keys and test app version change. Never deploy."""
import json,hashlib,struct,sys,zipfile,re
from pathlib import Path
from copy import copy
base,out=map(Path,sys.argv[1:3])
root=Path('tools/arena-pati326')
def one(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a))
 return s.replace(a,b)
def cache(s,name,new):
 pat=re.escape(name)+r'\?v=[A-Za-z0-9_-]+'
 found=re.findall(pat,s);assert len(found)==1,(name,found)
 print('Exact baseline cache key:',found[0])
 return one(s,found[0],name+'?v='+new)
def apply(s):
 for a,b in json.loads((root/'replacements.json').read_text()): s=one(s,a,b)
 return s
def manifest(data):
 a='1.0.325'.encode('utf-16le');b='1.0.326'.encode('utf-16le')
 old=struct.pack('<I',1486);new=struct.pack('<I',1487)
 assert data.count(a)==1 and data.count(old)==1
 off=8;found=False
 while off<len(data):
  typ,hdr,size=struct.unpack_from('<HHI',data,off);assert size>0
  if typ==0x0102 and old in data[off:off+size]:
   assert b'\x08\x00\x00\x10'+old in data[off:off+size];found=True
  off+=size
 assert found and off==len(data)
 return data.replace(old,new).replace(a,b)
def is_sig(n):return n.upper().startswith('META-INF/') and (n.upper().endswith(('.RSA','.DSA','.EC','.SF')) or n.upper()=='META-INF/MANIFEST.MF')
with zipfile.ZipFile(base) as z:
 p='assets/public/'
 pati=apply(z.read(p+'super-pati.html').decode())
 # Same patched source logic in both web and isolated Test APK.
 assert pati.count('const PATI_ROTA=')==1
 pati=one(pati,'pati-local-duo.js?v=pad322','pati-local-duo.js?v=pati326')
 changes={'AndroidManifest.xml':manifest(z.read('AndroidManifest.xml')),p+'super-pati.html':pati.encode(),p+'tank-arena.js':one(z.read(p+'tank-arena.js').decode(),'super-pati.html?v=pad322','super-pati.html?v=pati326').encode(),p+'pati-local-duo.js':one(z.read(p+'pati-local-duo.js').decode(),'super-pati.html?v=pad322','super-pati.html?v=pati326').encode(),p+'index.html':cache(z.read(p+'index.html').decode(),'tank-arena.js','pati326').encode(),p+'sw.js':one(z.read(p+'sw.js').decode(),'arena-adentitlement325','arena-pati326').encode(),p+'guncelleme.js':one(z.read(p+'guncelleme.js').decode(),'var TEST_BUILD = 1486;','var TEST_BUILD = 1487;').encode()}
 assert all(z.read(n)!=v for n,v in changes.items())
 with zipfile.ZipFile(out,'w',allowZip64=False) as o:
  for i in z.infolist():
   if not is_sig(i.filename):o.writestr(copy(i),changes.get(i.filename,z.read(i.filename)))
 with zipfile.ZipFile(out) as o:
  assert o.testzip() is None
  assert set(o.namelist())=={n for n in z.namelist() if not is_sig(n)}
  assert {n for n in o.namelist() if o.read(n)!=z.read(n)}==set(changes)
  assert all(o.read(n)==z.read(n) for n in o.namelist() if n.endswith('.dex') or n.startswith('lib/'))
  Path('packaged-pati326.html').write_bytes(o.read(p+'super-pati.html'))
 print('PASS only Pati campaign and cache/version changed; native, monetization, all other games and assets unchanged.')
