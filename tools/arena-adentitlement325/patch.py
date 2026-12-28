#!/usr/bin/env python3
"""Isolated Test325 from exact Test324: read-only entitlement diagnosis/retry, no native or game changes."""
import hashlib,re,struct,sys,zipfile
from pathlib import Path
from copy import copy
base=Path(sys.argv[1]);out=Path(sys.argv[2]);root=Path('tools/arena-adentitlement325')
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(base.read_bytes())=='4745df3b013fccf2e017b4dad4b096e89c00710204638d6ba72e92419fe5f94d'
expected={
  "AndroidManifest.xml": "0a4ead0865df853093316aa8082d6e076b4ed2accc06a25509ece66c3e77f3d4",
  "assets/public/arena-billing-license.js": "bd53ef52599b6ce2d190df66feb4bf2da11d618e11b71760312c660c3a071260",
  "assets/public/ads.js": "6993cc4fd44845f749b0e12446422b2ad83c18f8acb26c210052d1bc81432e4f",
  "assets/public/index.html": "7576c937e03343f43221d5f3512736066058f22f3106c541c6c00d7622ec19b0",
  "assets/public/sw.js": "1e75ec7fad94cb2fb4eb9e177d9711bfe565eb83bd624543ab54fb21ad0d245e",
  "assets/public/guncelleme.js": "5e9e8081e44286cbed7d488b69fa620f65dc6a90046683eba5c51cc1ae7d831d",
  "assets/public/arena-gamepad-settings.js": "b8371d1d76b48f25bdeaf1b02c3e50734c3dffb68bc9d92b8f01ac4ee51307ca"
}
def one(s,a,b):
 assert s.count(a)==1,(a,s.count(a))
 return s.replace(a,b)
def manifest(data):
 a='1.0.324'.encode('utf-16le');b='1.0.325'.encode('utf-16le')
 assert data.count(a)==1
 old=struct.pack('<I',1485);new=struct.pack('<I',1486); assert data.count(old)==1
 off=8;found=False
 while off<len(data):
  typ,hdr,size=struct.unpack_from('<HHI',data,off);assert size>0
  if typ==0x0102 and old in data[off:off+size]:
   node=data[off:off+size];assert b'\x08\x00\x00\x10'+old in node;found=True
  off+=size
 assert found and off==len(data)
 return data.replace(old,new).replace(a,b)
def is_sig(n):return n.upper().startswith('META-INF/') and (n.upper().endswith(('.RSA','.DSA','.EC','.SF')) or n.upper()=='META-INF/MANIFEST.MF')
with zipfile.ZipFile(base) as z:
 for n,h in expected.items():assert sha(z.read(n))==h,n
 p='assets/public/'
 ads=(root/'ads.js').read_bytes();bills=(root/'arena-billing-license.js').read_bytes()
 assert set(re.findall(rb'ca-app-pub-[0-9]+/[0-9]+',ads))=={b'ca-app-pub-3940256099942544/5224354917',b'ca-app-pub-3940256099942544/1033173712'}
 idx=z.read(p+'index.html').decode()
 idx=one(idx,'arena-billing-license.js?v=324','arena-billing-license.js?v=325')
 idx=one(idx,'ads.js?v=adstatus324','ads.js?v=adentitlement325')
 changes={'AndroidManifest.xml':manifest(z.read('AndroidManifest.xml')),p+'ads.js':ads,p+'arena-billing-license.js':bills,p+'index.html':idx.encode(),p+'sw.js':one(z.read(p+'sw.js').decode(),'arena-adstatus324','arena-adentitlement325').encode(),p+'guncelleme.js':one(z.read(p+'guncelleme.js').decode(),'var TEST_BUILD = 1485;','var TEST_BUILD = 1486;').encode()}
 assert all(z.read(n)!=v for n,v in changes.items())
 with zipfile.ZipFile(out,'w',allowZip64=False) as o:
  for i in z.infolist():
   if not is_sig(i.filename):o.writestr(copy(i),changes.get(i.filename,z.read(i.filename)))
 with zipfile.ZipFile(out) as o:
  assert o.testzip() is None
  assert set(o.namelist())=={n for n in z.namelist() if not is_sig(n)}
  assert {n for n in o.namelist() if o.read(n)!=z.read(n)}==set(changes)
  assert all(o.read(n)==z.read(n) for n in o.namelist() if n.endswith('.dex') or n.startswith('lib/'))
  # No game/market/consent/native/settings changes, no server deployment.
  folder=Path('packaged-tests325');folder.mkdir(exist_ok=True)
  for n in ['ads.js','arena-billing-license.js','ekonomi.js','arena-gamepad-settings.js']:(folder/n).write_bytes(o.read(p+n))
 print('PASS exact 324 baseline; only test entitlement JS/cache/version changed; no game/native/other resources changed.')
