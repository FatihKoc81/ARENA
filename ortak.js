// Açılış hızı: sayfa yüklenirken DOM izleyicileri her betikten sonra çalışıp düzeni zorluyordu.
// Yükleme sürerken işi biriktirir, DOMContentLoaded'dan sonraki ilk karede (ilk boyamadan önce) bir kez yapar.
window.__arenaKare = window.__arenaKare || function (fn) {
  if (document.readyState === "loading") {
    if (!fn.__dclBekle) { fn.__dclBekle = true; document.addEventListener("DOMContentLoaded", () => { fn.__dclBekle = false; requestAnimationFrame(fn); }, { once: true }); }
    return;
  }
  requestAnimationFrame(fn);
};
// ORTAK AYARLAR (tüm oyunlar için)
// index.html'de </body> öncesine ekle: <script src="ortak.js"></script>
// "ARENA" başlığına tıklayınca, hangi oyunda olursan ol ana sayfaya döner.

// TÜM YAZILAR: satırlar dengeli (simetrik) kırılsın, üst satır alttakinden uzun kalmasın
(function () {
  const st = document.createElement("style");
  st.textContent = "html{text-wrap:balance}input,textarea,pre,code{text-wrap:wrap}";
  document.head.appendChild(st);
})();

(function () {
  // Ana menü düzenlemesi: "İlerlemeyi Sıfırla" kaldırılır, "Oyuna Başla" -> "Milyoner"
  const sifirla = document.getElementById("sifirla");
  if (sifirla) sifirla.remove();
  const basla = document.getElementById("basla");
  if (basla) basla.textContent = "🎯 Trilyoner";

  // Ana menüdeki "Seviye 1" kutusunu gizle
  const seviye = document.getElementById("seviye");
  if (seviye) seviye.style.display = "none";

  const baslik = document.querySelector("h1");
  baslik.style.cursor = "pointer";

  function anaSayfa() {
    // Yeni ana ekran (menu.js) varsa her dönüş onun üzerinden: açık kategori kapanır, ana ekran düzeni (arena-home-fixed) geri gelir.
    if (window.ArenaHub && typeof window.ArenaHub.goHome === "function") { window.ArenaHub.goHome(); return; }
    // Oyunlar bu olayı dinleyip kendi sayaçlarını durdurabilir
    document.dispatchEvent(new Event("anasayfa"));
    // Tüm oyun/sonuç ekranlarını gizle (ana menü <main id="ana"> olduğu için etkilenmez)
    document.querySelectorAll("section.kart").forEach(e => e.classList.add("hidden"));
    if (typeof menu === "function") menu();
    document.getElementById("ana").classList.remove("hidden");
  }
  baslik.addEventListener("click", anaSayfa);

  // Milyoner oyun ekranının altına "Ana menü" butonu
  const milyoner = document.getElementById("oyun");
  if (milyoner) {
    const b = document.createElement("button");
    b.className = "btn ikinci";
    b.textContent = "Ana Menü";
    b.onclick = anaSayfa;
    milyoner.append(b);
  }
})();

// ALT BOLUM: Profil kutulari ve Davet/APK dugmeleri tek bir sabit kapsayicida,
// ust uste binmeden alt alta durur. Sadece ana menude gorunur.
window.altSatir = function () {
  let footer = document.getElementById("arenaAltFooter");
  let s = document.getElementById("altSatir");

  if (!document.getElementById("altSatirCss")) {
    const st = document.createElement("style");
    st.id = "altSatirCss";
    st.textContent =
      "#arenaAltFooter{position:fixed!important;left:0!important;right:0!important;bottom:calc(5px + env(safe-area-inset-bottom))!important;z-index:999;display:flex;flex-direction:column;gap:6px;box-sizing:border-box;width:100%;max-width:620px;margin:0 auto;padding:0 12px;pointer-events:none}" +
      "#arenaAltFooter.gizli{display:none!important}" +
      "#arenaAltFooter .ek-dock{position:static!important;left:auto!important;right:auto!important;bottom:auto!important;z-index:auto!important;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;width:100%;box-sizing:border-box;margin:0;padding:0;gap:8px;pointer-events:auto}" +
      "#arenaAltFooter .ek-dock.show{display:grid!important}" +
      "#arenaAltFooter .ek-dk{min-width:0;min-height:60px;height:60px!important;flex:none;grid-column:span 1!important}" +
      "#altSatir{position:static!important;left:auto!important;right:auto!important;bottom:auto!important;z-index:auto!important;display:flex;align-items:stretch;justify-content:center;gap:8px;width:100%;box-sizing:border-box;margin:0;padding:0;pointer-events:none}" +
      "#altSatir>.apk-btn,#altSatir>.ar-adb{display:flex;flex:1 1 0;align-items:center;justify-content:center;min-width:0;max-width:none;height:42px;margin:0;padding:0 8px;box-sizing:border-box;border:2px solid #d4a63a;border-radius:16px;background:rgba(10,18,45,.97);color:#ffe08a;font:800 clamp(12px,3.6vw,15px)/1.1 system-ui,sans-serif;text-align:center;text-decoration:none;white-space:normal;overflow:hidden;cursor:pointer;pointer-events:auto}" +
      "#altSatir>.gizli{display:none!important}#altSatir>*:active{opacity:.72}" +
      "#altSatir.gizli{display:none!important}";
    document.head.appendChild(st);
  }

  if (!footer) {
    footer = document.createElement("div");
    footer.id = "arenaAltFooter";
    document.body.appendChild(footer);
  }
  if (!s) {
    s = document.createElement("div");
    s.id = "altSatir";
  }
  if (s.parentNode !== footer) footer.appendChild(s);

  // Ekonomi modulu dock'u sonradan olusturabilir; olusunca ayni kapsayiciya al.
  function dockuTasi() {
    const dock = document.querySelector("body > .ek-dock, .ek-dock:not(#arenaAltFooter .ek-dock)");
    if (dock && dock.parentNode !== footer) footer.insertBefore(dock, s);
  }
  dockuTasi();
  if (!footer._dockObserver) {
    footer._dockObserver = new MutationObserver(dockuTasi);
    footer._dockObserver.observe(document.body, { childList: true });
  }

  const ana = document.getElementById("ana");
  if (ana && !footer._anaObserver) {
    const g = () => footer.classList.toggle("gizli", ana.classList.contains("hidden") || getComputedStyle(ana).display === "none");
    footer._anaObserver = new MutationObserver(g);
    footer._anaObserver.observe(ana, { attributes: true, attributeFilter: ["class", "style"] });
    g();
  }
  return s;
};

// OYUN BUTONLARI RENKLERİ (FK logosu kaldırıldı)
(function () {
  const ana = document.getElementById("ana");
  if (!ana) return;

  // Milyoner koyu kalır, diğer oyunlar renkli (butonlar yazısına göre bulunur)
  window.addEventListener("load", () => {
    const renk = { "LexiLoop": "#0f9d8a", "Passaparola": "#0f9d8a", "Kelime": "#3b6fe0", "İşlem": "#8e4fd6" };
    ana.querySelectorAll("button").forEach(b => {
      for (const k in renk) if (b.textContent.includes(k)) {
        b.style.setProperty("background", renk[k], "important");
        b.style.setProperty("color", "#fff", "important");
      }
    });
  });
})();

// AÇIKLAMA YAZISI: iki satır, ortalı
(function () {
  const alt = document.querySelector("#ana .alt");
  if (!alt) return;
  alt.style.textAlign = "center";
  alt.style.fontSize = "clamp(11px, 3.9vw, 15px)";
  alt.querySelectorAll("span").forEach(s => {
    s.style.display = "block";
    s.style.whiteSpace = "nowrap";
  });
})();

// İŞLEM OYUNU EKRANI: üstteki "🔢 İşlem Oyunu" başlık yazısını gizle (Puan kalır)
(function () {
  function gizle() {
    const ana = document.getElementById("ana");
    const adaylar = [];
    document.querySelectorAll("body *").forEach(el => {
      if (el.dataset.islemGizli) return;
      if (/^(SCRIPT|STYLE|BUTTON|H1|H2|H3)$/.test(el.tagName)) return;
      if (ana && ana.contains(el)) return;      // ana menü butonuna dokunma
      if (el.closest("#cm, button, h1")) return; // çember ve butonlar hariç
      const t = (el.textContent || "").trim();
      if (t.length <= 20 && /İşlem Oyunu$/.test(t)) adaylar.push(el);
    });
    // Sadece en içteki eşleşmeyi gizle
    adaylar.forEach(el => {
      if (adaylar.some(o => o !== el && el.contains(o))) return;
      el.dataset.islemGizli = "1";
      el.style.display = "none";
      // Başlık gidince "Puan" sağda kalsın
      if (el.parentElement) el.parentElement.style.justifyContent = "flex-end";
    });
  }
  gizle();
  // Açılış hızı: her DOM değişikliğinde değil, karede en çok bir kez tara
  let bekleG = false;
  new MutationObserver(() => { if (bekleG) return; bekleG = true; __arenaKare(() => { bekleG = false; gizle(); }); }).observe(document.body, { childList: true, subtree: true });
})();

// PASSAPAROLA EKRANI: sayfa yukarı aşağı kaymasın (klavye açıkken de)
(function () {
  let kilitli = false;
  const st = document.createElement("style");
  st.textContent = "html.pp-kilit,html.pp-kilit body{overflow:hidden!important;overscroll-behavior:none!important;height:100%!important}";
  document.head.appendChild(st);

  function passaparolaAcik() {
    const bs = document.querySelectorAll("button");
    for (const b of bs) {
      if (/^\s*(✅\s*)?Tahmin\s*$/.test(b.textContent) && b.offsetParent !== null) return true;
    }
    return false;
  }
  function kontrol() {
    const ac = passaparolaAcik();
    if (ac === kilitli) return;
    kilitli = ac;
    document.documentElement.classList.toggle("pp-kilit", ac);
    if (ac) window.scrollTo(0, 0);
  }
  window.addEventListener("scroll", () => { if (kilitli && window.scrollY) window.scrollTo(0, 0); });
  document.addEventListener("touchmove", e => {
    if (kilitli && !e.target.closest("input,textarea")) e.preventDefault();
  }, { passive: false });
  document.addEventListener("focusin", () => { if (kilitli) setTimeout(() => window.scrollTo(0, 0), 50); });
  let bekleK = false;
  new MutationObserver(() => { if (bekleK) return; bekleK = true; __arenaKare(() => { bekleK = false; kontrol(); }); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
  kontrol();
})();

// DÜĞME YAZILARI: "Ana menü" -> "Ana Menü" (tüm oyunlarda, sonradan eklenen düğmelerde de)
(function () {
  function duzelt() {
    document.querySelectorAll("button").forEach(b => {
      const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        if (/Ana menü/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/Ana menü/g, "Ana Menü");
      }
    });
  }
  duzelt();
  let bekleD = false;
  new MutationObserver(() => { if (bekleD) return; bekleD = true; __arenaKare(() => { bekleD = false; duzelt(); }); }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();

// MİLYONER EKRANI: kart, İşlem Oyunu ile aynı üst çizgiye insin (kelimelerim.js'deki KAYMA_ORAN ile aynı değer)
(function () {
  const oyun = document.getElementById("oyun");
  if (!oyun) return;
  const KAYMA_ORAN = 0.6; // kelimelerim.js içindeki değerle aynı olmalı
  const YUKARI = 0;       // kartı bu kadar piksel yukarı alır (alt çizgi ekranda kesilmesin); İşlem Oyunu'nda da aynı değer çıkarılmalı

  function kaydir() {
    const gizli = oyun.classList.contains("hidden");
    document.documentElement.classList.toggle("mil-kilit", !gizli);
    if (gizli) { oyun.style.top = ""; oyun.style.height = ""; oyun.style.minHeight = ""; delete oyun.dataset.sik; return; }
    if (window.scrollY) window.scrollTo(0, 0);
    // İşlem Oyunu (kelimelerim.js yerlestir) ile birebir aynı hesap: "Ana Menü" = "Yeni Tur" ölçü düğmesi
    let ref = null;
    oyun.querySelectorAll("button.btn.ikinci").forEach(b => { if (/Ana Menü/.test(b.textContent)) ref = b; });
    if (!ref || !ref.offsetHeight) return;
    const kayma = Math.round(ref.offsetHeight * KAYMA_ORAN); // üst boşluk (margin) eklenmez: Milyoner'de margin-top:auto olduğundan ölçüm her seferinde değişiyordu, kart İşlem'den yukarıda kalıyordu
    if (getComputedStyle(oyun).position === "static") oyun.style.position = "relative";
    delete oyun.dataset.sik;
    oyun.style.top = "0px"; oyun.style.minHeight = ""; oyun.style.height = "auto";
    const ust = oyun.getBoundingClientRect().top + window.scrollY;
    oyun.style.top = kayma + "px";
    oyun.style.height = Math.max(300, window.innerHeight - ust - kayma - 12) + "px"; // sabit yükseklik: kart içerik değişince oynamaz
    if (oyun.scrollHeight > oyun.clientHeight + 1) oyun.dataset.sik = "1";
  }
  const css = document.createElement("style");
  css.textContent = "html.mil-kilit,html.mil-kilit body{overflow:hidden!important;overscroll-behavior:none!important;height:100%!important}#oyun{display:flex;flex-direction:column;box-sizing:border-box;overflow:hidden}#oyun>.btn.ikinci{margin-top:auto!important}#oyun>*:has(+ .btn.ikinci){margin-bottom:12px}" +
    "#oyun[data-sik] .sec{padding-top:6px!important;padding-bottom:6px!important}#oyun[data-sik] .jokerler{margin-top:6px}";
  document.head.appendChild(css);
  const kay2 = () => kaydir();
  new MutationObserver(kay2).observe(oyun, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", kay2);
  window.addEventListener("load", kay2);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(kay2);
  kay2();
})();


// TÜM UYGULAMA YAZILARI: çok satırlı yazılar dengeli bölünür, ALT satır üst satırdan KISA olmaz.
// (CSS text-wrap eski WebView'lerde çalışmadığı için kendimiz ölçüp satırları belirliyoruz.)
(function () {
  const cv = document.createElement("canvas").getContext("2d");
  const izlenen = new Set();
  let bekle = false;
  const kuyruk = new Set();

  function adayMi(el) {
    if (!el || el.nodeType !== 1) return false;
    if (/^(SCRIPT|STYLE|INPUT|TEXTAREA|SELECT|OPTION|CODE|PRE|SVG|CANVAS|HTML|BODY)$/i.test(el.tagName)) return false;
    let n = 0;
    for (const c of el.childNodes) {
      if (c.nodeType === 3) n += c.textContent.length;
      else if (c.nodeName !== "BR") return false;
    }
    if (n < 10) return false;
    n = 0;
    for (const c of el.childNodes) if (c.nodeType === 3) n += c.textContent.trim().length;
    if (n < 10) return false;
    return !(el.isContentEditable || el.closest("#oyun")); // Milyoner soru metninin kendi düzenleyicisi var
  }

  // Kelimeleri k satıra böler: satırlar birbirine en yakın uzunlukta, alt satır üsttekinden kısa olmayacak şekilde
  function bol(words, olc, maxW) {
    const n = words.length;
    if (n < 3 || n > 45) return null;
    const sp = olc(" "), wd = words.map(olc);
    let k = 1, cw = 0;
    wd.forEach((w, i) => {
      const add = cw ? sp + w : w;
      if (cw && cw + add > maxW) { k++; cw = w; } else cw += add;
    });
    if (k < 2 || k > 5 || k > n) return null;
    const pre = [0]; wd.forEach((w, i) => pre.push(pre[i] + w));
    const gen = (i, j) => pre[j] - pre[i] + sp * (j - i - 1);
    let en = null, enSkor = Infinity;
    (function dene(basla, kalan, kes) {
      if (kalan === 0) {
        const sn = [0].concat(kes, [n]), w = [];
        let toplam = 0;
        for (let a = 0; a < k; a++) { const x = gen(sn[a], sn[a + 1]); if (x > maxW) return; w.push(x); toplam += x; }
        const ort = toplam / k;
        let skor = 0;
        w.forEach(x => { skor += (x - ort) * (x - ort); });
        for (let a = 0; a < k - 1; a++) if (w[a] > w[a + 1] + 1) skor += 1e4 * (w[a] - w[a + 1]);
        if (skor < enSkor) { enSkor = skor; en = sn.slice(); }
        return;
      }
      for (let pos = basla; pos <= n - kalan; pos++) { kes.push(pos); dene(pos + 1, kalan - 1, kes); kes.pop(); }
    })(1, k - 1, []);
    if (!en) return null;
    const out = [];
    for (let a = 0; a < k; a++) out.push(words.slice(en[a], en[a + 1]).join(" "));
    return out;
  }

  function yaz(el, parcalar) {
    el.textContent = "";
    parcalar.forEach((satirlar, si) => {
      satirlar.forEach((l, li) => {
        const sonSatir = li === satirlar.length - 1;
        el.appendChild(document.createTextNode(sonSatir && si === parcalar.length - 1 ? l : l + " "));
        if (!sonSatir) el.appendChild(document.createElement("br"));
      });
      if (si < parcalar.length - 1) el.appendChild(document.createElement("br"));
    });
    el.__dgHtml = el.innerHTML;
  }

  function isle(el) {
    if (!el.isConnected || !adayMi(el)) return;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.display === "inline" || /nowrap|^pre$|pre-wrap/.test(cs.whiteSpace) || cs.textOverflow === "ellipsis") return;
    const maxW = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0) - 2;
    if (maxW < 40) return;
    let ham = "";
    el.childNodes.forEach(c => { ham += c.nodeName === "BR" ? "\u0001" : c.textContent; });
    const parcalar = ham.split(/[\u0001\n]/).map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);
    if (!parcalar.length) return;
    const buyuk = cs.textTransform === "uppercase", ls = parseFloat(cs.letterSpacing) || 0;
    cv.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    const olc = t => cv.measureText(buyuk ? t.toUpperCase() : t).width + ls * t.length;
    let degisti = false;
    const sonuc = parcalar.map(seg => {
      const r = bol(seg.split(" "), olc, maxW);
      if (r) { degisti = true; return r; }
      return [seg];
    });
    if (!degisti) return;
    if (!el.__dgOrig) el.__dgOrig = Array.from(el.childNodes).map(c => c.cloneNode(true));
    yaz(el, sonuc);
    izlenen.add(el);
  }

  let gorulen = null; // tek turda aynı öğe birden çok kez ölçülmesin (iç içe kuyruk öğeleri)
  function isle1(el) { if (gorulen) { if (gorulen.has(el)) return; gorulen.add(el); } isle(el); }
  function tara(n) {
    if (!n || n.nodeType !== 1) return;
    isle1(n);
    const l = n.querySelectorAll ? n.querySelectorAll("*") : [];
    if (l.length <= 800) l.forEach(isle1);
  }
  function isleKuyruk() {
    bekle = false;
    const l = Array.from(kuyruk); kuyruk.clear();
    gorulen = new Set();
    l.forEach(n => { if (n && n.nodeType === 3) n = n.parentElement; if (n && n.isConnected) tara(n); });
    gorulen = null;
    mo.takeRecords();
  }
  function ekle(n) { if (!n) return; kuyruk.add(n); if (!bekle) { bekle = true; __arenaKare(isleKuyruk); } }

  const mo = new MutationObserver(ml => {
    ml.forEach(m => {
      if (m.type === "characterData") ekle(m.target);
      else if (m.type === "attributes") ekle(m.target);
      else m.addedNodes.forEach(ekle);
    });
  });
  function basla() {
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class", "style", "hidden"] });
    ekle(document.body);
  }
  // Ekran genişliği değişince (döndürme vb.) baştan hesapla
  let rt = null;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      Array.from(izlenen).forEach(el => {
        if (!el.isConnected || el.__dgHtml !== el.innerHTML) { izlenen.delete(el); return; }
        el.textContent = ""; el.__dgOrig.forEach(c => el.appendChild(c.cloneNode(true)));
        izlenen.delete(el); isle(el);
      });
      mo.takeRecords();
    }, 250);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ekle(document.body));
  if (document.body) basla(); else document.addEventListener("DOMContentLoaded", basla);
  window.addEventListener("load", () => ekle(document.body));
})();

// MİLYONER SORU METNİ: satırlar dengeli olsun, alt satır üst satırdan uzun olmasın
(function () {
  const oyun = document.getElementById("oyun");
  if (!oyun) return;
  const norm = s => s.replace(/\s+/g, " ").trim();
  const cv = document.createElement("canvas").getContext("2d");

  // Kelimeleri, en fazla "avail" genişliğinde satırlara böler; satırlar dengeli ve üstten alta kısalan şekilde olur
  function bol(words, w, avail) {
    const sp = w(" "), ww = words.map(w);
    function pack(W) {
      const out = []; let cur = [], cw = 0;
      words.forEach((x, i) => {
        const add = cur.length ? sp + ww[i] : ww[i];
        if (cur.length && cw + add > W) { out.push(cur.join(" ")); cur = [x]; cw = ww[i]; }
        else { cur.push(x); cw += add; }
      });
      if (cur.length) out.push(cur.join(" "));
      return out;
    }
    const dogal = pack(avail);
    if (dogal.length < 2) return dogal;
    let lo = Math.min(Math.max.apply(null, ww), avail), hi = avail;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (pack(mid).length <= dogal.length) hi = mid; else lo = mid; }
    const genis = r => r.map(w);
    const azalan = r => { const g = genis(r); for (let i = 1; i < g.length; i++) if (g[i] > g[i - 1] + 0.5) return false; return true; };
    const sonKisa = r => { const g = genis(r); return g[g.length - 1] <= g[0] + 0.5; };
    for (let W = hi; W <= avail; W += 1) { const r = pack(W); if (r.length <= dogal.length && azalan(r)) return r; }
    for (let W = hi; W <= avail; W += 1) { const r = pack(W); if (r.length <= dogal.length && sonKisa(r)) return r; }
    return pack(hi);
  }
  window.__soruBol = bol; // test için

  function metin(el) {
    let s = "";
    el.childNodes.forEach(n => { s += n.nodeName === "BR" ? " " : n.textContent; });
    return norm(s);
  }
  function soruKumesi() {
    const k = new Set();
    try {
      if (typeof milyonerSorulari !== "undefined")
        Object.values(milyonerSorulari).forEach(a => (a || []).forEach(q => { if (q && q.soru) k.add(norm(q.soru)); }));
    } catch (e) {}
    return k;
  }
  function soruElemani() {
    const adaylar = [];
    oyun.querySelectorAll("*").forEach(el => {
      if (el.closest("button")) return;
      if (Array.prototype.some.call(el.children, c => c.tagName !== "BR")) return;
      const t = metin(el);
      if (t.length < 8 || /^(Seviye\s*\d|Soru\s*\d)/.test(t)) return;
      adaylar.push([el, t]);
    });
    if (!adaylar.length) return null;
    const k = soruKumesi();
    return adaylar.find(x => k.has(x[1])) || adaylar[0];
  }

  const MAX_SATIR = 3; // soru alanı hep bu kadar satır yüksekliğinde olur: kartın alt çizgisi her soruda aynı yerde kalır
  function uygula() {
    if (typeof soruYaz === "function") return; // soru yazısını artık index.html'deki soruYaz() düzenliyor
    if (oyun.classList.contains("hidden")) return;
    const s = soruElemani();
    if (!s) return;
    const el = s[0], t = s[1];
    if (!el.clientWidth) return;
    let cs = getComputedStyle(el);
    const anahtar = t + "|" + el.clientWidth + "|" + cs.font;
    if (el._simetri === anahtar && el._simetriHtml === el.innerHTML) return;
    // önceki sorudan kalan ayarları sıfırla, doğal ölçüyü oku
    el.style.fontSize = ""; el.style.lineHeight = ""; el.style.paddingTop = ""; el.style.paddingBottom = "";
    cs = getComputedStyle(el);
    const temel = parseFloat(cs.fontSize) || 16;
    let lh = parseFloat(cs.lineHeight); if (!(lh > 0)) lh = temel * 1.25;
    const oran = lh / temel;
    const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    const avail = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0) - 6;
    const kelimeler = t.split(" ");
    // uzun soru: yazıyı, MAX_SATIR satırlık yüksekliğe sığana kadar küçült (en fazla %60'a kadar)
    let px = temel, satirlar;
    for (;;) {
      cv.font = cs.fontStyle + " " + cs.fontWeight + " " + px + "px " + cs.fontFamily;
      satirlar = bol(kelimeler, x => cv.measureText(x).width, avail);
      if (satirlar.length * px <= MAX_SATIR * temel + 0.5 || px <= temel * 0.6) break;
      px -= 0.5;
    }
    el.style.fontSize = px + "px";
    el.style.lineHeight = (px * oran) + "px";
    // kısa soru: üstten/alttan boşluk ekle, toplam yükseklik hep aynı kalsın
    const fark = MAX_SATIR * lh - satirlar.length * px * oran;
    if (fark > 1) { el.style.paddingTop = (pt + fark / 2) + "px"; el.style.paddingBottom = (pb + fark / 2) + "px"; }
    el.textContent = "";
    satirlar.forEach((l, i) => {
      if (i) el.appendChild(document.createElement("br"));
      el.appendChild(document.createTextNode(l));
    });
    el._simetri = t + "|" + el.clientWidth + "|" + getComputedStyle(el).font;
    el._simetriHtml = el.innerHTML;
  }

  new MutationObserver(uygula).observe(oyun, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", uygula);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(uygula);
  window.addEventListener("load", uygula);
  uygula();
})();

// MİLYONER ALT ÇUBUĞU (ad · altın · seviye): yazı uzun olunca "Fatih ...", "10..." diye kesilmesin; sığana kadar küçülür
(function () {
  const oyun = document.getElementById("oyun");
  if (!oyun) return;
  const st = document.createElement("style");
  st.textContent = ".cip-sig,.cip-sig *{font-size:var(--cip-px)!important}";
  document.head.appendChild(st);

  // Ekranda en altta duran "Seviye N" yazısı alt çubuktaki kutudur (üstteki "Seviye N" başlıktır)
  function bul() {
    let chip = null, enAlt = -1;
    oyun.querySelectorAll("*").forEach(el => {
      if (el.children.length > 2 || el.closest("button.btn.ikinci")) return;
      const t = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (t.length > 24 || !/Seviye\s*\d+$/.test(t)) return;
      const r = el.getBoundingClientRect();
      if (r.height && r.top > enAlt) { enAlt = r.top; chip = el; }
    });
    if (!chip) return null;
    let row = chip.parentElement;
    while (row && row !== oyun && row.children.length < 3) row = row.parentElement;
    if (!row || row === oyun || row.getBoundingClientRect().height > 120) return null;
    return { row, chip };
  }
  function tasan(row) {
    if (row.scrollWidth - row.clientWidth > 1) return true;
    const l = row.querySelectorAll("*");
    for (let i = 0; i < l.length; i++) if (l[i].scrollWidth - l[i].clientWidth > 1) return true;
    return false;
  }
  function sigdir() {
    if (oyun.classList.contains("hidden")) return;
    const b = bul(); if (!b) return;
    const row = b.row;
    const anahtar = row.textContent + "|" + row.clientWidth;
    if (row._cipKey === anahtar) return;
    row.classList.remove("cip-sig");
    if (tasan(row)) {
      let px = parseFloat(getComputedStyle(b.chip).fontSize) || 16;
      row.classList.add("cip-sig");
      while (px > 10) {
        px -= 0.5;
        row.style.setProperty("--cip-px", px + "px");
        if (!tasan(row)) break;
      }
    }
    row._cipKey = row.textContent + "|" + row.clientWidth;
  }
  new MutationObserver(sigdir).observe(oyun, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", sigdir);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sigdir);
  window.addEventListener("load", sigdir);
  sigdir();
})();


// PREMIUM: alt çubuktaki "Premium" düğmesine basınca "Çok yakında" yazar (şimdilik)
(function () {
  document.addEventListener("click", function (e) {
    let el = e.target;
    for (let i = 0; el && i < 5; i++, el = el.parentElement) {
      const t = (el.textContent || "").replace(/[\uFE0E\uFE0F]/g, "").replace(/\s+/g, " ").trim();
      if (/^(👑\s*)?Premium(\s*[✓✔☑])?$/.test(t) && el.parentElement && /Altın/.test(el.parentElement.textContent) && /Puan/.test(el.parentElement.textContent)) {
        e.preventDefault(); e.stopImmediatePropagation();
        try { window.Ekonomi.sor("👑 Premium", "Çok yakında!", [{ t: "Tamam", c: "gri", f: function () {} }]); } catch (x) {}
        return;
      }
    }
  }, true);
})();

// GERİ TUŞU: oyunun neresinde olursan ol ana sayfaya götürür (açık pencere varsa önce onu kapatır).
// Ana sayfadayken iki kez arka arkaya basınca uygulamadan çıkar.
(function () {
  const ana = document.getElementById("ana"), h1 = document.querySelector("h1");
  if (!ana || !h1) return;
  let son = 0, anaGeriSayisi = 0, hazir = false, cik = false;
  let aktif = false; // son eklenen kayıt gerçek bir dokunuşla mı eklendi? (dokunuşsuz kayıtlar geri tuşunda atlanıp uygulamadan çıkarır)
  const durum = (dokunus) => { aktif = !!dokunus; try { history.pushState({ arena: 1 }, ""); } catch (e) {} };

  function toast(m) {
    const t = document.createElement("div");
    t.textContent = m;
    t.style.cssText = "position:fixed;left:50%;bottom:calc(70px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:100050;background:rgba(20,28,60,.95);color:#fff;border:1px solid #4a5a9a;border-radius:14px;padding:10px 16px;font:600 14px system-ui,sans-serif";
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 1800);
  }
  // Açık pencereyi (Hesap, Arena/Sıralama, istek penceresi, seviye geçildi...) kapatır; kapattıysa true döner
  function katmanKapat() {
    try { if (window.ArenaGamepadSettings?.geri()) return true; if(window.ArenaTetrixSnakeDuo?.active()){window.ArenaTetrixSnakeDuo.close();return true;} } catch (_) {}
    // Ekonomi pencereleri (Hakkın bitti, Premium, Altın al, Meydan Oku...) body'ye ayrı eklenir; önce onlar kapanır
    try { if (window.Ekonomi && window.Ekonomi.geriKapat && window.Ekonomi.geriKapat()) return true; } catch (e) {}
    // Günlük seri katmanı açıkken fiziksel geri tuşu gerçek Devam Et işlevini çalıştırır.
    const gs = document.querySelector("#gseri .gs-devam"); if (gs) { gs.click(); return true; }
    // Oyun Odası (oyun-odasi.js): davet afişi ya da oda katmanı açıksa önce o kapanır
    try { if (window.ArenaOda && window.ArenaOda.geri && window.ArenaOda.geri()) return true; } catch (e) {}
    // Oyun giriş ekranı (oyun-giris.js)
    try { if (window.ArenaOyunGiris && window.ArenaOyunGiris.geri && window.ArenaOyunGiris.geri()) return true; } catch (e) {}
    // Oyun Salonu lobisi (salon-lobi.js): önce açık panel, sonra ana sayfa
    try { if (window.ArenaSalonLobi && window.ArenaSalonLobi.geri && window.ArenaSalonLobi.geri()) return true; } catch (e) {}
    // 101 Okey masası (okey101.js): önce açık pencere, sonra masadan çıkış
    try { if (window.ArenaOkey101 && window.ArenaOkey101.geri && window.ArenaOkey101.geri()) return true; } catch (e) {}
    // Canlı Tavla: use the actual close handler (panel first), not an unrelated hidden button.
    try { if (window.ArenaCanliSalon&&window.ArenaCanliSalon.acikMi&&window.ArenaCanliSalon.acikMi()) { window.ArenaCanliSalon.kapat(); return true; } } catch (e) {}
    // sahip 2026-12-16 (Raf Eşleştir, Tank): katman oyunlar düğme aramadan doğrudan kapanır
    try { if ((document.getElementById("arenaTankLayer") || document.getElementById("arenaIframeLayer")) && window.ArenaTankBattleCity) { window.ArenaTankBattleCity.kapat(); return true; } } catch (e) {}
    try { if (window.ArenaBulmacaEk && window.ArenaBulmacaEk.acik && window.ArenaBulmacaEk.acik()) { window.ArenaBulmacaEk.kapat(); return true; } } catch (e) {}
    try { const a2 = document.getElementById("ao2"); if (a2 && getComputedStyle(a2).display !== "none" && window.ArenaMiniOyunlar && window.ArenaMiniOyunlar.kapat) { window.ArenaMiniOyunlar.kapat(); if (getComputedStyle(a2).display === "none") return true; } } catch (e) {}
    // Dini İmtihan tam ekran katmanı: ☰ (ana sayfa) düğmesiyle kapanır
    const dm = document.querySelector("#arenaDiniMillion.open");
    if (dm) { const b = dm.querySelector('[data-dm="home"]'); if (b) { b.click(); return true; } dm.classList.remove("open"); return true; }
    const g = document.getElementById("gecis");
    if (g && g.classList.contains("ac")) { g.classList.remove("ac"); return true; }
    // Sıralama / Puanım / Turnuva / Lig paneli (arena.js, .ar-pn): kapatma düğmesi yok, geri tuşu paneli kapatıp ana sayfaya götürür
    const pn = document.querySelector(".ar-pn.show");
    if (pn) { pn.classList.remove("show"); try { h1.click(); } catch (e) {} return true; }
    let bulundu = false;
    document.querySelectorAll("body > *").forEach(e => {
      if (bulundu || e === h1 || e.id === "cm" || e.id === "cmGec") return; // Rotasyon oyun alanı pencere değil (içindeki ✕ gizli pencere düğmesi geri tuşunu yutuyordu)
      const cs = getComputedStyle(e);
      if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return;
      const r = e.getBoundingClientRect();
      if (r.width < innerWidth * 0.9 || r.height < innerHeight * 0.5) return;
      if (e.querySelector("#cm")) return; // Rotasyon oyun alanı pencere değil: içindeki düğmeler kapatma düğmesi sayılmaz
      const x = Array.from(e.querySelectorAll("button")).find(b => /^(✕|×|✖|Vazgeç|Kapat)$/.test(b.textContent.trim())) ||
        Array.from(e.querySelectorAll("button,[data-a]")).find(b => b.dataset.a === "kapat" || /^(Geri|Kapat|Çık)$/i.test((b.getAttribute("aria-label") || "").trim())); // sahip 2026-12-16: Dama vb. katman oyunlarında geri tuşu çalışmıyordu (←/aria-label Geri düğmesi)
      if (x) { x.click(); bulundu = true; }
    });
    if (!bulundu) {
      const ov = document.getElementById("cmOv"); // Rotasyon: açık "Ekstra kelimeler" penceresi önce kapanır
      if (ov && ov.classList.contains("show")) { ov.classList.remove("show"); bulundu = true; }
    }
    return bulundu;
  }

  // Başlığa tıklamak ana sayfayı açmadıysa (ör. Rotasyon oyunu) oyun katmanını kapatıp ana sayfayı kendimiz açarız
  function zorlaAna() {
    if (anaMi()) return;
    const cm = document.getElementById("cm");
    if (cm && cm.style.display === "flex") { const b = document.getElementById("cmBack"); if (b) b.click(); if (anaMi()) return; cm.style.display = "none"; }
    if (anaMi()) return;
    if (cm) {
      // önce oyunun kendi çıkış düğmesi
      let k = cm;
      while (k.parentElement && k.parentElement !== document.body) k = k.parentElement;
      const dugme = Array.from(k.querySelectorAll("button")).find(b => /Ana\s*men|Menü|Çıkış|Çık|Geri|←|✕|×|Kapat|Vazgeç/i.test(b.textContent.trim()));
      if (dugme) { dugme.click(); if (anaMi()) return; }
      if (k !== ana && !k.contains(h1)) k.classList.add("hidden");
    }
    document.querySelectorAll("section.kart").forEach(e => e.classList.add("hidden"));
    document.dispatchEvent(new Event("anasayfa"));
    ana.classList.remove("hidden");
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  // Geri tuşuna basılınca yapılacak iş (tus: true = Capacitor'dan geldi, geçmiş kaydı eklemeye gerek yok)
  let sonBasis = 0;
  const rotAcik = () => { const c = document.getElementById("cm"); return !!c && c.style.display === "flex"; };
  const kategoriAcik = () => { const v = document.getElementById("arenaHubCategory"); return !!v && !v.hidden; };
  // sahip 2026-12-16: ana sayfanın üstünde açılan katman oyunlar (Eşleştirme, Renk Tüpleri, Blok Ustası...) açıkken geri tuşu "çıkmak için bas" diyordu
  const katmanOyun = () => ["arenaMiniGames", "ao2", "arenaIframeLayer", "arenaTankLayer", "bek", "szp", "ypz", "zmOyun", "mbk", "kk", "agm", "cm", "o1k", "arenaArcade", "arenaDiniMillion", "arenaSalon"].some(i => {
    const e = document.getElementById(i); if (!e || e.hidden) return false;
    if (i === "arenaMiniGames" && !e.classList.contains("open")) return false;
    const c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && e.getBoundingClientRect().height > 50;
  });
  const anaMi = () => !ana.classList.contains("hidden") && !kategoriAcik() && !rotAcik() && !katmanOyun();
  function geri(tus, gecmis) {
    // Aynı basış hem Capacitor hem "backbutton" olayından gelirse iki kez çalışmasın
    const t = Date.now(); if (t - sonBasis < 350) return; sonBasis = t;
    const kapandi = katmanKapat();
    if(window.ArenaOrientation)window.ArenaOrientation.reconcile(true);
    const yeniden = () => { if (!tus) durum(); };
    if (anaMi()) {
      // Ana sayfada yanlışlıkla çıkışı önle: APK'da üç ardışık geri basış gerekir.
      if (kapandi) { anaGeriSayisi = 0; son = 0; yeniden(); return; }
      if (!window.Capacitor) { anaGeriSayisi = 0; son = 0; yeniden(); return; }
      const simdi = Date.now();
      if (simdi - son > 2500) anaGeriSayisi = 0;
      anaGeriSayisi++;
      son = simdi;
      if (anaGeriSayisi >= 3) {
        anaGeriSayisi = 0;
        son = 0;
        cikis();
        return;
      }
      toast("Çıkmak için geri tuşuna " + (3 - anaGeriSayisi) + " kez daha bas");
      yeniden();
      return;
    }
    if (!kapandi) { h1.click(); zorlaAna(); try { window.Ekonomi.kapat(); } catch (e) {} if(window.ArenaOrientation)window.ArenaOrientation.reconcile(true); }           // oyundaysa ana sayfaya dön (açık pencere kalmasın)
    yeniden();
  }

  // 1) APK: Capacitor geri tuşu olayı.
  // DÜZELTME: Capacitor.Plugins.App bu projede (paketleyicisiz web) hazır gelmiyor; bu yüzden dinleyici hiç kurulmuyor,
  // Android geri tuşu doğrudan uygulamayı kapatıyordu. Eklenti artık registerPlugin("App") ile açıkça bağlanıyor.
  const eklentiBul = () => {
    const C = window.Capacitor;
    if (!C) return null;
    try { if (C.Plugins && C.Plugins.App) return C.Plugins.App; } catch (e) {}
    try { if (typeof C.registerPlugin === "function") return C.registerPlugin("App"); } catch (e) {}
    return null;
  };
  const cikis = () => {
    const App = eklentiBul();
    try { if (App && App.exitApp) { App.exitApp(); return; } } catch (e) {}
    try { navigator.app.exitApp(); return; } catch (e) {}
    cik = true; try { history.go(-2); } catch (e) {} // eklenti yoksa: koruma kayıtlarını aşıp geri çık
  };
  let dinlendi = false;
  const dinleyiciKur = () => {
    if (dinlendi) return;
    try {
      const App = eklentiBul();
      if (!App || !App.addListener) return;
      dinlendi = true;
      const p = App.addListener("backButton", () => geri(true));
      if (p && p.catch) p.catch(() => { dinlendi = false; });
    } catch (e) { dinlendi = false; }
  };
  dinleyiciKur();
  // Sayfa/köprü geç hazırlanırsa tekrar dene (ilk 5 sn)
  let deneme = 0;
  const tekrar = setInterval(() => { dinleyiciKur(); if (dinlendi || ++deneme > 25) clearInterval(tekrar); }, 200);
  document.addEventListener("deviceready", dinleyiciKur, false);
  window.addEventListener("load", dinleyiciKur);
  // Eski Cordova tarzı olay (varsa)
  document.addEventListener("backbutton", (e) => { if (e && e.preventDefault) e.preventDefault(); geri(true); }, false);
  // KLAVYE: Passaparola/Kelime oyununda klavye açıkken Android'in ilk geri basışı sadece klavyeyi kapatıyordu (uygulamaya hiç gelmiyordu).
  // Cevap kutusu odaktayken klavye kendiliğinden kapanırsa (dokunuş yok) bunu geri basışı sayıp ana sayfaya dönüyoruz.
  let sonDok = 0, oncekiH = window.innerHeight;
  ["pointerdown", "touchstart", "mousedown", "keydown"].forEach(t => document.addEventListener(t, () => { sonDok = Date.now(); }, true));
  const klavyeKontrol = () => {
    const vv = window.visualViewport;
    const h = vv ? vv.height : window.innerHeight;
    const kapandi = h > oncekiH + 120;
    oncekiH = h;
    if (!kapandi || !window.Capacitor) return;
    if (anaMi()) return;
    const a = document.activeElement;
    if (!a || !/^(kkCevap|ppCevap)$/.test(a.id)) return;
    if (Date.now() - sonDok < 700) return;
    geri(true);
  };
  oncekiH = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  window.addEventListener("resize", klavyeKontrol);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", klavyeKontrol);

  // 2) Her durumda geçmiş koruması: dinleyici çalışmazsa bile geri tuşu uygulamayı kapatmaz, sadece bizim kaydı harcar.
  const sagla = () => { if (!aktif || !(history.state && history.state.arena)) durum(true); };
  document.addEventListener("pointerdown", sagla, true);
  document.addEventListener("touchend", sagla, true);
  document.addEventListener("keydown", sagla, true);
  durum();
  window.addEventListener("popstate", () => { if (!cik) geri(false, true); });
})();
