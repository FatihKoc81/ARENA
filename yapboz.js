/* yapboz.js — Yapboz (gerçek yapboz parçaları), sahip 2026-12-03. Strateji Oyunları › Yapboz (id: yapboz).
   Resimler: kodla çizilen manzaralar (internetsiz), telefondan fotoğraf, internet varsa çevrimiçi fotoğraf.
   Parçalar sürüklenir; doğru yerine yakın bırakılınca oturur. Tam ekran, sayfa kaymaz. */
(function (W) {
  "use strict";
  var D = W.document, prev = W.ArenaMiniOyunlar, root = null, o = null;
  function oku(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : x; } catch (e) { return v; } }
  function yaz(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function rng(seed) { var a = seed >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ------------------------------------------------------------ manzaralar
  function grad(g, y0, y1, renk) { var l = g.createLinearGradient(0, y0, 0, y1); renk.forEach(function (c, i) { l.addColorStop(i / (renk.length - 1), c); }); return l; }
  function dagSirasi(g, w, h, y, yuk, renk, r, kar) {
    g.fillStyle = renk; g.beginPath(); g.moveTo(0, h); var x = 0, py = y;
    var tepe = [];
    while (x <= w + 40) { var ny = y - r() * yuk; tepe.push([x, ny]); g.lineTo(x, ny); x += 30 + r() * 90; }
    g.lineTo(w, h); g.closePath(); g.fill();
    if (kar) { g.fillStyle = kar; tepe.forEach(function (t, i) { if (t[1] < y - yuk * .55 && i) { var a = tepe[i - 1], b = tepe[i + 1] || t; g.beginPath(); g.moveTo(t[0], t[1]); g.lineTo(t[0] + (a[0] - t[0]) * .25, t[1] + (a[1] - t[1]) * .25 + 8); g.lineTo(t[0], t[1] + 14); g.lineTo(t[0] + (b[0] - t[0]) * .25, t[1] + (b[1] - t[1]) * .25 + 8); g.fill(); } }); }
  }
  function cam(g, x, y, s, renk) { g.fillStyle = renk; for (var k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y - s * (1 - k * .22)); g.lineTo(x - s * (.22 + k * .07), y - s * (.55 - k * .2)); g.lineTo(x + s * (.22 + k * .07), y - s * (.55 - k * .2)); g.fill(); } g.fillRect(x - s * .04, y - s * .1, s * .08, s * .14); }
  function yildizlar(g, w, h, r, n) { for (var i = 0; i < n; i++) { g.fillStyle = "rgba(255,255,255," + (.3 + r() * .7) + ")"; var s = r() * 1.8 + .4; g.fillRect(r() * w, r() * h, s, s); } }
  function bulut(g, x, y, s, renk) { g.fillStyle = renk; [[0, 0, 1], [.8, -.25, .8], [1.6, 0, .9], [.7, .25, .75], [-.7, .15, .7]].forEach(function (c) { g.beginPath(); g.arc(x + c[0] * s, y + c[1] * s, c[2] * s, 0, 7); g.fill(); }); }
  function doku(g, w, h, r, guc) { var n = Math.floor(w * h / 60); for (var i = 0; i < n; i++) { g.fillStyle = r() < .5 ? "rgba(255,255,255," + guc + ")" : "rgba(0,0,0," + guc + ")"; g.fillRect(r() * w, r() * h, 2, 2); } }
  var SAHNE = [
    { ad: "Gün Batımı", ciz: function (g, w, h, r) {
      g.fillStyle = grad(g, 0, h * .62, ["#2b1055", "#7b2a7a", "#e2537a", "#ff9a4d", "#ffd27a"]); g.fillRect(0, 0, w, h * .62);
      var sx = w * .6, sy = h * .5; var gl = g.createRadialGradient(sx, sy, 0, sx, sy, w * .5); gl.addColorStop(0, "#fff6c0"); gl.addColorStop(.12, "#ffd36a"); gl.addColorStop(.4, "rgba(255,140,60,.35)"); gl.addColorStop(1, "rgba(255,120,60,0)"); g.fillStyle = gl; g.fillRect(0, 0, w, h * .62);
      g.fillStyle = "#fff3b0"; g.beginPath(); g.arc(sx, sy, w * .07, 0, 7); g.fill();
      for (var i = 0; i < 7; i++) bulut(g, r() * w, h * (.12 + r() * .25), w * (.03 + r() * .04), "rgba(120,40,110," + (.25 + r() * .3) + ")");
      g.fillStyle = grad(g, h * .62, h, ["#ff8a50", "#a1406e", "#3a1650", "#1a0a2a"]); g.fillRect(0, h * .62, w, h * .38);
      for (i = 0; i < 160; i++) { var yy = h * .62 + Math.pow(r(), 1.6) * h * .38, ww = (8 + r() * 50) * (1 + (yy - h * .62) / h * 3); g.fillStyle = "rgba(255," + (190 + r() * 60 | 0) + ",120," + (.15 + r() * .5) * (1 - Math.abs(r() * w - sx) / w) + ")"; g.fillRect(sx - ww / 2 + (r() - .5) * w * .35, yy, ww, 2); }
      g.fillStyle = "#14061c"; g.beginPath(); g.moveTo(0, h * .66); g.quadraticCurveTo(w * .2, h * .6, w * .38, h * .7); g.lineTo(w * .38, h); g.lineTo(0, h); g.fill();
      for (i = 0; i < 3; i++) { var tx = w * (.06 + i * .1), ty = h * (.64 + i * .02); g.strokeStyle = "#14061c"; g.lineWidth = w * .012; g.beginPath(); g.moveTo(tx, ty + h * .05); g.quadraticCurveTo(tx + w * .02, ty - h * .1, tx + w * .01, ty - h * .2); g.stroke(); for (var k = 0; k < 8; k++) { g.beginPath(); g.ellipse(tx + w * .01 + (r() - .5) * w * .14, ty - h * .2 + (r() - .5) * h * .06, w * .05, h * .018, r() * 3, 0, 7); g.fillStyle = "#14061c"; g.fill(); } }
      g.fillStyle = "#14061c"; var bx = w * .72, by = h * .8; g.beginPath(); g.moveTo(bx - w * .09, by); g.lineTo(bx + w * .09, by); g.lineTo(bx + w * .065, by + h * .02); g.lineTo(bx - w * .065, by + h * .02); g.fill(); g.fillRect(bx - 2, by - h * .08, 3, h * .08); g.beginPath(); g.moveTo(bx + 2, by - h * .075); g.lineTo(bx + w * .06, by - h * .01); g.lineTo(bx + 2, by - h * .01); g.fill();
      doku(g, w, h, r, .03);
    } },
    { ad: "Karlı Dağlar", ciz: function (g, w, h, r) {
      g.fillStyle = grad(g, 0, h * .55, ["#4f86c6", "#8ec0ea", "#dff1ff"]); g.fillRect(0, 0, w, h);
      for (var i = 0; i < 5; i++) bulut(g, r() * w, h * (.06 + r() * .18), w * (.04 + r() * .04), "rgba(255,255,255,.85)");
      dagSirasi(g, w, h, h * .42, h * .25, "#7a8fb5", r, "#f4f8ff");
      dagSirasi(g, w, h, h * .5, h * .18, "#4f6790", r, "#e8f0ff");
      dagSirasi(g, w, h, h * .58, h * .1, "#2f5a4a", r, null);
      g.fillStyle = grad(g, h * .6, h * .8, ["#5d8fc4", "#2e5c88", "#1d3d5e"]); g.fillRect(0, h * .6, w, h * .2);
      for (i = 0; i < 90; i++) { g.fillStyle = "rgba(255,255,255," + r() * .35 + ")"; g.fillRect(r() * w, h * .6 + r() * h * .2, 10 + r() * 40, 1.5); }
      g.fillStyle = grad(g, h * .78, h, ["#3f7a3a", "#2a5a27", "#1b3d19"]); g.fillRect(0, h * .78, w, h * .22);
      for (i = 0; i < 26; i++) cam(g, r() * w, h * (.8 + r() * .2), h * (.08 + r() * .1), r() < .5 ? "#123a1e" : "#1c4a28");
      for (i = 0; i < 60; i++) { g.fillStyle = ["#ffe066", "#ff7aa8", "#fff"][i % 3]; g.beginPath(); g.arc(r() * w, h * (.86 + r() * .14), 2 + r() * 2, 0, 7); g.fill(); }
      doku(g, w, h, r, .025);
    } },
    { ad: "Gece Şehri", ciz: function (g, w, h, r) {
      g.fillStyle = grad(g, 0, h * .7, ["#050818", "#0f1a44", "#2a2f6e", "#6a3f8a"]); g.fillRect(0, 0, w, h);
      yildizlar(g, w, h * .5, r, 260);
      g.fillStyle = "#fff8d8"; g.beginPath(); g.arc(w * .78, h * .14, w * .06, 0, 7); g.fill(); g.fillStyle = "#0f1a44"; g.beginPath(); g.arc(w * .755, h * .13, w * .055, 0, 7); g.fill();
      var x = 0; while (x < w) { var bw = w * (.05 + r() * .08), bh = h * (.12 + r() * .35), by = h * .7 - bh; g.fillStyle = "hsl(" + (230 + r() * 30) + ",30%," + (10 + r() * 10) + "%)"; g.fillRect(x, by, bw, bh); if (r() < .3) { g.fillRect(x + bw * .4, by - h * .05, bw * .2, h * .05); }
        for (var yy = by + 6; yy < h * .7 - 6; yy += 10) for (var xx = x + 4; xx < x + bw - 6; xx += 8) if (r() < .45) { g.fillStyle = ["#ffd86b", "#ffe9a8", "#ffb84d", "#9fd8ff"][r() * 4 | 0]; g.fillRect(xx, yy, 4, 5); }
        x += bw + 1; }
      g.fillStyle = grad(g, h * .7, h, ["#1a1640", "#0b0a22", "#05040f"]); g.fillRect(0, h * .7, w, h * .3);
      for (var i = 0; i < 500; i++) { var rx = r() * w, ry = h * .7 + r() * h * .3; g.fillStyle = "rgba(255," + (180 + r() * 70 | 0) + ",110," + r() * .35 + ")"; g.fillRect(rx, ry, 3 + r() * 14, 1.5); }
      g.strokeStyle = "#c9c9d9"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h * .78); g.lineTo(w, h * .74); g.stroke(); for (i = 0; i < 14; i++) { g.fillStyle = "#ffd86b"; g.beginPath(); g.arc(i * w / 13, h * (.78 - i * .04 / 13) - 6, 3, 0, 7); g.fill(); }
      doku(g, w, h, r, .02);
    } },
    { ad: "Balon Vadisi", ciz: function (g, w, h, r) {
      g.fillStyle = grad(g, 0, h * .7, ["#ffb38a", "#ffd9a8", "#cfe6ff", "#9cc8f0"]); g.fillRect(0, 0, w, h);
      for (var i = 0; i < 6; i++) bulut(g, r() * w, h * (.1 + r() * .3), w * (.03 + r() * .05), "rgba(255,255,255,.7)");
      dagSirasi(g, w, h, h * .66, h * .14, "#c7a27a", r, null); dagSirasi(g, w, h, h * .74, h * .1, "#a47452", r, null);
      g.fillStyle = grad(g, h * .78, h, ["#8c5b3a", "#6b402a"]); g.fillRect(0, h * .8, w, h * .2);
      for (i = 0; i < 40; i++) { g.fillStyle = "rgba(60,30,20," + (.3 + r() * .4) + ")"; g.beginPath(); g.ellipse(r() * w, h * (.82 + r() * .18), 6 + r() * 12, 14 + r() * 20, 0, 0, 7); g.fill(); }
      var R = ["#e63946", "#f4a261", "#2a9d8f", "#e9c46a", "#7b2cbf", "#ff5d8f", "#3a86ff"];
      for (i = 0; i < 11; i++) { var bx = r() * w, by = h * (.08 + r() * .6), s = w * (.03 + r() * .07) * (1 - by / h * .5);
        for (var k = 0; k < 6; k++) { g.fillStyle = R[(i + k) % R.length]; g.beginPath(); g.ellipse(bx, by, s * (1 - k / 6), s * 1.15, 0, 0, 7); g.fill(); }
        g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1; g.beginPath(); g.ellipse(bx, by, s, s * 1.15, 0, 0, 7); g.stroke();
        g.strokeStyle = "#5a3a20"; g.beginPath(); g.moveTo(bx - s * .5, by + s * 1); g.lineTo(bx - s * .2, by + s * 1.6); g.moveTo(bx + s * .5, by + s); g.lineTo(bx + s * .2, by + s * 1.6); g.stroke(); g.fillStyle = "#7a4a26"; g.fillRect(bx - s * .22, by + s * 1.6, s * .44, s * .3); }
      doku(g, w, h, r, .025);
    } },
    { ad: "Deniz Feneri", ciz: function (g, w, h, r) {
      g.fillStyle = grad(g, 0, h * .55, ["#3b7fd1", "#79b6ee", "#cfe8ff"]); g.fillRect(0, 0, w, h);
      for (var i = 0; i < 6; i++) bulut(g, r() * w, h * (.06 + r() * .22), w * (.04 + r() * .05), "rgba(255,255,255,.9)");
      g.fillStyle = grad(g, h * .55, h, ["#2f7fb0", "#1f5f8a", "#123e5e"]); g.fillRect(0, h * .55, w, h * .45);
      for (i = 0; i < 260; i++) { g.fillStyle = "rgba(255,255,255," + r() * .45 + ")"; g.fillRect(r() * w, h * .55 + r() * h * .45, 8 + r() * 30, 2); }
      g.fillStyle = "#5c524a"; g.beginPath(); g.moveTo(w * .25, h); g.lineTo(w * .3, h * .74); g.lineTo(w * .45, h * .68); g.lineTo(w * .75, h * .7); g.lineTo(w * .9, h * .8); g.lineTo(w, h * .84); g.lineTo(w, h); g.fill();
      g.fillStyle = "#7d7066"; for (i = 0; i < 30; i++) { g.beginPath(); g.ellipse(w * (.3 + r() * .7), h * (.72 + r() * .26), 10 + r() * 30, 6 + r() * 14, r(), 0, 7); g.fill(); }
      g.fillStyle = "#3f9a3a"; g.beginPath(); g.moveTo(w * .4, h * .7); g.quadraticCurveTo(w * .6, h * .64, w * .85, h * .72); g.lineTo(w * .4, h * .72); g.fill();
      var lx = w * .55, lt = h * .2, lb = h * .68, tw = w * .09, bw2 = w * .13;
      for (i = 0; i < 6; i++) { var y0 = lt + (lb - lt) * i / 6, y1 = lt + (lb - lt) * (i + 1) / 6, a0 = tw + (bw2 - tw) * i / 6, a1 = tw + (bw2 - tw) * (i + 1) / 6; g.fillStyle = i % 2 ? "#fff" : "#d62828"; g.beginPath(); g.moveTo(lx - a0 / 2, y0); g.lineTo(lx + a0 / 2, y0); g.lineTo(lx + a1 / 2, y1); g.lineTo(lx - a1 / 2, y1); g.fill(); }
      g.fillStyle = "#222"; g.fillRect(lx - tw * .7, lt - h * .015, tw * 1.4, h * .015); g.fillStyle = "#ffe066"; g.fillRect(lx - tw * .4, lt - h * .07, tw * .8, h * .055); g.fillStyle = "#222"; g.beginPath(); g.moveTo(lx - tw * .55, lt - h * .07); g.lineTo(lx, lt - h * .11); g.lineTo(lx + tw * .55, lt - h * .07); g.fill();
      g.fillStyle = "rgba(255,240,150,.25)"; g.beginPath(); g.moveTo(lx, lt - h * .045); g.lineTo(0, lt - h * .12); g.lineTo(0, lt + h * .02); g.fill();
      var hx = w * .66, hy = h * .62; g.fillStyle = "#f3efe6"; g.fillRect(hx, hy, w * .16, h * .07); g.fillStyle = "#b02a2a"; g.beginPath(); g.moveTo(hx - w * .01, hy); g.lineTo(hx + w * .08, hy - h * .045); g.lineTo(hx + w * .17, hy); g.fill(); g.fillStyle = "#2c3e50"; for (i = 0; i < 3; i++) g.fillRect(hx + w * (.02 + i * .05), hy + h * .02, w * .025, h * .025);
      doku(g, w, h, r, .025);
    } },
    { ad: "Kuzey Işıkları", ciz: function (g, w, h, r) {
      g.fillStyle = grad(g, 0, h * .7, ["#020615", "#06163a", "#0b2a4a"]); g.fillRect(0, 0, w, h); yildizlar(g, w, h * .7, r, 300);
      for (var b = 0; b < 4; b++) { g.globalCompositeOperation = "lighter"; for (var x = 0; x < w; x += 3) { var y = h * (.18 + b * .07) + Math.sin(x / w * 6 + b) * h * .06 + Math.sin(x / w * 17 + b * 2) * h * .015, L = h * (.12 + .1 * Math.sin(x / w * 4 + b)); var l = g.createLinearGradient(0, y - L, 0, y + 10); l.addColorStop(0, "rgba(120,60,200,0)"); l.addColorStop(.6, b % 2 ? "rgba(80,255,170,.10)" : "rgba(60,220,255,.08)"); l.addColorStop(1, "rgba(160,255,200,.22)"); g.fillStyle = l; g.fillRect(x, y - L, 3, L + 10); } g.globalCompositeOperation = "source-over"; }
      dagSirasi(g, w, h, h * .66, h * .12, "#1a2a44", r, "#cfe0f5");
      g.fillStyle = grad(g, h * .7, h, ["#dfe9f7", "#b9cbe4", "#8fa6c8"]); g.beginPath(); g.moveTo(0, h * .72); g.quadraticCurveTo(w * .5, h * .66, w, h * .74); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      for (var i = 0; i < 18; i++) cam(g, r() * w, h * (.75 + r() * .2), h * (.06 + r() * .08), "#0d1f2c");
      var cx = w * .3, cy = h * .82; g.fillStyle = "#5a3418"; g.fillRect(cx, cy, w * .16, h * .07); g.fillStyle = "#e8eef8"; g.beginPath(); g.moveTo(cx - w * .02, cy); g.lineTo(cx + w * .08, cy - h * .05); g.lineTo(cx + w * .18, cy); g.fill(); g.fillStyle = "#ffcf5c"; g.fillRect(cx + w * .03, cy + h * .02, w * .03, h * .025); g.fillRect(cx + w * .1, cy + h * .02, w * .03, h * .025);
      doku(g, w, h, r, .02);
    } },
    { ad: "Lale Bahçesi", ciz: function (g, w, h, r) {
      g.fillStyle = grad(g, 0, h * .45, ["#5aa9e6", "#a8d8ff", "#e9f6ff"]); g.fillRect(0, 0, w, h);
      for (var i = 0; i < 5; i++) bulut(g, r() * w, h * (.06 + r() * .2), w * (.04 + r() * .04), "rgba(255,255,255,.9)");
      g.fillStyle = "#6fae4a"; g.fillRect(0, h * .44, w, h * .56);
      var mx = w * .78, my = h * .44; g.fillStyle = "#8a5a3a"; g.beginPath(); g.moveTo(mx - w * .05, my); g.lineTo(mx - w * .025, my - h * .14); g.lineTo(mx + w * .025, my - h * .14); g.lineTo(mx + w * .05, my); g.fill(); g.strokeStyle = "#f3e9d8"; g.lineWidth = w * .012; for (i = 0; i < 4; i++) { var a = i * Math.PI / 2 + .4; g.beginPath(); g.moveTo(mx, my - h * .14); g.lineTo(mx + Math.cos(a) * w * .1, my - h * .14 + Math.sin(a) * w * .1); g.stroke(); }
      var R = ["#e63946", "#ff7aa8", "#ffd23f", "#f77f00", "#9d4edd", "#ffffff"];
      for (var s = 0; s < 9; s++) { var y0 = h * .45 + Math.pow(s / 9, 1.6) * h * .55, y1 = h * .45 + Math.pow((s + 1) / 9, 1.6) * h * .55; g.fillStyle = R[s % R.length]; g.fillRect(0, y0, w, (y1 - y0) * .82);
        var n = 8 + s * 5, sz = (y1 - y0) * .5; for (i = 0; i < n; i++) { var tx = (i + r() * .6) * w / n, ty = y0 + (y1 - y0) * .35; g.fillStyle = "#2f7a2a"; g.fillRect(tx, ty, Math.max(1, sz * .12), sz * .9); g.fillStyle = R[s % R.length]; g.beginPath(); g.ellipse(tx, ty, sz * .35, sz * .5, 0, 0, 7); g.fill(); g.fillStyle = "rgba(0,0,0,.15)"; g.beginPath(); g.ellipse(tx + sz * .12, ty, sz * .12, sz * .45, 0, 0, 7); g.fill(); } }
      doku(g, w, h, r, .025);
    } },
    { ad: "Çöl Kervanı", ciz: function (g, w, h, r) {
      g.fillStyle = grad(g, 0, h * .6, ["#3d2c8d", "#c94b7c", "#ff8c42", "#ffd166"]); g.fillRect(0, 0, w, h);
      g.fillStyle = "#fff1b8"; g.beginPath(); g.arc(w * .3, h * .5, w * .1, 0, 7); g.fill();
      var dun = ["#e39a4f", "#d07f3a", "#b9652b", "#9a4e21"];
      dun.forEach(function (c, k) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); var y = h * (.55 + k * .1); g.lineTo(0, y); for (var x = 0; x <= w; x += w / 6) { g.quadraticCurveTo(x + w / 12, y - h * (.04 + r() * .06), x + w / 6, y + (r() - .5) * h * .04); } g.lineTo(w, h); g.fill(); });
      for (var i = 0; i < 400; i++) { g.fillStyle = "rgba(255,220,160," + r() * .25 + ")"; g.fillRect(r() * w, h * (.6 + r() * .4), 6 + r() * 16, 1.5); }
      for (i = 0; i < 4; i++) { var cx = w * (.45 + i * .11), cy = h * (.62 - i * .005), s = w * .04; g.fillStyle = "#2a1408"; g.beginPath(); g.ellipse(cx, cy, s, s * .45, 0, 0, 7); g.fill(); g.beginPath(); g.arc(cx - s * .2, cy - s * .4, s * .35, 0, 7); g.fill(); g.fillRect(cx - s * .8, cy - s * .2, s * .3, s * .3); g.beginPath(); g.ellipse(cx - s * 1.1, cy - s * .55, s * .3, s * .16, -.3, 0, 7); g.fill(); g.fillRect(cx - s * .7, cy, s * .12, s * .8); g.fillRect(cx + s * .55, cy, s * .12, s * .8); g.fillRect(cx - s * .3, cy, s * .12, s * .8); g.fillRect(cx + s * .25, cy, s * .12, s * .8); }
      doku(g, w, h, r, .025);
    } }
  ];
  var PARCA = [25,50,100,250,500,1000];
  var BOYUT={25:[5,5],50:[5,10],100:[10,10],250:[10,25],500:[20,25],1000:[25,40]};
  // Additional gallery entries are appended, never renumber original scenes or completion keys.
  var EK_RESIMLER=/* ARENA Yapboz: 24 original, offline, deterministic illustrated puzzles.
 * Every scene is authored with Canvas2D primitives and original palettes.
 * Exports an array to append after legacy scenes; never changes legacy IDs. */
(function(){
"use strict";
const W=360,H=480,PI=Math.PI;
function color(v){return v}
function grad(g,x0,y0,x1,y1,stops){let k=g.createLinearGradient(x0,y0,x1,y1);stops.forEach((c,i)=>k.addColorStop(i/(stops.length-1),c));return k}
function rad(g,x,y,r,stops){let k=g.createRadialGradient(x,y,0,x,y,r);stops.forEach((c,i)=>k.addColorStop(i/(stops.length-1),c));return k}
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function path(g,d,c,stroke=null,sw=1){g.beginPath();for(const q of d){const [op,...a]=q;if(op==='M')g.moveTo(...a);else if(op==='L')g.lineTo(...a);else if(op==='Q')g.quadraticCurveTo(...a);else if(op==='C')g.bezierCurveTo(...a);else if(op==='Z')g.closePath()}if(c){g.fillStyle=c;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.lineJoin='round';g.lineCap='round';g.stroke()}}
function poly(g,p,c,stroke=null,sw=1){path(g,p.map((v,i)=>[i?'L':'M',...v]).concat([['Z']]),c,stroke,sw)}
function line(g,p,c,sw=1){path(g,p.map((v,i)=>[i?'L':'M',...v]),null,c,sw)}
function ell(g,x,y,rx,ry,c,rot=0,stroke=null,sw=1){g.beginPath();g.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),rot,0,2*PI);g.fillStyle=c;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke()}}
function dot(g,x,y,r,c){ell(g,x,y,r,r,c)}
function arc(g,x,y,r,a,b,c,sw=1){g.beginPath();g.arc(x,y,r,a,b);g.strokeStyle=c;g.lineWidth=sw;g.lineCap='round';g.stroke()}
function shape(g,x,y,s,fn,rot=0){g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);fn();g.restore()}
function sky(g,a,b,cy=280){rect(g,0,0,W,H,grad(g,0,0,0,cy,[a,b]))}
function sun(g,x,y,r,c='#fff5d7',halo='rgba(255,229,168,.55)'){rect(g,x-r*4,y-r*4,r*8,r*8,rad(g,x,y,r*4,[halo,'rgba(255,205,130,0)']));dot(g,x,y,r,c)}
function cloud(g,x,y,s,col='rgba(255,248,235,.65)'){for(const [dx,dy,rx,ry]of [[-28,6,28,9],[-12,0,30,13],[12,-5,26,15],[32,4,29,10],[0,10,45,9]])ell(g,x+dx*s,y+dy*s,rx*s,ry*s,col)}
function mountain(g,r,y,amplitude,c,snow=null,seed=0){let pts=[[-30,y]],x=-30;while(x<390){x+=24+r()*38;pts.push([x,y-amplitude*(.18+r()*.82)])}pts.push([390,y]);poly(g,[[-30,H],...pts,[390,H]],c);for(let i=1;i<pts.length-1;i++){let [a,b]=pts[i],p=pts[i-1],q=pts[i+1];if(snow){let left=[a+(p[0]-a)*.38,b+(p[1]-b)*.38],right=[a+(q[0]-a)*.4,b+(q[1]-b)*.4];poly(g,[[a,b],right,[a+3,b+14],[a-5,b+10],left],snow);poly(g,[[a,b],right,[a+9,y],[a+3,b+14]],'rgba(40,73,107,.16)')}else poly(g,[[a,b],[q[0],q[1]],[a+12,y+16]],'rgba(0,0,0,.075)')}}
function pine(g,x,y,s,c,h='#b9dbc1',snow=false){g.save();g.translate(x,y);g.scale(s,s);rect(g,-2,-23,4,23,'#4d3931');for(let k=4;k>=0;k--){let t=k/4,yy=-66+t*42,ww=6+t*15;poly(g,[[0,yy-16],[-ww,yy+21],[-ww*.35,yy+19],[-ww*.8,yy+25],[ww,yy+23]],c);path(g,[['M',0,yy-10],['L',-ww*.7,yy+19],['L',-ww*.18,yy+16]],null,h,1.1);if(snow)path(g,[['M',0,yy-9],['L',-ww*.44,yy+5],['L',-ww*.7,yy+18],['Q',-ww*.05,yy+12,ww*.65,yy+20]],null,'rgba(232,245,255,.8)',1.8)}g.restore()}
function tree(g,r,x,y,s,c1,c2,c3){g.save();g.translate(x,y);g.scale(s,s);path(g,[['M',-3,4],['Q',-2,-22,2,-67],['L',7,-67],['Q',3,-24,6,4],['Z']],grad(g,-5,0,8,0,['#5a3934','#a87554']));line(g,[[2,-28],[-24,-59]],'#6e4836',2.5);line(g,[[4,-30],[24,-67]],'#6e4836',2.5);for(let k=0;k<42;k++){let a=r()*2*PI,d=Math.sqrt(r())*37,xx=Math.cos(a)*d,yy=-65+Math.sin(a)*d*.82;ell(g,xx,yy,8+r()*13,6+r()*10,[c1,c2,c3][k%3],r()*PI)}g.restore()}
function water(g,r,y,colors,n=250){rect(g,0,y,W,H-y,grad(g,0,y,0,H,colors));for(let i=0;i<n;i++){let yy=y+Math.pow(r(),1.45)*(H-y),x=r()*W,w=(3+r()*24)*(1+1.5*(yy-y)/(H-y));path(g,[['M',x,yy],['Q',x+w*.5,yy-1.5,x+w,yy]],null,i%3?'rgba(255,255,255,.13)':'rgba(8,30,44,.17)',.4+r()*1.6)}}
function flowers(g,r,y,n,colors,scale=1){for(let i=0;i<n;i++){let x=r()*W,yy=y+r()*(H-y),s=(.65+r()*1.15)*scale;line(g,[[x,yy+7*s],[x,yy]],'#305b49',.6*s);for(let k=0;k<5;k++){let a=k*2*PI/5;ell(g,x+Math.cos(a)*2*s,yy+Math.sin(a)*2*s,1.8*s,1.15*s,colors[i%colors.length],a)}dot(g,x,yy,.85*s,'#ffd687')}}
function stars(g,r,n,cy=H){for(let i=0;i<n;i++){let x=r()*W,y=r()*cy,s=.3+r()*1.15;dot(g,x,y,s,['#f8f3ff','#d8ccff','#8fd6ff','#ffd7a5'][i%4]);if(i%19===0){line(g,[[x-3,y],[x+3,y]],'rgba(240,239,255,.6)',.65);line(g,[[x,y-3],[x,y+3]],'rgba(240,239,255,.6)',.65)}}}
function grain(g,r,w,h){const n=Math.min(3100,Math.floor(w*h/35));for(let i=0;i<n;i++){g.fillStyle=i%2?'rgba(255,250,235,.035)':'rgba(7,17,28,.034)';g.fillRect(r()*W,r()*H,.6+r()*1.4,.6+r()*1.4)}rect(g,0,0,W,H,rad(g,W*.5,H*.44,330,['rgba(0,0,0,0)','rgba(0,0,0,0)','rgba(5,11,28,.18)']))}
function bird(g,x,y,s,c='#503849'){path(g,[['M',x-s,y],['Q',x-s*.48,y-s*.6,x,y],['Q',x+s*.48,y-s*.6,x+s,y]],null,c,Math.max(.5,s*.12))}
function rock(g,r,x,y,s,c1='#557064',c2='#314d4a'){let pts=[[-1.2,.2],[-.8,-.7],[.15,-.95],[.87,-.5],[1.2,.25],[.7,.55],[-.8,.6]].map(([a,b])=>[x+a*s,y+b*s]);poly(g,pts,c1);poly(g,[pts[2],pts[3],pts[4],pts[5],[x,y+s*.2]],c2);line(g,[pts[1],pts[2],pts[3]],'rgba(255,255,255,.22)',Math.max(.5,s*.04))}
function house(g,x,y,w,h,wall='#d7b18d',roof='#a6534d',lit=false){rect(g,x,y-h,w,h,grad(g,x,y-h,x+w,y,[wall,'#745e68']));poly(g,[[x-5,y-h],[x+w*.52,y-h-h*.48],[x+w+5,y-h]],roof);line(g,[[x-5,y-h],[x+w*.52,y-h-h*.48],[x+w+5,y-h]],'#542f36',1.4);rect(g,x+w*.43,y-h*.42,w*.18,h*.42,'#674a48');for(const k of [.16,.72]){rect(g,x+w*k,y-h*.68,w*.16,h*.2,'#4d5366');rect(g,x+w*k+1,y-h*.68+1,w*.16-2,h*.2-2,lit?'#ffe29a':'#83adbd');line(g,[[x+w*(k+.08),y-h*.68],[x+w*(k+.08),y-h*.48]],'#f1d1a6',.6)}}
function pagoda(g,x,y,s){shape(g,x,y,s,()=>{rect(g,-24,-72,48,72,grad(g,-24,0,24,0,['#b3404a','#ed9865','#9e3f46']));for(let i=0;i<4;i++){let yy=-26-i*26,w=38-i*6;path(g,[['M',-w,yy],['Q',-w*.45,yy-9,-w*.28,yy-20],['L',w*.28,yy-20],['Q',w*.45,yy-9,w,yy],['Q',0,yy+8,-w,yy],['Z']],grad(g,0,yy-20,0,yy+6,['#255b65','#17343f','#10242e']),'#bf855e',1.4);rect(g,-w*.25,yy+6,w*.5,16,'#d59160');line(g,[[-w*.1,yy+5],[-w*.1,yy+20]],'#613c3a',2);line(g,[[w*.1,yy+5],[w*.1,yy+20]],'#613c3a',2)}rect(g,-2,-126,4,27,'#a97951');dot(g,0,-128,3,'#ffe3a0')})}
function fish(g,x,y,s,c,dir=1){shape(g,x,y,s,()=>{g.scale(dir,1);ell(g,0,0,12,6,c);poly(g,[[-7,0],[-18,-8],[-16,8]],c);path(g,[['M',-2,-4],['Q',5,-9,7,-3]],null,'rgba(255,255,255,.45)',1.2);dot(g,7,-1,1.25,'#102a38')})}
function leaf(g,x,y,s,c,a){shape(g,x,y,s,()=>{path(g,[['M',0,0],['C',-15,-11,-13,-45,0,-52],['C',18,-27,14,-10,0,0],['Z']],c);path(g,[['M',0,0],['Q',-1,-24,0,-47]],null,'rgba(235,253,180,.35)',1.2)},a)}
function scene(id,ad,kategori,fn){return {id:"art-"+id,ad,kategori,ciz:function(g,w,h,r){g.save();g.scale(w/W,h/H);try{fn(g,r);grain(g,r,w,h)}finally{g.restore()}}}}
const A=[];
A.push(scene('emerald-lake','Zümrüt Göl','Doğa',(g,r)=>{
 sky(g,'#437fa9','#f9d7b8',270);sun(g,274,76,33,'#fff0c2');cloud(g,73,92,1.1);cloud(g,274,130,.95);
 mountain(g,r,224,153,'#7e99b6','#eff6f9');mountain(g,r,259,104,'#496c85','#dceef2');mountain(g,r,277,61,'#2c5b64');
 water(g,r,271,['#8cd3c8','#3bb2b1','#216a81','#164e64'],380);
 for(let j=0;j<16;j++)pine(g,j*25-12,278,.35+r()*.55,'#214d50','#7cbd9d');
 path(g,[['M',0,352],['Q',59,324,102,364],['Q',170,408,360,390],['L',360,480],['L',0,480],['Z']],grad(g,0,346,0,480,['#67965a','#345b46','#203f3b']));
 pine(g,32,444,2.4,'#234a49','#639a75');pine(g,331,466,2.8,'#203d42','#719d72');
 house(g,104,371,51,33,'#edbb86','#8f4c45',true);for(let k=0;k<12;k++)rock(g,r,r()*W,410+r()*60,3+r()*7,'#71877a','#526866');flowers(g,r,405,110,['#ffd385','#f5a4ba','#f7eadd'],1.2);
}));
A.push(scene('cherry-temple','Sakura Tapınağı','Doğa',(g,r)=>{
 sky(g,'#8bb4d5','#f9c8ba',272);sun(g,269,90,29);cloud(g,78,115,.85);mountain(g,r,231,123,'#758ba9','#fff2eb');mountain(g,r,264,50,'#58888b');
 water(g,r,269,['#a9c7bc','#8db4af','#527e89'],250);path(g,[['M',0,332],['Q',115,309,194,349],['Q',257,372,360,332],['L',360,480],['L',0,480],['Z']],grad(g,0,320,0,480,['#729e75','#335a53']));
 pagoda(g,212,278,1.35);path(g,[['M',45,381],['Q',180,255,315,381],['L',315,391],['Q',180,290,45,391],['Z']], '#9e5654');path(g,[['M',45,376],['Q',180,253,315,376]],null,'#f0b79c',5);for(let i=0;i<14;i++){let x=50+i*20,y=376-110*Math.sin((x-45)/270*PI);line(g,[[x,y-11],[x,y+19]],'#7b4a48',2)}
 tree(g,r,37,268,2.1,'#d77fa3','#f4aec0','#ffe1db');tree(g,r,331,284,1.95,'#ca719c','#e99cad','#ffd9cc');for(let i=0;i<130;i++){let x=r()*W,y=160+r()*300;ell(g,x,y,1.5+r()*2,1,'rgba(255,198,206,.65)',r()*PI)}
 flowers(g,r,413,88,['#fdaec3','#ead8fa','#fff0c0']);
}));
A.push(scene('golden-dunes','Altın Çöl','Doğa',(g,r)=>{
 sky(g,'#32466d','#f6a76c',290);sun(g,255,172,35,'#fff0b2','rgba(255,173,98,.55)');cloud(g,75,100,.9,'rgba(245,170,135,.3)');
 for(let k=0;k<5;k++){let y=225+k*53,c=[['#cf9671','#e5a16f'],['#f5b56f','#b86f57'],['#e4a15d','#b66a49'],['#dc935a','#934b40'],['#d57b48','#7e463b']][k];path(g,[['M',0,y],['C',90,y-76,166,y+52,252,y-20],['Q',320,y-54,360,y+12],['L',360,480],['L',0,480],['Z']],grad(g,0,y-40,0,480,c));for(let i=0;i<35;i++){let x=r()*W,yy=y+r()*50;path(g,[['M',x,yy],['Q',x+11,yy-4,x+27,yy]],null,'rgba(105,56,45,.08)',.6)}}
 function camel(x,y,s){shape(g,x,y,s,()=>{ell(g,0,-22,19,9,'#513c43');ell(g,-7,-29,7,8,'#513c43');ell(g,7,-29,7,8,'#513c43');path(g,[['M',12,-23],['Q',17,-42,27,-45],['L',33,-42],['L',28,-37],['L',23,-38],['Q',21,-21,14,-19],['Z']],'#513c43');for(let k of [-12,-5,9,15])line(g,[[k,-18],[k-3,-4],[k+3,0]],'#513c43',2.6);line(g,[[-17,-23],[-22,-10]],'#513c43',1.5)})}
 camel(89,328,.75);camel(124,332,.72);camel(161,335,.68);for(let i=0;i<5;i++)bird(g,65+i*38,135+r()*30,4+r()*3,'#755367');
 for(let i=0;i<12;i++)rock(g,r,r()*W,445+r()*30,2+r()*4,'#a95e3d','#8e4b37');
}));
A.push(scene('forest-falls','Şelale Ormanı','Doğa',(g,r)=>{
 sky(g,'#6f9da5','#d8e4b9',260);sun(g,164,75,26,'#fff5d0');mountain(g,r,218,105,'#53777a');mountain(g,r,252,65,'#315c5c');
 for(let k=0;k<3;k++)for(let i=0;i<17;i++)pine(g,i*24-8,245+k*28,.5+k*.2+r()*.5,['#537f72','#376a5d','#27534c'][k],'#7fa68b');
 rect(g,0,263,W,H-263,grad(g,0,263,0,H,['#315d55','#1c4244']));for(let i=0;i<27;i++)rock(g,r,r()*W,235+r()*170,12+r()*22,'#627c70','#36564e');
 path(g,[['M',169,202],['L',217,207],['Q',212,274,235,332],['Q',220,359,185,351],['Q',173,294,169,202],['Z']],grad(g,165,210,235,350,['#d9f1dd','#a4d5d2','#f3f5e4']));
 for(let i=0;i<35;i++){let x=170+r()*45;path(g,[['M',x,212],['Q',x-4,269,x+20,332]],null,'rgba(255,255,255,.45)',.8+r()*1.7)}
 ell(g,202,353,90,28,rad(g,202,353,90,['rgba(255,255,236,.8)','rgba(224,247,238,0)']));water(g,r,361,['#79bdb5','#367e83','#24686c'],210);
 for(let i=0;i<14;i++){tree(g,r,i<7?r()*70:290+r()*70,384+r()*105,.5+r()*.65,'#24594f','#39785d','#6d9d65');}flowers(g,r,432,65,['#f1c89c','#a5d8bd','#e5b3ad']);
}));
A.push(scene('lavender-field','Mor Lavanta','Doğa',(g,r)=>{
 sky(g,'#8277b3','#ffcda2',268);sun(g,265,145,27,'#fff3c3');for(let i=0;i<4;i++)cloud(g,30+i*95,88+r()*32,.8,'rgba(255,226,219,.55)');
 mountain(g,r,245,63,'#9090a9');mountain(g,r,269,39,'#697d8e');rect(g,0,264,W,H-264,grad(g,0,264,0,H,['#abb57d','#557456']));
 for(let row=-5;row<=6;row++){let x=180+row*20,xx=180+row*62;path(g,[['M',x-3,271],['L',xx-22,480],['L',xx+22,480],['L',x+3,271],['Z']],grad(g,0,270,0,480,['#a88ac5','#8262aa','#5b438d']));for(let j=0;j<75;j++){let u=Math.pow(r(),.7),cx=x+(xx-x)*u+(r()-.5)*(5+30*u),yy=271+(480-271)*u,s=.4+u*1.1;line(g,[[cx,yy+3*s],[cx-1*s,yy-5*s]],'#34583f',.8*s);ell(g,cx,yy-5*s,1.6*s,4.2*s,['#c8b8f5','#9167c9','#d2a8e2'][j%3],-.12)}}
 house(g,70,278,55,38,'#e9bc8e','#976b63');tree(g,r,55,286,.75,'#566e4e','#8b9b5c','#adb078');tree(g,r,144,284,.65,'#576d4c','#859552','#a5ab75');
}));
A.push(scene('autumn-path','Kızıl Sonbahar','Doğa',(g,r)=>{
 sky(g,'#c58c82','#f6d9a4',300);sun(g,236,128,29,'#fff4c9');mountain(g,r,250,80,'#9d827e');rect(g,0,247,W,H-247,grad(g,0,247,0,H,['#b28b5b','#724d46']));
 for(let k=0;k<3;k++)for(let i=0;i<13;i++){let x=(i*31+r()*12)-10,y=271+k*51;tree(g,r,x,y,.55+k*.38+r()*.18,['#a66c53','#984d45','#793f3d'][k],['#d1a160','#d27c49','#c26340'][k],['#edca88','#efb66c','#f2a15e'][k])}
 path(g,[['M',143,480],['C',52,388,249,331,191,275],['L',208,275],['C',280,332,107,398,265,480],['Z']],grad(g,0,280,0,480,['#dbb58b','#af7657','#cfa07a']));
 for(let i=0;i<160;i++){let x=r()*W,y=324+r()*156;ell(g,x,y,1+r()*3,.7+r()*1.4,['#f1b56d','#ce6c48','#8b4b42','#e6ca89'][i%4],r()*PI)}
 tree(g,r,34,448,2.15,'#8d4b42','#bc6841','#f0a764');tree(g,r,335,454,2.1,'#78443d','#b95e45','#dfa361');
}));
A.push(scene('arctic-fox','Kutup Tilkisi','Hayvanlar',(g,r)=>{
 sky(g,'#132248','#6882a3',326);stars(g,r,135,235);sun(g,267,83,28,'#e4f1f8','rgba(143,207,255,.28)');
 mountain(g,r,254,105,'#657fa3','#e4effa');mountain(g,r,290,63,'#a2bad3','#f1f6f8');path(g,[['M',0,315],['Q',115,264,220,313],['Q',304,331,360,295],['L',360,480],['L',0,480],['Z']],grad(g,0,290,0,480,['#edf2fa','#b7d1e5','#87acc5']));
 for(let i=0;i<14;i++)pine(g,i*29,304,.45+r()*.5,'#4c6985','#d2e9f6',true);
 ell(g,183,396,104,19,'rgba(54,87,120,.19)');shape(g,177,348,1.25,()=>{path(g,[['M',-20,7],['Q',-74,-7,-74,25],['Q',-57,54,-13,42],['Q',4,35,12,15],['Z']],grad(g,-60,0,22,43,['#e2eef5','#fff','#b0c7d5']),'#829db3',1);ell(g,9,17,48,28,grad(g,-10,-12,30,45,['#fff','#d3e3ec','#a0b9ca']));path(g,[['M',-11,0],['Q',-37,-17,-32,-51],['L',-14,-40],['Q',2,-49,16,-40],['L',32,-50],['Q',35,-18,15,-9],['Z']],grad(g,-30,-48,20,0,['#f8fcff','#e9f1f6','#a9c2d0']),'#9bb5c7',1);poly(g,[[-28,-46],[-21,-36],[-12,-39]],'#d5b5c2');poly(g,[[20,-39],[29,-45],[25,-32]],'#d5b5c2');ell(g,-9,-24,3,2.6,'#294252');ell(g,10,-24,3,2.6,'#294252');dot(g,-9,-25,.8,'#fff');dot(g,10,-25,.8,'#fff');ell(g,1,-14,4,2.6,'#364c59');path(g,[['M',1,-13],['Q',-2,-7,-7,-8]],null,'#637a86',1);ell(g,-9,35,16,8,'#dce8ef');ell(g,28,35,17,8,'#dce8ef')});
 for(let k=0;k<50;k++)dot(g,r()*W,305+r()*175,.6+r()*.7,'rgba(255,255,255,.65)');
}));
A.push(scene('mandarin-duck','Mandarin Ördeği','Hayvanlar',(g,r)=>{
 water(g,r,0,['#326b70','#74b4af','#26676b','#184c59'],450);for(let i=0;i<28;i++){let x=r()*W,y=r()*H,s=.5+r()*.75;ell(g,x,y,24*s,13*s,'#5b9470',r()*PI);line(g,[[x,y],[x-18*s,y-4*s]],'#305e50',.7);if(i%4===0){for(let a=0;a<7;a++)ell(g,x+Math.cos(a*2*PI/7)*5*s,y+Math.sin(a*2*PI/7)*3*s,4*s,2*s,'#fbc7cc',a*.8);dot(g,x,y,2*s,'#ffda78')}}
 ell(g,179,306,100,22,'rgba(11,45,53,.27)');shape(g,182,250,1.5,()=>{ell(g,11,19,60,31,grad(g,-40,-3,55,45,['#e3b089','#bd713f','#593f43']));path(g,[['M',-28,11],['Q',-47,-20,-37,-51],['Q',-22,-71,-1,-55],['Q',12,-33,-7,-9],['Z']],grad(g,-42,-60,8,10,['#72569a','#236e74','#183941']));ell(g,-30,-38,18,21,'#d9974f',-.3);path(g,[['M',-49,-42],['Q',-36,-59,-11,-51],['Q',-21,-31,-43,-26]],null,'#f8e3ce',8);ell(g,-43,-40,4,4,'#142c36');dot(g,-42,-41,1.3,'#fff');poly(g,[[-47,-32],[-66,-27],[-47,-22]],'#d58252');for(let k=0;k<11;k++){let x=-7+k*5;ell(g,x,11+Math.sin(k)*4,13,7,['#dca25c','#f2cd87','#a35d43'][k%3],-.6)}
 path(g,[['M',20,17],['Q',15,-21,40,-38],['Q',50,-17,42,19],['Z']],grad(g,22,-35,43,22,['#f5ca75','#d77c41','#8b4942']),'#6b4a46',1.1);path(g,[['M',32,19],['Q',58,-10,67,-13],['L',60,16],['Z']],'#405c77');});for(let i=0;i<28;i++)arc(g,185,291,30+i*3,.15,PI-.15,'rgba(220,251,232,.06)',.9);
}));
A.push(scene('tropical-parrot','Tropik Papağan','Hayvanlar',(g,r)=>{
 rect(g,0,0,W,H,grad(g,0,0,W,H,['#254b56','#3d8b72','#7da56e','#1c5456']));
 for(let i=0;i<46;i++)leaf(g,r()*W,r()*H,.55+r()*1.5,['#316f62','#629968','#98b97a','#265b58'][i%4],r()*2*PI);
 path(g,[['M',0,348],['C',117,374,211,328,360,382]],null,'#493a3a',25);path(g,[['M',0,343],['C',117,366,211,320,360,375]],null,'#966c49',9);
 shape(g,176,223,1.5,()=>{path(g,[['M',17,25],['Q',50,81,37,155],['L',3,103],['L',-6,65],['Z']],grad(g,1,30,39,155,['#f2b54b','#e66a3e','#315e9c']));ell(g,6,20,35,55,grad(g,-30,-30,35,75,['#f9c359','#ed7844','#bc4255']),-.22);ell(g,17,20,20,38,grad(g,-5,-10,34,55,['#60b48e','#1a8496','#2b527f']),-.3);for(let k=0;k<9;k++){ell(g,19+k*.4,11+k*4,13-k*.5,4.1,['#79d6af','#45a5b0','#356e9e','#8ac5a2'][k%4],-.3)}ell(g,-16,-34,31,30,grad(g,-45,-58,10,-5,['#ffe08a','#ee9a48','#d7533f']));ell(g,-29,-32,15,16,'#fff0c7');dot(g,-32,-34,5,'#183449');dot(g,-33,-36,1.7,'#fff');path(g,[['M',-43,-25],['Q',-63,-37,-70,-17],['Q',-59,5,-42,-4],['Q',-53,-12,-43,-25],['Z']],grad(g,-65,-36,-40,-5,['#66757b','#33464d','#202e3d']));for(let k=0;k<3;k++)line(g,[[3+k*4,63],[4+k*4,73]],'#754f44',2)});
 for(let i=0;i<20;i++){let x=r()<.5?r()*70:290+r()*70,y=260+r()*220;leaf(g,x,y,.8+r()*1.25,['#1d655c','#477e5c','#79a46b'][i%3],r()*2*PI)}
}));
A.push(scene('butterfly-garden','Kelebek Bahçesi','Hayvanlar',(g,r)=>{
 rect(g,0,0,W,H,grad(g,0,0,W,H,['#466f78','#8bbf99','#ead5a1','#79a887']));for(let i=0;i<55;i++){let x=r()*W,y=r()*H;ell(g,x,y,5+r()*23,5+r()*25,'rgba(222,247,197,.11)')}
 for(let i=0;i<45;i++){let x=r()*W,y=265+r()*220,s=.6+r();line(g,[[x,y+50*s],[x-9*s,y]],'#427a59',1.5*s);leaf(g,x,y+27*s,.42*s,'#57996c',-1);for(let k=0;k<7;k++){let a=k*2*PI/7;ell(g,x-9*s+Math.cos(a)*5*s,y+Math.sin(a)*5*s,5*s,2.5*s,['#f5acc3','#e7b7e7','#ffdf8d','#f9b29b'][i%4],a)}dot(g,x-9*s,y,2.5*s,'#c78f4e')}
 shape(g,180,196,1.3,()=>{for(let side of [-1,1]){g.save();g.scale(side,1);path(g,[['M',0,5],['C',-80,-104,-137,-94,-131,-30],['C',-130,5,-78,53,-17,28],['Z']],grad(g,-130,-70,0,30,['#1f516e','#477eb0','#a8d0d2','#f1bd70']),'#243d56',3);path(g,[['M',-4,15],['C',-120,-2,-112,83,-60,76],['C',-26,70,-19,46,-4,15],['Z']],grad(g,-115,3,0,80,['#7466a9','#9a8fc6','#f4b6bd','#ec9a64']),'#283957',3);for(let k=0;k<6;k++){path(g,[['M',-4,12],['Q',-50,-56+k*6,-111+k*3,-37+k*7]],null,'#303d55',1.5);ell(g,-108+k*9,-33+k*7,3.1,2.5,'#fff0c5',.5)}for(let k=0;k<4;k++){path(g,[['M',-4,16],['Q',-56,22+k*6,-78+k*10,56+k*3]],null,'#4c4b73',1.2);dot(g,-79+k*10,54+k*3,2,'#fff1d4')}g.restore()}ell(g,0,10,4.3,32,'#273c52');dot(g,0,-19,5,'#273c52');path(g,[['M',-2,-21],['Q',-12,-38,-18,-34]],null,'#273c52',1.4);path(g,[['M',2,-21],['Q',12,-38,18,-34]],null,'#273c52',1.4)});
}));
A.push(scene('coral-turtle','Mercan Resifi','Hayvanlar',(g,r)=>{
 rect(g,0,0,W,H,grad(g,0,0,0,H,['#59ccd2','#258aa8','#176485','#193d5e']));for(let i=0;i<7;i++){poly(g,[[i*67-70,0],[i*67-30,0],[i*67+105,420],[i*67+30,430]],'rgba(206,255,241,.065)')}for(let i=0;i<28;i++)fish(g,r()*W,90+r()*245,.3+r()*.8,['#ffd27a','#e99783','#b7dbe9','#7dc6bd'][i%4],r()<.5?-1:1);
 for(let i=0;i<35;i++)rock(g,r,r()*W,395+r()*80,10+r()*18,'#4d7e7d','#34586b');
 function coral(x,y,s,c){shape(g,x,y,s,()=>{path(g,[['M',0,0],['Q',-10,-32,2,-61],['M',-3,-23],['Q',-20,-33,-24,-49],['M',0,-31],['Q',24,-40,26,-63],['M',3,-48],['L',12,-75]],null,c,5);for(let j=0;j<8;j++)dot(g,(r()-.5)*45,-25-r()*38,1.8,c)})}
 for(let i=0;i<20;i++)coral(r()*W,425+r()*55,.55+r()*.9,['#f3a096','#d67e9e','#edc37b','#79c6c3'][i%4]);
 shape(g,180,233,1.5,()=>{ell(g,-36,0,39,12,'#6ba99e',-.65);ell(g,33,-1,38,12,'#76b39f',-.62);ell(g,-29,46,36,10,'#548b93',.58);ell(g,38,42,35,11,'#548b93',.45);ell(g,0,13,41,61,grad(g,-30,-42,36,68,['#c3d28b','#729a79','#456b66']),-.2,'#4f7970',2);g.save();g.beginPath();g.ellipse(0,13,36,54,-.2,0,2*PI);g.clip();for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){let x=col*15+(row%2)*8,y=13+row*20,pts=Array.from({length:6},(_,n)=>[x+9*Math.cos(n*PI/3),y+12*Math.sin(n*PI/3)]);poly(g,pts,['#a6ba79','#91a46e','#688b70','#c1c587'][(row+col+8)%4],'#4f776d',1.2)}g.restore();ell(g,-13,-51,18,14,grad(g,-30,-60,5,-37,['#b3cf9e','#739d91']));dot(g,-19,-55,2.5,'#254e5c');dot(g,-20,-56,.8,'#fff');path(g,[['M',-20,-47],['Q',-14,-43,-10,-46]],null,'#507a73',.9)});
 for(let i=0;i<38;i++){let x=r()*W,y=r()*H,rr=1+r()*3;ell(g,x,y,rr,rr,null||'rgba(205,245,240,.05)',0,'rgba(213,255,247,.40)',.7)}
}));
A.push(scene('red-panda','Kızıl Panda','Hayvanlar',(g,r)=>{
 rect(g,0,0,W,H,grad(g,0,0,W,H,['#3d7468','#a7c493','#e0d6ad','#658e71']));
 for(let i=0;i<18;i++){let x=r()*W;line(g,[[x-15,0],[x+12,480]],i%2?'#528a67':'#8ab783',3+r()*4);for(let k=0;k<5;k++)leaf(g,x+4,k*95+r()*30,.5+r()*.45,i%2?'#6da57c':'#aac78b',r()<.5?-1.1:1.1)}
 path(g,[['M',0,362],['C',90,321,229,344,360,295]],null,'#574743',28);path(g,[['M',0,355],['C',90,315,229,337,360,288]],null,'#886b56',9);
 shape(g,176,257,1.55,()=>{path(g,[['M',28,35],['Q',74,44,80,82],['Q',67,115,37,99],['Q',10,88,12,66]],null,'#a9543f',21);for(let k=0;k<5;k++)arc(g,62,75,17,PI*.55+k*.42,PI*.71+k*.42,'#d48a58',6);ell(g,9,29,41,35,grad(g,-30,-5,40,50,['#e0a56a','#b75c43','#713e42']));ell(g,-5,45,22,17,'#654444');ell(g,-3,-18,46,37,grad(g,-45,-50,45,16,['#edb175','#cb744b','#8e4f43']));ell(g,-34,-45,17,19,'#a15b48',-.3);ell(g,28,-45,17,19,'#a15b48',.3);ell(g,-34,-46,10,12,'#f3dbad',-.3);ell(g,28,-46,10,12,'#f3dbad',.3);ell(g,-22,-16,17,13,'#f6e0bb',-.35);ell(g,16,-16,17,13,'#f6e0bb',.35);ell(g,-3,0,20,11,'#f6e5c4');ell(g,-15,-17,5,5,'#332b34');ell(g,12,-17,5,5,'#332b34');dot(g,-16,-19,1.4,'#fff');dot(g,11,-19,1.4,'#fff');ell(g,-2,-5,5.3,3.9,'#43303a');path(g,[['M',-2,-1],['Q',-7,6,-11,3],['M',-2,-1],['Q',3,6,7,3]],null,'#7b5d54',1.1);ell(g,-17,54,15,7,'#51414a');ell(g,25,51,15,7,'#51414a')});
 for(let i=0;i<12;i++)leaf(g,r()*W,350+r()*140,.45+r()*.55,'#3c7e66',r()*2*PI);
}));
A.push(scene('bosphorus-evening','Boğaz Akşamı','Şehirler',(g,r)=>{
 sky(g,'#38577c','#eead84',270);sun(g,273,152,32,'#fff4c3');cloud(g,77,105,.9,'rgba(238,176,161,.54)');for(let i=0;i<8;i++)bird(g,36+i*39,93+r()*43,4+r()*3,'#6b5266');
 mountain(g,r,246,80,'#8b8794');water(g,r,258,['#91a9b3','#577f98','#334d70','#223c5a'],380);
 for(let i=0;i<17;i++)house(g,i*23-8,264,22+r()*7,19+r()*24,['#e2aa8a','#bfa8a5','#c6bca9','#d29c87'][i%4],'#785c68',true);
 shape(g,115,255,.85,()=>{rect(g,-53,-64,106,64,'#984f50');ell(g,0,-63,47,47,'#b7817b');path(g,[['M',-47,-63],['Q',-36,-105,0,-111],['Q',36,-105,47,-63],['Z']],grad(g,-45,-100,45,-60,['#d4aa9d','#8c6979']));for(let x of [-70,70]){rect(g,x-3,-144,6,144,'#c0a093');poly(g,[[x-8,-144],[x,-165],[x+8,-144]],'#715565');rect(g,x-7,-66,14,4,'#d0b0a2')}for(let k=0;k<7;k++){rect(g,-42+k*13,-43,6,20,'#493f58');rect(g,-41+k*13,-40,4,15,'#ffd5a0')}});
 for(let i=0;i<9;i++){let x=r()*W,y=272+r()*170;path(g,[['M',x-12,y],['L',x+18,y],['L',x+10,y+5],['L',x-5,y+5],['Z']],'#614e5b');if(i%3===0){line(g,[[x+2,y],[x+2,y-20]],'#675a68',1);poly(g,[[x+3,y-19],[x+16,y-3],[x+3,y-3]],'#eed6bf')}}
 path(g,[['M',0,420],['Q',120,392,180,432],['L',190,480],['L',0,480],['Z']], '#705e65');for(let i=0;i<24;i++)line(g,[[r()*171,435+r()*45],[r()*171,435+r()*45]],'rgba(230,195,171,.12)',.5)
}));
A.push(scene('canal-city','Kanallar Şehri','Şehirler',(g,r)=>{
 sky(g,'#658cba','#f0c3b3',260);sun(g,183,98,25,'#fbe5b6');
 water(g,r,224,['#a5bdb7','#6a9caa','#3d738b','#34627d'],330);
 function facade(x,y,w,h,c){rect(g,x,y-h,w,h,grad(g,x,y-h,x+w,y,[c,'#a27e7c']));poly(g,[[x-3,y-h],[x+w*.52,y-h-21],[x+w+3,y-h]],'#84576a');for(let j=0;j<Math.floor(h/32)-1;j++)for(let k=0;k<2;k++){let xx=x+7+k*w*.52,yy=y-h+13+j*31;path(g,[['M',xx,yy+17],['L',xx,yy+5],['Q',xx+6,yy-3,xx+12,yy+5],['L',xx+12,yy+17],['Z']],'#456879','#e1c7b2',1.5);rect(g,xx+2,yy+7,8,8,j%2?'#a4c5c5':'#e9bd8d')}rect(g,x+w*.38,y-27,w*.23,27,'#5a6678');for(let j=0;j<3;j++)rect(g,x,y-h+j*6,w,1,'rgba(255,255,255,.2)')}
 facade(0,292,62,222,'#e5bf9c');facade(59,278,51,181,'#c68683');facade(109,264,42,132,'#e9c4ad');facade(151,250,35,82,'#cda9a1');facade(196,251,35,101,'#d9c2a1');facade(229,270,45,156,'#92acb0');facade(272,290,52,200,'#eabb9a');facade(321,312,48,240,'#c08482');
 path(g,[['M',115,272],['Q',180,230,247,270],['L',247,278],['Q',180,250,115,280],['Z']],'#ddbaa1','#987f83',1.2);for(let i=0;i<13;i++){let x=120+i*10,y=270-24*Math.sin(i/12*PI);line(g,[[x,y-3],[x,y-9]],'#e8d4b8',1)}
 path(g,[['M',97,418],['Q',177,431,254,403],['Q',239,429,211,438],['Q',145,452,97,418],['Z']],grad(g,100,410,240,444,['#423c4d','#79566c','#2d445a']));line(g,[[108,419],[239,409]],'#e5ba7a',2.3);line(g,[[186,407],[216,454]],'#68525e',2)
}));
A.push(scene('mediterranean-coast','Renkli Akdeniz','Şehirler',(g,r)=>{
 sky(g,'#5597c4','#d7e5d4',275);sun(g,280,67,26,'#fff4ca');cloud(g,91,96,.9);mountain(g,r,240,75,'#749fa8');
 water(g,r,242,['#83cbd0','#48aab9','#1c7195','#1e5a7a'],360);
 path(g,[['M',0,207],['Q',100,210,158,267],['Q',200,339,225,366],['L',0,430],['Z']],grad(g,0,205,0,430,['#aa9d80','#826f6c','#575e69']));
 for(let k=0;k<4;k++)for(let i=0;i<7-k;i++){let x=11+i*31+k*7,y=242+k*35+i*4,w=27,h=19+r()*19;house(g,x,y,w,h,['#f4d7bc','#eeb0a6','#f5cb8e','#b8d9c7','#d0d4f2'][i%5],['#b9695b','#867891','#bb775c'][k%3])}
 for(let j=0;j<8;j++){let y=290+r()*90,x=180+r()*170;path(g,[['M',x-13,y],['L',x+13,y],['L',x+7,y+5],['L',x-7,y+5],['Z']],'#f0e0ce');line(g,[[x,y],[x,y-25]],'#516d81',1.2);poly(g,[[x+1,y-24],[x+16,y-2],[x+1,y-2]],j%2?'#f5c1ad':'#f9f0d8')}
 path(g,[['M',0,407],['Q',83,370,154,414],['L',206,480],['L',0,480],['Z']],'#a58878');for(let i=0;i<9;i++)tree(g,r,r()*90,397+r()*80,.5+r()*.4,'#547e61','#b05b8b','#e69cb1');
}));
A.push(scene('lantern-street','Fenerli Sokak','Şehirler',(g,r)=>{
 sky(g,'#222c50','#986b90',280);stars(g,r,55,180);sun(g,192,65,20,'#f8d8b0','rgba(233,181,142,.28)');
 poly(g,[[0,0],[105,70],[146,285],[0,356]],grad(g,0,0,146,270,['#64475b','#ad7168','#694d65']));poly(g,[[360,0],[254,72],[214,285],[360,356]],grad(g,360,0,214,270,['#61465e','#a76565','#66526b']));poly(g,[[0,356],[146,285],[214,285],[360,356],[360,480],[0,480]],grad(g,0,280,0,480,['#b1968b','#876f79','#554f68']));
 for(let side of [0,1])for(let j=0;j<6;j++){let x=side?225+j*23:12+j*22,y=side?82+j*21:72+j*26,w=Math.max(10,28-j*2),h=40-j*3;rect(g,x,y,w,h,'#4c425b');rect(g,x+3,y+3,w-6,h-6,'#e9b57a');line(g,[[x+w*.5,y],[x+w*.5,y+h]],'#6c4c53',1.5);rect(g,x-2,y+h,w+4,4,'#59495e')}
 for(let j=0;j<12;j++){let t=j/11,y=295+Math.pow(t,1.7)*185;line(g,[[0,y],[360,y]],'rgba(58,50,70,.35)',1.0+t);for(let k=0;k<8;k++){let x=180+(k-3.5)*(8+t*48);line(g,[[x,y],[x+3,y+8+t*20]],'rgba(67,59,76,.40)',.7)}}
 for(let i=0;i<9;i++){let x=31+i*37,y=82+25*Math.sin(i*PI/8),s=9+i%3*2;rect(g,x-s*3,y-s*3,s*6,s*6,rad(g,x,y,s*3,['rgba(255,170,91,.48)','rgba(255,167,92,0)']));ell(g,x,y,s,s*1.25,grad(g,x-s,y-s,x+s,y+s,['#ffdd88','#df835a','#974454']));line(g,[[x,y-s*1.3],[x,y-s*2.3]],'#6a414b',1);rect(g,x-s*.5,y+s*1.15,s,2,'#763c49')}
 path(g,[['M',30,49],['Q',180,107,331,45]],null,'#574759',2);for(let j=0;j<5;j++)tree(g,r,j<3?15+j*14:320+j*8,365+j*12,.5,'#3b6761','#71967b','#8fb49b');
}));
A.push(scene('alpine-village','Alp Köyü','Şehirler',(g,r)=>{
 sky(g,'#6192bb','#f4d4b4',300);sun(g,247,115,24,'#fff2ce');cloud(g,71,89,.8);mountain(g,r,228,155,'#7f9fbb','#f8f3ec');mountain(g,r,290,104,'#4f7896','#e5eff7');path(g,[['M',0,306],['Q',100,275,180,308],['Q',263,338,360,292],['L',360,480],['L',0,480],['Z']],grad(g,0,300,0,480,['#edf1f5','#b3c9dd','#afc7de']));
 for(let i=0;i<17;i++)pine(g,i*22-8,302,.55+r()*.6,'#446b7d','#f1f3f6',true);for(let i=0;i<6;i++){let x=33+i*51,y=350+r()*28,w=43+r()*10,h=32+r()*13;house(g,x,y,w,h,['#c48776','#d2ac8c','#a4b2ba'][i%3],'#785763',true);poly(g,[[x-5,y-h],[x+w*.52,y-h-h*.48],[x+w+5,y-h],[x+w*.55,y-h-7]],'#f6f1ee');rect(g,x+w*.75,y-h-h*.2,5,15,'#a17b78');for(let j=0;j<3;j++)ell(g,x+w*.77+j*5,y-h-h*.4-j*4,7+j*2,3,'rgba(243,237,232,.2)')}
 path(g,[['M',128,480],['Q',85,400,177,335],['L',198,335],['Q',148,398,234,480],['Z']],grad(g,0,335,0,480,['#cfdee9','#9badc8']));pine(g,32,475,2.1,'#385a72','#d6e7ef',true);pine(g,325,477,2.4,'#365975','#dbeaf2',true);
 for(let i=0;i<110;i++)dot(g,r()*W,r()*H,.4+r()*.8,'rgba(255,255,255,.7)');
}));
A.push(scene('cloud-castle','Bulut Kalesi','Hayal Dünyası',(g,r)=>{
 sky(g,'#6a85b8','#ffd1bc',330);sun(g,265,120,37,'#fff2d3');for(let i=0;i<8;i++)cloud(g,r()*W,170+r()*180,.9+r()*.5,'rgba(255,238,223,.65)');
 path(g,[['M',53,318],['Q',174,259,312,318],['L',253,385],['L',224,446],['L',174,480],['L',125,426],['L',105,375],['Z']],grad(g,0,300,0,480,['#747c91','#53576c','#3a435e']));poly(g,[[53,318],[100,300],[174,290],[252,301],[312,318],[261,337],[171,342],[99,339]],'#9cae87');for(let i=0;i<15;i++)rock(g,r,70+r()*222,325+r()*17,4+r()*9,'#81917e','#586a75');
 function tower(x,y,w,h){rect(g,x,y-h,w,h,grad(g,x,0,x+w,0,['#e5c5ad','#9a8ca1']));poly(g,[[x-7,y-h],[x+w*.5,y-h-43],[x+w+7,y-h]],grad(g,x,y-h-37,x+w,y-h,['#7d83b3','#4b587f']));for(let j=0;j<Math.floor(h/30);j++){rect(g,x+w*.39,y-h+13+j*30,w*.22,13,'#6d7793');rect(g,x+w*.43,y-h+15+j*30,w*.14,9,'#f4d8a5')}line(g,[[x+w*.5,y-h-43],[x+w*.5,y-h-63]],'#846b8d',1.2);poly(g,[[x+w*.5,y-h-63],[x+w*.5+18,y-h-57],[x+w*.5,y-h-51]],'#d07e91')}
 rect(g,119,231,128,84,'#c6adad');for(let i=0;i<9;i++)rect(g,116+i*15,224,10,12,'#d9bcb2');tower(92,322,30,114);tower(145,311,38,166);tower(211,314,31,135);tower(255,323,28,106);path(g,[['M',173,312],['L',173,281],['Q',185,259,197,281],['L',197,312],['Z']],'#68758c');
 for(let i=0;i<6;i++)bird(g,35+i*55,140+r()*80,4+r()*4,'#6f688d');cloud(g,50,401,1.5,'rgba(230,227,244,.76)');cloud(g,297,397,1.4,'rgba(230,227,244,.65)');
}));
A.push(scene('interstellar','Yıldızlararası','Hayal Dünyası',(g,r)=>{
 rect(g,0,0,W,H,grad(g,0,0,W,H,['#111d3d','#30254f','#403b6c','#143746']));for(let i=0;i<34;i++){let x=r()*W,y=r()*H,rr=45+r()*95;rect(g,x-rr,y-rr,rr*2,rr*2,rad(g,x,y,rr,[['rgba(112,113,184,.09)','rgba(161,93,160,.1)','rgba(77,165,180,.09)'][i%3],'rgba(65,72,122,0)']))}stars(g,r,480);
 function planet(x,y,rr,c1,c2,c3,ring=false){if(ring){ell(g,x,y,rr*1.9,rr*.5,'rgba(227,194,168,.3)',-.33);g.save();g.translate(x,y);g.rotate(-.33);g.strokeStyle='#c9a4b6';g.lineWidth=3;g.beginPath();g.ellipse(0,0,rr*1.85,rr*.48,0,0,2*PI);g.stroke();g.restore()}dot(g,x,y,rr,rad(g,x-rr*.35,y-rr*.35,rr*1.7,[c1,c2,c3]));g.save();g.beginPath();g.arc(x,y,rr,0,2*PI);g.clip();for(let i=0;i<9;i++){let yy=y-rr+i*rr*.24;path(g,[['M',x-rr,yy],['Q',x,yy-rr*.2,x+rr,yy+rr*.13]],null,'rgba(255,222,183,.14)',3+i%3)}g.restore();arc(g,x,y,rr*.99,PI,PI*1.55,'rgba(242,232,215,.55)',1.2);if(ring){g.save();g.translate(x,y);g.rotate(-.33);g.beginPath();g.ellipse(0,0,rr*1.85,rr*.48,0,0,PI);g.strokeStyle='#e3c4ac';g.lineWidth=3;g.stroke();g.restore()}}
 planet(248,138,64,'#ffd8a7','#c5819f','#624777',true);planet(74,300,42,'#d6f0dc','#5eb2b3','#345a87');planet(299,384,35,'#c8e1fa','#758bb8','#4a466e');planet(139,80,14,'#f5dbb9','#b78f9b','#705b82');for(let i=0;i<4;i++){let x=40+i*75,y=45+i*86;path(g,[['M',x-40,y+28],['Q',x-15,y+8,x,y]],null,'rgba(184,223,251,.55)',.85);dot(g,x,y,1.4,'#fff6df')}
}));
A.push(scene('moon-forest','Ay Ormanı','Hayal Dünyası',(g,r)=>{
 rect(g,0,0,W,H,grad(g,0,0,0,H,['#162844','#284f65','#3d6673','#263f52']));stars(g,r,180,265);sun(g,182,145,43,'#f2f1d3','rgba(175,228,210,.28)');
 mountain(g,r,289,65,'#345e6c');for(let i=0;i<22;i++)pine(g,i*18-8,315,.65+r()*.6,'#28525b','#659385');
 path(g,[['M',0,351],['Q',116,326,198,344],['Q',234,379,360,321],['L',360,480],['L',0,480],['Z']],grad(g,0,328,0,480,['#50676e','#244d56','#173744']));path(g,[['M',156,480],['Q',74,405,236,357],['Q',257,347,193,315],['L',202,315],['Q',310,350,243,381],['Q',176,411,237,480],['Z']],grad(g,0,315,0,480,['#a4d4d2','#4e9ca8','#39788b']));
 for(let i=0;i<18;i++){let x=r()*W,y=365+r()*109,s=.55+r()*.7;rect(g,x-1,y-12*s,3*s,12*s,'#b2c0b2');ell(g,x,y-12*s,9*s,5*s,['#e9acb3','#dfc58e','#7cb8b1'][i%3]);dot(g,x-3*s,y-13*s,1.3*s,'#e9e9cb');rect(g,x-25*s,y-36*s,50*s,50*s,rad(g,x,y-12*s,25*s,['rgba(170,231,205,.18)','rgba(170,231,205,0)']))}
 for(let x of [8,52,307,353])pine(g,x,480,2.6+r()*.3,'#193b49','#538581');for(let i=0;i<45;i++)dot(g,r()*W,250+r()*225,.8+r()*1.1,i%2?'#f3d996':'#b2e3cc')
}));
A.push(scene('floating-islands','Uçan Adalar','Hayal Dünyası',(g,r)=>{
 sky(g,'#7699c5','#bee0d9',420);sun(g,280,81,30,'#fff3cf');for(let i=0;i<11;i++)cloud(g,r()*W,110+r()*300,.7+r()*.9,'rgba(249,246,240,.65)');
 function island(x,y,s){shape(g,x,y,s,()=>{path(g,[['M',-66,5],['Q',-7,-15,65,5],['L',34,39],['L',13,82],['L',-6,98],['L',-38,58],['Z']],grad(g,0,0,0,98,['#9a9186','#596d77','#4c5871']));ell(g,0,2,65,14,grad(g,-60,0,60,0,['#93aa79','#c0c78d','#779d82']));for(let i=0;i<5;i++)pine(g,-45+i*20,1,.45+r()*.35,'#507c6c','#a0b790');house(g,-18,2,31,22,'#efd3a7','#a66f70');path(g,[['M',31,9],['Q',33,48,24,69],['Q',18,82,21,115]],null,'rgba(233,255,250,.72)',5);path(g,[['M',33,9],['Q',35,40,26,70],['Q',22,91,23,112]],null,'#8dc5d4',2)})}
 island(94,171,.82);island(260,212,1.02);island(159,347,1.35);path(g,[['M',130,180],['Q',178,239,208,218]],null,'#8f796f',2);path(g,[['M',130,188],['Q',179,246,208,226]],null,'#8f796f',2);for(let i=0;i<8;i++){let t=i/7,x=130+78*t,y=184+38*Math.sin(t*PI/2);line(g,[[x,y-4],[x,y+4]],'#a98a6e',1)}
 for(let i=0;i<12;i++)bird(g,r()*W,75+r()*160,3+r()*3,'#6d7392');
}));
A.push(scene('crystal-cavern','Kristal Mağarası','Hayal Dünyası',(g,r)=>{
 rect(g,0,0,W,H,grad(g,0,0,0,H,['#222947','#3a3b68','#334d70','#25495d']));for(let i=0;i<22;i++)rock(g,r,r()*W,100+r()*280,20+r()*44,'#4b4e73','#323a58');
 function crystal(x,y,s,c1,c2,c3,a=0){shape(g,x,y,s,()=>{poly(g,[[0,-73],[15,-48],[13,9],[-15,14],[-17,-46]],c2,'#c8e2e4',.65);poly(g,[[0,-73],[1,-45],[-17,-46]],c1);poly(g,[[0,-73],[15,-48],[1,-45]],c2);poly(g,[[-17,-46],[1,-45],[0,11],[-15,14]],c1);poly(g,[[1,-45],[15,-48],[13,9],[0,11]],c3);line(g,[[0,-73],[1,-45],[0,11]],'rgba(255,255,255,.6)',.7)},a)}
 rect(g,0,0,W,H,rad(g,183,259,185,['rgba(158,224,230,.33)','rgba(86,86,167,0)']));water(g,r,358,['#74b6c5','#557caa','#315b7f'],240);
 for(let i=0;i<18;i++){let x=i<9?r()*125:240+r()*120,y=263+r()*110,s=.6+r()*.8;crystal(x,y,s,['#d2b6ef','#9adadd','#f1c2b2'][i%3],['#a382cd','#65b5ce','#c887ae'][i%3],['#695baf','#427f9f','#965e91'][i%3],(r()-.5)*.7)}
 crystal(177,350,1.65,'#c6ebdf','#81cacf','#5983ac',-.17);crystal(205,354,1.38,'#d8c4ee','#a18ccf','#6c6faa',.24);crystal(144,355,1.0,'#bfe5e8','#79b8cd','#5680aa',-.4);
 for(let i=0;i<55;i++){let x=r()*W,y=80+r()*280;dot(g,x,y,.7+r()*1.3,'rgba(231,216,248,.64)')}
}));
A.push(scene('ceramic-mandala','Seramik Mandala','Sanat',(g,r)=>{
 rect(g,0,0,W,H,grad(g,0,0,W,H,['#203e57','#284a64','#486978','#2c4b58']));
 for(let i=0;i<9;i++)for(let j=0;j<12;j++){let xx=i*48-24,yy=j*48-24;poly(g,[[xx,yy-23],[xx+23,yy],[xx,yy+23],[xx-23,yy]],(i+j)%2?'#406a75':'#345763','#8a8a89',.6);dot(g,xx,yy,2,'#c7aa88')}
 function rosette(x,y,rr,n){g.save();g.translate(x,y);dot(g,0,0,rr,'#e1c5a3');dot(g,0,0,rr-5,'#2b586d');for(let k=0;k<n;k++){let a=k*2*PI/n;g.save();g.rotate(a);path(g,[['M',0,0],['C',-rr*.35,-rr*.15,-rr*.35,-rr*.64,0,-rr*.9],['C',rr*.35,-rr*.64,rr*.35,-rr*.15,0,0],['Z']],['#59a6a2','#e18e76','#9c8fc5','#e2c17f'][k%4],'#e6d3b5',1.1);path(g,[['M',0,-rr*.15],['Q',-rr*.12,-rr*.42,0,-rr*.75],['Q',rr*.12,-rr*.42,0,-rr*.15],['Z']],k%2?'#537fa1':'#f0ce91','#f0e1c5',.8);for(let i=0;i<4;i++)dot(g,0,-rr*(.26+i*.11),1.2,'#fff0cb');g.restore()}dot(g,0,0,rr*.16,'#d6ad7e');dot(g,0,0,rr*.1,'#476c85');g.restore()}
 rosette(180,240,163,16);rosette(180,240,106,12);rosette(180,240,53,8);for(let x of [49,311])for(let y of [54,426])rosette(x,y,38,8);
}));
A.push(scene('citrus-still-life','Narenciye Natürmortu','Sanat',(g,r)=>{
 rect(g,0,0,W,H,grad(g,0,0,W,H,['#538c83','#83afa1','#c5c8a1']));for(let i=0;i<20;i++)line(g,[[0,i*26],[360,i*26]],'rgba(239,235,192,.12)',1);
 rect(g,0,288,W,192,grad(g,0,288,0,H,['#b88e7d','#d2a993','#a57c75']));for(let i=0;i<12;i++)line(g,[[i*36-60,300],[i*45+30,480]],'rgba(101,70,73,.11)',1.5);
 ell(g,181,386,144,52,'rgba(65,62,65,.22)');ell(g,178,367,130,57,grad(g,55,326,291,413,['#eae6c9','#9eacac','#e0d9c2']),0,'#f4ebd3',2);ell(g,178,362,106,43,'#d0d4bb',0,'#708e90',2);for(let i=0;i<34;i++){let a=i*2*PI/34;dot(g,178+Math.cos(a)*111,366+Math.sin(a)*45,1.5,'#638b91')}
 function orange(x,y,rr,c1,c2,c3,cut){dot(g,x+3,y+5,rr,'rgba(87,74,64,.2)');dot(g,x,y,rr,rad(g,x-rr*.32,y-rr*.35,rr*1.55,[c1,c2,c3]));if(cut){dot(g,x,y,rr*.9,'#f7e1b5');dot(g,x,y,rr*.8,c1);for(let k=0;k<9;k++){let a=k*2*PI/9;path(g,[['M',x,y],['L',x+Math.cos(a)*rr*.78,y+Math.sin(a)*rr*.78],['Q',x+Math.cos(a+.35)*rr*.88,y+Math.sin(a+.35)*rr*.88,x+Math.cos(a+.65)*rr*.78,y+Math.sin(a+.65)*rr*.78],['Z']],k%2?c2:c1,'#ffedc8',1.1)}dot(g,x,y,rr*.09,'#f8ddae')}else{dot(g,x-rr*.23,y-rr*.26,rr*.13,'rgba(255,240,175,.37)');for(let i=0;i<40;i++){let a=r()*2*PI,d=Math.sqrt(r())*rr*.75;dot(g,x+Math.cos(a)*d,y+Math.sin(a)*d,.4,'rgba(135,87,59,.18)')}leaf(g,x+2,y-rr+3,.38,'#578966',1.1)}}
 for(let i=0;i<12;i++)leaf(g,79+r()*189,309+r()*76,.5+r()*.45,['#4c8065','#78a176','#9caf77'][i%3],r()*2*PI);
 orange(127,334,43,'#ffcd80','#e8a05a','#b8614b',false);orange(198,312,41,'#f8de83','#ddbd5c','#a49049',false);orange(244,356,36,'#edac93','#db786d','#b44d59',true);orange(165,373,43,'#fbd385','#e9a662','#c47b51',true);orange(101,383,28,'#f8e6a1','#e5c878','#b69758',true);
}));
return A;
})(); // GALLERY_311
  EK_RESIMLER.forEach(function(a){SAHNE.push(a);});
  function boyut(n){return BOYUT[n]||BOYUT[25];}
  function adet(n){n=Number(n);return PARCA.indexOf(n)>=0?n:n===12||n===24?25:n===48?50:n===70||n===108?100:25;}
  var SAVE="arenaYapbozOyun_v2",DONE="arenaYapbozBitti_v2";
  function json(k,def){try{var a=JSON.parse(oku(k,"")||"null");return a&&typeof a==="object"?a:def;}catch(_){return def;}}
  function saveKey(k,n){return k.tip==="sahne"?"s"+k.i+"_"+n:k.id?k.id+"_"+n:null;}
  function saat(s){return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
  function imgHash(im){var c=D.createElement("canvas");c.width=c.height=24;var g=c.getContext("2d");g.drawImage(im,0,0,24,24);var a=g.getImageData(0,0,24,24).data,h=2166136261;for(var j=0;j<a.length;j++)h=Math.imul(h^a[j],16777619);return "f"+(h>>>0).toString(36);}
  function saveGame(oy){if(!oy||oy.tamam||!oy.key)return;var all=json(SAVE,{}),old=all[oy.key]||{};
    all[oy.key]={seed:oy.seed,done:Array.from(oy.done),loose:oy.loose,elapsed:Math.floor((Date.now()-oy.bas)/1000),page:oy.sayfa,edge:oy.edge,ghost:oy.goster,ts:Date.now(),photo:oy.photo||old.photo||null};
    try{localStorage.setItem(SAVE,JSON.stringify(all));}catch(e){if(all[oy.key].photo&&!old.photo){delete all[oy.key].photo;try{localStorage.setItem(SAVE,JSON.stringify(all));return;}catch(_){}}if(!oy.saveWarn){oy.saveWarn=true;var msg=D.createElement("div");msg.className="toast311";msg.textContent="Depolama dolu; son ilerleme kaydedilemedi.";root.appendChild(msg);setTimeout(function(){msg.remove();},2800);}}
  }
  function dropSave(key){var all=json(SAVE,{});delete all[key];yaz(SAVE,JSON.stringify(all));}


  // ------------------------------------------------------------ CSS
  var CSS = [
    "#ypz{position:fixed;inset:0;z-index:100155;display:flex;flex-direction:column;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;color:#fff;font-family:system-ui,-apple-system,Roboto,sans-serif;background:radial-gradient(ellipse at 50% 0%,#4b2a8a,#241446 55%,#120a26);padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}",
    "#ypz *{box-sizing:border-box}#ypz button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    "#ypz .ust{display:flex;align-items:center;gap:10px;padding:10px 12px;flex:none}#ypz .ust b{flex:1;text-align:center;font-size:19px;letter-spacing:.5px;color:#fff;text-shadow:0 2px 6px #0008}",
    "#ypz .yb{width:44px;height:44px;border-radius:50%;border:2px solid #ffffff44;background:#ffffff14;font-size:20px;display:grid;place-items:center;flex:none}#ypz .yb.on{background:#ffc94a;color:#3a2200;border-color:#ffc94a}",
    "#ypz .bilgi{display:flex;justify-content:center;gap:10px;font-size:13px;opacity:.9;flex:none;padding-bottom:6px}#ypz .bilgi span{background:#ffffff14;border-radius:999px;padding:4px 12px;white-space:nowrap}",
    "#ypz .secim{flex:1;min-height:0;display:flex;flex-direction:column;padding:4px 12px 12px;gap:10px}",
    "#ypz .resimler{flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--yk,3),1fr);grid-auto-rows:clamp(126px,23vh,210px);gap:8px;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;padding-bottom:8px}",
    "#ypz .rs{position:relative;border-radius:14px;overflow:hidden;border:2px solid #ffffff33;padding:0;background:#000;min-height:0;touch-action:pan-y}#ypz .rs canvas,#ypz .rs img{width:100%;height:100%;object-fit:cover;display:block}#ypz .rs i{position:absolute;left:0;right:0;bottom:0;font-style:normal;font-size:12px;font-weight:700;padding:14px 4px 5px;background:linear-gradient(#0000,#000c);text-align:center}#ypz .rs em{position:absolute;top:6px;right:6px;font-style:normal;font-size:16px}#ypz .rs.ozel{display:grid;place-items:center;background:#ffffff10;font-size:30px}#ypz .rs.ozel i{background:none}",
    "#ypz .zor{display:flex;gap:6px;justify-content:center;flex:none}#ypz .zor button{flex:1;max-width:72px;height:42px;border-radius:12px;border:2px solid #ffffff33;background:#ffffff10;font-weight:800;font-size:15px}#ypz .zor button.on{background:linear-gradient(#ffd36a,#f39a1e);color:#3a2200;border-color:#ffe39a}",
    "#ypz .oyun{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;gap:8px;padding:0 8px 8px}",
    "#ypz .tah{position:relative;flex:none;border-radius:6px;background:#00000055;box-shadow:inset 0 0 0 2px #ffffff22,0 6px 20px #0008}#ypz .tah canvas.hayal{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .25s;border-radius:6px}#ypz .tah.goster canvas.hayal{opacity:.28}",
    "#ypz .tepsi{position:relative;flex:1;min-height:0;width:100%;border-radius:14px;background:#00000040;box-shadow:inset 0 0 0 2px #ffffff18}",
    "#ypz .tsy{position:absolute;top:50%;transform:translateY(-50%);width:34px;height:60px;border-radius:10px;border:0;background:#ffffff22;font-size:22px;z-index:3}#ypz .tsy.sol{left:4px}#ypz .tsy.sag{right:4px}#ypz .tsy:disabled{opacity:.2}",
    "#ypz .pc{position:absolute;left:0;top:0;touch-action:none;filter:drop-shadow(0 2px 2px #000a);will-change:transform}#ypz .pc.tut{filter:drop-shadow(0 8px 10px #000c);z-index:50}#ypz .pc.oturdu{filter:none;z-index:1;pointer-events:none}#ypz .pc.odak{filter:drop-shadow(0 0 4px #ffd24a) drop-shadow(0 0 4px #ffd24a)}",
    "#ypz .ust.oy{position:relative;height:96px;padding:0 14px;margin-bottom:4px}#ypz .ust.oy .afis{position:absolute;left:0;top:0;width:100%;height:100%}",
    "#ypz .ust.oy b{position:relative;padding-left:12%;font-size:clamp(24px,7vw,36px);font-weight:900;letter-spacing:0;background:linear-gradient(#ffffff,#d8eeff 55%,#8cc8ff);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 2px 4px #0009) drop-shadow(0 0 10px #4aa8ff88)}",
    "#ypz .ust.oy .yb{position:relative;width:54px;height:54px;border:3px solid #7c5cf0;background:radial-gradient(circle at 50% 40%,#2a1a6a,#140b36);box-shadow:0 0 12px #7c5cf088,inset 0 0 8px #0008;color:#fff}#ypz .ust.oy .yb svg{width:26px;height:26px}#ypz .ust.oy .goz svg{width:34px;height:34px}#ypz .ust.oy .yb.on{border-color:#ffc94a;box-shadow:0 0 14px #ffc94a99}",
    "#ypz .bilgi .hp{display:flex;align-items:center;gap:16px;padding:8px 24px;border-radius:999px;background:linear-gradient(#1d1258,#130a3c);border:2px solid #6d5cff;box-shadow:0 0 14px #5a6dff88,inset 0 0 10px #4a3cff44;font-size:17px;font-weight:700}#ypz .bilgi .hp em{display:flex;align-items:center;gap:8px;font-style:normal}#ypz .bilgi .hp svg{width:22px;height:22px}#ypz .bilgi .hp i{width:2px;height:22px;background:#7c5cf0}#ypz .bilgi .hp span{background:none;padding:0}",
    "#ypz .oyun .tah{border-radius:14px;background:radial-gradient(ellipse at 50% 35%,#2c0f6e,#1a0a46 60%,#140838);box-shadow:inset 0 0 0 2px #ffffff26,0 4px 18px #0008}#ypz .tah canvas.hayal{border-radius:14px}",
    "#ypz .oyun .tepsi{border-radius:18px;background:linear-gradient(#1c0f3e,#150a32);box-shadow:inset 0 0 0 2px #ffffff22}#ypz .oyun .tsy{width:52px;height:92px;border-radius:14px;background:#ffffff14;font-size:30px;color:#fff}",
    "#ypz .ust.oy .yb[data-a=geri]{position:relative;z-index:81}#ypz .son{pointer-events:auto}",
    "#ypz .kategoriler{display:flex;gap:4px;flex-wrap:wrap;flex:none}#ypz .kategoriler button,#ypz .foto-line button{border:1px solid #ffffff30;border-radius:8px;background:#ffffff10;padding:5px 8px;font-size:11px;font-weight:700}#ypz .kategoriler button.on{background:#ffe39a;color:#211300}#ypz .foto-line{display:flex;gap:6px;flex:none}#ypz .foto-line button{flex:1;font-size:12px}#ypz.gallery{touch-action:pan-y}#ypz.gallery .secim,#ypz.gallery .resimler{touch-action:pan-y}#ypz .oyun .tah-viewport{position:relative;flex:1;min-height:120px;overflow:hidden;width:100%;border-radius:12px;touch-action:none;background:#09051a;box-shadow:inset 0 0 0 1px #ffffff26}#ypz .oyun .tah{position:absolute;left:0;top:0;transform-origin:0 0;border-radius:0;overflow:hidden;box-shadow:0 0 0 1px #ffffff40;background-color:#110c2d;background-image:linear-gradient(to right,#ffffff11 1px,transparent 1px),linear-gradient(to bottom,#ffffff11 1px,transparent 1px);background-size:40px 40px}#ypz .oyun .tah canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:0}#ypz .locked{z-index:1}#ypz .loose{z-index:2;position:absolute;inset:0;pointer-events:none}#ypz .loose .pc{pointer-events:auto}#ypz .tah.goster canvas.hayal{opacity:.35}#ypz .zoomline{display:flex;gap:6px;align-items:center;justify-content:center;width:100%;flex:none}#ypz .zoomline button{height:34px;min-width:36px;border:1px solid #ffffff44;background:#ffffff14;border-radius:9px;font-weight:800}#ypz .zoomline .ztext{flex:1;text-align:center;font-size:12px}#ypz .tepsi{flex:none;height:clamp(142px,25vh,220px);overflow:visible}#ypz .tray-grid{position:absolute;inset:26px 43px 12px;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(2,1fr);gap:5px}#ypz .tray-grid button{position:relative;display:grid;place-items:center;min-width:0;min-height:0;border:1px solid transparent;background:#ffffff08;border-radius:9px;touch-action:none}#ypz .tray-grid button.on{border-color:#ffc94a;background:#ffffff22}#ypz .tray-grid canvas{position:static;width:100%;height:100%;object-fit:contain;max-width:82px;max-height:82px;filter:drop-shadow(0 2px 3px #0007);pointer-events:none}#ypz .tepsi .tsy{width:36px;height:66px;z-index:4}#ypz .tray-meta{position:absolute;top:3px;left:42px;right:42px;display:flex;align-items:center;justify-content:space-between;gap:5px;font-size:12px;z-index:3}#ypz .tray-meta button{border:1px solid #ffffff44;border-radius:8px;background:#ffffff14;padding:2px 7px;font-size:12px}#ypz .tray-meta button.on{background:#ffc94a;color:#211300}#ypz .tray-meta input{background:#ffffff0f;border:1px solid #ffffff44;color:white;border-radius:6px;width:50px;text-align:center;font-size:12px}#ypz .pc.drag311{position:fixed;z-index:100200;pointer-events:none;transform-origin:0 0;filter:drop-shadow(0 5px 6px #0009)}#ypz .rs .devam{position:absolute;top:5px;left:5px;background:#1aab65;color:white;border-radius:8px;padding:4px 6px;font-size:10px;font-style:normal}#ypz .secim .zor{gap:4px}#ypz .zor button{font-size:clamp(11px,3vw,15px);min-width:0;padding:0}#ypz .resimler{grid-template-columns:repeat(var(--yk,2),1fr)}#ypz .ust.oy{height:68px}#ypz .ust.oy b{font-size:clamp(17px,5vw,29px)}#ypz .ust.oy .yb{width:42px;height:42px}#ypz .bilgi .hp{padding:5px 12px;font-size:14px}#ypz .rs img{object-fit:cover}#ypz .oyun .tepsi{touch-action:none}#ypz .toast311{position:absolute;bottom:calc(26vh + 52px);left:50%;transform:translateX(-50%);background:#221248ed;border:1px solid #ffffff40;color:#fff;border-radius:12px;padding:9px 14px;font-size:13px;z-index:90;pointer-events:none;text-align:center}",
    "#ypz .son{position:absolute;inset:0;z-index:80;display:flex;align-items:flex-end;justify-content:center;padding:20px;background:linear-gradient(#0000 40%,#000a)}#ypz .son>div{width:min(90vw,360px);border-radius:20px;background:#2b1856;border:2px solid #ffc94a;padding:16px;text-align:center;display:flex;flex-direction:column;gap:10px}#ypz .son h3{margin:0;font-size:22px}#ypz .son p{margin:0;opacity:.85}#ypz .son button{height:48px;border-radius:14px;border:0;background:linear-gradient(#ffd36a,#f39a1e);color:#3a2200;font-weight:800;font-size:16px}#ypz .son button.ik{background:#ffffff22;color:#fff}"
  ].join("\n");
  var YZ_GERI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  var YZ_GOZ = '<svg viewBox="0 0 32 32"><path d="M2 16C6 9 11 6.5 16 6.5S26 9 30 16c-4 7-9 9.5-14 9.5S6 23 2 16z" fill="#fff"/><circle cx="16" cy="16" r="6.4" fill="#7a4a1e"/><circle cx="16" cy="16" r="3.2" fill="#1a0c04"/><circle cx="14" cy="13.8" r="1.4" fill="#fff"/></svg>';
  var YZ_PARCA = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 3a2.5 2.5 0 0 1 2.5 2.5V6H16v4.5h.5a2.5 2.5 0 1 1 0 5H16V20H4v-4.5h.5a2.5 2.5 0 1 0 0-5H4V6h4.5v-.5A2.5 2.5 0 0 1 9 3z"/></svg>';
  var YZ_SAAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  function css() { if (D.getElementById("ypz-css")) return; var s = D.createElement("style"); s.id = "ypz-css"; s.textContent = CSS; D.head.appendChild(s); }

  function touchControls(el){var touch=null,suppress=0;
    el.addEventListener("pointerdown",function(e){if(e.isPrimary)suppress=0;if(e.pointerType!=="touch"||!e.isPrimary)return;var b=e.target.closest("[data-a]");touch=b?{id:e.pointerId,b:b,x:e.clientX,y:e.clientY}:null;},true);
    el.addEventListener("pointercancel",function(){touch=null;},true);
    el.addEventListener("pointerup",function(e){var t=touch;touch=null;if(!t||e.pointerType!=="touch"||e.pointerId!==t.id||!el.contains(t.b)||e.target.closest("[data-a]")!==t.b||Math.hypot(e.clientX-t.x,e.clientY-t.y)>8)return;e.preventDefault();suppress=performance.now()+500;secimTik(e);},true);
    el.addEventListener("click",function(e){if(performance.now()<suppress&&e.target.closest("[data-a]")){e.preventDefault();e.stopImmediatePropagation();}},true);
  }
  // ------------------------------------------------------------ seçim ekranı
  function ac() {
    css();
    if (!root) { root = D.createElement("div"); root.id = "ypz"; D.body.appendChild(root); touchControls(root); }
    root.style.display = "flex";
    var kayit;try{kayit=JSON.parse(oku("arenaYapbozBitti","{}")||"{}")}catch(_){kayit={}}
    o = { parca: adet(oku("arenaYapbozParca",25)), bitti: kayit&&typeof kayit==="object"?kayit:{}, istek:0 };
    secimCiz();
    try { W.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: "yapboz" } })); } catch (e) {}
    return true;
  }
  function oyunDurdur(){var oy=o&&o.oyun;if(oy){saveGame(oy);clearInterval(oy.zam);if(oy.surukleIptal)oy.surukleIptal();}if(o)o.istek++;}
  function kapat() { oyunDurdur();if (root) { root.style.display = "none"; root.innerHTML = "";root.onclick=null; } o = null; try { if (W.ArenaDunyayaDon) W.ArenaDunyayaDon(); } catch (e) {} try{W.dispatchEvent(new Event("arena:game-close"))}catch(_){} }
  function acik() { return !!(root && root.style.display !== "none" && o); }
  function secimCiz() {
    oyunDurdur();o.oyun = null;
    root.classList.add("gallery");var saves=json(SAVE,{}),finished=json(DONE,{});
    var kategoriler=["Tümü"].concat(Array.from(new Set(SAHNE.map(function(s){return s.kategori||"Klasik";}))));
    if(kategoriler.indexOf(o.kategori)<0)o.kategori="Tümü";
    var kartlar=SAHNE.map(function(s,i){return {s:s,i:i};}).sort(function(a,b){return Number(!!b.s.kategori)-Number(!!a.s.kategori)||a.i-b.i;}).filter(function(a){return o.kategori==="Tümü"||(a.s.kategori||"Klasik")===o.kategori;}).map(function(a){var s=a.s,i=a.i,key="s"+i+"_"+o.parca,src=s.thumb||s.src,mark=finished[key],legacy=o.bitti["s"+i]&&!Object.keys(finished).some(function(k){return k.startsWith("s"+i+"_");}),resume=saves[key];
      return '<button class="rs" data-a="sahne" data-i="'+i+'">'+(src?'<img loading="lazy" decoding="async" src="'+src+'" alt="">':'<canvas width="180" height="240" data-k="'+i+'"></canvas>')+'<i>'+s.ad+'</i>'+(mark?'<em>✅</em>':legacy?'<em title="Önceki sürümde tamamlandı">✓</em>':'')+(resume&&Array.isArray(resume.done)?'<span class="devam">Devam · '+resume.done.length+'/'+o.parca+'</span>':'')+'</button>';
    }).join("");
    Object.keys(saves).forEach(function(k){var a=saves[k];if(/^f[a-z0-9]+_\d+$/.test(k)&&k.endsWith("_"+o.parca)&&typeof a.photo==="string"&&a.photo.startsWith("data:image/jpeg;base64,")&&Array.isArray(a.done))kartlar+='<button class="rs" data-a="resumeFoto" data-i="'+k+'"><img loading="lazy" src="'+a.photo+'" alt=""><i>Fotoğrafım · Devam</i><span class="devam">'+a.done.length+'/'+o.parca+'</span></button>';});

    root.innerHTML='<div class="ust"><button class="yb" data-a="geri" aria-label="Geri">‹</button><b>🧩 Yapboz</b><span style="width:44px"></span></div><div class="secim"><div class="zor">'+PARCA.map(function(n){return '<button data-a="parca" data-i="'+n+'" class="'+(n===o.parca?"on":"")+'">'+n+'</button>';}).join("")+'</div><div class="kategoriler">'+kategoriler.map(function(k){return '<button data-a="kategori" data-i="'+k+'" class="'+(k===o.kategori?"on":"")+'">'+k+'</button>';}).join("")+'</div><div class="foto-line"><button data-a="foto">📷 Kendi fotoğrafım</button><button data-a="cevrim">🌐 Çevrimiçi</button></div><div class="resimler">'+kartlar+'</div><input type="file" accept="image/*" hidden></div>';
    var rs=root.querySelector(".resimler");rs.style.setProperty("--yk",rs.clientWidth>=650?4:2);
    if(o.galleryObserver)o.galleryObserver.disconnect();
    function paint(c){if(c.dataset.painted)return;c.dataset.painted="1";SAHNE[+c.dataset.k].ciz(c.getContext("2d"),c.width,c.height,rng(7+ +c.dataset.k));}
    if(W.IntersectionObserver){o.galleryObserver=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){paint(e.target);if(o&&o.galleryObserver)o.galleryObserver.unobserve(e.target);}});},{root:rs,rootMargin:"160px"});root.querySelectorAll("canvas[data-k]").forEach(function(c){o.galleryObserver.observe(c);});}
    else root.querySelectorAll("canvas[data-k]").forEach(paint);
    root.onclick = secimTik;
    root.querySelector("input").onchange = function (e) { var f = e.target.files && e.target.files[0]; if (!f||!o) return; var oturum=o,istek=++o.istek,u=URL.createObjectURL(f),im=new Image(); im.onload=function(){URL.revokeObjectURL(u);if(acik()&&o===oturum&&o.istek===istek&&!o.oyun)basla({tip:"foto",img:im,ad:"Fotoğrafım",id:imgHash(im)});};im.onerror=function(){URL.revokeObjectURL(u);};im.src=u; };
  }
  function secimTik(e) {
    var b = e.target.closest("[data-a]"); if (!b || !o) return;
    var a = b.getAttribute("data-a"), i = b.getAttribute("data-i");
    if (o.oyun) { oyunTik(a, i, b); return; }
    if (a === "geri") kapat();
    else if (a === "parca") { o.parca = +i; yaz("arenaYapbozParca", o.parca); secimCiz(); }
    else if(a==="kategori"){o.kategori=i;secimCiz();}
    else if(a==="sahne"){var sc=SAHNE[+i],ka={tip:"sahne",i:+i,ad:sc.ad};if(!sc.src)basla(ka);else loadImage(sc.src,ka,b);}
    else if(a==="resumeFoto"){var st=json(SAVE,{})[i];if(st&&st.photo)loadImage(st.photo,{tip:"foto",id:i.split("_")[0],ad:"Fotoğrafım"},b);}

    else if (a === "foto") root.querySelector("input").click();
    else if (a === "cevrim") {
      b.innerHTML = "⏳<i>Yükleniyor…</i>";
      var oturum=o,istek=++o.istek,im = new Image(); im.crossOrigin = "anonymous";
      var id = 10 + Math.floor(Math.random() * 1000);
      im.onload = function () { if(acik()&&o===oturum&&o.istek===istek&&!o.oyun)basla({ tip: "foto", img: im, id:imgHash(im), ad:"Çevrimiçi fotoğraf" }); };
      im.onerror = function () { if(acik()&&o===oturum&&o.istek===istek&&root.contains(b))b.innerHTML = "🌐<i>İnternet yok.<br>Manzara seç.</i>"; };
      im.src = "https://picsum.photos/seed/arena" + id + "/900/1200";
    }
  }

  function loadImage(src,ka,b){var session=o,req=++o.istek,im=new Image();b.setAttribute("aria-busy","true");im.onload=function(){if(acik()&&o===session&&o.istek===req&&!o.oyun){ka.img=im;basla(ka);}};im.onerror=function(){if(acik()&&o===session&&o.istek===req){b.removeAttribute("aria-busy");b.querySelector("i").textContent="Görsel yüklenemedi";}};im.src=src;}
  // ------------------------------------------------------------ parçalar
  function kenarYol(g, x0, y0, x1, y1, t, boy) { // saat yönünde çizilen kenar
    if (!t) { g.lineTo(x1, y1); return; }
    var dx = x1 - x0, dy = y1 - y0, nx = dy / boy * t, ny = -dx / boy * t, L = boy; // t=+1 dışa çıkıntı, -1 içe girinti
    function p(u, v) { return [x0 + dx * u + nx * v * L, y0 + dy * u + ny * v * L]; }
    var a = p(.36, 0), b = p(.32, .1), c = p(.4, .26), d = p(.5, .27), e = p(.6, .26), f = p(.68, .1), h = p(.64, 0);
    g.lineTo(a[0], a[1]);
    g.bezierCurveTo(p(.4, .04)[0], p(.4, .04)[1], b[0], b[1], p(.34, .17)[0], p(.34, .17)[1]);
    g.bezierCurveTo(p(.36, .25)[0], p(.36, .25)[1], c[0], c[1], d[0], d[1]);
    g.bezierCurveTo(e[0], e[1], p(.64, .25)[0], p(.64, .25)[1], p(.66, .17)[0], p(.66, .17)[1]);
    g.bezierCurveTo(f[0], f[1], p(.6, .04)[0], p(.6, .04)[1], h[0], h[1]);
    g.lineTo(x1, y1);
  }
  function parcaYol(g, pc, pw, ph, m) {
    var x = m, y = m;
    g.beginPath(); g.moveTo(x, y);
    kenarYol(g, x, y, x + pw, y, pc.u, pw);          // üst (normal yukarı: -1 çıkıntı dışarı)
    kenarYol(g, x + pw, y, x + pw, y + ph, pc.s, ph); // sağ
    kenarYol(g, x + pw, y + ph, x, y + ph, pc.a, pw); // alt
    kenarYol(g, x, y + ph, x, y, pc.l, ph);           // sol
    g.closePath();
  }
  function basla(kaynak,reset){
    if(!o||!acik())return;oyunDurdur();
    var n=o.parca,dims=boyut(n),C=dims[0],R=dims[1],key=saveKey(kaynak,n),saved=!reset&&key?json(SAVE,{})[key]:null;
    if(reset&&key)dropSave(key);
    var seed=saved&&Number.isInteger(saved.seed)?saved.seed:(Date.now()^Math.floor(Math.random()*2147483647))>>>0,tile=({25:100,50:80,100:70,250:50,500:45,1000:40})[n];
    var oy={tamam:false,kaynak:kaynak,key:key,seed:seed,kalan:n,done:new Set(),loose:{},bas:Date.now()-(saved&&Math.max(0,Number(saved.elapsed)||0)*1000||0),goster:saved?!!saved.ghost:n>=250,sayfa:saved&&Math.max(0,Number(saved.page)||0)||0,edge:!!(saved&&saved.edge),odak:-1,zoom:1,fit:1,px:0,py:0,C:C,R:R,pw:tile,ph:tile,m:Math.ceil(tile*.3),bw:C*tile,bh:R*tile,parcalar:[],order:[]};
    o.oyun=oy;root.classList.remove("gallery");root.innerHTML='<div class="ust oy"><canvas class="afis"></canvas><button class="yb" data-a="geri" aria-label="Geri">'+YZ_GERI+'</button><b>'+kaynak.ad+'</b><button class="yb goz" data-a="hayal" aria-label="Resmi göster">'+YZ_GOZ+'</button></div><div class="bilgi"><span class="hp"><em>'+YZ_PARCA+'<span class="ks"></span></em><i></i><em>'+YZ_SAAT+'<span class="sr"></span></em></span></div><div class="oyun"><div class="tah-viewport"><div class="tah"><canvas class="hayal"></canvas><canvas class="locked"></canvas><div class="loose"></div></div></div><div class="zoomline"><button data-a="zout" aria-label="Uzaklaştır">−</button><button data-a="zin" aria-label="Yakınlaştır">+</button><button data-a="zreset" aria-label="Tüm yapbozu göster">⊡</button><span class="ztext"></span><button data-a="photo" aria-label="Tam resmi gör">Resim</button></div><div class="tepsi"><button class="tsy sol" data-a="tsol">‹</button><button class="tsy sag" data-a="tsag">›</button><div class="tray-meta"><button data-a="edge">Kenar</button><span><input aria-label="Tepsi sayfası" inputmode="numeric" type="number" min="1" value="1"> / <b class="pageMax">1</b></span><button data-a="returnLoose">Topla</button></div><div class="tray-grid"></div></div></div>';
    var tah=root.querySelector(".tah");tah.style.width=oy.bw+"px";tah.style.height=oy.bh+"px";tah.style.backgroundSize=oy.pw+"px "+oy.ph+"px";tah.classList.toggle("goster",oy.goster);root.querySelector(".goz").classList.toggle("on",oy.goster);
    // One high-resolution source + a single composite canvas for all locked pieces. 1000 DOM canvases are never allocated.
    var res=D.createElement("canvas");res.width=oy.bw;res.height=oy.bh;var g=res.getContext("2d");
    if(kaynak.img){var im=kaynak.img,scale=Math.max(res.width/im.width,res.height/im.height),iw=im.width*scale,ih=im.height*scale;g.drawImage(im,(res.width-iw)/2,(res.height-ih)/2,iw,ih);}
    else SAHNE[kaynak.i].ciz(g,res.width,res.height,rng(7+kaynak.i));
    oy.res=res;var hy=tah.querySelector(".hayal");hy.width=res.width;hy.height=res.height;hy.getContext("2d").drawImage(res,0,0);
    var lk=tah.querySelector(".locked");lk.width=res.width;lk.height=res.height;oy.locked=lk.getContext("2d");
    if(kaynak.tip==="foto"){try{if(saved&&saved.photo)oy.photo=saved.photo;else{var thumb=D.createElement("canvas"),f=Math.min(1,1400/Math.max(kaynak.img.width,kaynak.img.height));thumb.width=Math.max(1,Math.round(kaynak.img.width*f));thumb.height=Math.max(1,Math.round(kaynak.img.height*f));thumb.getContext("2d").drawImage(kaynak.img,0,0,thumb.width,thumb.height);oy.photo=thumb.toDataURL("image/jpeg",.78);if(oy.photo.length>450000)oy.photo=thumb.toDataURL("image/jpeg",.55);}}catch(_){}}
    var af=root.querySelector(".afis");af.width=300;af.height=70;var ag=af.getContext("2d");ag.globalAlpha=.65;ag.drawImage(res,0,0,90,70);
    var r=rng(seed),hor=[],vert=[];
    for(var y=0;y<R;y++){hor[y]=[];vert[y]=[];for(var x=0;x<C;x++){hor[y][x]=r()<.5?1:-1;vert[y][x]=r()<.5?1:-1;}}
    for(y=0;y<R;y++)for(x=0;x<C;x++){var id=y*C+x;oy.parcalar.push({id:id,x:x,y:y,u:y?-hor[y-1][x]:0,a:y<R-1?hor[y][x]:0,l:x?-vert[y][x-1]:0,s:x<C-1?vert[y][x]:0});oy.order.push(id);}
    for(var i=oy.order.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),q=oy.order[i];oy.order[i]=oy.order[j];oy.order[j]=q;}
    if(saved&&Array.isArray(saved.done))saved.done.forEach(function(id){if(Number.isInteger(id)&&id>=0&&id<n&&!oy.done.has(id)){oy.done.add(id);drawLocked(oy,id);}});
    if(saved&&saved.loose&&typeof saved.loose==="object")Object.keys(saved.loose).forEach(function(k){var id=Number(k),p=saved.loose[k];if(Number.isInteger(id)&&id>=0&&id<n&&!oy.done.has(id)&&Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<oy.bw&&p[1]>=0&&p[1]<oy.bh)oy.loose[id]=p;});
    oy.kalan=n-oy.done.size;layout(oy,true);tepsiDuzen();looseDraw(oy);gestures(oy);ust();
    root.querySelector(".tray-meta input").onchange=function(e){oy.sayfa=Math.max(0,Math.floor(Number(e.target.value)||1)-1);tepsiDuzen();saveGame(oy);};
    oy.zam=setInterval(function(){if(!o||o.oyun!==oy){clearInterval(oy.zam);return;}root.querySelector(".sr").textContent=saat(Math.floor((Date.now()-oy.bas)/1000));},1000);
    saveGame(oy);if(!oy.kalan)bitir();
  }
  function drawPiece(oy,id,c){var p=oy.parcalar[id],m=oy.m,w=oy.pw+2*m,h=oy.ph+2*m;c.width=w;c.height=h;var g=c.getContext("2d");parcaYol(g,p,oy.pw,oy.ph,m);g.save();g.clip();g.drawImage(oy.res,m-p.x*oy.pw,m-p.y*oy.ph);g.restore();g.strokeStyle="rgba(255,255,255,.32)";g.lineWidth=.8;parcaYol(g,p,oy.pw,oy.ph,m);g.stroke();}
  function drawLocked(oy,id){var p=oy.parcalar[id],g=oy.locked;g.save();g.translate(p.x*oy.pw-oy.m,p.y*oy.ph-oy.m);parcaYol(g,p,oy.pw,oy.ph,oy.m);g.clip();g.drawImage(oy.res,oy.m-p.x*oy.pw,oy.m-p.y*oy.ph);g.restore();}
  function ust(){var oy=o.oyun;root.querySelector(".ks").textContent=oy.done.size+" / "+oy.parcalar.length+" parça";root.querySelector(".sr").textContent=saat(Math.floor((Date.now()-oy.bas)/1000));}
  function layout(oy,reset){var v=root.querySelector(".tah-viewport"),w=v.clientWidth,h=v.clientHeight,old=oy.fit*oy.zoom;
    oy.fit=Math.min(w/oy.bw,h/oy.bh);if(reset){oy.zoom=1;oy.px=(w-oy.bw*oy.fit)/2;oy.py=(h-oy.bh*oy.fit)/2;}
    else{var s=oy.fit*oy.zoom;if(old>0){oy.px=(oy.px-w/2)*s/old+w/2;oy.py=(oy.py-h/2)*s/old+h/2;}}
    view(oy);
  }
  function view(oy){var v=root.querySelector(".tah-viewport"),s=oy.fit*oy.zoom,w=v.clientWidth,h=v.clientHeight,bw=oy.bw*s,bh=oy.bh*s;
    oy.px=bw<=w?(w-bw)/2:Math.max(w-bw,Math.min(0,oy.px));oy.py=bh<=h?(h-bh)/2:Math.max(h-bh,Math.min(0,oy.py));
    root.querySelector(".tah").style.transform="translate("+oy.px+"px,"+oy.py+"px) scale("+s+")";
    root.querySelector(".ztext").textContent=Math.round(oy.zoom*100)+"% · Yakınlaştır / kaydır";
  }
  function zoom(oy,z,x,y){var v=root.querySelector(".tah-viewport"),r=v.getBoundingClientRect();x=x===undefined?r.width/2:x;y=y===undefined?r.height/2:y;z=Math.max(1,Math.min(12,z));var a=z/oy.zoom;oy.px=x-(x-oy.px)*a;oy.py=y-(y-oy.py)*a;oy.zoom=z;view(oy);}
  function logical(oy,x,y){var r=root.querySelector(".tah-viewport").getBoundingClientRect(),s=oy.fit*oy.zoom;return [(x-r.left-oy.px)/s,(y-r.top-oy.py)/s];}
  function tepsiDuzen(){var oy=o.oyun,grid=root.querySelector(".tray-grid"),ids=oy.order.filter(function(id){var p=oy.parcalar[id];return !oy.done.has(id)&&!oy.loose[id]&&(!oy.edge||!p.u||!p.a||!p.l||!p.s);}),pages=Math.max(1,Math.ceil(ids.length/8));oy.sayfa=Math.max(0,Math.min(pages-1,oy.sayfa));grid.innerHTML="";
    if(!ids.length){var txt=D.createElement("span");txt.textContent=oy.edge?"Kenar parçaları bitti":"Tepsi boş";txt.style.gridColumn="1/-1";txt.style.alignSelf="center";txt.style.textAlign="center";grid.appendChild(txt);}
    ids.slice(oy.sayfa*8,oy.sayfa*8+8).forEach(function(id){var b=D.createElement("button"),c=D.createElement("canvas");b.type="button";b.className=id===oy.odak?"on":"";b.dataset.piece=id;b.setAttribute("aria-label","Parça "+(id+1));drawPiece(oy,id,c);b.appendChild(c);b.addEventListener("pointerdown",function(e){drag(e,oy,id,false);});grid.appendChild(b);});
    root.querySelector(".tsy.sol").disabled=oy.sayfa===0;root.querySelector(".tsy.sag").disabled=oy.sayfa>=pages-1;root.querySelector(".pageMax").textContent=pages;var inp=root.querySelector(".tray-meta input");inp.value=oy.sayfa+1;inp.max=pages;root.querySelector('[data-a=edge]').classList.toggle("on",oy.edge);
  }
  function looseDraw(oy){var box=root.querySelector(".loose");box.innerHTML="";Object.keys(oy.loose).forEach(function(k){var id=Number(k),p=oy.loose[k],c=D.createElement("canvas");c.className="pc";c.dataset.piece=id;drawPiece(oy,id,c);c.style.width=(oy.pw+2*oy.m)+"px";c.style.height=(oy.ph+2*oy.m)+"px";c.style.transformOrigin="0 0";c.style.transform="translate("+(p[0]-oy.pw/2-oy.m)+"px,"+(p[1]-oy.ph/2-oy.m)+"px)";c.addEventListener("pointerdown",function(e){drag(e,oy,id,true);});box.appendChild(c);});}
  function place(oy,id,x,y,stage){if(oy.done.has(id)||oy.tamam)return false;var p=oy.parcalar[id],cx=(p.x+.5)*oy.pw,cy=(p.y+.5)*oy.ph;
    if(Math.abs(x-cx)<oy.pw*.40&&Math.abs(y-cy)<oy.ph*.40){
      delete oy.loose[id];oy.done.add(id);drawLocked(oy,id);oy.kalan=oy.parcalar.length-oy.done.size;oy.odak=-1;ust();try{if(navigator.vibrate)navigator.vibrate(12);}catch(_){};looseDraw(oy);tepsiDuzen();if(!oy.kalan)bitir();else saveGame(oy);return true;
    }
    if(stage&&x>=0&&x<oy.bw&&y>=0&&y<oy.bh&&Object.keys(oy.loose).length<100)oy.loose[id]=[x,y];else delete oy.loose[id];
    oy.odak=-1;looseDraw(oy);tepsiDuzen();saveGame(oy);return false;
  }
  function drag(e,oy,id,fromBoard){if(!o||o.oyun!==oy||oy.tamam||oy.surukleIptal||!e.isPrimary)return;e.preventDefault();e.stopPropagation();var target=e.currentTarget,sx=e.clientX,sy=e.clientY,started=false,img=null,k=e.pointerId,old=oy.loose[id];try{target.setPointerCapture(k);}catch(_){}
    function move(v){if(v.pointerId!==k)return;if(!started&&Math.hypot(v.clientX-sx,v.clientY-sy)>5){started=true;img=D.createElement("canvas");img.className="pc drag311";drawPiece(oy,id,img);root.appendChild(img);if(fromBoard)target.style.opacity=".2";}
      if(img){var s=oy.fit*oy.zoom,w=(oy.pw+2*oy.m)*s,h=(oy.ph+2*oy.m)*s;img.style.width=w+"px";img.style.height=h+"px";img.style.left=(v.clientX-w/2)+"px";img.style.top=(v.clientY-h/2)+"px";}}
    function clean(){target.removeEventListener("pointermove",move);target.removeEventListener("pointerup",up);target.removeEventListener("pointercancel",cancel);target.style.opacity="";if(img)img.remove();oy.surukleIptal=null;try{target.releasePointerCapture(k);}catch(_){}}
    function up(v){if(v.pointerId!==k)return;clean();if(!o||o.oyun!==oy)return;if(!started){oy.odak=id;tepsiDuzen();return;}var pt=logical(oy,v.clientX,v.clientY),rect=root.querySelector(".tah-viewport").getBoundingClientRect();if(v.clientX<rect.left||v.clientX>rect.right||v.clientY<rect.top||v.clientY>rect.bottom){delete oy.loose[id];looseDraw(oy);tepsiDuzen();saveGame(oy);}else place(oy,id,pt[0],pt[1],true);}
    function cancel(){clean();}
    oy.surukleIptal=clean;target.addEventListener("pointermove",move);target.addEventListener("pointerup",up);target.addEventListener("pointercancel",cancel);
  }
  function gestures(oy){var v=root.querySelector(".tah-viewport"),pts=new Map(),start=null,moved=false,last=0;
    function dist(){var a=Array.from(pts.values());return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}
    v.addEventListener("pointerdown",function(e){if(e.target.closest("[data-piece]")||oy.surukleIptal)return;if(e.isPrimary){pts.clear();moved=false;start={x:e.clientX,y:e.clientY};}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){moved=true;last=dist();}try{v.setPointerCapture(e.pointerId);}catch(_){}});
    v.addEventListener("pointermove",function(e){var old=pts.get(e.pointerId);if(!old)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pts.size>=2){var d=dist(),a=Array.from(pts.values()),rect=v.getBoundingClientRect();if(last>0)zoom(oy,oy.zoom*d/last,(a[0].x+a[1].x)/2-rect.left,(a[0].y+a[1].y)/2-rect.top);last=d;moved=true;}
      else if(start&&(moved||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)){moved=true;oy.px+=e.clientX-old.x;oy.py+=e.clientY-old.y;view(oy);}});
    function finish(e){var was=pts.has(e.pointerId);pts.delete(e.pointerId);if(was&&e.type==="pointerup"&&!moved&&oy.odak>=0&&!oy.done.has(oy.odak)){var pt=logical(oy,e.clientX,e.clientY);place(oy,oy.odak,pt[0],pt[1],false);}if(!pts.size){start=null;last=0;}}
    v.addEventListener("pointerup",finish);v.addEventListener("pointercancel",finish);v.addEventListener("wheel",function(e){e.preventDefault();var z=v.getBoundingClientRect();zoom(oy,oy.zoom*(e.deltaY<0?1.18:.85),e.clientX-z.left,e.clientY-z.top);},{passive:false});
  }
  function bitir(){var oy=o.oyun;if(oy.tamam)return;oy.tamam=true;clearInterval(oy.zam);var s=Math.floor((Date.now()-oy.bas)/1000);
    if(oy.kaynak.tip==="sahne"){o.bitti["s"+oy.kaynak.i]=1;yaz("arenaYapbozBitti",JSON.stringify(o.bitti));}if(oy.key){var all=json(DONE,{});all[oy.key]=1;yaz(DONE,JSON.stringify(all));dropSave(oy.key);}
    zoom(oy,1);root.querySelector(".tah canvas.hayal").style.opacity=1;var d=D.createElement("div");d.className="son";d.innerHTML='<div><h3>🧩 Tamamlandı!</h3><p>'+oy.parcalar.length+' parça · '+saat(s)+'</p><button data-a="yeniresim">Başka resim</button><button class="ik" data-a="tekrar">Aynı resmi karıştır</button></div>';root.appendChild(d);
  }
  function oyunTik(a,i,b){var oy=o.oyun;if(a==="geri"||a==="yeniresim"){secimCiz();return;}if(a==="tekrar"){basla(oy.kaynak,true);return;}if(oy.tamam)return;
    if(a==="hayal"){oy.goster=!oy.goster;root.querySelector(".tah").classList.toggle("goster",oy.goster);b.classList.toggle("on",oy.goster);}
    else if(a==="zin"||a==="zout"||a==="zreset"){zoom(oy,a==="zreset"?1:oy.zoom*(a==="zin"?1.5:1/1.5));}
    else if(a==="tsol"||a==="tsag"){oy.sayfa+=a==="tsol"?-1:1;tepsiDuzen();}
    else if(a==="edge"){oy.edge=!oy.edge;oy.sayfa=0;oy.odak=-1;tepsiDuzen();}
    else if(a==="returnLoose"){oy.loose={};oy.odak=-1;looseDraw(oy);tepsiDuzen();}
    else if(a==="photo"){var d=D.createElement("div");d.className="son";d.innerHTML='<div><h3>'+oy.kaynak.ad+'</h3><canvas style="max-width:100%;max-height:58vh;object-fit:contain"></canvas><button data-a="photoclose">Kapat</button></div>';var c=d.querySelector("canvas");c.width=oy.res.width;c.height=oy.res.height;c.getContext("2d").drawImage(oy.res,0,0);root.appendChild(d);}
    else if(a==="photoclose"){var d=root.querySelector(".son");if(d)d.remove();}
    saveGame(oy);
  }
  D.addEventListener("keydown",function(e){if(!acik())return;var k=e.key,oy=o.oyun;if(k==="Escape"||k==="GoBack"||k==="BrowserBack"){e.preventDefault();e.stopPropagation();if(oy&&root.querySelector('[data-a=photoclose]'))oyunTik("photoclose");else if(oy)secimCiz();else kapat();return;}
    if(!oy||oy.tamam||root.querySelector(".son")||e.target.tagName==="INPUT")return;
    if(/^Arrow/.test(k)){e.preventDefault();e.stopPropagation();var ids=Array.from(root.querySelectorAll(".tray-grid [data-piece]")).map(function(b){return +b.dataset.piece;});if(!ids.length)return;var i=ids.indexOf(oy.odak);oy.odak=ids[(i+(k==="ArrowLeft"||k==="ArrowUp"?-1:1)+ids.length)%ids.length];tepsiDuzen();}
    if((k==="Enter"||k===" ")&&oy.odak>=0){e.preventDefault();e.stopPropagation();var p=oy.parcalar[oy.odak];place(oy,p.id,(p.x+.5)*oy.pw,(p.y+.5)*oy.ph,false);}
  },true);
  W.addEventListener("resize",function(){if(acik()&&o.oyun&&!o.oyun.tamam){layout(o.oyun,false);tepsiDuzen();}});
  W.ArenaYapboz = { ac: ac, kapat: kapat, acik: acik, SAHNE: SAHNE, boyut:boyut, durum:function(){var y=o&&o.oyun;return y?{C:y.C,R:y.R,pw:y.pw,ph:y.ph,kalan:y.kalan,done:Array.from(y.done),order:y.order.slice(),zoom:y.zoom,fit:y.fit,px:y.px,py:y.py,loose:y.loose,seed:y.seed,sayfa:y.sayfa,edge:y.edge}:null;} };
  D.addEventListener("anasayfa",function(){if(acik())kapat();});
  W.ArenaMiniOyunlar = Object.assign({}, prev || {}, {
    ac: function (k) { if (k === "yapboz") return ac(); return prev && prev.ac ? prev.ac(k) : false; },
    varMi: function (k) { return k === "yapboz" || !!(prev && prev.varMi && prev.varMi(k)); },
    kapat: function () { if (acik()) kapat(); else if (prev && prev.kapat) prev.kapat(); },
    liste: function () { var l = prev && prev.liste ? prev.liste() : []; return l.indexOf("yapboz") < 0 ? l.concat("yapboz") : l; }
  });
  D.addEventListener("anasayfa", function () { if (acik()) kapat(); });
})(window);
