#!/usr/bin/env python3
"""Apply only allowlisted exact user-facing assets from verified signed Test288."""
import hashlib,sys,zipfile,pathlib
root=pathlib.Path("android/app/src/main/assets/public")
src=pathlib.Path(sys.argv[1])
def h(b): return hashlib.sha256(b).hexdigest()
assert h(src.read_bytes())=="299282f780038471860658bfe660445086f966a1877464bd5a3bc6dc16b5a549"
allow={
"arena-tasarim.js":"82e71eef60020d78b92fe23df9722f6940d9c46aa765fb0c5df2e17000e042fa",
"assets/tasarim/gezinme5.webp":"3058157805c15f6be5777d2b3879cbea2a8c3863c5a927d06eba75a493fd34d7",
"index.html":"da092642ecc9be6819a0af12cebf875a7db16de5ea0f9b7533784a2bbd2cd7d7",
"menu.js":"552021eda9f506820b9b2275e2bbe051234f5a77db6770fdf4da3d25c61d570f",
"oyun-giris.js":"351936b703a65666c1e1f2c42c146d31e9995a52bf36748338f159d177f38e85",
"super-pati.html":"0e82ff7437d17504c0ef0bab2d6bae0904c645e78634df5bd8b952d57492dc89",
"tank-arena.js":"95aaf8bd3c0517c24ebb27b0a723c25cfe88f2b9348af2ccc597cbc53b93e7e6",
"tank-savasi.html":"7e549ec3fbfa5c6335cbac1740083136e3ffc84a1cc52b9e52372e7ac80209b3"}
def one(s,a,b):
 assert s.count(a)==1,(a,s.count(a))
 return s.replace(a,b)
with zipfile.ZipFile(src) as z:
 for n,digest in allow.items():
  b=z.read("assets/public/"+n);assert h(b)==digest,n
  (root/n).write_bytes(b)
 # Keep official Play billing, ad consent, auth providers/updater and separate solo game.
 html=(root/"index.html").read_text()
 html=one(html,"window.ARENA_PLAY=true;window.ARENA_TEST=true;","window.ARENA_PLAY=true;")
 html=one(html,'<script src="arena-billing-license.js"></script></head>','<script src="arena-solo-market.js"></script><script src="arena-billing-license.js"></script></head>')
 (root/"index.html").write_text(html)
 # Native Play account login has no direct APK action. Preserve original account auth.
 auth=(root/"auth.js").read_text()
 auth=one(auth,'</button></div><button class="gk-gunc" id="arUpdate" type="button">⬇ ARENA Güncelle</button>\';}', '</button></div>\';}')
 (root/"auth.js").write_text(auth)
 # Prevent overlay's visible top + entry from ever silently reverting to placeholder.
 nav=(root/"arena-tasarim.js").read_text()
 nav=one(nav,"if(k==='market'&&window.Ekonomi&&typeof Ekonomi.dukkan==='function')return Ekonomi.dukkan();","if(k==='market'){if(window.Ekonomi&&typeof Ekonomi.dukkan==='function')return Ekonomi.dukkan();alert('ARENA 1451 · Market arayüzü yüklenemedi (market_ui_missing). Satın alma kapalı.');return;}")
 (root/"arena-tasarim.js").write_text(nav)
print("Exact Test288 UI parity: 8 allowlisted assets; Play billing/auth/update preserved.")
