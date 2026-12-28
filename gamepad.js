/* gamepad.js — ARENA'nın bütün oyunları ve menüleri için ortak oyun kolu katmanı (sahip 2026-12-03: "tüm oyunlarda gamepad desteği").
   Kol tuşları klavye olayına çevrilir (oyunların kendi tuş desteği çalışır); oyun tuşu kullanmazsa yön tuşları
   ekrandaki düğmeler arasında odak gezdirir, A tıklar, B geri/kapat düğmesine basar.
   D-pad/sol çubuk = yön tuşları · A = Enter (+tıkla) · B / Select = Escape (geri) · X = Boşluk · Y = R · Start = Enter · LB/RB = Tab
   Tank Savaşı kendi iframe'inde kolu doğrudan okur; o açıkken bu katman bekler. */
(function (W) {
  "use strict";
  var D = W.document;
  if (!W.navigator || W.ArenaGamepad) return;
  var gamepads=function(){try{return W.ArenaNativeGamepad?W.ArenaNativeGamepad.getGamepads():Array.from(W.navigator.getGamepads?.()||[])}catch(_){return []}};
  var EK = {}, onceki = {}, tekrar = {}, calisiyor = false, sonKol = 0, blocked=false, padIndex=null, customDown={};
  var st = D.createElement("style");
  st.textContent = ".gp-odak{outline:3px solid #ffd24a!important;outline-offset:2px!important;box-shadow:0 0 0 6px #ffd24a55!important;border-radius:10px}";
  D.head.appendChild(st);

  function gorunur(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.right < 0 || r.top > W.innerHeight || r.left > W.innerWidth) return false;
    var cs = W.getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0 || cs.pointerEvents === "none") return false;
    var x = Math.min(W.innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(W.innerHeight - 1, Math.max(0, r.top + r.height / 2));
    var ust = D.elementFromPoint(x, y);
    return !!ust && (ust === el || el.contains(ust) || ust.contains(el));
  }
  var SECICI = "button:not([disabled]),a[href],input:not([type=hidden]):not([disabled]),select,textarea,[tabindex]:not([tabindex='-1']),[data-a],[data-cs],[data-og],[data-mg],[onclick],[role=button],.agm-bitirhs,.blk";
  function adaylar() { return Array.prototype.filter.call(D.querySelectorAll(SECICI), gorunur); }
  function odakla(el) {
    var eski = D.querySelector(".gp-odak"); if (eski) eski.classList.remove("gp-odak");
    if (!el) return;
    if (el.tabIndex < 0 && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (_) {} }
    el.classList.add("gp-odak");
  }
  function simdiki() {
    var a = D.activeElement, o = D.querySelector(".gp-odak");
    if (o && gorunur(o)) return o;
    if (a && a !== D.body && a !== D.documentElement && gorunur(a)) return a;
    return null;
  }
  function gez(dx, dy) {
    var l = adaylar(); if (!l.length) return;
    var c = simdiki();
    if (!c) { l.sort(function (a, b) { var p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return (p.top - q.top) || (p.left - q.left); }); odakla(l[0]); return; }
    var r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, en = null, eb = 1e12;
    l.forEach(function (el) {
      if (el === c || c.contains(el) || el.contains(c)) return;
      var q = el.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, vx = x - cx, vy = y - cy, ileri = vx * dx + vy * dy;
      if (ileri <= 2) return;
      var yan = Math.abs(vx * dy) + Math.abs(vy * dx), p = ileri + yan * 2.5;
      if (p < eb) { eb = p; en = el; }
    });
    if (en) { odakla(en); try { en.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {} }
  }
  function tus(tip, key) {
    var hedef = D.activeElement && D.activeElement !== D.body ? D.activeElement : D.body;
    var KOD = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Enter: 13, Escape: 27, " ": 32, r: 82, Tab: 9 };
    var ev = new KeyboardEvent(tip, { key: key, code: key === " " ? "Space" : key.length === 1 ? "Key" + key.toUpperCase() : key, keyCode: KOD[key] || 0, which: KOD[key] || 0, bubbles: true, cancelable: true });
    try { Object.defineProperty(ev, "keyCode", { get: function () { return KOD[key] || 0; } }); Object.defineProperty(ev, "which", { get: function () { return KOD[key] || 0; } }); } catch (e) {}
    ev.arenaGamepad = true;
    return hedef.dispatchEvent(ev);
  }
  function geriBas() {
    var ADAY = ['[data-a="geri"]', '[data-a="kapat"]', '[data-act="kapat"]', '.geri', '.kapat', '.close', '.hs-x', '[aria-label*="Geri"]', '[aria-label*="geri"]', '[aria-label*="Kapat"]', '[aria-label*="kapat"]', '[aria-label*="menü"]', '[title*="Kapat"]', '[title*="Geri"]'];
    for (var i = 0; i < ADAY.length; i++) {
      var l = Array.prototype.filter.call(D.querySelectorAll(ADAY[i]), gorunur);
      if (l.length) { l[l.length - 1].click(); return true; }
    }
    var b = Array.prototype.filter.call(D.querySelectorAll("button"), function (x) { return gorunur(x) && /^\s*(✕|×|✖|‹|←|⬅|◀|❮|<)\s*$/.test(x.textContent || ""); });
    if (b.length) { b[b.length - 1].click(); return true; }
    return false;
  }
  function tiklanir(el) { return el && el !== D.body && el.matches && el.matches(SECICI); }
  function custom(ad,down) {
    try { if (W.ArenaOyunlar4?.gamepad?.(ad,down))return true; if(W.ArenaCanliSalon?.gamepad?.(ad,down))return true;if(W.ArenaSnakeGamepad?.(ad,down))return true; }catch(e){console.error("Arena gamepad action",e)}
    return false;
  }
  function defaultFocus(){
    var l=adaylar().filter(function(x){return !x.matches('input,textarea')&&!/^(geri|kapat|ayarlar|menü|çıkış)$/i.test((x.getAttribute('aria-label')||x.textContent||'').trim());});
    return l.find(function(x){return /oyna|başla|devam|zar at/i.test(x.textContent||x.getAttribute('aria-label')||'')})||l[0]||adaylar()[0]||null;
  }
  function bas(ad) {
    if(custom(ad,true)){customDown[ad]=true;return;}
    if (/^Arrow/.test(ad)) {
      if (tus("keydown", ad)) gez(ad === "ArrowLeft" ? -1 : ad === "ArrowRight" ? 1 : 0, ad === "ArrowUp" ? -1 : ad === "ArrowDown" ? 1 : 0);
      return;
    }
    if (ad === "A" || ad === "Start") {
      var el = simdiki()||defaultFocus();if(el&&el!==simdiki())odakla(el);
      if (tus("keydown", "Enter") && el && tiklanir(el) && el.tagName !== "INPUT" && el.tagName !== "TEXTAREA") el.click();
      return;
    }
    if (ad === "B" || ad === "Select") { if (tus("keydown", "Escape")) geriBas(); return; }
    if (ad === "X") { tus("keydown", " "); return; }
    if (ad === "Y") { tus("keydown", "r"); return; }
    if (ad === "LB" || ad === "RB" || ad === "LT" || ad === "RT") { gez(ad === "LB"||ad==="LT" ? -1 : 1, 0); }
  }
  function birak(ad) {
    if(customDown[ad]){delete customDown[ad];custom(ad,false);return;}
    var k = { ArrowUp: "ArrowUp", ArrowDown: "ArrowDown", ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight", A: "Enter", Start: "Enter", B: "Escape", Select:"Escape", X: " ", Y: "r" }[ad];
    if (k) tus("keyup", k);
  }
  function bekle() {
    if (W.ArenaTetrixSnakeDuo && W.ArenaTetrixSnakeDuo.active()) return true; // ayrı fiziksel yerel kolları klavye olaylarıyla birleştirme
    if (D.querySelector("[data-arena-iframe]")) return true;          // iframe oyunları (Tank, Süper Pati) kolu kendi okur
    var a = D.activeElement; if (a && a.tagName === "IFRAME") return true;
    return D.hidden;
  }
  function oku(schedule) {
    var pads = gamepads(), pad = null;
    for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { pad = pads[i]; break; }
    if (!pad) { Object.keys(onceki).forEach(k=>{if(onceki[k])birak(k)});onceki={};customDown={};padIndex=null;calisiyor = false; return; }
    if(schedule!==false)W.requestAnimationFrame(oku);
    var b = pad.buttons || [], ax = pad.axes || [], p = function (n) { return !!(b[n] && (b[n].pressed || b[n].value > 0.5)); };
    var durum = {
      ArrowUp: p(12) || (ax[1] || 0) < -0.5, ArrowDown: p(13) || (ax[1] || 0) > 0.5,
      ArrowLeft: p(14) || (ax[0] || 0) < -0.5, ArrowRight: p(15) || (ax[0] || 0) > 0.5,
      A: p(0), B: p(1), Select:p(8), X: p(2), Y: p(3), Start: p(9), LB: p(4), RB: p(5),LT:p(6),RT:p(7)
    };
    if(pad.index!==padIndex){if(padIndex!==null){Object.keys(onceki).forEach(k=>{if(onceki[k])birak(k)});onceki=durum;}padIndex=pad.index;}
    if (bekle()) { if(!blocked){Object.keys(onceki).forEach(k=>{if(onceki[k])birak(k)});blocked=true;}onceki=durum;return; }
    if(blocked){onceki=durum;blocked=false;return;}
    var t = Date.now();
    Object.keys(durum).forEach(function (k) {
      if (durum[k] && !onceki[k]) { bas(k); tekrar[k] = t + 380; }
      else if (durum[k] && (/^Arrow/.test(k)||/^(LB|RB|LT|RT)$/.test(k)) && t >= tekrar[k]) { bas(k); tekrar[k] = t + 120; }
      else if (!durum[k] && onceki[k]) birak(k);
    });
    onceki = durum; sonKol = t;
  }
  function basla() { if (calisiyor) return; calisiyor = true; W.requestAnimationFrame(oku); }
  W.addEventListener("gamepadconnected", basla);W.addEventListener("arena:nativegamepad",function(){if(!calisiyor)basla();oku(false);});
  W.addEventListener("pointerdown", function () { var o = D.querySelector(".gp-odak"); if (o) o.classList.remove("gp-odak"); }, true);
  setInterval(function () { if (!calisiyor) { var pads = gamepads(); for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { basla(); break; } } }, 1500);
  W.ArenaGamepad = { gez: gez, bas: bas, geriBas: geriBas, adaylar: adaylar };
})(window);
