/* renk-blok.js — Renk Blok (sahip 2026-12-03 görseli): alttaki 3 parçadan birini sürükleyip sütuna bırak, parça
   aşağı düşer; dolan satırlar patlar, art arda patlatma kombo puan verir. Parçaya dokun: döner. Yer kalmazsa oyun biter.
   Klavye/gamepad: ←/→ sütun, ↑ döndür, Boşluk/X parça değiştir, Enter/A ya da ↓ bırak, Escape/B geri. */
(function (W) {
  "use strict";
  var D = W.document, prev = W.ArenaMiniOyunlar, root = null, o = null, COL = 8, ROW = 10;
  function oku(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : x; } catch (e) { return v; } }
  function yaz(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  var RENK = [["#ff4d5e", "#c21f33"], ["#ffb02e", "#d27a0a"], ["#ffe14d", "#c9a90f"], ["#3ddc6f", "#1f9a45"], ["#2ec5ff", "#1188c4"], ["#3d6bff", "#2440c4"], ["#b65cff", "#7a2ad0"], ["#ff6bc6", "#c2338c"]];
  var SEKIL = [[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]];
  function norm(h) { var mx = Math.min.apply(null, h.map(function (c) { return c[0]; })), my = Math.min.apply(null, h.map(function (c) { return c[1]; })); return h.map(function (c) { return [c[0] - mx, c[1] - my]; }); }
  function dondur(h) { return norm(h.map(function (c) { return [-c[1], c[0]]; })); }
  function gen(h) { return 1 + Math.max.apply(null, h.map(function (c) { return c[0]; })); }
  function yuk(h) { return 1 + Math.max.apply(null, h.map(function (c) { return c[1]; })); }
  function yeniParca() { var s = norm(SEKIL[Math.floor(Math.random() * SEKIL.length)]); for (var k = Math.floor(Math.random() * 4); k > 0; k--) s = dondur(s); return { h: s, r: Math.floor(Math.random() * RENK.length) }; }
  function inis(g, p, x) { // parçanın x sütununa bırakılınca duracağı satır (üst sol); yoksa -1
    if (x < 0 || x + gen(p.h) > COL) return -1;
    var y = -yuk(p.h), son = null;
    while (true) { var ny = y + 1, ok = p.h.every(function (c) { var yy = ny + c[1]; return yy < ROW && (yy < 0 || g[yy][c[0] + x] < 0); }); if (!ok) break; y = ny; }
    if (p.h.some(function (c) { return y + c[1] < 0; })) return -1;
    return y;
  }
  function yerVar(g, p) { for (var x = 0; x + gen(p.h) <= COL; x++) if (inis(g, p, x) >= 0) return true; var q = { h: p.h }; for (var k = 0; k < 3; k++) { q = { h: dondur(q.h) }; for (x = 0; x + gen(q.h) <= COL; x++) if (inis(g, q, x) >= 0) return true; } return false; }

  var CSS = [
    "#rbk{position:fixed;inset:0;z-index:100156;display:flex;flex-direction:column;align-items:center;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;color:#fff;font-family:system-ui,-apple-system,Roboto,sans-serif;background:linear-gradient(#3b3fbf,#2c2c9a 45%,#23237a);padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}",
    "#rbk *{box-sizing:border-box}#rbk button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    "#rbk .ust{width:100%;display:grid;grid-template-columns:48px 1fr 48px;align-items:center;padding:10px 12px 0;flex:none}#rbk .yb{width:44px;height:44px;border-radius:50%;border:2px solid #ffffff44;background:#ffffff18;font-size:22px}",
    "#rbk .skor{text-align:center;line-height:1}#rbk .skor b{display:block;font-size:40px;font-weight:900;text-shadow:0 3px 0 #1a1a60}#rbk .skor small{font-size:13px;opacity:.8}",
    "#rbk .kombo{height:22px;font-weight:900;color:#ffe14d;text-shadow:0 2px 0 #7a5a00;flex:none;opacity:0;transition:opacity .2s}#rbk .kombo.on{opacity:1}",
    "#rbk canvas.tah{flex:none;border-radius:10px;box-shadow:0 0 0 3px #1b1b5e,0 10px 24px #0007;touch-action:none}",
    "#rbk .tepsi{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:space-around;padding:6px 10px}",
    "#rbk .tepsi canvas{touch-action:none;border-radius:12px;transition:transform .12s,opacity .2s}#rbk .tepsi canvas.sec{background:#ffffff14;box-shadow:0 0 0 2px #ffe14d88}#rbk .tepsi canvas.bos{opacity:.15}",
    "#rbk .son{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:#000a}#rbk .son>div{width:min(86vw,330px);border-radius:22px;background:#2c2c9a;border:3px solid #ffe14d;padding:20px;text-align:center;display:flex;flex-direction:column;gap:12px}#rbk .son h3{margin:0;font-size:26px}#rbk .son p{margin:0;opacity:.85;font-size:16px}#rbk .son button{height:50px;border-radius:14px;border:0;background:linear-gradient(#ffd34a,#f39a1e);color:#3a2200;font-weight:900;font-size:17px}#rbk .son button.ik{background:#ffffff22;color:#fff}"
  ].join("\n");
  function css() { if (D.getElementById("rbk-css")) return; var s = D.createElement("style"); s.id = "rbk-css"; s.textContent = CSS; D.head.appendChild(s); }

  function ac() {
    css();
    if (!root) { root = D.createElement("div"); root.id = "rbk"; D.body.appendChild(root); }
    root.style.display = "flex";
    root.innerHTML = '<div class="ust"><button class="yb" data-a="geri" aria-label="Geri">‹</button><div class="skor"><b>0</b><small>🏆 <span class="rek">0</span></small></div><span></span></div><div class="kombo"></div><canvas class="tah"></canvas><div class="tepsi"><canvas data-i="0"></canvas><canvas data-i="1"></canvas><canvas data-i="2"></canvas></div>';
    root.onclick = function (e) { var b = e.target.closest("[data-a]"); if (!b) return; var a = b.getAttribute("data-a"); if (a === "geri") kapat(); else if (a === "yeni") { var s = root.querySelector(".son"); if (s) s.remove(); yeniOyun(); } };
    o = { rek: Number(oku("arenaRenkBlokRekor", 0)) || 0 };
    boyut(); yeniOyun();
    root.querySelectorAll(".tepsi canvas").forEach(function (c) { c.addEventListener("pointerdown", tut); });
    W.addEventListener("resize", boyut);
    try { W.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: "renkBlok" } })); } catch (e) {}
    return true;
  }
  function kapat() { if (root) { root.style.display = "none"; root.innerHTML = ""; } o = null; W.removeEventListener("resize", boyut); try { if (W.ArenaDunyayaDon) W.ArenaDunyayaDon(); } catch (e) {} }
  function acik() { return !!(root && root.style.display !== "none" && o); }
  function boyut() {
    if (!acik()) return;
    var dpr = Math.min(2, W.devicePixelRatio || 1), w = Math.min(W.innerWidth - 24, 520), h = W.innerHeight - 110 - 150;
    var hu = Math.floor(Math.min(w / COL, h / ROW)); o.hu = hu; o.dpr = dpr;
    var c = root.querySelector("canvas.tah"); c.width = hu * COL * dpr; c.height = hu * ROW * dpr; c.style.width = hu * COL + "px"; c.style.height = hu * ROW + "px";
    var tw = Math.floor(Math.min((W.innerWidth - 40) / 3, 150)); o.tw = tw;
    root.querySelectorAll(".tepsi canvas").forEach(function (t) { t.width = tw * dpr; t.height = tw * dpr; t.style.width = tw + "px"; t.style.height = tw + "px"; });
    if (o.g) ciz();
  }
  function yeniOyun() {
    o.g = []; for (var y = 0; y < ROW; y++) { o.g.push(new Array(COL).fill(-1)); }
    o.skor = 0; o.kombo = 0; o.parcalar = [yeniParca(), yeniParca(), yeniParca()]; o.sec = 0; o.kx = 3; o.anim = null; o.bitti = false;
    ciz();
  }
  function blok(g, x, y, s, r, alfa) {
    var c = RENK[r]; g.globalAlpha = alfa == null ? 1 : alfa;
    g.fillStyle = c[1]; g.fillRect(x, y, s, s);
    var l = g.createLinearGradient(x, y, x, y + s); l.addColorStop(0, c[0]); l.addColorStop(1, c[1]);
    g.fillStyle = l; g.fillRect(x + s * .08, y + s * .08, s * .84, s * .78);
    g.fillStyle = "rgba(255,255,255,.45)"; g.fillRect(x + s * .12, y + s * .1, s * .76, s * .12);
    g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(x + s * .08, y + s * .82, s * .84, s * .1);
    g.globalAlpha = 1;
  }
  function ciz() {
    var c = root.querySelector("canvas.tah"), g = c.getContext("2d"), hu = o.hu, d = o.dpr;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = "#13154a"; g.fillRect(0, 0, hu * COL, hu * ROW);
    for (var y = 0; y < ROW; y++) for (var x = 0; x < COL; x++) { g.fillStyle = (x + y) % 2 ? "#181a56" : "#1b1d5e"; g.fillRect(x * hu + 1, y * hu + 1, hu - 2, hu - 2); }
    for (y = 0; y < ROW; y++) for (x = 0; x < COL; x++) if (o.g[y][x] >= 0) blok(g, x * hu, y * hu, hu, o.g[y][x], o.patla && o.patla.indexOf(y) >= 0 ? .4 + .6 * Math.abs(Math.sin(Date.now() / 50)) : 1);
    var p = o.parcalar[o.sec];
    if (p && !o.anim && !o.bitti && o.goster) {
      var kx = Math.max(0, Math.min(COL - gen(p.h), o.kx)), ly = inis(o.g, p, kx);
      g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(kx * hu, 0, gen(p.h) * hu, hu * ROW);
      if (ly >= 0) p.h.forEach(function (q) { blok(g, (kx + q[0]) * hu, (ly + q[1]) * hu, hu, p.r, .35); });
      else { g.strokeStyle = "#ff4d5e"; g.lineWidth = 3; g.strokeRect(kx * hu + 2, 2, gen(p.h) * hu - 4, hu * ROW - 4); }
    }
    if (o.anim) o.anim.p.h.forEach(function (q) { var yy = o.anim.y + q[1]; if (yy > -1) blok(g, (o.anim.x + q[0]) * hu, yy * hu, hu, o.anim.p.r); });
    root.querySelector(".skor b").textContent = o.skor; root.querySelector(".rek").textContent = Math.max(o.rek, o.skor);
    root.querySelectorAll(".tepsi canvas").forEach(function (t, i) {
      var tg = t.getContext("2d"), tw = o.tw, pp = o.parcalar[i]; tg.setTransform(d, 0, 0, d, 0, 0); tg.clearRect(0, 0, tw, tw);
      t.classList.toggle("sec", i === o.sec && !!pp); t.classList.toggle("bos", !pp);
      if (!pp) return;
      var s = Math.min(hu * .8, tw * .8 / Math.max(gen(pp.h), yuk(pp.h))), ox = (tw - gen(pp.h) * s) / 2, oy = (tw - yuk(pp.h) * s) / 2;
      pp.h.forEach(function (q) { blok(tg, ox + q[0] * s, oy + q[1] * s, s, pp.r, yerVar(o.g, pp) ? 1 : .35); });
    });
  }
  function birak() {
    var p = o.parcalar[o.sec]; if (!p || o.anim || o.bitti) return false;
    var kx = Math.max(0, Math.min(COL - gen(p.h), o.kx)), ly = inis(o.g, p, kx);
    if (ly < 0) { try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {} return false; }
    o.parcalar[o.sec] = null; o.goster = false;
    var an = { p: p, x: kx, y: -yuk(p.h), hedef: ly, t0: performance.now() }; o.anim = an;
    (function adim(t) {
      if (!o || o.anim !== an) return;
      an.y = Math.min(an.hedef, -yuk(p.h) + (t - an.t0) / 1000 * 38);
      ciz();
      if (an.y < an.hedef) { requestAnimationFrame(adim); return; }
      p.h.forEach(function (q) { o.g[an.hedef + q[1]][an.x + q[0]] = p.r; });
      o.skor += p.h.length; o.anim = null;
      temizle();
    })(performance.now());
    return true;
  }
  function temizle() {
    var dolu = []; for (var y = 0; y < ROW; y++) if (o.g[y].every(function (v) { return v >= 0; })) dolu.push(y);
    if (!dolu.length) { o.kombo = 0; sonra(); return; }
    o.kombo++; var puan = dolu.length * COL * 10 * dolu.length * o.kombo; o.skor += puan;
    var k = root.querySelector(".kombo"); k.textContent = (o.kombo > 1 ? "KOMBO x" + o.kombo + "  " : "") + "+" + puan; k.classList.add("on"); setTimeout(function () { if (k) k.classList.remove("on"); }, 900);
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
    o.patla = dolu; var t0 = Date.now();
    (function yan() { if (!o) return; ciz(); if (Date.now() - t0 < 280) { requestAnimationFrame(yan); return; }
      o.g = o.g.filter(function (r, i) { return dolu.indexOf(i) < 0; }); while (o.g.length < ROW) o.g.unshift(new Array(COL).fill(-1));
      o.patla = null; sonra(); })();
  }
  function sonra() {
    if (o.parcalar.every(function (p) { return !p; })) o.parcalar = [yeniParca(), yeniParca(), yeniParca()];
    if (!o.parcalar[o.sec]) o.sec = o.parcalar.findIndex(Boolean);
    if (o.skor > o.rek) { o.rek = o.skor; yaz("arenaRenkBlokRekor", o.rek); }
    ciz();
    if (!o.parcalar.some(function (p) { return p && yerVar(o.g, p); })) {
      o.bitti = true;
      var d = D.createElement("div"); d.className = "son";
      d.innerHTML = '<div><h3>Yer kalmadı!</h3><p>Puan: <b>' + o.skor + "</b><br>Rekor: " + o.rek + '</p><button data-a="yeni">↻ Yeniden oyna</button><button class="ik" data-a="geri">Çık</button></div>';
      root.appendChild(d); setTimeout(function () { var b = d.querySelector("button"); if (b) b.focus(); }, 50);
    }
  }
  function tut(e) {
    if (!o || o.anim || o.bitti) return; e.preventDefault();
    var t = e.currentTarget, i = +t.getAttribute("data-i"), p = o.parcalar[i]; if (!p) return;
    o.sec = i; var sx = e.clientX, sy = e.clientY, tasindi = false, tah = root.querySelector("canvas.tah");
    try { t.setPointerCapture(e.pointerId); } catch (_) {}
    function sutun(ev) { var r = tah.getBoundingClientRect(); return Math.round((ev.clientX - r.left) / o.hu - gen(p.h) / 2); }
    function hareket(ev) {
      if (!tasindi && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 10) return;
      tasindi = true; o.goster = true; o.kx = Math.max(0, Math.min(COL - gen(p.h), sutun(ev)));
      t.style.transform = "translate(" + (ev.clientX - sx) + "px," + (ev.clientY - sy) + "px) scale(.85)"; ciz();
    }
    function son(ev) {
      t.removeEventListener("pointermove", hareket); t.removeEventListener("pointerup", son); t.removeEventListener("pointercancel", son); t.style.transform = "";
      if (!tasindi) { p.h = dondur(p.h); ciz(); return; }                 // dokunma: döndür
      var r = tah.getBoundingClientRect();
      if (ev.type === "pointerup" && ev.clientY < r.bottom + 40) birak(); else { o.goster = false; ciz(); }
    }
    t.addEventListener("pointermove", hareket); t.addEventListener("pointerup", son); t.addEventListener("pointercancel", son);
  }
  D.addEventListener("keydown", function (e) {
    if (!acik()) return; var k = e.key;
    if (k === "Escape" || k === "GoBack" || k === "BrowserBack") { e.preventDefault(); e.stopPropagation(); kapat(); return; }
    if (root.querySelector(".son")) { if (k === "Enter" || k === " ") { e.preventDefault(); e.stopPropagation(); var f = root.querySelector(".son button:focus") || root.querySelector(".son button"); f.click(); } return; }
    var p = o.parcalar[o.sec], kul = true;
    if (k === "ArrowLeft") { o.goster = true; o.kx = Math.max(0, o.kx - 1); }
    else if (k === "ArrowRight") { o.goster = true; o.kx = Math.min(COL - (p ? gen(p.h) : 1), o.kx + 1); }
    else if (k === "ArrowUp" || k === "r" || k === "R") { if (p) { p.h = dondur(p.h); o.goster = true; } }
    else if (k === " " || k === "Tab") { for (var j = 1; j <= 3; j++) { var n = (o.sec + j) % 3; if (o.parcalar[n]) { o.sec = n; break; } } o.goster = true; }
    else if (k === "Enter" || k === "ArrowDown") { o.goster = true; birak(); }
    else kul = false;
    if (kul) { e.preventDefault(); e.stopPropagation(); if (o && !o.anim) ciz(); }
  }, true);

  W.ArenaRenkBlok = { ac: ac, kapat: kapat, acik: acik, _inis: inis, _yerVar: yerVar };
  W.ArenaMiniOyunlar = Object.assign({}, prev || {}, {
    ac: function (k) { if (k === "renkBlok") return ac(); return prev && prev.ac ? prev.ac(k) : false; },
    varMi: function (k) { return k === "renkBlok" || !!(prev && prev.varMi && prev.varMi(k)); },
    kapat: function () { if (acik()) kapat(); else if (prev && prev.kapat) prev.kapat(); },
    liste: function () { var l = prev && prev.liste ? prev.liste() : []; return l.indexOf("renkBlok") < 0 ? l.concat("renkBlok") : l; }
  });
  D.addEventListener("anasayfa", function () { if (acik()) { root.style.display = "none"; o = null; } });
})(window);
