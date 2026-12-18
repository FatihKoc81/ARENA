/* Kapalı test sayacı (sahip isteği 2026-12-18): zil (Bildirimler) panelinin başında "X / 12" gösterir.
   Play Console'un testçi sayısı hiçbir API'de yok; burada sayılan, ARENA'yı Google Play'den kurup en az bir kez
   açan Firebase hesaplarıdır (Worker /testci, her hesap bir kez). APK ya da web sürümü sayılmaz. */
(function (kok) {
  var URL_ = "https://arena-bildirim.fatihkoc7.workers.dev/testci", HEDEF = 12, ANAHTAR = "arenaTestciUid";
  var son = null, kayitta = false;

  function ses() { var c = kok.Capacitor; return c && c.Plugins && c.Plugins.ArenaSes; }
  function playdenMi() {
    var s = ses();
    if (!kok.ARENA_PLAY || !s || typeof s.imzaBilgisi !== "function") return Promise.resolve(false);
    return s.imzaBilgisi().then(function (b) { return !!b && b.kaynak === "com.android.vending"; }).catch(function () { return false; });
  }
  function kaydet(u) {
    if (!u || kayitta) return;
    try { if (localStorage.getItem(ANAHTAR) === u.uid) return; } catch (_) {}
    kayitta = true;
    playdenMi().then(function (evet) {
      if (!evet) return;
      return u.getIdToken().then(function (t) {
        return fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: "{}" });
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && typeof j.sayi === "number") { son = j.sayi; try { localStorage.setItem(ANAHTAR, u.uid); } catch (_) {} guncelle(); }
      });
    }).catch(function () {}).then(function () { kayitta = false; });
  }
  function sayi() {
    return fetch(URL_, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { if (typeof j.sayi !== "number") throw new Error("sayı yok"); son = j.sayi; return son; });
  }
  function yazi(n) { return n == null ? "…" : n + " / " + HEDEF; }
  function guncelle() {
    var el = document.getElementById("arTestciSayi"); if (el) el.textContent = yazi(son);
  }
  function kartHtml() {
    return '<div class="oo-kart" id="arTestciKart"><h3>🧪 Kapalı test</h3>' +
      '<div style="display:flex;align-items:baseline;gap:10px"><b id="arTestciSayi" style="font-size:30px">' + yazi(son) + '</b>' +
      '<span>Uygulamayı Google Play\'den açan testçi</span></div>' +
      '<small style="display:block;opacity:.75;margin-top:6px">Testçi uygulamayı Play\'den kurup bir kez açınca sayılır. Play Console\'daki sayıyla birebir aynı olmayabilir.</small></div>';
  }
  function yenile() {
    sayi().then(guncelle).catch(function () { var el = document.getElementById("arTestciSayi"); if (el && son == null) el.textContent = "—"; });
  }

  kok.ArenaTestci = { sayi: sayi, kartHtml: kartHtml, yenile: yenile, HEDEF: HEDEF };

  function bagla() {
    try {
      if (!kok.firebase || !firebase.auth) return false;
      firebase.auth().onAuthStateChanged(kaydet);
      return true;
    } catch (_) { return false; }
  }
  if (!bagla()) { var n = 0, z = setInterval(function () { if (bagla() || ++n > 40) clearInterval(z); }, 500); }
})(window);
