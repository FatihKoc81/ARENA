/* Zorluk seviyeleri (sahip 2026-12-19: "bütün oyunlarda kolay, orta, zor, çok zor seçenekleri olsun").
   Oyun başına seçim localStorage "arenaZorluk_<oyun>" (1 Kolay, 2 Orta, 3 Zor, 4 Çok zor; varsayılan 2).
   Oyunlar seçimi şu yollarla okur:
     ArenaZorluk.al(id)            -> 1..4
     ArenaZorluk.k(id, [a,b,c,d])  -> seviyeye karşılık gelen değer
     ArenaZorluk.sapma(id)         -> bot bu hamlede "en iyi" yerine rastgele geçerli hamle yapsın mı (Kolay %45, Orta %18, Zor %6, Çok zor %0)
   Seçim oyun giriş ekranında yapılır (oyun-giris.js). */
(function (W) {
  "use strict";
  if (W.ArenaZorluk) return;
  var ADLAR = ["Kolay", "Orta", "Zor", "Çok zor"];
  var HATA = [0.45, 0.18, 0.06, 0];
  // Zorluğun gerçekten bir ayara bağlı olduğu oyunlar (giriş ekranı seçiciyi yalnız bunlarda gösterir).
  var VAR = {};
  ("ticTacToe xox connectFour checkers satranc mangala kartParti bilardo canliSalon okey yuzbir batak " +
   "snake tetrisPro superPati kuleZipla renkYolu tankBattleCity mathSprint hizliKarar genelKultur colorHunt colorMemory " +
   "minesweeper miniSudoku memory nonogram wordle wordScramble game2048 solitaire matBulmaca colorSort okbulmaca " +
   "passaparola kelime islem rotasyon halkalar blokbulmaca matchTriple").split(" ").forEach(function (k) { if (k) VAR[k] = 1; });

  // Kendi zorluk listesi olan oyunlar: seçim onların anahtarında tutulur (oyunun içinden değiştirilince de aynı kalsın)
  var ESKI = { miniSudoku: ["arenaSudokuZorluk", ["Kolay", "Orta", "Zor", "Uzman"]], matBulmaca: ["arenaMatBulmacaZorluk", ["Kolay", "Orta", "Zor", "Uzman"]] };
  function anahtar(id) { return "arenaZorluk_" + id; }
  function al(id) {
    var n = 2;
    if (ESKI[id]) { try { var e = localStorage.getItem(ESKI[id][0]); if (e != null) { var j = ESKI[id][1].indexOf(e); if (j >= 0) return j + 1; } } catch (er) {} }
    try { var x = W.localStorage && localStorage.getItem(anahtar(id)); if (x != null) n = parseInt(x, 10); } catch (e) {}
    return n >= 1 && n <= 4 ? n : 2;
  }
  function ayarla(id, n) {
    n = parseInt(n, 10); if (!(n >= 1 && n <= 4)) return al(id);
    try { localStorage.setItem(anahtar(id), String(n)); if (ESKI[id]) localStorage.setItem(ESKI[id][0], ESKI[id][1][n - 1]); } catch (e) {}
    try { W.dispatchEvent(new CustomEvent("arena:zorluk", { detail: { id: id, n: n } })); } catch (e) {}
    return n;
  }
  function k(id, a) { var n = al(id); return a && a.length ? a[Math.min(a.length, n) - 1] : n; }
  function hata(id) { return HATA[al(id) - 1]; }
  function sapma(id, rnd) { var h = hata(id); return h > 0 && (rnd || Math.random)() < h; }
  function ad(n) { return ADLAR[(n | 0) - 1] || ADLAR[1]; }
  // Giriş ekranı için 4'lü seçici (data-zr="1..4")
  function html(id) {
    var n = al(id);
    return '<div class="zr-sec" role="radiogroup" aria-label="Zorluk">' + ADLAR.map(function (a, i) {
      return '<button type="button" role="radio" aria-checked="' + (n === i + 1) + '" class="zr-b z' + (i + 1) + (n === i + 1 ? " on" : "") + '" data-zr="' + (i + 1) + '">' + a + "</button>";
    }).join("") + "</div>";
  }
  W.ArenaZorluk = { ADLAR: ADLAR, al: al, ayarla: ayarla, k: k, hata: hata, sapma: sapma, ad: ad, html: html, var: function (id) { return !!VAR[id]; } };
})(typeof window !== "undefined" ? window : globalThis);
