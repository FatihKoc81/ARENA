/* bulmaca-ek.js — Strateji Oyunları: Ok Labirenti (okbulmaca) ve Blok Kaydır (blokKaydir), sahip 2026-12-03 görselleri.
   İkisi de tam ekran, kaydırmasız; gamepad/klavye: yön tuşları seçer, Enter/A uygular, Escape/B geri. */
(function (W) {
  "use strict";
  var D = W.document, prev = W.ArenaMiniOyunlar, root = null, aktif = null, tusDinle = null;
  function oku(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : x; } catch (e) { return v; } }
  function yaz(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function rng(seed) { var a = seed >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var CSS = [
    "#bek{position:fixed;inset:0;z-index:100150;display:flex;flex-direction:column;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;font-family:system-ui,-apple-system,Roboto,sans-serif;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}",
    "#bek *{box-sizing:border-box}#bek button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    "#bek.ok{background:#fff;color:#10143a}",
    "#bek .okust{display:flex;align-items:center;gap:12px;padding:14px 16px 10px;flex:none}",
    "#bek .yb{width:48px;height:48px;border-radius:50%;border:0;background:#cfd3f3;color:#3a3f74;display:grid;place-items:center;flex:none}#bek .yb svg{width:24px;height:24px}#bek .yb:focus-visible,#bek .bkb:focus-visible{outline:3px solid #f0a020;outline-offset:2px}",
    "#bek .kalpler{flex:1;text-align:center;font-size:30px;letter-spacing:2px;color:#f0405a;margin-right:4px;line-height:1}#bek .kalpler i{font-style:normal;color:#e3e5f0}",
    "#bek .ilerle{height:6px;margin:4px 18px 0;border-radius:6px;background:#eef0f8;flex:none;overflow:hidden}#bek .ilerle b{display:block;height:100%;width:0;background:#8b93e0;border-radius:6px;transition:width .3s}",
    "#bek .okalan{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:12px 10px 80px;position:relative;overflow:hidden}",
    "#bek .okalan svg{width:100%;height:100%;max-width:100%;max-height:100%;overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent}#bek .okg{cursor:pointer;transition:transform .42s cubic-bezier(.5,0,.9,.4),opacity .42s}#bek .okg.git{pointer-events:none}#bek .okg.git .cz{stroke:#5866e8}#bek .okg.git polygon{fill:#5866e8;stroke:#5866e8}#bek .okg.hata .cz{stroke:#f0405a}#bek .okg.hata polygon{fill:#f0405a}#bek .okg.odak .cz{stroke:#5866e8}#bek .okg.odak polygon{fill:#5866e8}#bek .okg:focus{outline:none}#bek .okg:focus-visible .cz{stroke:#5967df;stroke-width:.15}",
    "#bek .okmeta{display:flex;align-items:center;gap:8px;padding:0 18px 6px;color:#3a3f74;font-size:13px;font-weight:700;flex:none}#bek .okmeta span:first-child{flex:1}#bek .ok-preview{stroke:#6874d8;stroke-width:.075;stroke-dasharray:.18 .16;stroke-linecap:round;opacity:.85;pointer-events:none}#bek .okg.hazir .cz{stroke:#5967df}#bek .okg.hazir polygon{fill:#5967df;stroke:#5967df}#bek .ok-impact{pointer-events:none;stroke:#f0405a;stroke-width:.12;fill:none;transform-box:fill-box;transform-origin:center;animation:okImpact .38s ease-out both}@keyframes okImpact{0%{opacity:1;transform:scale(.4)}100%{opacity:0;transform:scale(1.8)}}#bek .okg.carpti .cz{stroke:#f0405a;stroke-width:.15}#bek .okg.carpti polygon{fill:#f0405a;stroke:#f0405a}@media(prefers-reduced-motion:reduce){#bek .ok-impact{animation:none}#bek .okg{transition:none}}#bek .izgara{position:absolute;right:18px;bottom:calc(14px + env(safe-area-inset-bottom));width:48px;height:48px;font-size:25px;font-weight:800}#bek .izgara.on{background:#8b93e0;color:#fff}",
    "#bek.ok .okg .cz{opacity:0}#bek.ok .okg .czround{pointer-events:none}#bek.ok .okg.git .cz,#bek.ok .okg[data-colliding] .cz{opacity:1}#bek.ok .okg.git .czround,#bek.ok .okg[data-colliding] .czround{display:none}#bek.ok .okg.hata .czround,#bek.ok .okg.carpti .czround{stroke:#f0405a}#bek.ok .okg.hazir .czround,#bek.ok .okg.odak .czround,#bek.ok .okg:focus-visible .czround{stroke:#5967df}",
    "#bek .okust .yb[data-a=geri],#bek .bkgeri{position:relative;z-index:6}#bek .bkgeri{position:absolute}",
    "#bek .son{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:#0008}",
    "#bek .son>div{width:min(86vw,340px);border-radius:22px;padding:22px 18px;text-align:center;display:flex;flex-direction:column;gap:12px;box-shadow:0 10px 30px #0006}",
    "#bek.ok .son>div{background:#fff;color:#10143a}#bek .son h3{margin:0;font-size:24px}#bek .son p{margin:0;font-size:15px;opacity:.8}",
    "#bek .son button{height:50px;border-radius:14px;border:0;font-size:17px;font-weight:800}#bek.ok .son button{background:#5866e8;color:#fff}#bek.ok .son button.ik{background:#e6e8f6;color:#3a3f74}",
    "#bek.bk{background:linear-gradient(90deg,#ffffff05,#9e5d1412 36%,#fff2b808 73%,#915c2b0e),repeating-linear-gradient(90deg,#aa843c 0 1px,#a78138 1px 3px,#ad873d 3px 4px,#9f7832 4px 5px,#b18a40 5px 8px,#a58038 8px 11px,#ae883e 11px 14px);color:#fff}",
    "#bek .bkic{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:10px 14px}",
    "#bek .bkbas{width:var(--bw);display:grid;grid-template-columns:52px 1fr 52px;align-items:center;padding:10px 12px;border-radius:12px;background:#6a491e;box-shadow:inset 0 2px 5px #211207aa,0 2px 0 #c7ad6f,inset 0 -2px 0 #0003;text-align:center}",
    "#bek .bkbas small{display:block;font-size:calc(var(--bw) * .045);font-weight:700}#bek .bkbas b{display:block;font-size:calc(var(--bw) * .1);line-height:1.05}#bek .bkbas em{display:block;font-style:normal;font-size:calc(var(--bw) * .042);font-weight:700}",
    "#bek .ok2{width:46px;height:46px;border-radius:50%;border:3px solid #fff;background:none;color:#fff;font-size:24px;font-weight:900;line-height:1;display:grid;place-items:center;justify-self:center}#bek .ok2:disabled{opacity:.3}",
    "#bek .tah{position:relative;width:var(--bw);height:var(--bw);border-radius:7px;background:#6a491e;box-shadow:inset 0 2px 5px #321a0b9c,inset 2px 0 0 #d2a05b,inset -2px 0 0 #a86e30,inset 0 -2px 0 #e0b773,0 2px 0 #ffffff55;padding:6px}",
    "#bek .tah .ic{position:relative;width:100%;height:100%;background:#6a491e;box-shadow:inset 0 1px 3px #29190c88,inset 0 -1px 2px #f2c17033}",
    "#bek .cikis{position:absolute;left:100%;background:#6a491e;box-shadow:inset 0 1px 2px #42230b9c,inset 0 -1px 0 #d8a35d;z-index:0;pointer-events:none}",
    "#bek .blk{position:absolute;border-radius:4px;touch-action:none;box-shadow:inset 0 2px 1px #ffe5a4a8,inset 2px 0 0 #ffd17680,inset -2px -2px 1px #a95316a0,0 2px 2px #3d210b9c;transition:left .12s,top .12s}",
    "#bek .blk.y{background:linear-gradient(180deg,#ffbd3427,#b7721b17),repeating-linear-gradient(0deg,#df7b02 0 1px,#e47d01 1px 3px,#e67e01 3px 5px,#d77400 5px 6px,#ef8a03 6px 9px,#e27b01 9px 12px)}",
    "#bek .blk.d{background:linear-gradient(90deg,#ffbd3427,#b7721b17),repeating-linear-gradient(90deg,#df7b02 0 1px,#e47d01 1px 3px,#e67e01 3px 5px,#d77400 5px 6px,#ef8a03 6px 9px,#e27b01 9px 12px)}",
    "#bek .blk.k{background:linear-gradient(180deg,#ff351b12,#a700000b),repeating-linear-gradient(0deg,#db0000 0 1px,#dc0700 1px 3px,#e30600 3px 5px,#d40000 5px 6px,#e90a00 6px 9px,#de0200 9px 12px);box-shadow:inset 0 2px 1px #ff8574c0,inset 2px 0 0 #ff726280,inset -2px -2px 1px #ad0a079c,0 2px 2px #3d210b9c}",
    "#bek .blk.tut{transition:none;filter:brightness(1.08)}#bek .blk.ipu{box-shadow:0 0 0 4px #fff,0 0 16px 4px #fff8}#bek .blk.odak{box-shadow:0 0 0 4px #ffe14d,0 0 14px 4px #ffe14d99}",
    "#bek .bkalt{width:var(--bw);display:grid;grid-template-columns:repeat(4,1fr);gap:4%}",
    "#bek .bkb{height:calc(var(--bw) * .15);max-height:64px;border-radius:10px;border:2px solid #6b4a24;background:repeating-linear-gradient(90deg,#a78138 0 2px,#ad873d 2px 5px,#a88239 5px 8px);color:#fff;font-size:calc(var(--bw) * .07);font-weight:900;display:grid;place-items:center;position:relative;box-shadow:inset 0 2px 0 #ffffff44}#bek .bkb:disabled{opacity:.45}#bek .bkb sup{position:absolute;top:4px;right:8px;font-size:13px;background:#6b4a24;border-radius:9px;padding:1px 6px}",
    "#bek.bk .son>div{background:linear-gradient(#7a4f22,#5c3a18);color:#fff;border:3px solid #c59b52}#bek.bk .son button{background:#ee8c1f;color:#fff}#bek.bk .son button.ik{background:#c59b52}",
    "#bek .bkgeri{position:absolute;left:12px;top:calc(10px + env(safe-area-inset-top));width:44px;height:44px;border-radius:50%;border:2px solid #fff9;background:#0003;color:#fff;font-size:24px;z-index:6}"
  ].join("\n");
  function css() { if (D.getElementById("bek-css")) return; var st = D.createElement("style"); st.id = "bek-css"; st.textContent = CSS; D.head.appendChild(st); }
  var SVG_GERI = '<svg viewBox="0 0 24 24"><path d="M17 4 6 12l11 8z" fill="currentColor"/></svg>';
  var SVG_YENI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12a7 7 0 1 0 2.3-5.2"/><path d="M5 4v4h4"/></svg>';
  function kok(cls) {
    css();
    if (!root) { root = D.createElement("div"); root.id = "bek"; D.body.appendChild(root); }
    root.className = cls; root.style.display = "flex"; root.innerHTML = "";
    return root;
  }
  function kapat() {
    if(aktif&&aktif.cancelGesture)aktif.cancelGesture();
    if (root) { root.style.display = "none"; root.innerHTML = ""; }
    aktif = null;
    try { if (W.ArenaDunyayaDon) W.ArenaDunyayaDon(); } catch (e) {}
    try { W.dispatchEvent(new Event("arena:game-close")); } catch (e) {}
  }
  function acik() { return !!(root && root.style.display !== "none" && aktif); }
  D.addEventListener("keydown", function (e) { if (acik() && aktif.tus) aktif.tus(e); }, true);

  // =============================================================== OK LABİRENTİ
  var YON = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  // Tahtayı kıvrımlı oklarla neredeyse tamamen doldurur; açgözlü çözümle kilitlenen okları ters çevirir,
  // olmazsa böler/çıkarır. Çıkarma tekdüze olduğundan (ok kalkınca yol yalnız açılır) sonuç her zaman çözülebilir.
  function okUret(C, R, seed) {
    var r = rng(seed), N = C * R, dolu = new Int16Array(N).fill(-1), oklar = [], sira = [], i, j, t;
    for (i = 0; i < N; i++) sira.push(i);
    for (i = N - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = sira[i]; sira[i] = sira[j]; sira[j] = t; }
    function kom(q, d) { var y = Math.floor(q / C) + YON[d][0], x = (q % C) + YON[d][1]; return y < 0 || y >= R || x < 0 || x >= C ? -1 : y * C + x; }
    sira.forEach(function (bas) {
      if (dolu[bas] >= 0) return;
      var yol = [bas], hedef = 4 + Math.floor(r() * 16), d = Math.floor(r() * 4), id = oklar.length; dolu[bas] = id;
      while (yol.length < hedef) {
        var son = yol[yol.length - 1], sec = [];
        if (r() < 0.38 || kom(son, d) < 0 || dolu[kom(son, d)] >= 0) sec = r() < 0.5 ? [(d + 1) % 4, (d + 3) % 4, d] : [(d + 3) % 4, (d + 1) % 4, d]; else sec = [d];
        var n = -1;
        for (var k = 0; k < sec.length; k++) { var m = kom(son, sec[k]); if (m >= 0 && dolu[m] < 0) { n = m; d = sec[k]; break; } }
        if (n < 0) break;
        yol.push(n); dolu[n] = id;
      }
      if (yol.length < 2) { dolu[bas] = -1; return; }
      oklar.push(yol);
    });
    function yon(ok) { var a = ok[ok.length - 2], b = ok[ok.length - 1]; return [Math.floor(b / C) - Math.floor(a / C), (b % C) - (a % C)]; }
    function acikMi(i, dl) { var ok = oklar[i], v = yon(ok), b = ok[ok.length - 1], y = Math.floor(b / C) + v[0], x = (b % C) + v[1]; while (y >= 0 && y < R && x >= 0 && x < C) { if (dl[y * C + x] >= 0) return false; y += v[0]; x += v[1]; } return true; }
    function coz() {
      var dl = new Int16Array(N).fill(-1), kal = [];
      oklar.forEach(function (ok, i) { if (ok) { kal.push(i); ok.forEach(function (q) { dl[q] = i; }); } });
      var degisti = true;
      while (degisti) { degisti = false; kal = kal.filter(function (i) { if (acikMi(i, dl)) { oklar[i].forEach(function (q) { dl[q] = -1; }); degisti = true; return false; } return true; }); }
      return kal;
    }
    var TUR = 40 * oklar.length + 2000;
    for (var tur = 0; tur < TUR; tur++) {
      var kal = coz(); if (!kal.length) break;
      var i2 = kal[Math.floor(r() * kal.length)], ok = oklar[i2], z = r();
      if (z < 0.9) { ok.reverse(); if (coz().length > kal.length && r() < 0.9) ok.reverse(); }
      else if (ok.length >= 4 && (z < 0.97 || tur < TUR * 0.8)) { var c = 2 + Math.floor(r() * (ok.length - 3)); oklar.push(ok.slice(c)); oklar[i2] = ok.slice(0, c); }
      else if (tur > TUR * 0.6) oklar[i2] = null;
    }
    // son güvence: hâlâ kilitli olanları çıkar
    coz().forEach(function (i) { oklar[i] = null; });
    return oklar.filter(Boolean);
  }
  var OK_MAX=1000, OK_AD=["Kolay","Orta","Zor","Çok zor"];
  function okMod() { return W.ArenaZorluk ? W.ArenaZorluk.al("okbulmaca") : Math.max(1,Math.min(4,Number(oku("arenaZorluk_okbulmaca",2))||2)); }
  function okSeviye(m) {
    var key="arenaOkLabSeviye_v2_"+m, n=Number(oku(key,0));
    if (!(n>=1)) {
      // Legacy had one shared progress counter; preserve the existing selected difficulty, not fabricate wins for the other three.
      var legacyMode=Number(oku("arenaOkLabLegacyMode_v2",0));
      if (!(legacyMode>=1 && legacyMode<=4)) { legacyMode=okMod(); yaz("arenaOkLabLegacyMode_v2",legacyMode); }
      n=legacyMode===m?Number(oku("arenaOkLabSeviye",1))||1:1;
      yaz(key,n);
    }
    return Math.max(1,Math.floor(n));
  }
  function okKampanyaLegacy(m,level) {
    level=Math.max(1,Math.min(OK_MAX,Math.floor(level)||1));
    m=Math.max(1,Math.min(4,Math.floor(m)||2));
    var tier=Math.floor((level-1)/100), C=8+4*(m-1)+tier, R=C+1, N=C*R, rand=rng((level*3571+m*2654435761)>>>0),
      board=new Int16Array(N).fill(-1), paths=[], turns=0, density=0, target=3+Math.floor((m-1)/2)+Math.floor(tier/3);
    function step(q,d) { var y=Math.floor(q/C)+YON[d][0],x=q%C+YON[d][1]; return y<0||y>=R||x<0||x>=C?-1:y*C+x; }
    // Reverse insertion certificate: each newly constructed head has an unobstructed
    // ray against existing paths. Removing from last to first is therefore always legal.
    // Fit an original, nearly square motif with rounded corners; board dimensions do not depend on device size.
    var mask=new Uint8Array(N);
    for(var q=0;q<N;q++){
      var x=q%C,y=Math.floor(q/C),edge=Math.min(x,C-1-x)+Math.min(y,R-1-y);
      mask[q]=edge>=1?1:0;
    }
    for(var pass=0;pass<N;pass++){
      var candidates=[];
      for(var q2=0;q2<N;q2++) if(mask[q2]&&board[q2]<0) for(var d=0;d<4;d++){
        var back=step(q2,(d+2)%4);if(back<0||!mask[back]||board[back]>=0)continue;
        var ray=step(q2,d),free=true;while(ray>=0){if(board[ray]>=0){free=false;break;}ray=step(ray,d);}
        if(free)candidates.push([q2,back,d]);
      }
      if(!candidates.length)break;
      var pick=candidates[Math.floor(rand()*candidates.length)];
      function depth(candidate){var q=candidate[0],x=q%C,y=Math.floor(q/C);return Math.min(x,C-1-x,y,R-1-y);}
      for(var trial=0;trial<5;trial++){var alt=candidates[Math.floor(rand()*candidates.length)];if(depth(alt)>depth(pick))pick=alt;}
      var head=pick[0],tail=pick[1],dir=(pick[2]+2)%4, k=paths.length, path=[head,tail];
      board[head]=board[tail]=k;
      var len=target+Math.floor(rand()*(target+1));
      while(path.length<len){
        var opts=[];
        for(var d2=0;d2<4;d2++){var next=step(tail,d2);if(next<0||!mask[next]||board[next]>=0)continue;
          // Avoid bending into this arrow's exits (and do not let it intersect its own head ray).
          var hx=head%C,hy=Math.floor(head/C),nx=next%C,ny=Math.floor(next/C),v=YON[pick[2]];
          if((v[0]===0&&ny===hy&&(nx-hx)*v[1]>0)||(v[1]===0&&nx===hx&&(ny-hy)*v[0]>0))continue;
          opts.push([next,d2]);if(d2!==dir&&rand()<.68)opts.push([next,d2]);
        }
        if(!opts.length)break;
        var choice=opts[Math.floor(rand()*opts.length)];if(choice[1]!==dir)turns++;
        tail=choice[0];dir=choice[1];path.push(tail);board[tail]=k;
      }
      density+=path.length;paths.push(path.reverse());
    }
    return {C:C,R:R,oklar:paths,solution:paths.map(function(_,i){return i;}).reverse(),turns:turns,density:density,tier:tier};
  }
  // Original reverse-insertion construction. Each new head's straight escape
  // ray is empty against earlier paths; the path itself never enters that ray.
  // Therefore reverse insertion order solves every level without guessing.
  function okKampanya(m,level) {
    level=Math.max(1,Math.min(OK_MAX,Math.floor(level)||1));
    m=Math.max(1,Math.min(4,Math.floor(m)||2));
    var tier=Math.floor((level-1)/100), early=level<=4?0:level<=12?1:level<=24?2:4,
      C=8+early+3*(m-1)+tier,R=C+Math.max(2,Math.round(C*.27)),N=C*R,
      rand=rng((level*3571+m*2654435761+317*714025)>>>0),
      board=new Int16Array(N).fill(-1),mask=new Uint8Array(N),paths=[],turns=0,density=0,
      bendPaths=0,largePaths=0,free=new Uint8Array(N*4);
    function step(q,d){var y=Math.floor(q/C)+YON[d][0],x=q%C+YON[d][1];return y<0||y>=R||x<0||x>=C?-1:y*C+x;}
    for(var q=0;q<N;q++){var x=q%C,y=Math.floor(q/C);mask[q]=Math.min(x,C-1-x)+Math.min(y,R-1-y)>=1?1:0;}
    function rays(){
      for(var y=0;y<R;y++){var clear=1;for(var x=0;x<C;x++){var q=y*C+x;free[q*4+3]=clear;if(board[q]>=0)clear=0;}
        clear=1;for(var x=C-1;x>=0;x--){var q=y*C+x;free[q*4+1]=clear;if(board[q]>=0)clear=0;}}
      for(var x=0;x<C;x++){var clear=1;for(var y=0;y<R;y++){var q=y*C+x;free[q*4]=clear;if(board[q]>=0)clear=0;}
        clear=1;for(var y=R-1;y>=0;y--){var q=y*C+x;free[q*4+2]=clear;if(board[q]>=0)clear=0;}}
    }
    function grow(pick,limit){
      var head=pick[0],tail=pick[1],dir=(pick[2]+2)%4,run=1,path=[head,tail],used=new Set(path),bend=0,
          hx=head%C,hy=Math.floor(head/C),v=YON[pick[2]];
      function allowed(next){if(next<0||!mask[next]||board[next]>=0||used.has(next))return false;var nx=next%C,ny=Math.floor(next/C);return !((v[0]===0&&ny===hy&&(nx-hx)*v[1]>0)||(v[1]===0&&nx===hx&&(ny-hy)*v[0]>0));}
      while(path.length<limit){
        var best=-1,bs=-1,bd=-1;
        for(var d=0;d<4;d++){var n=step(tail,d);if(!allowed(n))continue;
          var exit=0;for(var k=0;k<4;k++)if(allowed(step(n,k)))exit++;
          // Vary 1–3 cell straight runs and favor a useful turn, keeping
          // an alternate exit for the next step. No loop or crossing.
          var score=rand()*2.1 + (d!==dir?(run>=2?1.35:.48):run===1?.65:run>=4?-1.6:0) + Math.min(exit,2)*.4;
          if(exit===0&&path.length+1<limit)score-=2.2;
          if(score>bs||best<0){best=n;bs=score;bd=d;}
        }
        if(best<0)break;
        if(bd!==dir){bend++;run=1;}else run++;
        dir=bd;tail=best;used.add(tail);path.push(tail);
      }
      // Avoid isolated holes; reward varied long bent arrows early, not
      // endless single-line strips. Later passes naturally fill fragments.
      var orphan=0;path.forEach(function(cell){for(var d=0;d<4;d++){var n=step(cell,d);if(!allowed(n))continue;var any=false;for(var k=0;k<4;k++)if(allowed(step(n,k))){any=true;break;}if(!any)orphan++;}});
      var depth=Math.min(hx,C-1-hx,hy,R-1-hy);
      return {path:path,bend:bend,score:path.length*1.4+bend*1.12-orphan*.22+depth*.24+rand()*.75};
    }
    for(var pass=0;pass<N;pass++){
      rays();var candidates=[];
      for(var q2=0;q2<N;q2++)if(mask[q2]&&board[q2]<0)for(var d=0;d<4;d++){if(!free[q2*4+d])continue;var back=step(q2,(d+2)%4);if(back>=0&&mask[back]&&board[back]<0)candidates.push([q2,back,d]);}
      if(!candidates.length)break;
      var longMode=rand()>.19&&density<N*.76;
      var limit=longMode?7+Math.floor(rand()*(7+Math.floor((m-1)*1.5)+Math.floor(tier*.5))):2+Math.floor(rand()*5),best=null;
      for(var trial=0;trial<Math.min(9,candidates.length);trial++){
        var cand=candidates[Math.floor(rand()*candidates.length)],g=grow(cand,limit);
        if(!best||g.score>best.score)best=g;
      }
      var path=best.path.reverse(),id=paths.length;path.forEach(function(cell){board[cell]=id;});paths.push(path);
      density+=path.length;turns+=best.bend;if(best.bend>=2)bendPaths++;if(path.length>=7)largePaths++;
    }
    // Fill otherwise isolated empty pockets by adding original orthogonal
    // detours to already certified paths. No added cell may enter that path's
    // own ray or a later insertion's ray (those must exit before it).
    var rayOwner=new Int16Array(N).fill(-1);
    paths.forEach(function(p,i){var a=p[p.length-2],h=p[p.length-1],dx=h%C-a%C,dy=Math.floor(h/C)-Math.floor(a/C),dir=dy<0?0:dx>0?1:dy>0?2:3;for(var q=step(h,dir);q>=0;q=step(q,dir))rayOwner[q]=Math.max(rayOwner[q],i);});
    function canFill(q,i){return q>=0&&mask[q]&&board[q]<0&&rayOwner[q]<i;}
    var changed=true,cap=18+3*m+tier;
    for(var sweep=0;changed&&sweep<12;sweep++){
      changed=false;
      for(var i=paths.length-1;i>=0;i--){
        var p=paths[i];if(p.length>=cap)continue;
        var options=[];for(var d=0;d<4;d++){var q=step(p[0],d);if(canFill(q,i))options.push(q);}
        if(options.length){var q=options[Math.floor(rand()*options.length)];p.unshift(q);board[q]=i;changed=true;continue;}
        if(p.length+2>cap)continue;
        for(var j=0;j<p.length-2&&p.length+2<=cap;j++){
          var u=p[j],v=p[j+1],dx=v%C-u%C,dy=Math.floor(v/C)-Math.floor(u/C),ed=dy<0?0:dx>0?1:dy>0?2:3,side=rand()<.5?(ed+1)%4:(ed+3)%4;
          for(var attempt=0;attempt<2;attempt++,side=(side+2)%4){var x=step(u,side),y=step(v,side);if(canFill(x,i)&&canFill(y,i)){p.splice(j+1,0,x,y);board[x]=board[y]=i;changed=true;break;}}
          if(changed&&p.length>=cap)break;
        }
      }
    }
    density=turns=bendPaths=largePaths=0;
    paths.forEach(function(p){density+=p.length;var t=0,last=-1;for(var j=1;j<p.length;j++){var a=p[j-1],b=p[j],dx=b%C-a%C,dy=Math.floor(b/C)-Math.floor(a/C),d=dy<0?0:dx>0?1:dy>0?2:3;if(last>=0&&d!==last)t++;last=d;}turns+=t;if(t>=2)bendPaths++;if(p.length>=7)largePaths++;});
    return {C:C,R:R,oklar:paths,solution:paths.map(function(_,i){return i;}).reverse(),turns:turns,density:density,tier:tier,bendPaths:bendPaths,largePaths:largePaths};
  }
  function okKayit(o) {
    if(o.bitti)return;
    yaz("arenaOkLabPartial_v2_"+o.mod,JSON.stringify({sev:o.sev,can:o.can,removed:o.removed,layout:o.layout}));
  }
  function okSilinen(o,i){var ok=o.oklar[i];if(!ok)return false;ok.forEach(function(q){o.dolu[q]=-1;});o.oklar[i]=null;o.kalan--;return true;}
  function okYolBos(o, i) {
    var ok = o.oklar[i], C = o.C, R = o.R, a = ok[ok.length - 2], b = ok[ok.length - 1], dy = Math.floor(b / C) - Math.floor(a / C), dx = (b % C) - (a % C);
    var y = Math.floor(b / C) + dy, x = (b % C) + dx;
    while (y >= 0 && y < R && x >= 0 && x < C) { var q = o.dolu[y * C + x]; if (q >= 0 && q !== i) return false; y += dy; x += dx; }
    return true;
  }
  function okAc() {
    var m=okMod(), next=okSeviye(m);
    var o={tip:"ok",mod:m,sev:Math.min(OK_MAX,next),tamam:next>OK_MAX,can:3,bitti:false,odak:-1,izgara:oku("arenaOkIzgara","1")==="1",zoom:1,px:0,py:0};
    aktif=o;
    var el=kok("ok");
    el.innerHTML='<div class="okust"><button class="yb" data-a="geri" aria-label="Geri">'+SVG_GERI+'</button><button class="yb" data-a="yeni" aria-label="Yeniden">'+SVG_YENI+'</button><div class="kalpler"></div></div><div class="okmeta"><span class="ok-seviye"></span><span class="ok-kalan"></span></div><div class="ilerle"><b></b></div><div class="okalan"></div><button class="yb izgara" data-a="izgara" aria-label="Izgara">#</button>';
    el.onclick=function(e){var b=e.target.closest("[data-a]");if(!b)return;if(b.getAttribute("data-a")==="ok"&&(e.detail>0||performance.now()<o.suppress))return;okEylem(b.getAttribute("data-a"),b.getAttribute("data-i"));};
    o.tus=okTus;okYeni(true);
    okGestures(o,el.querySelector(".okalan"));
    if(o.tamam){o.bitti=true;okSon(true);}
  }
  function okYeni(resume) {
    var o=aktif;o.nesil=(o.nesil||0)+1;o.cancelGesture&&o.cancelGesture();o.can=o.canMax=[5,3,2,1][o.mod-1];o.bitti=false;o.odak=-1;o.zoom=1;o.px=o.py=-.6;o.removed=[];
    var saved=null;try{if(resume&&!o.tamam)saved=JSON.parse(oku("arenaOkLabPartial_v2_"+o.mod,"null"));}catch(e){}
    var validSaved=saved&&saved.sev===o.sev&&Array.isArray(saved.removed)&&Number.isInteger(saved.can)&&saved.can>=1&&saved.can<=o.canMax;
    // The index list from a pre-317 partial save belongs to the old board;
    // preserve that board and lives until this stage is completed or reset.
    o.layout=validSaved&&(saved.layout==="legacy"||(!saved.layout&&(saved.removed.length||saved.can<o.canMax)))?"legacy":"317";
    var b=(o.layout==="legacy"?okKampanyaLegacy:okKampanya)(o.mod,o.sev);o.C=b.C;o.R=b.R;o.oklar=b.oklar;
    o.dolu=new Int16Array(o.C*o.R).fill(-1);o.oklar.forEach(function(ok,i){ok.forEach(function(q){o.dolu[q]=i;});});
    o.toplam=o.oklar.length;o.kalan=o.toplam;
    if(resume&&!o.tamam)try{
      if(validSaved){
        // Only restore a legal removal sequence; invalid old/corrupt save cannot brick a stage.
        saved.removed.forEach(function(i){if(Number.isInteger(i)&&o.oklar[i]&&okYolBos(o,i)){okSilinen(o,i);o.removed.push(i);}});
        if(o.kalan)o.can=saved.can;
      }
    }catch(e){}
    if(!o.kalan){var fresh=(o.layout==="legacy"?okKampanyaLegacy:okKampanya)(o.mod,o.sev);o.oklar=fresh.oklar;o.dolu.fill(-1);o.oklar.forEach(function(path,i){path.forEach(function(q){o.dolu[q]=i;});});o.kalan=o.toplam;o.can=o.canMax;o.removed=[];}
    if(!resume)okKayit(o);
    okCiz();
  }
  function okView(o){
    var svg=root.querySelector(".okalan svg");if(!svg)return;
    var w=(o.C+.2)/o.zoom,h=(o.R+.2)/o.zoom;
    o.px=Math.max(-.6,Math.min(o.C-.4-w,o.px));o.py=Math.max(-.6,Math.min(o.R-.4-h,o.py));
    svg.setAttribute("viewBox",o.px+" "+o.py+" "+w+" "+h);
  }
  function okZoom(o,z,fx,fy) {
    z=Math.max(1,Math.min(3.5,z));var old=o.zoom||1,w=(o.C+.2)/old,h=(o.R+.2)/old;
    o.px+=w*fx-(o.C+.2)/z*fx;o.py+=h*fy-(o.R+.2)/z*fy;o.zoom=z;
    if(z===1)o.px=o.py=-.6;
    okView(o);
  }
  function okRay(o,i){
    var path=o.oklar[i];if(!path)return null;
    var C=o.C,R=o.R,a=path[path.length-2],b=path[path.length-1],x=b%C,y=Math.floor(b/C),dx=x-a%C,dy=y-Math.floor(a/C),n=1;
    for(;x+dx*n>=0&&x+dx*n<C&&y+dy*n>=0&&y+dy*n<R;n++){
      var q=o.dolu[(y+dy*n)*C+x+dx*n];if(q>=0&&q!==i)return {x:x,y:y,dx:dx,dy:dy,distance:n,block:q,tx:x+dx*n,ty:y+dy*n};
    }
    return {x:x,y:y,dx:dx,dy:dy,distance:n,block:-1,tx:x+dx*(n+.3),ty:y+dy*(n+.3)};
  }
  function okPreview(o,i){
    var ray=okRay(o,i),svg=root.querySelector(".okalan svg"),g=root.querySelector('.okg[data-i="'+i+'"]');if(!ray||!svg||!g)return;
    var l=D.createElementNS("http://www.w3.org/2000/svg","line");
    l.setAttribute("class","ok-preview");l.setAttribute("x1",ray.x+ray.dx*.48);l.setAttribute("y1",ray.y+ray.dy*.48);
    l.setAttribute("x2",ray.tx-ray.dx*(ray.block>=0?.18:0));l.setAttribute("y2",ray.ty-ray.dy*(ray.block>=0?.18:0));
    svg.insertBefore(l,g);g.classList.add("hazir");
  }
  function okClearPreview(){if(!root)return;root.querySelectorAll(".ok-preview").forEach(function(x){x.remove();});root.querySelectorAll(".okg.hazir").forEach(function(x){x.classList.remove("hazir");});}
  function okGestures(o,al){
    var pts=new Map(),start=null,moved=false,last=null,selected=-1,primary=null;
    var clear=function(){okClearPreview();selected=-1;};
    o.cancelGesture=function(){clear();pts.clear();primary=null;start=null;moved=false;last=null;};
    function distance(){var a=Array.from(pts.values());return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}
    function screenScale(){var svg=al.querySelector("svg"),r=svg.getBoundingClientRect();return Math.min(r.width/((o.C+.2)/o.zoom),r.height/((o.R+.2)/o.zoom));}
    al.addEventListener("pointerdown",function(e){
      if(o.bitti||e.button>0)return;
      if(e.isPrimary){o.cancelGesture();primary=e.pointerId;o.suppress=0;}
      pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pts.size===1){start={x:e.clientX,y:e.clientY};moved=false;last=null;var g=e.target.closest&&e.target.closest(".okg[data-i]");if(g&&o.oklar[+g.dataset.i]){selected=+g.dataset.i;okPreview(o,selected);}}
      if(pts.size===2){clear();moved=true;last=distance();}
      try{al.setPointerCapture(e.pointerId);}catch(_){}
    });
    al.addEventListener("pointermove",function(e){var old=pts.get(e.pointerId);if(!old)return;
      pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pts.size>=2){clear();var d=distance();if(last>0){var vals=Array.from(pts.values()),svg=al.querySelector("svg"),rect=svg.getBoundingClientRect(),vw=(o.C+.2)/o.zoom,vh=(o.R+.2)/o.zoom,sc=Math.min(rect.width/vw,rect.height/vh);okZoom(o,o.zoom*d/last,Math.max(0,Math.min(1,((vals[0].x+vals[1].x)/2-rect.left-(rect.width-vw*sc)/2)/(vw*sc))),Math.max(0,Math.min(1,((vals[0].y+vals[1].y)/2-rect.top)/(vh*sc))));}last=d;moved=true;}
      else if(start&&(moved||Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)){if(!moved){clear();moved=true;}if(o.zoom>1){var sc=screenScale();o.px-=(e.clientX-old.x)/sc;o.py-=(e.clientY-old.y)/sc;okView(o);}}
      if(moved)o.suppress=performance.now()+600;
    });
    function finish(e){if(!pts.has(e.pointerId))return;
      var fire=selected>=0&&!moved&&pts.size===1&&e.pointerId===primary&&e.type==="pointerup"&&start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=10;
      var i=selected;pts.delete(e.pointerId);clear();o.suppress=performance.now()+450;
      if(fire){e.preventDefault();okEylem("ok",i);}
      if(pts.size<2)last=null;if(!pts.size){primary=null;start=null;moved=false;}
    }
    al.addEventListener("pointerup",finish);al.addEventListener("pointercancel",finish);al.addEventListener("lostpointercapture",finish);
    al.addEventListener("wheel",function(e){e.preventDefault();clear();moved=true;okZoom(o,o.zoom*(e.deltaY>0?.86:1.16),.5,.5);},{passive:false});
  }
  function okRound(ok,C,dx,dy){
    var pts=ok.map(function(q){return[q%C,Math.floor(q/C)];}),end=pts[pts.length-1],radius=.13;
    pts.push([end[0]+dx*.1,end[1]+dy*.1]);
    var d="M"+pts[0].join(" ");
    for(var i=1;i<pts.length-1;i++){
      var a=pts[i-1],p=pts[i],b=pts[i+1],ix=p[0]-a[0],iy=p[1]-a[1],ox=b[0]-p[0],oy=b[1]-p[1];
      if(ix*oy-iy*ox===0){d+="L"+p.join(" ");continue;}
      var q=[p[0]-Math.sign(ix)*radius,p[1]-Math.sign(iy)*radius],r=[p[0]+Math.sign(ox)*radius,p[1]+Math.sign(oy)*radius];
      d+="L"+q.join(" ")+"Q"+p.join(" ")+" "+r.join(" ");
    }
    return d+"L"+pts[pts.length-1].join(" ");
  }
  function okCiz() {
    var o = aktif, C = o.C, R = o.R, svg = '<svg viewBox="-0.6 -0.6 ' + (C + 0.2) + " " + (R + 0.2) + '" preserveAspectRatio="xMidYMin meet">';
    if (o.izgara) { for (var y = 0; y < R; y++) for (var x = 0; x < C; x++) svg += '<circle cx="' + x + '" cy="' + y + '" r=".043" fill="#d4d8ea"/>'; }
    o.oklar.forEach(function (ok, i) {
      if (!ok) return;
      var pts = ok.map(function (q) { return (q % C) + "," + Math.floor(q / C); }).join(" ");
      var a = ok[ok.length - 2], b = ok[ok.length - 1], dy = Math.floor(b / C) - Math.floor(a / C), dx = (b % C) - (a % C), hx = b % C, hy = Math.floor(b / C);
      var ux = hx + dx * .20, uy = hy + dy * .20, px = -dy, py = dx;
      var uc = (ux + dx * .08) + "," + (uy + dy * .08) + " " + (hx - dx * .11 + px * .18) + "," + (hy - dy * .11 + py * .18) + " " + (hx - dx * .11 - px * .18) + "," + (hy - dy * .11 - py * .18);
      svg += '<g class="okg' + (i === o.odak ? " odak" : "") + '" data-a="ok" data-i="' + i + '" role="button" aria-label="Ok ' + (i+1) + '" tabindex="0"><polyline points="' + pts + '" fill="none" stroke="transparent" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/><polyline class="cz" points="' + pts + " " + (hx + dx * .1) + "," + (hy + dy * .1) + '" fill="none" stroke="#10143a" stroke-width=".125" stroke-linecap="round" stroke-linejoin="round"/><path class="czround" d="' + okRound(ok,C,dx,dy) + '" fill="none" stroke="#10143a" stroke-width=".125" stroke-linecap="round" stroke-linejoin="round"/><polygon points="' + uc + '" fill="#10143a" stroke="#10143a" stroke-width=".025" stroke-linejoin="round"/></g>';
    });
    svg += "</svg>";
    root.querySelector(".okalan").innerHTML = svg;
    okView(o);okUst();
  }
  function okUst() {
    var o = aktif;
    root.querySelector(".ok-seviye").textContent=OK_AD[o.mod-1]+" · Seviye "+o.sev+" / "+OK_MAX;root.querySelector(".ok-kalan").textContent=o.kalan+" ok kaldı";
    root.querySelector(".kalpler").innerHTML = "♥".repeat(Math.max(0, o.can)) + "<i>" + "♥".repeat(Math.max(0, (o.canMax || 3) - o.can)) + "</i>";
    root.querySelector(".ilerle b").style.width = (100 * (o.toplam - o.kalan) / Math.max(1, o.toplam)) + "%";
    var iz = root.querySelector(".izgara"); if (iz) iz.classList.toggle("on", o.izgara);
  }
  function okSon(kazandi) {
    var o = aktif, d = D.createElement("div"); d.className = "son";
    d.innerHTML = kazandi ? (o.sev===OK_MAX?'<div><h3>1000 bölüm tamamlandı!</h3><p>'+OK_AD[o.mod-1]+' zorluk seviyesini bitirdin.</p><button data-a="yeni">Son bölümü tekrar oyna</button><button class="ik" data-a="geri">Çık</button></div>':'<div><h3>🏆 Tebrikler!</h3><p>Seviye '+o.sev+' tamamlandı.</p><button data-a="sonraki">Sonraki seviye ▶</button><button class="ik" data-a="geri">Çık</button></div>')
      : '<div><h3>💔 Canın bitti</h3><p>Önü kapalı oklara dokundun.</p><button data-a="yeni">↻ Yeniden dene</button><button class="ik" data-a="geri">Çık</button></div>';
    root.appendChild(d); setTimeout(function () { var b = d.querySelector("button"); if (b) b.focus(); }, 50);
  }
  function okEylem(a, i) {
    var o = aktif; if (!o) return;
    if (a === "geri") { kapat(); return; }
    if (a === "yeni") { var s = root.querySelector(".son"); if (s) s.remove(); okYeni(); return; }
    if (a === "sonraki" && o.sev<OK_MAX) { o.sev++; var s2 = root.querySelector(".son"); if (s2) s2.remove(); okYeni(); return; }
    if(a==="zoom-in"||a==="zoom-out"||a==="zoom-reset"){okZoom(o,a==="zoom-reset"?1:o.zoom*(a==="zoom-in"?1.5:1/1.5),.5,.5);return;}
    if (a === "izgara") { o.cancelGesture&&o.cancelGesture();o.izgara = !o.izgara; yaz("arenaOkIzgara", o.izgara ? "1" : "0"); okCiz(); return; }
    if (a !== "ok" || o.bitti) return;
    okClearPreview();
    i = Number(i); var ok = o.oklar[i]; if (!ok) return;
    var g = root.querySelector('.okg[data-i="' + i + '"]');
    if(g&&g.dataset.colliding)return;
    root.querySelectorAll(".okg.hata").forEach(function(x){x.classList.remove("hata");});
    if (okYolBos(o, i)) {
      var C = o.C, a2 = ok[ok.length - 2], b = ok[ok.length - 1], dy = Math.floor(b / C) - Math.floor(a2 / C), dx = (b % C) - (a2 % C), L = o.C + o.R;
      okSilinen(o,i);o.removed.push(i);okKayit(o);
      if (g) okKay(g, ok, C, dx, dy, L);
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
      okUst();
      if(!o.kalan){o.bitti=true;yaz("arenaOkLabSeviye_v2_"+o.mod,Math.max(okSeviye(o.mod),o.sev+1));if(Number(oku("arenaOkLabLegacyMode_v2",0))===o.mod)yaz("arenaOkLabSeviye",Math.max(Number(oku("arenaOkLabSeviye",1))||1,o.sev+1));yaz("arenaOkLabPartial_v2_"+o.mod,"");var gen=o.nesil;setTimeout(function(){if(aktif===o&&o.bitti&&o.nesil===gen)okSon(true);},480);}
    } else {
      o.can--; okUst();okKayit(o);
      try { if (navigator.vibrate) navigator.vibrate([40, 40, 40]); } catch (e) {}
      if (g) { g.classList.add("hata");okCollision(o,g,i); }
      if(o.can<=0){o.bitti=true;var gen=o.nesil;setTimeout(function(){if(aktif===o&&o.bitti&&o.nesil===gen)okSon(false);},500);}
    }
  }
  // Baş, engelin hemen önüne kayar; kuyruk kendi kıvrımlarını izler ve geri döner.
  function okCollision(o,g,i){
    var ray=okRay(o,i),svg=g.ownerSVGElement;if(!ray||ray.block<0||!svg)return;
    var blocker=svg.querySelector('.okg[data-i="'+ray.block+'"]'),pl=g.querySelector(".cz"),uc=g.querySelector("polygon"),oldPoints=pl.getAttribute("points"),oldTransform=uc.getAttribute("transform"),dx=ray.dx,dy=ray.dy,L=Math.max(.12,ray.distance-.42),path=o.oklar[i],P=path.map(function(q){return[q%o.C,Math.floor(q/o.C)];}),head=P[P.length-1],base=head.map(function(v,j){return v+(j?dy:dx)*.1;});P[P.length-1]=base;
    var length=path.length-1+.1,ext=[head[0]+dx*L,head[1]+dy*L],points=P.concat([ext]).map(function(p){return p.join(",");}).join(" "),t0=performance.now(),less=matchMedia("(prefers-reduced-motion: reduce)").matches,hit=false;
    g.dataset.colliding="1";
    function restore(){delete g.dataset.colliding;pl.setAttribute("points",oldPoints);pl.style.strokeDasharray="";pl.style.strokeDashoffset="";if(oldTransform)uc.setAttribute("transform",oldTransform);else uc.removeAttribute("transform");}
    function impact(){if(hit)return;hit=true;if(blocker)blocker.classList.add("carpti");var ring=D.createElementNS("http://www.w3.org/2000/svg","circle");ring.setAttribute("class","ok-impact");ring.setAttribute("cx",ray.tx);ring.setAttribute("cy",ray.ty);ring.setAttribute("r",".34");svg.appendChild(ring);setTimeout(function(){ring.remove();if(blocker)blocker.classList.remove("carpti");},380);}
    if(less){impact();delete g.dataset.colliding;return;}
    pl.setAttribute("points",points);pl.style.strokeDasharray=length+" "+((length+L)*2);
    (function frame(now){if(!g.isConnected||aktif!==o){return;}var t=Math.min(1,(now-t0)/400),k=t<.45?t/.45:(1-t)/.55,k2=Math.max(0,k),dist=(L-.1)*Math.sin(k2*Math.PI/2);pl.style.strokeDashoffset=-dist;uc.setAttribute("transform","translate("+dx*dist+","+dy*dist+")");if(t>=.45)impact();if(t<1)requestAnimationFrame(frame);else restore();})(t0);
  }
  // Ok kendi yolu boyunca yılan gibi kayar (baş önde, kuyruk izler) ve mavi olarak ekrandan çıkar.
  function okKay(g, ok, C, dx, dy, L) {
    g.classList.add("git");
    var pl = g.querySelector(".cz"), uc = g.querySelector("polygon");
    var P = ok.map(function (q) { return [q % C, Math.floor(q / C)]; }), son = P[P.length - 1];
    P[P.length - 1] = [son[0] + dx * .1, son[1] + dy * .1]; P.push([son[0] + dx * (L + 2), son[1] + dy * (L + 2)]);
    var seg = [], top = 0;
    for (var i = 1; i < P.length; i++) { var l = Math.abs(P[i][0] - P[i - 1][0]) + Math.abs(P[i][1] - P[i - 1][1]); seg.push(l); top += l; }
    var boy = top - (L + 2 - .1), ux = son[0] + dx * .1, uy = son[1] + dy * .1;
    pl.setAttribute("points", P.map(function (p) { return p[0] + "," + p[1]; }).join(" "));
    pl.style.strokeDasharray = boy + " " + (top * 2);
    var t0 = performance.now(), sure = 380 + 22 * L;
    function nokta(d) { for (var i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { var f = seg[i] ? d / seg[i] : 0; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; } d -= seg[i]; } }
    (function adim(now) {
      var k = Math.min(1, (now - t0) / sure), e = k * k * (1.6 - .6 * k), off = e * (L + 2);
      pl.style.strokeDashoffset = -off;
      var b = nokta(boy + off);
      if (uc) uc.setAttribute("transform", "translate(" + (b[0] - ux) + "," + (b[1] - uy) + ")");
      if (k < 1 && g.parentNode) requestAnimationFrame(adim); else if (g.parentNode) g.remove();
    })(t0);
  }
  function okMerkez(ok, C) { var q = ok[ok.length - 1]; return [q % C, Math.floor(q / C)]; }
  function okTus(e) {
    var o = aktif, k = e.key;
    if (k === "Escape" || k === "GoBack" || k === "BrowserBack" || k === "Backspace") { e.preventDefault(); e.stopPropagation(); kapat(); return; }
    if (root.querySelector(".son")) { if (k === "Enter" || k === " ") { e.preventDefault(); var f = D.activeElement && D.activeElement.closest && D.activeElement.closest(".son button") || root.querySelector(".son button"); if (f) f.click(); } return; }
    var yon = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (yon) {
      e.preventDefault(); e.stopPropagation();
      var ref = o.odak >= 0 && o.oklar[o.odak] ? okMerkez(o.oklar[o.odak], o.C) : [Math.floor(o.C / 2) - yon[0] * o.C, Math.floor(o.R / 2) - yon[1] * o.R], en = -1, eb = 1e9;
      o.oklar.forEach(function (ok, i) { if (!ok || i === o.odak) return; var m = okMerkez(ok, o.C), vx = m[0] - ref[0], vy = m[1] - ref[1], ileri = vx * yon[0] + vy * yon[1]; if (ileri <= 0) return; var yan = Math.abs(vx * yon[1]) + Math.abs(vy * yon[0]), p = ileri + yan * 2.2; if (p < eb) { eb = p; en = i; } });
      if (en < 0 && o.odak < 0) en = o.oklar.findIndex(Boolean);
      if (en >= 0) { o.odak = en; root.querySelectorAll(".okg.odak").forEach(function (x) { x.classList.remove("odak"); }); var g = root.querySelector('.okg[data-i="' + en + '"]'); if (g) g.classList.add("odak"); }
      return;
    }
    if (k === "Enter" || k === " ") { e.preventDefault(); e.stopPropagation(); if (o.odak >= 0) { var j = o.odak; okEylem("ok", j); if (!o.oklar[j]) o.odak = -1; } }
    if (k === "r" || k === "R") okEylem("yeni");
  }

  // =============================================================== BLOK KAYDIR
  var N = 6, CIKIS = 2;
  function bkDuzen(seed) {
    var r = rng(seed), g = new Array(36).fill(-1), b = [{ y: 0, sabit: CIKIS, boy: 2, poz: 4 }];
    g[CIKIS * 6 + 4] = g[CIKIS * 6 + 5] = 0;
    var hedef = 11 + Math.floor(r() * 4), dene = 0;
    while (b.length < hedef && dene++ < 400) {
      var yatay = r() < 0.5, boy = r() < 0.72 ? 2 : 3, sabit = Math.floor(r() * 6), poz = Math.floor(r() * (7 - boy));
      if (yatay && sabit === CIKIS) continue;
      var hc = []; for (var k = 0; k < boy; k++) hc.push(yatay ? sabit * 6 + poz + k : (poz + k) * 6 + sabit);
      if (hc.some(function (q) { return g[q] >= 0; })) continue;
      hc.forEach(function (q) { g[q] = b.length; }); b.push({ y: yatay ? 0 : 1, sabit: sabit, boy: boy, poz: poz });
    }
    return b;
  }
  function bkIzgara(b, p) { var g = new Int8Array(36).fill(-1); for (var i = 0; i < b.length; i++) for (var k = 0; k < b[i].boy; k++) g[b[i].y ? (p[i] + k) * 6 + b[i].sabit : b[i].sabit * 6 + p[i] + k] = i; return g; }
  function bkKomsu(b, p, f) {
    var g = bkIzgara(b, p);
    for (var i = 0; i < b.length; i++) {
      var bl = b[i];
      for (var yon = -1; yon <= 1; yon += 2) {
        var q = p[i];
        while (true) {
          var yeni = q + yon, uc = yon < 0 ? yeni : yeni + bl.boy - 1;
          if (uc < 0 || uc > 5) break;
          if (g[bl.y ? uc * 6 + bl.sabit : bl.sabit * 6 + uc] >= 0) break;
          q = yeni; var p2 = p.slice(); p2[i] = q; f(p2, i, q);
        }
      }
    }
  }
  var anah = function (p) { return String.fromCharCode.apply(null, p.map(function (x) { return 48 + x; })); };
  function bkBilesen(b, p0) { // p0'dan ulaşılan bütün durumlar + çözüme uzaklık
    var dur = {}, liste = [p0], k0 = anah(p0); dur[k0] = 0;
    for (var i = 0; i < liste.length && liste.length < 60000; i++) bkKomsu(b, liste[i], function (p2) { var k = anah(p2); if (!(k in dur)) { dur[k] = liste.length; liste.push(p2); } });
    var uz = new Int32Array(liste.length).fill(-1), kuyruk = [];
    liste.forEach(function (p, j) { if (p[0] === 4) { uz[j] = 0; kuyruk.push(j); } });
    for (var h = 0; h < kuyruk.length; h++) { var j = kuyruk[h]; bkKomsu(b, liste[j], function (p2) { var m = dur[anah(p2)]; if (m != null && uz[m] < 0) { uz[m] = uz[j] + 1; kuyruk.push(m); } }); }
    return { liste: liste, uz: uz };
  }
  var BANKA = [["k", "Kolay"], ["o", "Orta"], ["z", "Zor"], ["u", "Uzman"]];
  function bkBanka(no) { // bk-bulmaca.js: önceden hesaplanmış, en kısa çözümü bilinen bulmacalar
    var B = W.ARENA_BLOK_BANK; if (!B) return null; var n = no - 1;
    for (var i = 0; i < BANKA.length; i++) { var l = B[BANKA[i][0]] || []; if (n < l.length) return { ad: BANKA[i][1], kod: l[n] }; n -= l.length; }
    return null;
  }
  function bkZorluk(no) { var b = bkBanka(no); if (b) return [b.ad, 0]; return no <= 25 ? ["Kolay", 6] : no <= 250 ? ["Orta", 13] : no <= 600 ? ["Zor", 19] : ["Uzman", 99]; }
  function bkCoz2(kod) { var s = kod.split(":"), b = [], p = []; for (var i = 0; i + 2 < s[0].length; i += 3) { var c = +s[0][i]; b.push({ y: c >> 1, boy: 2 + (c & 1), sabit: +s[0][i + 1], poz: 0 }); p.push(+s[0][i + 2]); } return { b: b, p: p, min: +s[1] }; }
  function bkUret(no) {
    var bb = bkBanka(no); if (bb) return bkCoz2(bb.kod);
    var z = bkZorluk(no), hedef = z[1], en = null;
    for (var t = 0; t < 8; t++) {
      var b = bkDuzen(no * 104729 + t * 7 + 1), p0 = b.map(function (x) { return x.poz; }), bc = bkBilesen(b, p0), r = rng(no + t * 31);
      var max = 0; for (var i = 0; i < bc.uz.length; i++) if (bc.uz[i] > max) max = bc.uz[i];
      var istek = Math.min(hedef, max), aday = []; for (i = 0; i < bc.uz.length; i++) if (bc.uz[i] === istek) aday.push(i);
      var p = bc.liste[aday[Math.floor(r() * aday.length)]], skor = Math.abs(istek - hedef);
      if (!en || skor < en.skor) en = { b: b, p: p.slice(), min: istek, skor: skor };
      if (skor === 0) break;
    }
    return en;
  }
  function bkCoz(b, p) { // bir sonraki en iyi hamle
    var dur = {}, liste = [p], ata = [-1], ham = [null]; dur[anah(p)] = 0;
    for (var i = 0; i < liste.length && liste.length < 80000; i++) {
      if (liste[i][0] === 4) { var j = i; while (ata[j] > 0) j = ata[j]; return ham[j]; }
      bkKomsu(b, liste[i], function (p2, bi, q) { var k = anah(p2); if (!(k in dur)) { dur[k] = liste.length; liste.push(p2); ata.push(i); ham.push([bi, q]); } });
    }
    return null;
  }
  function bkAc(no) {
    var acilan = Number(oku("arenaBlokAcik", 1)) || 1;
    var o = { tip: "bk", no: no || Number(oku("arenaBlokNo", acilan)) || 1, acilan: acilan, ipucu: Number(oku("arenaBlokIpucu", 3)), gecmis: [], durak: false, odak: 0 };
    aktif = o; o.tus = bkTus;
    var el = kok("bk");
    el.innerHTML = '<button class="bkgeri" data-a="geri" aria-label="Geri">‹</button><div class="bkic"><div class="bkbas"><button class="ok2" data-a="onceki" aria-label="Önceki">‹</button><div><small>SlideKey</small><b class="no"></b><em class="zr"></em></div><button class="ok2" data-a="sonraki" aria-label="Sonraki">›</button></div><div class="tah"><div class="ic"></div></div><div class="bkalt"><button class="bkb" data-a="durak" aria-label="Duraklat">❚❚</button><button class="bkb" data-a="ipucu" aria-label="İpucu">💡<sup class="ips"></sup></button><button class="bkb" data-a="geral" aria-label="Geri al">↶</button><button class="bkb" data-a="bastan" aria-label="Baştan">⟲</button></div></div>';
    el.onclick = function (e) { var b = e.target.closest("[data-a]"); if (b) bkEylem(b.getAttribute("data-a")); };
    bkBoyut(); W.addEventListener("resize", bkBoyut);
    bkYukle();
  }
  function bkBoyut() {
    if (!aktif || aktif.tip !== "bk") { W.removeEventListener("resize", bkBoyut); return; }
    var w = Math.min(W.innerWidth - 28, 520), h = W.innerHeight - 40;
    var bw = Math.max(220, Math.min(w, h / 1.62));
    root.style.setProperty("--bw", Math.floor(bw) + "px");
    if (aktif.b) bkCiz();
  }
  function bkYukle() {
    var o = aktif, u = bkUret(o.no);o.nesil=(o.nesil||0)+1; o.b = u.b; o.p = u.p.slice(); o.p0 = u.p.slice(); o.min = u.min; o.gecmis = []; o.bitti = false; o.hamle = 0;
    yaz("arenaBlokNo", o.no);
    root.querySelector(".no").textContent = o.no; root.querySelector(".zr").textContent = bkZorluk(o.no)[0];
    bkCiz();
  }
  function bkCiz() {
    var o = aktif, ic = root.querySelector(".tah .ic"), w = ic.clientWidth || 300, u = w / 6, ara = Math.max(2, u * .05);
    // Opening is exactly one cell high at the target's row; the channel
    // extends from the inner board seam to the visible right edge.
    var channel = Math.max(6, W.innerWidth - ic.getBoundingClientRect().right);
    var h = '<div class="cikis" aria-hidden="true" style="top:' + (CIKIS * u) + "px;height:" + u + 'px;width:' + channel + 'px"></div>';
    o.b.forEach(function (bl, i) {
      var x = bl.y ? bl.sabit : o.p[i], y = bl.y ? o.p[i] : bl.sabit, gw = bl.y ? 1 : bl.boy, gh = bl.y ? bl.boy : 1;
      h += '<div class="blk ' + (i === 0 ? "k" : bl.y ? "d" : "y") + (o.odakGoster && i === o.odak ? " odak" : "") + '" data-b="' + i + '" style="left:' + (x * u + ara) + "px;top:" + (y * u + ara) + "px;width:" + (gw * u - 2 * ara) + "px;height:" + (gh * u - 2 * ara) + 'px"></div>';
    });
    ic.innerHTML = h; o.u = u;
    ic.querySelectorAll(".blk").forEach(function (el) { el.addEventListener("pointerdown", bkTut); });
    root.querySelector(".ips").textContent = o.ipucu;
    root.querySelector('[data-a="onceki"]').disabled = o.no <= 1;
    root.querySelector('[data-a="sonraki"]').disabled = o.no >= o.acilan;
    root.querySelector('[data-a="geral"]').disabled = !o.gecmis.length;
    root.querySelector('[data-a="ipucu"]').disabled = o.ipucu <= 0;
  }
  function bkSinir(i) {
    var o = aktif, bl = o.b[i], g = bkIzgara(o.b, o.p), mn = o.p[i], mx = o.p[i];
    while (mn - 1 >= 0 && g[bl.y ? (mn - 1) * 6 + bl.sabit : bl.sabit * 6 + mn - 1] < 0) mn--;
    while (mx + bl.boy <= 5 && g[bl.y ? (mx + bl.boy) * 6 + bl.sabit : bl.sabit * 6 + mx + bl.boy] < 0) mx++;
    return [mn, mx];
  }
  function bkTasi(i, q) {
    var o = aktif; if (q === o.p[i]) return;
    o.gecmis.push(o.p.slice()); o.p[i] = q; o.hamle++;
    bkCiz();
    if (o.p[0] === 4) bkKazan();
  }
  function bkTut(e) {
    var o = aktif; if (!o || o.bitti || o.durak) return;
    e.preventDefault();
    var el = e.currentTarget, i = Number(el.getAttribute("data-b")), bl = o.b[i], s = bkSinir(i), bas = bl.y ? e.clientY : e.clientX, p0 = o.p[i], ara = Math.max(2, o.u * .05);
    el.classList.add("tut"); try { el.setPointerCapture(e.pointerId); } catch (x) {}
    function hareket(ev) { if(aktif!==o||o.bitti||o.durak||ev.pointerId!==e.pointerId)return;var d = ((bl.y ? ev.clientY : ev.clientX) - bas) / o.u, q = Math.max(s[0], Math.min(s[1], p0 + d)); el.style[bl.y ? "top" : "left"] = (q * o.u + ara) + "px"; el._q = q; }
    function birak(ev) {
      if(ev&&ev.pointerId!==e.pointerId)return;el.removeEventListener("pointermove", hareket); el.removeEventListener("pointerup", birak); el.removeEventListener("pointercancel", birak);
      el.classList.remove("tut");
      if(aktif!==o||o.bitti||o.durak)return;var q=ev&&ev.type==="pointercancel"?p0:el._q==null?p0:Math.round(el._q);
      if(q!==p0)bkTasi(i,q);else bkCiz();
    }
    el.addEventListener("pointermove", hareket); el.addEventListener("pointerup", birak); el.addEventListener("pointercancel", birak);
  }
  function bkKazan() {
    var o = aktif; o.bitti = true;var gen=o.nesil;
    var el = root.querySelector('.blk[data-b="0"]'); if (el) { el.style.transition = "left .35s ease-in"; el.style.left = (8 * o.u) + "px"; }
    if (o.no >= o.acilan) { o.acilan = o.no + 1; yaz("arenaBlokAcik", o.acilan); }
    o.ipucu = Math.min(9, o.ipucu + (o.hamle <= o.min ? 1 : 0)); yaz("arenaBlokIpucu", o.ipucu);
    setTimeout(function () {
      if(aktif!==o||!o.bitti||o.nesil!==gen)return;var d = D.createElement("div"); d.className = "son";
      d.innerHTML = '<div><h3>🏆 Çözdün!</h3><p>Bulmaca ' + o.no + " · " + o.hamle + " hamle (en az " + o.min + ")" + (o.hamle <= o.min ? " · +1 💡" : "") + '</p><button data-a="ileri">Sonraki bulmaca ›</button><button class="ik" data-a="bastan">Tekrar oyna</button></div>';
      root.appendChild(d); setTimeout(function () { var b = d.querySelector("button"); if (b) b.focus(); }, 50);
    }, 420);
  }
  function bkEylem(a) {
    var o = aktif; if (!o) return;
    var son = root.querySelector(".son");
    if (a === "geri") { kapat(); return; }
    if (a === "devam") { o.durak = false; if (son) son.remove(); return; }
    if (son && a !== "ileri" && a !== "bastan") return;
    if (son) son.remove();
    if (a === "ileri" || a === "sonraki") { if (o.no < o.acilan) { o.no++; bkYukle(); } return; }
    if (a === "onceki") { if (o.no > 1) { o.no--; bkYukle(); } return; }
    if (a === "bastan") { o.nesil=(o.nesil||0)+1;o.p = o.p0.slice(); o.gecmis = []; o.hamle = 0; o.bitti = false; bkCiz(); return; }
    if (o.bitti) return;
    if (a === "geral") { if (o.gecmis.length) { o.p = o.gecmis.pop(); o.hamle = Math.max(0, o.hamle - 1); bkCiz(); } return; }
    if (a === "durak") { o.durak = true; var d = D.createElement("div"); d.className = "son"; d.innerHTML = '<div><h3>❚❚ Duraklatıldı</h3><p>Bulmaca ' + o.no + " · " + o.hamle + ' hamle</p><button data-a="devam">▶ Devam</button><button class="ik" data-a="geri">Çık</button></div>'; root.appendChild(d); setTimeout(function () { d.querySelector("button").focus(); }, 50); return; }
    if (a === "ipucu") {
      if (o.ipucu <= 0) return;
      var m = bkCoz(o.b, o.p); if (!m) return;
      o.ipucu--; yaz("arenaBlokIpucu", o.ipucu);
      bkTasi(m[0], m[1]);
      var el = root.querySelector('.blk[data-b="' + m[0] + '"]'); if (el) { el.classList.add("ipu"); setTimeout(function () { el.classList.remove("ipu"); }, 900); }
    }
  }
  function bkTus(e) {
    var o = aktif, k = e.key;
    if (k === "Escape" || k === "GoBack" || k === "BrowserBack" || k === "Backspace") { e.preventDefault(); e.stopPropagation(); if (root.querySelector(".son") && o.durak) bkEylem("devam"); else kapat(); return; }
    if (root.querySelector(".son")) { if (k === "Enter" || k === " ") { e.preventDefault(); e.stopPropagation(); var f = D.activeElement && D.activeElement.closest && D.activeElement.closest(".son button") || root.querySelector(".son button"); if (f) f.click(); } return; }
    var yon = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (!yon && k !== "Enter" && k !== " ") { if (k === "u" || k === "U") bkEylem("geral"); if (k === "h" || k === "H") bkEylem("ipucu"); return; }
    e.preventDefault(); e.stopPropagation();
    if (k === "Enter" || k === " ") { o.secili = !o.secili; o.odakGoster = true; bkCiz(); var b0 = root.querySelector('.blk[data-b="' + o.odak + '"]'); if (b0 && o.secili) b0.classList.add("tut"); return; }
    o.odakGoster = true;
    if (o.secili) { // seçili bloğu kendi ekseninde kaydır
      var bl = o.b[o.odak], d = bl.y ? yon[1] : yon[0];
      if (d) { var s = bkSinir(o.odak), q = Math.max(s[0], Math.min(s[1], o.p[o.odak] + d)); bkTasi(o.odak, q); var b1 = root.querySelector('.blk[data-b="' + o.odak + '"]'); if (b1) b1.classList.add("tut"); }
      return;
    }
    var mer = function (i) { var bl = o.b[i]; return bl.y ? [bl.sabit + .5, o.p[i] + bl.boy / 2] : [o.p[i] + bl.boy / 2, bl.sabit + .5]; };
    var r0 = mer(o.odak), en = -1, eb = 1e9;
    o.b.forEach(function (bl, i) { if (i === o.odak) return; var m = mer(i), vx = m[0] - r0[0], vy = m[1] - r0[1], ileri = vx * yon[0] + vy * yon[1]; if (ileri <= 0.2) return; var p = ileri + (Math.abs(vx * yon[1]) + Math.abs(vy * yon[0])) * 2; if (p < eb) { eb = p; en = i; } });
    if (en >= 0) { o.odak = en; bkCiz(); }
  }

  // =============================================================== kayıt
  var IDLER = { okbulmaca: function () { okAc(); return true; }, blokKaydir: function () { bkAc(); return true; } };
  function ac(k) { if (!IDLER[k]) return false; var r = IDLER[k](); try { W.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: k } })); } catch (e) {} return r; }
  W.ArenaBulmacaEk = { _bkCoz2: bkCoz2, ac: ac, kapat: kapat, acik: acik, _okUret: okUret, _okKampanya:okKampanya, _okKampanyaLegacy:okKampanyaLegacy, okProgress:function(m){m=Number(m)||okMod();if(m<1||m>4)m=okMod();var n=okSeviye(m);return {level:Math.min(OK_MAX,n),highest:Math.min(OK_MAX,n-1),completed:n>OK_MAX,record:n,mode:m};}, _bkUret: bkUret, _bkCoz: bkCoz, _bkKomsu: bkKomsu };
  W.ArenaMiniOyunlar = Object.assign({}, prev || {}, {
    ac: function (k) { if (IDLER[k]) return ac(k); return prev && prev.ac ? prev.ac(k) : false; },
    varMi: function (k) { return !!IDLER[k] || !!(prev && prev.varMi && prev.varMi(k)); },
    kapat: function () { if (acik()) kapat(); else if (prev && prev.kapat) prev.kapat(); },
    liste: function () { var l = prev && prev.liste ? prev.liste() : []; Object.keys(IDLER).forEach(function (k) { if (l.indexOf(k) < 0) l = l.concat(k); }); return l; }
  });
  D.addEventListener("anasayfa", function () { if (acik()) { root.style.display = "none"; aktif = null; } });
})(window);
