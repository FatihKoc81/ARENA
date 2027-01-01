// puan.js: PUANLAMA SİSTEMİ (internet gerekmez, tüm oyunlar ortak kullanır)
// index.html'de ekonomi.js'den SONRA, oyun script'lerinden ÖNCE yüklenir.
//
// Mantık:  oyunun puanı = kazanılan el sayısı × elin puanı (el) × katsayı (kat)
//          toplam puan   = tüm oyunların puanlarının toplamı
// Bir oyunda "el" kazanınca o oyunun kodundan şunu çağır:  Puan.ekle("passaparola");
// Aşağıdaki TABLO'daki el ve kat değerlerini istediğin gibi değiştir.
(function () {
  var TABLO = {
    milyoner:    { ad: "Trilyoner",    el: 10,  kat: 1.0 },  // el = doğru bilinen soru
    passaparola: { ad: "LexiLoop",        el: 40,  kat: 1.5 },  // el = tamamlanan tur
    kelime:      { ad: "Harf Alayım",     el: 25,  kat: 1.5 },  // el = bulunan kelime
    islem:       { ad: "İşlem",           el: 30,  kat: 2.0 },  // el = bulunan hedef
    rotasyon:    { ad: "Kelime Çemberi",  el: 25,  kat: 1.5 },  // el = çözülen çember
    duello:      { ad: "Düello Zaferi",   el: 50,  kat: 1.0 },  // el = kazanılan düello
    turnuva:     { ad: "Turnuva Zaferi",  el: 250, kat: 1.0 },
    okey:        { ad: "Okey",             el: 35,  kat: 1.0 },
    yuzbir:      { ad: "101",              el: 45,  kat: 1.0 },
    batak:       { ad: "Batak",            el: 50,  kat: 1.0 },
    poker:       { ad: "Poker",            el: 30,  kat: 1.0 },  // el = kazanılan turnuva
    hizliKarar:  { ad: "Hızlı Karar",      el: 10,  kat: 1.0 },  // el = doğru cevap
    genelKultur: { ad: "Genel Kültür",     el: 10,  kat: 1.0 },  // el = doğru cevap
    matBulmaca:  { ad: "Matematik Bulmaca", el: 20, kat: 1.0 },  // el = çözülen bulmaca × zorluk (1-4)
    miniSudoku:  { ad: "Sudoku Pro",       el: 25,  kat: 1.0 },  // el = çözülen sudoku × zorluk (Kolay 1 … Uzman 4)
    zafer:       { ad: "Diğer Oyun Zaferleri", el: 20, kat: 1.0 }, // kendi puanı olmayan oyunlarda kazanılan oyun/bölüm
    katilim:     { ad: "Oynanan El",       el: 5,   kat: 1.0 },  // kaybedilen/biten ama oynanan el veya oyun
    skor:        { ad: "Oyun Skoru",       el: 1,   kat: 1.0 }   // arcade oyunlarda skora göre bonus (oyun başına en çok 30)
  };
  // Kendi puanını Puan.ekle ile veren oyunlar: genel zafer algısı bunlara ayrıca puan vermez.
  var KENDI = { okey: 1, yuzbir: 1, batak: 1, poker: 1, milyoner: 1, passaparola: 1, kelime: 1, islem: 1, matBulmaca: 1, miniSudoku: 1, hizliKarar: 1, genelKultur: 1, duello: 1, turnuva: 1 };
  var sonKendiT = 0, sonZafer = {}, sonEkleT = 0, sonBitti = {}, oturum = null;

  var UYG = (window.Ekonomi && window.Ekonomi.UYG) || "";
  var KEY = UYG + "arenaEller";
  var eller = {}, ilk = true, dinleyiciler = [];
  try {
    var ham = localStorage.getItem(KEY);
    if (ham !== null) { eller = JSON.parse(ham) || {}; ilk = false; }
  } catch (e) {}

  function kaydet() { try { localStorage.setItem(KEY, JSON.stringify(eller)); } catch (e) {} }

  function oyunPuani(o) {
    var t = TABLO[o]; if (!t) return 0;
    return Math.round((eller[o] || 0) * t.el * t.kat);
  }
  function toplam() {
    var s = 0;
    for (var o in TABLO) s += oyunPuani(o);
    return s;
  }
  function ekle(o, adet) {
    if (!TABLO[o]) return;
    adet = adet == null ? 1 : adet;
    if (!(adet > 0)) return;
    eller[o] = (eller[o] || 0) + adet;
    if (o !== "zafer" && o !== "katilim" && o !== "skor") sonKendiT = Date.now();
    sonEkleT = Date.now();
    if (oturum) oturum.verildi = true;
    ilk = false;
    kaydet();
    if (window.Ekonomi && window.Ekonomi.barYaz) window.Ekonomi.barYaz(); // ana sayfadaki puan kutusu
    dinleyiciler.forEach(function (f) { try { f(o, toplam()); } catch (e) {} });
  }

  // Genel zafer algısından (gunluk-seri.js) gelen kazanma: oyunun kendi puanı yoksa +1 zafer eli.
  function zafer(id) {
    var t = Date.now();
    if (id && KENDI[id]) return false;
    if (t - sonKendiT < 10000) return false;            // oyun puanını az önce kendisi verdi
    if (sonZafer[id || ""] && t - sonZafer[id || ""] < 12000) return false; // aynı zafer iki yoldan algılandı
    sonZafer[id || ""] = t;
    ekle("zafer");
    return true;
  }
  // Bir oyun bitti (sahip 2026-12-18: her oyun, her kullanıcı için puan). sonuc: "kazandi" | "bolum" | "bitti".
  // Kazanma/bölüm = zafer (20, kendi puanı olan oyunda 0), biten oyun = katılım (5). bonus: skora göre ek puan (en çok 30).
  function oyunSonu(id, sonuc, bonus) {
    var t = Date.now(), verdi = false;
    if (sonuc === "kazandi" || sonuc === "bolum") {
      var S = window.ArenaSeri;
      if (S && S.kazandi && sonuc === "kazandi") { var once = toplam(); try { S.kazandi(id); } catch (e) {} verdi = toplam() > once || zafer(id); }
      else verdi = zafer(id);
    } else {
      // oyun kendi puanını / katılımını az önce verdiyse ya da aynı bitiş iki yoldan geldiyse sayılmaz
      if (t - sonEkleT >= 8000 && !(sonBitti[id || ""] && t - sonBitti[id || ""] < 15000)) { sonBitti[id || ""] = t; ekle("katilim"); verdi = true; }
    }
    bonus = Math.min(30, Math.floor(+bonus || 0));
    if (bonus > 0) { ekle("skor", bonus); verdi = true; }
    return verdi;
  }
  // Yedek: hiçbir puan yazılmadan en az 1 dk oynanıp kapatılan oyun da 1 oynanan el (5 puan) sayılır.
  function oturumBitir() {
    var o = oturum; oturum = null;
    if (o && !o.verildi && Date.now() - o.t >= 60000) { ekle("katilim"); return true; }
    return false;
  }
  if (window.addEventListener) {
    window.addEventListener("arena:game-start", function (e) { oturumBitir(); oturum = { id: (e && e.detail && e.detail.id) || "", t: Date.now(), verildi: false }; });
    window.addEventListener("arena:game-close", oturumBitir);
    window.addEventListener("arena:home", oturumBitir);
  }
  // Sunucudaki el sayılarıyla birleştir (büyük olan kalır). Dinleyici çağırmaz: lig puanına eklenmez.
  function birlestir(sv) {
    if (!sv || typeof sv !== "object") return false;
    var degisti = false;
    for (var o in sv) {
      var v = +sv[o];
      if (TABLO[o] && v > 0 && v < 1e7 && v > (eller[o] || 0)) { eller[o] = v; degisti = true; }
    }
    if (degisti) { ilk = false; kaydet(); if (window.Ekonomi && window.Ekonomi.barYaz) window.Ekonomi.barYaz(); }
    return degisti;
  }

  window.Puan = {
    tablo: TABLO,
    ekle: ekle,
    zafer: zafer,
    katilim: function () { ekle("katilim"); },
    oyunSonu: oyunSonu,
    oturumBitir: oturumBitir,
    birlestir: birlestir,
    toplam: toplam,
    oyunPuani: oyunPuani,
    eller: function () { var k = {}; for (var o in eller) k[o] = eller[o]; return k; },
    elSayisi: function (o) { return eller[o] || 0; },
    degisti: function (f) { dinleyiciler.push(f); },
    get ilk() { return ilk; }
  };
})();
