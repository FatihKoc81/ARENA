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
  var PARCA = [12, 24, 48, 70, 108];

  // ------------------------------------------------------------ CSS
  var CSS = [
    "#ypz{position:fixed;inset:0;z-index:100155;display:flex;flex-direction:column;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;color:#fff;font-family:system-ui,-apple-system,Roboto,sans-serif;background:radial-gradient(ellipse at 50% 0%,#4b2a8a,#241446 55%,#120a26);padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}",
    "#ypz *{box-sizing:border-box}#ypz button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    "#ypz .ust{display:flex;align-items:center;gap:10px;padding:10px 12px;flex:none}#ypz .ust b{flex:1;text-align:center;font-size:19px;letter-spacing:.5px;color:#fff;text-shadow:0 2px 6px #0008}",
    "#ypz .yb{width:44px;height:44px;border-radius:50%;border:2px solid #ffffff44;background:#ffffff14;font-size:20px;display:grid;place-items:center;flex:none}#ypz .yb.on{background:#ffc94a;color:#3a2200;border-color:#ffc94a}",
    "#ypz .bilgi{display:flex;justify-content:center;gap:10px;font-size:13px;opacity:.9;flex:none;padding-bottom:6px}#ypz .bilgi span{background:#ffffff14;border-radius:999px;padding:4px 12px;white-space:nowrap}",
    "#ypz .secim{flex:1;min-height:0;display:flex;flex-direction:column;padding:4px 12px 12px;gap:10px}",
    "#ypz .resimler{flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--yk,3),1fr);grid-auto-rows:1fr;gap:8px}",
    "#ypz .rs{position:relative;border-radius:14px;overflow:hidden;border:2px solid #ffffff33;padding:0;background:#000;min-height:0}#ypz .rs canvas,#ypz .rs img{width:100%;height:100%;object-fit:cover;display:block}#ypz .rs i{position:absolute;left:0;right:0;bottom:0;font-style:normal;font-size:12px;font-weight:700;padding:14px 4px 5px;background:linear-gradient(#0000,#000c);text-align:center}#ypz .rs em{position:absolute;top:6px;right:6px;font-style:normal;font-size:16px}#ypz .rs.ozel{display:grid;place-items:center;background:#ffffff10;font-size:30px}#ypz .rs.ozel i{background:none}",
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
    "#ypz .son{position:absolute;inset:0;z-index:80;display:flex;align-items:flex-end;justify-content:center;padding:20px;background:linear-gradient(#0000 40%,#000a)}#ypz .son>div{width:min(90vw,360px);border-radius:20px;background:#2b1856;border:2px solid #ffc94a;padding:16px;text-align:center;display:flex;flex-direction:column;gap:10px}#ypz .son h3{margin:0;font-size:22px}#ypz .son p{margin:0;opacity:.85}#ypz .son button{height:48px;border-radius:14px;border:0;background:linear-gradient(#ffd36a,#f39a1e);color:#3a2200;font-weight:800;font-size:16px}#ypz .son button.ik{background:#ffffff22;color:#fff}"
  ].join("\n");
  var YZ_GERI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  var YZ_GOZ = '<svg viewBox="0 0 32 32"><path d="M2 16C6 9 11 6.5 16 6.5S26 9 30 16c-4 7-9 9.5-14 9.5S6 23 2 16z" fill="#fff"/><circle cx="16" cy="16" r="6.4" fill="#7a4a1e"/><circle cx="16" cy="16" r="3.2" fill="#1a0c04"/><circle cx="14" cy="13.8" r="1.4" fill="#fff"/></svg>';
  var YZ_PARCA = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 3a2.5 2.5 0 0 1 2.5 2.5V6H16v4.5h.5a2.5 2.5 0 1 1 0 5H16V20H4v-4.5h.5a2.5 2.5 0 1 0 0-5H4V6h4.5v-.5A2.5 2.5 0 0 1 9 3z"/></svg>';
  var YZ_SAAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  function css() { if (D.getElementById("ypz-css")) return; var s = D.createElement("style"); s.id = "ypz-css"; s.textContent = CSS; D.head.appendChild(s); }

  // ------------------------------------------------------------ seçim ekranı
  function ac() {
    css();
    if (!root) { root = D.createElement("div"); root.id = "ypz"; D.body.appendChild(root); }
    root.style.display = "flex";
    var kayit;try{kayit=JSON.parse(oku("arenaYapbozBitti","{}")||"{}")}catch(_){kayit={}}
    o = { parca: Number(oku("arenaYapbozParca", 24)) || 24, bitti: kayit&&typeof kayit==="object"?kayit:{}, istek:0 };
    secimCiz();
    try { W.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: "yapboz" } })); } catch (e) {}
    return true;
  }
  function oyunDurdur(){var oy=o&&o.oyun;if(oy){clearInterval(oy.zam);if(oy.surukleIptal)oy.surukleIptal();}if(o)o.istek++;}
  function kapat() { oyunDurdur();if (root) { root.style.display = "none"; root.innerHTML = "";root.onclick=null; } o = null; try { if (W.ArenaDunyayaDon) W.ArenaDunyayaDon(); } catch (e) {} try{W.dispatchEvent(new Event("arena:game-close"))}catch(_){} }
  function acik() { return !!(root && root.style.display !== "none" && o); }
  function secimCiz() {
    oyunDurdur();o.oyun = null;
    var kartlar = SAHNE.map(function (s, i) { return '<button class="rs" data-a="sahne" data-i="' + i + '"><canvas width="180" height="240" data-k="' + i + '"></canvas><i>' + s.ad + "</i>" + (o.bitti["s" + i] ? "<em>✅</em>" : "") + "</button>"; }).join("");
    kartlar += '<button class="rs ozel" data-a="foto">📷<i>Telefondan<br>fotoğraf</i></button><button class="rs ozel" data-a="cevrim">🌐<i>Çevrimiçi<br>fotoğraf</i></button>';
    root.innerHTML = '<div class="ust"><button class="yb" data-a="geri" aria-label="Geri">‹</button><b>🧩 Yapboz</b><span style="width:44px"></span></div><div class="secim"><div class="zor">' + PARCA.map(function (n) { return '<button data-a="parca" data-i="' + n + '" class="' + (n === o.parca ? "on" : "") + '">' + n + "</button>"; }).join("") + '</div><div class="resimler">' + kartlar + '</div><input type="file" accept="image/*" hidden></div>';
    var rs = root.querySelector(".resimler"), say = SAHNE.length + 2, en = rs.clientWidth / Math.max(1, rs.clientHeight);
    var kol = 2; for (var k = 2; k <= 5; k++) { var sat = Math.ceil(say / k), hucH = rs.clientHeight / sat, hucW = rs.clientWidth / k; if (hucW / hucH <= .95) { kol = k; break; } kol = k; }
    rs.style.setProperty("--yk", kol);
    root.querySelectorAll("canvas[data-k]").forEach(function (c) { var g = c.getContext("2d"); SAHNE[+c.getAttribute("data-k")].ciz(g, c.width, c.height, rng(7 + +c.getAttribute("data-k"))); });
    root.onclick = secimTik;
    root.querySelector("input").onchange = function (e) { var f = e.target.files && e.target.files[0]; if (!f||!o) return; var oturum=o,istek=++o.istek,u=URL.createObjectURL(f),im=new Image(); im.onload=function(){URL.revokeObjectURL(u);if(acik()&&o===oturum&&o.istek===istek&&!o.oyun)basla({tip:"foto",img:im,ad:"Fotoğrafım"});};im.onerror=function(){URL.revokeObjectURL(u);};im.src=u; };
  }
  function secimTik(e) {
    var b = e.target.closest("[data-a]"); if (!b || !o) return;
    var a = b.getAttribute("data-a"), i = b.getAttribute("data-i");
    if (o.oyun) { oyunTik(a, i, b); return; }
    if (a === "geri") kapat();
    else if (a === "parca") { o.parca = +i; yaz("arenaYapbozParca", o.parca); root.querySelectorAll(".zor button").forEach(function (x) { x.classList.toggle("on", +x.getAttribute("data-i") === o.parca); }); }
    else if (a === "sahne") basla({ tip: "sahne", i: +i, ad: SAHNE[+i].ad });
    else if (a === "foto") root.querySelector("input").click();
    else if (a === "cevrim") {
      b.innerHTML = "⏳<i>Yükleniyor…</i>";
      var oturum=o,istek=++o.istek,im = new Image(); im.crossOrigin = "anonymous";
      var id = 10 + Math.floor(Math.random() * 1000);
      im.onload = function () { if(acik()&&o===oturum&&o.istek===istek&&!o.oyun)basla({ tip: "foto", img: im, ad: "Çevrimiçi fotoğraf" }); };
      im.onerror = function () { if(acik()&&o===oturum&&o.istek===istek&&root.contains(b))b.innerHTML = "🌐<i>İnternet yok.<br>Manzara seç.</i>"; };
      im.src = "https://picsum.photos/seed/arena" + id + "/900/1200";
    }
  }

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
  function basla(kaynak) {
    if(!o||!acik())return;oyunDurdur();
    var oy = { tamam:false, kaynak: kaynak, kalan: 0, sure: 0, bas: Date.now(), goster: false, sayfa: 0, odak: -1 };
    o.oyun = oy;
    root.innerHTML = '<div class="ust oy"><canvas class="afis"></canvas><button class="yb" data-a="geri" aria-label="Geri">' + YZ_GERI + '</button><b>' + kaynak.ad + '</b><button class="yb goz" data-a="hayal" aria-label="Resmi göster">' + YZ_GOZ + '</button></div><div class="bilgi"><span class="hp"><em>' + YZ_PARCA + '<span class="ks"></span></em><i></i><em>' + YZ_SAAT + '<span class="sr">0:00</span></em></span></div><div class="oyun"><div class="tah"><canvas class="hayal"></canvas></div><div class="tepsi"><button class="tsy sol" data-a="tsol">‹</button><button class="tsy sag" data-a="tsag">›</button></div></div>';
    var oyunEl = root.querySelector(".oyun"), alanW = oyunEl.clientWidth - 24, alanH = oyunEl.clientHeight;
    var tepsiH = Math.max(140, alanH * .27), maxH = alanH - tepsiH - 14, oran = 3 / 4;
    var bw = Math.min(alanW, maxH * oran), bh = bw / oran;
    var n = o.parca, kol = Math.max(2, Math.round(Math.sqrt(n * oran))), sat = Math.max(2, Math.round(n / kol));
    oy.kol = kol; oy.sat = sat; oy.pw = Math.floor(bw / kol); oy.ph = Math.floor(bh / sat); bw = oy.pw * kol; bh = oy.ph * sat; oy.bw = bw; oy.bh = bh;
    var tah = root.querySelector(".tah"); tah.style.width = bw + "px"; tah.style.height = bh + "px";
    // resim
    var uiDpr = Math.min(2, W.devicePixelRatio || 1), dpr = W.ArenaRenderQuality.dpr(2), res = D.createElement("canvas"); res.width = Math.round(bw * dpr); res.height = Math.round(bh * dpr);
    var g = res.getContext("2d");
    if (kaynak.tip === "sahne") SAHNE[kaynak.i].ciz(g, res.width, res.height, rng(7 + kaynak.i));
    else { var im = kaynak.img, s = Math.max(res.width / im.width, res.height / im.height), iw = im.width * s, ih = im.height * s; g.drawImage(im, (res.width - iw) / 2, (res.height - ih) / 2, iw, ih); }
    var af = root.querySelector("canvas.afis"); af.width = Math.round(af.clientWidth * uiDpr) || 400; af.height = Math.round(af.clientHeight * uiDpr) || 100;
    (function () {
      var ag = af.getContext("2d"), W2 = af.width, H2 = af.height;
      var bg = ag.createLinearGradient(0, 0, 0, H2); bg.addColorStop(0, "rgba(20,40,140,0)"); bg.addColorStop(.55, "rgba(30,80,200,.55)"); bg.addColorStop(1, "rgba(20,40,140,0)"); ag.fillStyle = bg; ag.fillRect(0, 0, W2, H2);
      var ln = ag.createLinearGradient(0, 0, W2, 0); ln.addColorStop(0, "rgba(90,170,255,0)"); ln.addColorStop(.5, "rgba(140,210,255,.9)"); ln.addColorStop(1, "rgba(90,170,255,0)"); ag.fillStyle = ln; ag.fillRect(0, H2 * .8, W2, Math.max(2, H2 * .03));
      var th = H2 * 1.05, tw = th * res.width / res.height, tc = D.createElement("canvas"); tc.width = Math.round(tw); tc.height = Math.round(th);
      var tg = tc.getContext("2d"); tg.drawImage(res, 0, 0, tw, th); tg.globalCompositeOperation = "destination-in";
      var mk = tg.createRadialGradient(tw / 2, th * .45, 0, tw / 2, th * .45, tw * .62); mk.addColorStop(0, "#000"); mk.addColorStop(.55, "#000"); mk.addColorStop(1, "rgba(0,0,0,0)"); tg.fillStyle = mk; tg.fillRect(0, 0, tw, th);
      ag.drawImage(tc, W2 * .24 - tw / 2, -H2 * .05);
    })();
    var hy = tah.querySelector("canvas.hayal"); hy.width = res.width; hy.height = res.height; hy.getContext("2d").drawImage(res, 0, 0);
    // kenarlar
    var r = rng(Date.now() & 0xffff), yat = [], dik = [];
    for (var y = 0; y < sat; y++) { yat[y] = []; dik[y] = []; for (var x = 0; x < kol; x++) { yat[y][x] = r() < .5 ? 1 : -1; dik[y][x] = r() < .5 ? 1 : -1; } }
    var m = Math.ceil(Math.max(oy.pw, oy.ph) * .3), parcalar = [];
    for (y = 0; y < sat; y++) for (x = 0; x < kol; x++) {
      var pc = { u: y ? -yat[y - 1][x] : 0, a: y < sat - 1 ? yat[y][x] : 0, l: x ? -dik[y][x - 1] : 0, s: x < kol - 1 ? dik[y][x] : 0 };
      var c = D.createElement("canvas"); c.className = "pc"; c.width = Math.round((oy.pw + 2 * m) * dpr); c.height = Math.round((oy.ph + 2 * m) * dpr);
      c.style.width = (oy.pw + 2 * m) + "px"; c.style.height = (oy.ph + 2 * m) + "px";
      var cg = c.getContext("2d"); cg.scale(dpr, dpr); parcaYol(cg, pc, oy.pw, oy.ph, m);
      cg.save(); cg.clip(); cg.drawImage(res, (x * oy.pw - m) * dpr, (y * oy.ph - m) * dpr, (oy.pw + 2 * m) * dpr, (oy.ph + 2 * m) * dpr, 0, 0, oy.pw + 2 * m, oy.ph + 2 * m);
      cg.restore(); cg.strokeStyle = "rgba(255,255,255,.35)"; cg.lineWidth = 1; parcaYol(cg, pc, oy.pw, oy.ph, m); cg.stroke();
      c.setAttribute("data-i", parcalar.length); c.addEventListener("pointerdown", tut);
      parcalar.push({ el: c, x: x, y: y, yer: "tepsi", px: 0, py: 0, oturdu: false });
    }
    oy.m = m; oy.parcalar = parcalar; oy.kalan = parcalar.length;
    for (var i = parcalar.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = parcalar[i]; parcalar[i] = parcalar[j]; parcalar[j] = t; }
    parcalar.forEach(function (p, k) { p.el.setAttribute("data-i", k); root.appendChild(p.el); });
    tepsiDuzen();
    oy.zam = setInterval(function () { if (!o || o.oyun !== oy) { clearInterval(oy.zam); return; } var s = Math.floor((Date.now() - oy.bas) / 1000); root.querySelector(".sr").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }, 1000);
    ust();
  }
  function ust() { var oy = o.oyun; root.querySelector(".ks").textContent = (oy.parcalar.length - oy.kalan) + " / " + oy.parcalar.length + " parça"; }
  function kok() { return root.getBoundingClientRect(); }
  function tahtaKonum() { var t = root.querySelector(".tah").getBoundingClientRect(), k = kok(); return { x: t.left - k.left, y: t.top - k.top }; }
  function tepsiDuzen() {
    var oy = o.oyun, tp = root.querySelector(".tepsi"), k = kok(), tr = tp.getBoundingClientRect(), x0 = tr.left - k.left + 64, y0 = tr.top - k.top + 10, w = tr.width - 128, h = tr.height - 20;
    var bekleyen = oy.parcalar.filter(function (p) { return p.yer === "tepsi"; });
    var kolon = 3, satir = 2, sayfaB = 6, hucW = w / kolon, hucH = h / satir;
    var olcek = Math.min(1, hucW / (oy.pw + 2 * oy.m) * 1.08, hucH / (oy.ph + 2 * oy.m) * 1.08);
    var sayfaSay = Math.max(1, Math.ceil(bekleyen.length / sayfaB)); oy.sayfa = Math.min(oy.sayfa, sayfaSay - 1); oy.olcek = olcek;
    bekleyen.forEach(function (p, i) {
      var s = Math.floor(i / sayfaB), j = i % sayfaB, gor = s === oy.sayfa;
      p.el.style.display = gor ? "" : "none";
      var cx = x0 + (j % kolon + .5) * (w / kolon), cy = y0 + (Math.floor(j / kolon) + .5) * (h / satir);
      yerlestir(p, cx - (oy.pw + 2 * oy.m) / 2, cy - (oy.ph + 2 * oy.m) / 2, olcek);
    });
    var sol = root.querySelector(".tsy.sol"), sag = root.querySelector(".tsy.sag"); sol.disabled = oy.sayfa <= 0; sag.disabled = oy.sayfa >= sayfaSay - 1;
  }
  function yerlestir(p, x, y, s) { p.px = x; p.py = y; p.s = s || 1; p.el.style.transform = "translate(" + x + "px," + y + "px) scale(" + p.s + ")"; }
  function tut(e) {
    var oy = o && o.oyun; if (!oy || oy.tamam || oy.surukleIptal) return; e.preventDefault();
    var el = e.currentTarget, p = oy.parcalar[+el.getAttribute("data-i")]; if (!p || p.oturdu) return;
    var k = kok(), mx = e.clientX - k.left, my = e.clientY - k.top, gen = (oy.pw + 2 * oy.m), yuk = (oy.ph + 2 * oy.m);
    var eski={x:p.px,y:p.py,s:p.s,yer:p.yer};var ofx = gen / 2, ofy = yuk / 2; if (p.yer === "tahta") { ofx = mx - p.px; ofy = my - p.py; }
    el.classList.add("tut"); root.appendChild(el); try { el.setPointerCapture(e.pointerId); } catch (_) {}
    yerlestir(p, mx - ofx, my - ofy, 1);
    function hareket(ev) { if(o&&o.oyun===oy&&!oy.tamam)yerlestir(p, ev.clientX - k.left - ofx, ev.clientY - k.top - ofy, 1); }
    function temizle(){el.removeEventListener("pointermove",hareket);el.removeEventListener("pointerup",birak);el.removeEventListener("pointercancel",iptal);el.classList.remove("tut");oy.surukleIptal=null;try{if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId)}catch(_){}}
    function birak(){temizle();if(o&&o.oyun===oy&&!oy.tamam&&root.contains(el))dus(p);}
    function iptal(){temizle();if(o&&o.oyun===oy&&!oy.tamam&&root.contains(el)){p.yer=eski.yer;yerlestir(p,eski.x,eski.y,eski.s);tepsiDuzen();}}
    oy.surukleIptal=temizle;el.addEventListener("pointermove",hareket);el.addEventListener("pointerup",birak);el.addEventListener("pointercancel",iptal);
  }
  function dus(p) {
    var oy = o&&o.oyun;if(!oy||oy.tamam||p.oturdu)return;var tk = tahtaKonum(), hx = tk.x + p.x * oy.pw - oy.m, hy = tk.y + p.y * oy.ph - oy.m, esik = Math.max(14, Math.min(oy.pw, oy.ph) * .32);
    var tr = root.querySelector(".tepsi").getBoundingClientRect(), k = kok(), merkY = p.py + (oy.ph + 2 * oy.m) / 2 + k.top;
    if (Math.abs(p.px - hx) < esik && Math.abs(p.py - hy) < esik) {
      yerlestir(p, hx, hy, 1); p.oturdu = true; p.yer = "tahta"; p.el.classList.add("oturdu");
      p.el.style.zIndex = 1;
      oy.kalan--; ust(); try { if (navigator.vibrate) navigator.vibrate(15); } catch (_) {}
      if (!oy.kalan) bitir();
    } else if (merkY > tr.top) { p.yer = "tepsi"; }
    else { p.yer = "tahta"; }
    tepsiDuzen();
  }
  function bitir() {
    var oy = o.oyun;if(oy.tamam)return;oy.tamam=true;var s = Math.floor((Date.now() - oy.bas) / 1000); clearInterval(oy.zam);
    if (oy.kaynak.tip === "sahne") { o.bitti["s" + oy.kaynak.i] = 1; yaz("arenaYapbozBitti", JSON.stringify(o.bitti)); }
    root.querySelector(".tah canvas.hayal").style.opacity = 1;
    var d = D.createElement("div"); d.className = "son";
    d.innerHTML = "<div><h3>🧩 Tamamlandı!</h3><p>" + oy.parcalar.length + " parça · " + Math.floor(s / 60) + " dk " + (s % 60) + ' sn</p><button data-a="yeniresim">Başka resim</button><button class="ik" data-a="tekrar">Aynı resmi karıştır</button></div>';
    root.appendChild(d); setTimeout(function(){if(o&&o.oyun===oy&&root.contains(d)){var b=d.querySelector("button");if(b)b.focus();}},50);
  }
  function oyunTik(a, i, b) {
    var oy = o.oyun;
    if (a === "geri" || a === "yeniresim") { clearInterval(oy.zam); secimCiz(); return; }
    if (a === "tekrar") { clearInterval(oy.zam); basla(oy.kaynak); return; }
    if(oy.tamam)return;
    if (a === "hayal") { oy.goster = !oy.goster; root.querySelector(".tah").classList.toggle("goster", oy.goster); b.classList.toggle("on", oy.goster); return; }
    if (a === "tsol") { oy.sayfa = Math.max(0, oy.sayfa - 1); tepsiDuzen(); return; }
    if (a === "tsag") { oy.sayfa++; tepsiDuzen(); return; }
  }
  // gamepad/klavye: yön = tepsideki parçalar arasında seç, Enter = seçili parçayı yerine koy (ipucu gibi), Escape = geri
  D.addEventListener("keydown", function (e) {
    if (!acik()) return; var k = e.key;
    if (k === "Escape" || k === "GoBack" || k === "BrowserBack") { e.preventDefault(); e.stopPropagation(); if (o.oyun) { clearInterval(o.oyun.zam); secimCiz(); } else kapat(); return; }
    var oy = o.oyun; if (!oy || root.querySelector(".son")) return;
    if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault(); e.stopPropagation();
      var bek = oy.parcalar.filter(function (p) { return !p.oturdu && p.el.style.display !== "none"; }); if (!bek.length) { oyunTik(k === "ArrowLeft" ? "tsol" : "tsag"); return; }
      var cur = bek.indexOf(oy.parcalar[oy.odak]), d = k === "ArrowLeft" || k === "ArrowUp" ? -1 : 1, nx = (cur + d + bek.length) % bek.length;
      oy.parcalar.forEach(function (p) { p.el.classList.remove("odak"); }); oy.odak = oy.parcalar.indexOf(bek[nx]); bek[nx].el.classList.add("odak"); return;
    }
    if ((k === "Enter" || k === " ") && oy.odak >= 0) { e.preventDefault(); e.stopPropagation(); var p = oy.parcalar[oy.odak]; if (p.oturdu) return; var tk = tahtaKonum(); p.el.classList.remove("odak"); yerlestir(p, tk.x + p.x * oy.pw - oy.m, tk.y + p.y * oy.ph - oy.m, 1); dus(p); oy.odak = -1; }
  }, true);
  W.addEventListener("resize", function () { if (acik() && o.oyun) tepsiDuzen(); });

  W.ArenaYapboz = { ac: ac, kapat: kapat, acik: acik, SAHNE: SAHNE };
  D.addEventListener("anasayfa",function(){if(acik())kapat();});
  W.ArenaMiniOyunlar = Object.assign({}, prev || {}, {
    ac: function (k) { if (k === "yapboz") return ac(); return prev && prev.ac ? prev.ac(k) : false; },
    varMi: function (k) { return k === "yapboz" || !!(prev && prev.varMi && prev.varMi(k)); },
    kapat: function () { if (acik()) kapat(); else if (prev && prev.kapat) prev.kapat(); },
    liste: function () { var l = prev && prev.liste ? prev.liste() : []; return l.indexOf("yapboz") < 0 ? l.concat("yapboz") : l; }
  });
  D.addEventListener("anasayfa", function () { if (acik()) { root.style.display = "none"; o = null; } });
})(window);
