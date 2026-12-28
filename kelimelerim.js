// İŞLEM OYUNU (Bir Kelime Bir İşlem - işlem kısmı)
// index.html'de zaten var: <script src="kelimeislem.js"></script>
(function () {
  const ana = document.getElementById("ana");
  if (!ana) return;

  const SURE = 90, OPS = ["+", "−", "×", "÷"];
  const $ = id => document.getElementById(id);
  // Düelloda iki oyuncuya AYNI tohumdan aynı bulmaca üretilir (rand geçici olarak tohumlu üreteçle değiştirilir)
  let rand = Math.random;
  const rnd = n => Math.floor(rand() * n);
  const DUELLO_TUR = 3;          // düello: hedefi TAM bulduğun tur sayısı; ilk 3'e ulaşan kazanır
  let duel = null;               // aktif düello: {seed, tur, api}
  function tohumlu(a) { // mulberry32
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  const css = document.createElement("style");
  css.textContent = `
  #isEkran:not(.hidden){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"top top" ". ." "target target" "timer timer" "log log" "numbers numbers" "ops ops" "message message" "undo next" ". .";grid-template-rows:auto minmax(0,1fr) auto auto minmax(52px,72px) auto auto minmax(22px,auto) auto minmax(0,.42fr);gap:clamp(6px,1.3vh,11px);box-sizing:border-box;position:fixed!important;left:0!important;right:0!important;width:100%!important;max-width:none!important;margin:0!important;z-index:59;overflow:hidden;background:radial-gradient(ellipse at 50% 0%,#23365c 0%,#111d36 45%,#0a1328 100%);border:1px solid #536e9b;border-radius:28px;padding:clamp(10px,1.8vh,17px) clamp(12px,4vw,20px);box-shadow:0 12px 32px #02071580}
  #isEkran .isUst{grid-area:top;display:flex;justify-content:space-between;align-items:center;gap:8px;color:#d2dbef;font-size:clamp(14px,4vw,18px);font-weight:700;text-align:left}
  #isEkran #isPuan{white-space:nowrap;font-variant-numeric:tabular-nums;font-size:clamp(11px,3.4vw,14px);font-weight:800;padding:7px 10px;background:#283958;border:1px solid #586b89;border-radius:999px;color:#ffe4a1}
  #isEkran .isHedef{grid-area:target;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;color:#aab9d2;font-size:13px;letter-spacing:.06em;font-weight:700;text-transform:uppercase;background:linear-gradient(150deg,#243858,#14233f);border:1px solid #3b567d;border-radius:18px;padding:clamp(8px,1.5vh,16px) 10px;line-height:1.25}
  #isEkran .isHedef b{display:block;font-size:clamp(40px,6.6vh,64px);letter-spacing:.01em;line-height:1.12;color:#ffdfa0;font-variant-numeric:tabular-nums;text-shadow:0 2px 12px #151a2b}
  #isEkran .isSure{grid-area:timer;height:7px;background:#243450;border-radius:8px;overflow:hidden}
  #isEkran .isSure i{display:block;height:100%;width:100%;background:#35c58a;transition:width 1s linear;border-radius:inherit}
  #isEkran .isLog{grid-area:log;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:center;white-space:pre-line;color:#b4c3df;font-size:clamp(13px,3.5vw,16px);line-height:1.35;text-align:center;padding:4px 8px;background:#101e35;border:1px solid #293d5d;border-radius:13px}
  #isEkran .isGrid{display:grid;gap:clamp(7px,2.2vw,11px);margin:0;align-content:center}
  #isEkran .isSay{grid-area:numbers;grid-template-columns:repeat(3,minmax(0,1fr))}
  #isEkran .isIsl{grid-area:ops;grid-template-columns:repeat(4,minmax(0,1fr))}
  #isEkran .isGrid button{box-sizing:border-box;border:1px solid #5676a6;border-radius:16px;background:linear-gradient(160deg,#3d5988,#263b60);color:#fff;font:inherit;font-size:clamp(21px,5.8vw,28px);font-weight:800;font-variant-numeric:tabular-nums;height:clamp(52px,8vh,76px);min-width:0;padding:0 3px;text-align:center;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:inset 0 1px 0 #ffffff19,0 3px 0 #111e35;touch-action:manipulation}
  #isEkran .isIsl button{height:clamp(48px,6.8vh,62px);border-color:#97783e;background:linear-gradient(155deg,#65512a,#43381f);color:#ffdf9b;font-size:clamp(24px,7vw,31px)}
  #isEkran .isGrid button.secili{background:linear-gradient(155deg,#e4bd66,#c38d34);border-color:#fff0b4;color:#17213b;box-shadow:0 0 0 2px #ffedb15c}
  #isEkran .isGrid button:disabled{opacity:.38;cursor:default}
  #isEkran .isGrid button:active:not(:disabled){transform:translateY(1px);box-shadow:none}
  #isEkran .isMsg{grid-area:message;text-align:center;font-size:clamp(12px,3.3vw,15px);font-weight:700;min-height:22px;line-height:1.25;overflow:hidden;align-self:center}
  #isEkran #isGeri{grid-area:undo}
  #isEkran #isYeni{grid-area:next}
  #isEkran #isGeri,#isEkran #isYeni{width:100%;min-width:0;min-height:46px;height:clamp(46px,6vh,56px);margin:0;padding:4px 5px;border-radius:14px;border:1px solid #4c668e;background:#223653;color:#edf3ff;font-size:clamp(13px,3.8vw,16px);font-weight:750;white-space:nowrap;touch-action:manipulation;align-self:end}
  #isEkran #isYeni{background:linear-gradient(150deg,#385885,#263e64);border-color:#647fab;color:#fff}
  #isEkran #isGeri:disabled{opacity:.43}
  @media(max-height:560px){#isEkran:not(.hidden){gap:4px;padding:6px 10px;overflow:auto;grid-template-areas:"top top" "target target" "timer timer" "log log" "numbers numbers" "ops ops" "message message" "undo next";grid-template-rows:auto auto auto minmax(22px,1fr) auto auto minmax(22px,auto) auto}#isEkran .isHedef{padding:4px}#isEkran .isHedef b{font-size:33px}#isEkran .isGrid button,#isEkran .isIsl button{height:44px}#isEkran #isGeri,#isEkran #isYeni{height:44px;min-height:44px}}
  html.is-kilit body>#ana{display:none!important}
  html.is-kilit.az-home body>h1{display:grid!important;position:fixed!important;top:0!important;left:0!important;right:0!important;z-index:60!important;margin:0!important}
  html.is-kilit,html.is-kilit body{overflow:hidden!important;overscroll-behavior:none!important;height:100%!important}
  `;
  document.head.append(css);

  const ekran = document.createElement("section");
  ekran.className = "kart hidden";
  ekran.id = "isEkran";
  ekran.innerHTML = `
    <div class="isUst"><b>Hedef Sayı</b><span id="isPuan">Puan: 0</span></div>
    <div class="isHedef">Hedef sayı<b id="isHedef">---</b></div>
    <div class="isSure"><i id="isBar"></i></div>
    <div class="isGrid isSay" id="isSay"></div>
    <div class="isGrid isIsl" id="isIsl"></div>
    <div class="isLog" id="isLog"></div>
    <div class="isMsg" id="isMsg"></div>
    <button class="btn ikinci" id="isGeri">↩️ Geri Al</button>
    <button class="btn ikinci" id="isYeni">🔄 Yeni Tur</button>`;
  ana.after(ekran);

  const buton = document.createElement("button");
  buton.className = "btn ikinci";
  buton.textContent = "🔢 İşlem Oyunu";
  ana.append(buton);

  let hedef, sayilar, gecmis, secA, secOp, kalan, tid, bitti, toplam = 0;
  let sonrakiTid;

  function hesapla(a, op, b) {
    if (op === "+") return a + b;
    if (op === "−") return a > b ? a - b : null;
    if (op === "×") return a * b;
    return b && a % b === 0 ? a / b : null;
  }

  function bulmaca() {
    const buyuk = [25, 50, 75, 100].sort(() => rand() - .5).slice(0, 1 + rnd(3));
    const havuz = buyuk.slice();
    while (havuz.length < 6) havuz.push(1 + rnd(10));
    for (let t = 0; t < 3000; t++) {
      let l = havuz.slice();
      const adim = 3 + rnd(3);
      for (let s = 0; s < adim && l.length > 1; s++) {
        const x = rnd(l.length), y = rnd(l.length);
        if (x === y) continue;
        const r = hesapla(l[x], OPS[rnd(4)], l[y]);
        if (r === null || r < 1) continue;
        l = l.filter((_, k) => k !== x && k !== y);
        l.push(r);
      }
      const son = l[l.length - 1];
      if (son >= 100 && son <= 999 && !havuz.includes(son)) return { havuz, hedef: son };
    }
    return { havuz: [100, 75, 50, 25, 3, 7], hedef: 652 };
  }

  function basla() {
    clearTimeout(sonrakiTid);
    if (duel) rand = tohumlu(duel.seed + duel.tur * 7919);
    let p;
    try { p = bulmaca(); } finally { rand = Math.random; }
    hedef = p.hedef;
    sayilar = p.havuz.map((v, i) => ({ v, id: i }));
    gecmis = []; secA = null; secOp = null; kalan = SURE; bitti = false;
    $("isHedef").textContent = hedef;
    $("isMsg").textContent = "";
    $("isBar").style.width = "100%";
    $("isBar").style.background = "";
    clearInterval(tid);
    tid = setInterval(() => {
      kalan--;
      $("isBar").style.width = Math.max(0, kalan / SURE * 100) + "%";
      if (kalan <= 20) $("isBar").style.background = "#f0b429";
      if (kalan <= 0) bitir();
    }, 1000);
    ciz();
  }

  function bitir() {
    if (bitti) return;
    bitti = true;
    clearInterval(tid);
    const yakin = sayilar.reduce((m, n) => Math.abs(n.v - hedef) < Math.abs(m - hedef) ? n.v : m, sayilar[0].v);
    const fark = Math.abs(yakin - hedef);
    let puan = 0, yazi;
    if (fark === 0) { puan = 10; yazi = "Tam isabet! +10 puan 🎯"; }
    else if (fark <= 5) { puan = 7; yazi = "En yakın " + yakin + " (" + fark + " fark). +7 puan"; }
    else if (fark <= 10) { puan = 5; yazi = "En yakın " + yakin + " (" + fark + " fark). +5 puan"; }
    else yazi = "En yakın " + yakin + " (" + fark + " fark). Puan yok";
    toplam += puan;
    let sonraki = true;
    if (duel && fark === 0) { // düello: hedef TAM bulundu -> ilerleme kaydedilir
      duel.tur++;
      try { duel.api.ilerle(duel.tur, DUELLO_TUR); } catch (e) {}
      if (duel.tur >= DUELLO_TUR) { sonraki = false; try { duel.api.bitti(); } catch (e) {} }
    }
    if (window.Puan && puan > 0) Puan.ekle("islem", puan / 10); // 10 puan = 1 el; kısmi puan orantılı eklenir
    $("isPuan").textContent = "Puan: " + toplam;
    $("isMsg").style.color = puan ? "#2fbf71" : "#f0b429";
    $("isMsg").textContent = yazi;
    if (sonraki) sonrakiTid = setTimeout(basla, 3000);
    ciz();
  }

  function ciz() {
    const kutu = $("isSay");
    kutu.textContent = "";
    sayilar.forEach(n => {
      const b = document.createElement("button");
      b.textContent = n.v;
      if (secA === n.id) b.className = "secili";
      b.disabled = bitti;
      b.onclick = () => sayiSec(n.id);
      kutu.append(b);
    });
    const ok = $("isIsl");
    ok.textContent = "";
    OPS.forEach(o => {
      const b = document.createElement("button");
      b.textContent = o;
      if (secOp === o) b.className = "secili";
      b.disabled = bitti || secA === null;
      b.onclick = () => { secOp = o; ciz(); };
      ok.append(b);
    });
    $("isLog").textContent = gecmis.length ? gecmis.slice(-3).map(h => h.yazi).join("\n") : "Bir sayı, bir işlem, bir sayı seç.";
    $("isGeri").disabled = bitti || !gecmis.length;
  }

  function sayiSec(id) {
    if (bitti) return;
    if (secA === null || secOp === null) { secA = id; ciz(); return; }
    if (id === secA) { secA = null; secOp = null; ciz(); return; }
    const a = sayilar.find(n => n.id === secA), b = sayilar.find(n => n.id === id);
    const r = hesapla(a.v, secOp, b.v);
    if (r === null) {
      $("isMsg").style.color = "#f0b429";
      $("isMsg").textContent = secOp === "÷" ? "Bölme tam çıkmalı." : "Sonuç pozitif olmalı.";
      return;
    }
    $("isMsg").textContent = "";
    gecmis.push({ onceki: sayilar.slice(), yazi: a.v + " " + secOp + " " + b.v + " = " + r });
    sayilar = sayilar.filter(n => n.id !== a.id && n.id !== b.id);
    const yeniId = 100 + gecmis.length + rnd(1000000);
    sayilar.push({ v: r, id: yeniId });
    if (r === hedef) { secA = null; secOp = null; bitir(); return; }
    secA = yeniId; secOp = null;
    ciz();
  }

  // Keep the existing fixed ARENA header, while using the entire remaining viewport.
  function yerlestir() {
    if (ekran.classList.contains("hidden")) return;
    const baslik = document.querySelector("body>h1"), r = baslik && baslik.getBoundingClientRect();
    const ust = r && r.height > 0 && r.bottom < window.innerHeight / 3 ? Math.max(0, r.bottom) : 58;
    ekran.style.setProperty("top", ust + "px", "important");
    ekran.style.height = Math.max(0, window.innerHeight - ust - 12) + "px";
  }
  function kilitle() {
    const ac = !ekran.classList.contains("hidden");
    document.documentElement.classList.toggle("is-kilit", ac);
    if (ac) { window.scrollTo(0, 0); yerlestir(); requestAnimationFrame(yerlestir); setTimeout(yerlestir, 250); } // sahip 2026-12-16: ana sayfa gizlenmeden ölçülünce kart 300 px kalıyor, işlem düğmeleri görünmüyordu
  }
  new MutationObserver(kilitle).observe(ekran, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(yerlestir).observe(ana, { attributes: true, attributeFilter: ["class", "hidden", "style"] });
  window.addEventListener("resize", yerlestir);
  window.addEventListener("scroll", () => { if (!ekran.classList.contains("hidden") && window.scrollY) window.scrollTo(0, 0); });
  document.addEventListener("touchmove", e => {
    if (!ekran.classList.contains("hidden")) e.preventDefault();
  }, { passive: false });

  buton.onclick = () => {
    ana.classList.add("hidden");
    ekran.classList.remove("hidden");
    basla();
  };
  $("isYeni").onclick = basla;
  $("isGeri").onclick = () => {
    if (bitti || !gecmis.length) return;
    sayilar = gecmis.pop().onceki; secA = null; secOp = null;
    $("isMsg").textContent = "";
    ciz();
  };
  document.addEventListener("anasayfa", () => { clearInterval(tid); clearTimeout(sonrakiTid); duel = null; });

  // DÜELLO: arena.js bu kaydı kullanır (baslat(d, api), dur())
  (window.ArenaOyunlari = window.ArenaOyunlari || {}).islem = {
    ad: "İşlem",
    baslat: function (d, api) {
      duel = { seed: d.seed, tur: 0, api: api };
      toplam = 0; $("isPuan").textContent = "Puan: 0";
      try { api.ilerle(0, DUELLO_TUR); } catch (e) {}
      ana.classList.add("hidden");
      ekran.classList.remove("hidden");
      basla();
    },
    dur: function () { duel = null; bitti = true; clearInterval(tid); clearTimeout(sonrakiTid); ciz(); }
  };
})();
