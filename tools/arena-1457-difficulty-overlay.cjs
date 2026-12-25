// Apply only the reviewed shared difficulty changes after exact Test288 assets are copied.
const fs=require('node:fs');
const f='android/app/src/main/assets/public/oyun-giris.js';
let s=fs.readFileSync(f,'utf8');
function one(a,b){if(s.split(a).length!==2)throw Error('Difficulty patch anchor mismatch');s=s.replace(a,()=>b);}
const oldCss="      \"#ogEkran .zr-sec{display:flex;gap:6px;width:min(92%,420px);padding:5px;border-radius:999px;background:#0009;border:1px solid #ffffff26}\" +\n      \"#ogEkran .zr-b{flex:1;min-width:0;height:min(9.5vw,40px);border-radius:999px;border:0;background:transparent;color:#cfd8f0;font:800 min(3.3vw,14px)/1 system-ui;white-space:nowrap}\" +",newCss="      // Explicit wrapper width prevents the centered flex child shrinking to intrinsic button text size.\n      \"#ogEkran .og-zr{width:min(92%,420px);max-width:100%;min-width:0;box-sizing:border-box}\" +\n      \"#ogEkran .zr-sec{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch;gap:clamp(2px,1.4vw,6px);width:100%;box-sizing:border-box;padding:5px;border-radius:999px;background:#0009;border:1px solid #ffffff26}\" +\n      \"#ogEkran .zr-b{display:flex;align-items:center;justify-content:center;min-width:0;min-height:min(9.5vw,40px);height:auto;box-sizing:border-box;border-radius:999px;border:0;background:transparent;color:#cfd8f0;font:800 min(3.3vw,14px)/1.15 system-ui;padding:4px 2px;text-align:center;white-space:normal;overflow-wrap:anywhere}\" +";
const oldWrap="    var zr = window.ArenaZorluk && window.ArenaZorluk.var(sec) ? '<div><div class=\"og-zr-baslik\">ZORLUK</div>' + window.ArenaZorluk.html(sec) + \"</div>\" : \"\";",newWrap="    var zr = window.ArenaZorluk && window.ArenaZorluk.var(sec) ? '<div class=\"og-zr\"><div class=\"og-zr-baslik\">ZORLUK</div>' + window.ArenaZorluk.html(sec) + \"</div>\" : \"\";";
one(oldCss,newCss);one(oldWrap,newWrap);
fs.writeFileSync(f,s);
console.log('Exact shared difficulty overlay applied to Test288 source.');
