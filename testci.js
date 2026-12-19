/* Kapalı test sayacı (sahip isteği 2026-12-18): zil (Bildirimler) panelinin başında "X / 12", altında
   şu an çevrimiçi ve toplam kullanıcı sayısı (Worker /testci GET) gösterir.
   Play Console'un testçi sayısı hiçbir API'de yok; burada sayılan, ARENA'yı Google Play'den kurup en az bir kez
   açıp hesabıyla (misafir değil) giren Firebase hesaplarıdır (Worker /testci, her hesap bir kez). APK ya da web sürümü sayılmaz. */
(function (kok) {
  var URL_ = "https://arena-bildirim.fatihkoc7.workers.dev/testci", HEDEF = 12, ANAHTAR = "arenaTestciUid2";
  var son = null, onl = null, top = null, kayitta = false, zaman = 0;

  function ses() { var c = kok.Capacitor; return c && c.Plugins && c.Plugins.ArenaSes; }
  function playdenMi() {
    var s = ses();
    if (!kok.ARENA_PLAY || !s || typeof s.imzaBilgisi !== "function") return Promise.resolve(false);
    return s.imzaBilgisi().then(function (b) { return !!b && b.kaynak === "com.android.vending"; }).catch(function () { return false; });
  }
  function kaydet(u) {
    if (!u || kayitta || u.isAnonymous) return;  // misafir sayılmaz (her yeniden kurulumda yeni kimlik alıyordu)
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
      .then(function (j) {
        if (typeof j.sayi !== "number") throw new Error("sayı yok"); son = j.sayi;
        if (typeof j.online === "number") onl = j.online;
        if (typeof j.toplam === "number") top = j.toplam;
        return son;
      });
  }
  function yazi(n) { return n == null ? "…" : n + " / " + HEDEF; }
  function sayiYaz(n) { return n == null ? "…" : Number(n).toLocaleString("tr-TR"); }
  function guncelle() {
    var el = document.getElementById("arTestciSayi"); if (el) el.textContent = yazi(son);
    el = document.getElementById("arOnlineSayi"); if (el) el.textContent = sayiYaz(onl);
    el = document.getElementById("arToplamSayi"); if (el) el.textContent = sayiYaz(top);
  }
  function kartHtml() {
    return '<div class="oo-kart" id="arTestciKart"><h3>🧪 Kapalı test</h3>' +
      '<div style="display:flex;align-items:baseline;gap:10px"><b id="arTestciSayi" style="font-size:30px">' + yazi(son) + '</b>' +
      '<span>Google Play\'den kurup hesabıyla giren testçi</span></div>' +
      '<small style="display:block;opacity:.75;margin-top:6px">Testçi Play\'den kurup Google ya da telefonla giriş yapınca bir kez sayılır; misafirler sayılmaz. Play Console\'daki sayıyla birebir aynı olmayabilir.</small></div>' +
      '<div class="oo-kart" id="arKullaniciKart"><h3>👥 Oyuncular</h3><div style="display:flex;gap:10px">' +
      '<div style="flex:1;text-align:center"><b id="arOnlineSayi" style="font-size:26px;color:#3ddc6a">' + sayiYaz(onl) + '</b><small style="display:block">🟢 Şu an çevrimiçi</small></div>' +
      '<div style="flex:1;text-align:center"><b id="arToplamSayi" style="font-size:26px">' + sayiYaz(top) + '</b><small style="display:block">Toplam kullanıcı</small></div></div></div>';
  }
  function yenile() {
    sayi().then(guncelle).catch(function () {
      ["arTestciSayi", "arOnlineSayi", "arToplamSayi"].forEach(function (id) { var el = document.getElementById(id); if (el && el.textContent === "…") el.textContent = "—"; });
    });
  }
  // Panel açıkken 20 sn'de bir tazele (anlık sayı); panel kapanınca durur.
  setInterval(function () { if (document.getElementById("arTestciKart") && document.documentElement.classList.contains("oo-acik") && document.visibilityState !== "hidden") yenile(); }, 20000);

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
