// arkadas.js — window.ArenaArkadas: oyundaki arkadaşlar, tek dokunuşla oda daveti ve gerçek paylaşım.
// - Arkadaş listesi bildirim sunucusunda (worker.js, friend_* olayları) tutulur: aynı odada bulunan oyuncular
//   otomatik ve karşılıklı arkadaş olur; kullanıcı adıyla da eklenebilir. Liste bu cihazda önbelleğe alınır.
// - Davet (room_invite + to): yalnız o arkadaşın telefonlarına sesli bildirim (kanal arena_davet). Bildirime dokununca
//   uygulama açılır ve doğrudan odaya girer (arena.js → ArenaOda.davetAc), kodu yazmış sayılır.
// - Paylaş: APK'da Android paylaşım menüsü (@capacitor/share; WhatsApp, SMS…). Yoksa navigator.share, o da yoksa
//   WhatsApp bağlantısı; en son pano. Metinde kod ve doğrudan katılma bağlantısı (#oda=KOD) vardır.
(function () {
  "use strict";
  var PUSH_URL = "https://arena-bildirim.fatihkoc7.workers.dev/send";
  var ONBELLEK = "arenaArkadaslar";
  var SITE = "https://arenagame.com.tr/";
  var liste = null, yukleniyor = false, hata = "", sonYenile = 0, bekleyen = null;
  var gonderildi = {};       // kod + ":" + uid -> zaman
  var eklendi = {};          // odadanEkle tekrarını önler

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function renk(ad) { var h = 0; ad = String(ad || "?"); for (var i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) % 360; return "hsl(" + h + " 62% 42%)"; }
  try { var o = JSON.parse(localStorage.getItem(ONBELLEK) || "null"); if (Array.isArray(o)) liste = o; } catch (e) {}

  // ---------------------------------------------------------------- stil
  var CSS = [
    ".ark-kutu{width:100%;max-width:520px;margin:4px auto 0;text-align:left;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#f5f8ff}",
    ".ark-bas{display:flex;align-items:center;gap:8px;margin:0 2px 6px;font-weight:900;font-size:14px;color:#ffe08a}",
    ".ark-bas small{flex:1;min-width:0;font-weight:700;font-size:11.5px;color:#a9c3ea;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".ark-bas button{flex-shrink:0;border:1px solid #4b7cc4;background:linear-gradient(145deg,#1d4a8c,#0d2550);color:#fff;border-radius:999px;padding:5px 11px;font:800 12.5px system-ui,sans-serif;cursor:pointer}",
    ".ark-liste{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.ark-liste::-webkit-scrollbar{display:none}",
    ".ark-k{position:relative;flex:0 0 auto;width:96px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 6px 7px;border-radius:16px;border:1px solid #2f5a9a;background:linear-gradient(160deg,#12305f,#0a1a38);color:#fff;font-family:inherit;cursor:pointer;touch-action:manipulation;transition:transform .12s,filter .12s}",
    ".ark-k:active{transform:scale(.96);filter:brightness(1.15)}",
    ".ark-k b{display:block;max-width:100%;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".ark-k small{display:block;max-width:100%;font-size:11px;font-weight:800;color:#ffd25e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".ark-k.on{border-color:#5ef0ae;box-shadow:0 0 0 1px #5ef0ae44}",
    ".ark-k.gitti{border-color:#5ef0ae;background:linear-gradient(160deg,#0f5a3e,#08301f)}.ark-k.gitti small{color:#a8ffd2}",
    ".ark-k.gidiyor{opacity:.6}",
    ".ark-av{position:relative;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:19px;color:#fff;background-size:cover;background-position:center;border:2px solid #ffffff40;box-shadow:0 3px 8px #0008}",
    ".ark-av i{position:absolute;right:-1px;bottom:-1px;width:12px;height:12px;border-radius:50%;background:#7a869a;border:2px solid #0a1a38}.ark-k.on .ark-av i{background:#3dff9a;box-shadow:0 0 6px #3dff9a}",
    ".ark-bos{padding:10px 12px;border-radius:14px;border:1px dashed #33598f;color:#a9c3ea;font-size:12.5px;line-height:1.45}",
    // Canlı Salon sahnesi tasarım pikseliyle ölçeklenir: aynı kutu büyük ölçüde
    ".ark-kutu.ark-buyuk{max-width:780px;margin-top:2px}",
    ".ark-buyuk .ark-bas{font-size:23px;gap:12px;margin-bottom:8px}.ark-buyuk .ark-bas small{font-size:18px}.ark-buyuk .ark-bas button{font-size:20px;padding:8px 18px}",
    ".ark-buyuk .ark-liste{gap:12px}",
    ".ark-buyuk .ark-k{width:136px;padding:10px 8px 9px;border-radius:20px;gap:4px}.ark-buyuk .ark-k b{font-size:19px}.ark-buyuk .ark-k small{font-size:16px}",
    ".ark-buyuk .ark-av{width:60px;height:60px;font-size:27px}.ark-buyuk .ark-av i{width:16px;height:16px}",
    ".ark-buyuk .ark-bos{font-size:20px;padding:14px 18px;border-radius:20px}",
    // kullanıcı adıyla ekle penceresi ve bildirim
    ".ark-perde{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;background:#020611b3;padding:14px}",
    ".ark-pen{width:min(400px,94vw);padding:16px;border-radius:20px;border:2px solid #e0b24a;background:linear-gradient(160deg,#16336c,#0a1634 70%);color:#fff;font:600 14px/1.45 system-ui,sans-serif;box-shadow:0 20px 50px #000}",
    ".ark-pen h3{margin:0 0 6px;font:900 19px Georgia,serif;color:#ffe08a}.ark-pen p{margin:0 0 10px;color:#c9dbff;font-size:13px}",
    ".ark-pen input{width:100%;box-sizing:border-box;height:48px;border-radius:12px;border:1px solid #3e6aa8;background:#061127;color:#fff;font:800 18px system-ui,sans-serif;padding:0 12px;outline:none}",
    ".ark-pen input:focus{border-color:#ffd25e}",
    ".ark-pen .ark-iki{display:flex;gap:8px;margin-top:12px}.ark-pen .ark-iki button{flex:1;min-height:46px;border-radius:14px;border:1px solid #4b7cc4;background:linear-gradient(145deg,#1d4a8c,#0d2550);color:#fff;font:900 15px system-ui,sans-serif;cursor:pointer}",
    ".ark-pen .ark-iki .altin{border-color:#f5cf62;background:linear-gradient(145deg,#f7d46b,#c18a1d 55%,#8a5a0c);color:#2b1800}",
    ".ark-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 22px);transform:translateX(-50%);z-index:2147483002;max-width:88vw;padding:10px 16px;border-radius:14px;background:#0f1d3cf2;border:1px solid #4f78bd;color:#fff;font:800 14px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 10px 24px #000a;transition:opacity .4s;pointer-events:none}",
    ".ark-toast.cik{opacity:0}",
    // Arkadaşlar paneli (alt menü 👥 Arkadaşlar)
    ".arkp{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:linear-gradient(180deg,#0b1a3d,#050b1d);color:#f5f8ff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;padding-top:env(safe-area-inset-top)}",
    ".arkp-ust{display:flex;align-items:center;gap:10px;padding:14px 14px 12px;border-bottom:1px solid #1f3a6b;background:#06102a}",
    ".arkp-ust h2{flex:1;margin:0;font:900 22px system-ui,sans-serif}.arkp-ust h2 small{display:block;font-size:13px;font-weight:700;color:#a9c3ea}",
    ".arkp-x{width:46px;height:46px;border-radius:14px;border:1px solid #2f5a9a;background:#12305f;color:#fff;font-size:24px;cursor:pointer}",
    ".arkp-ic{flex:1;overflow-y:auto;padding:14px 14px calc(env(safe-area-inset-bottom) + 90px);-webkit-overflow-scrolling:touch}",
    ".arkp-kart{border:1px solid #23477f;border-radius:20px;background:#0c1d42cc;padding:12px;margin-bottom:12px}",
    ".arkp-kart h3{margin:0 0 10px;font:900 16px system-ui,sans-serif;color:#ffe08a;display:flex;align-items:center;gap:8px}.arkp-kart h3 span{flex:1}",
    ".arkp-kart h3 button{border:1px solid #f5cf62;background:linear-gradient(145deg,#f7d46b,#c18a1d);color:#2b1800;border-radius:999px;padding:6px 12px;font:900 13px system-ui,sans-serif;cursor:pointer}",
    ".arkp-s{display:flex;align-items:center;gap:10px;padding:9px 6px;border-top:1px solid #1a3463}.arkp-s:first-of-type{border-top:0}",
    ".arkp-s .ark-av{flex-shrink:0}.arkp-s.on .ark-av i{background:#3dff9a;box-shadow:0 0 6px #3dff9a}",
    ".arkp-s span.ad{flex:1;min-width:0}.arkp-s span.ad b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.arkp-s span.ad small{font-size:12px;color:#8fa6cc;font-weight:700}.arkp-s.on span.ad small{color:#5ef0ae}",
    ".arkp-s button{flex-shrink:0;min-height:36px;border-radius:12px;border:1px solid #4b7cc4;background:linear-gradient(145deg,#1d4a8c,#0d2550);color:#fff;font:800 13px system-ui,sans-serif;padding:0 11px;cursor:pointer}",
    ".arkp-s button.yesil{border-color:#3fd38a;background:linear-gradient(145deg,#1f9d5c,#0e5a34)}.arkp-s button.sil{border-color:#7a3946;background:#2a1220;color:#ffb3c0;padding:0 9px}"
  ].join("\n");
  function stil() { if (document.getElementById("arkStil")) return; var st = document.createElement("style"); st.id = "arkStil"; st.textContent = CSS; document.head.appendChild(st); }
  function toast(m) {
    stil();
    var e = document.querySelector(".ark-toast"); if (e) e.remove();
    var t = document.createElement("div"); t.className = "ark-toast"; t.setAttribute("role", "status"); t.textContent = m;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("cik"); }, 2800); setTimeout(function () { t.remove(); }, 3300);
  }

  // ---------------------------------------------------------------- sunucu
  function kullanici() { try { return firebase.auth().currentUser; } catch (e) { return null; } }
  function api(govde) {
    var u = kullanici();
    if (!u) return Promise.reject(new Error("oturum"));
    return u.getIdToken().then(function (tok) {
      return fetch(PUSH_URL, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + tok }, body: JSON.stringify(govde) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { d = d || {}; d._durum = r.status; if (!r.ok) { var e = new Error(d.error || ("HTTP " + r.status)); e.durum = r.status; e.veri = d; throw e; } return d; });
    });
  }
  function yenile(zorla) {
    if (yukleniyor) return bekleyen;
    if (!zorla && Date.now() - sonYenile < 15000) return Promise.resolve(liste);
    if (!kullanici()) return Promise.resolve(liste);
    yukleniyor = true; sonYenile = Date.now();
    bekleyen = api({ eventType: "friend_list" }).then(function (d) {
      liste = (d.friends || []).map(function (f) { return { uid: f.uid, ad: f.ad, foto: f.foto || "", on: !!f.online }; });
      gelenIstek = (d.requests || []).map(function (x) { return { uid: x.uid, ad: x.ad }; });
      hata = "";
      try { localStorage.setItem(ONBELLEK, JSON.stringify(liste)); } catch (e) {}
    }).catch(function (e) { hata = "Arkadaş listesi alınamadı (" + String((e && e.veri && e.veri.error) || (e && e.message) || "bağlantı").slice(0, 60) + ")."; }).then(function () { yukleniyor = false; guncelle(); return liste; });
    return bekleyen;
  }
  function odadanEkle(kod, kisi) {
    kod = String(kod || "").toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(kod)) return;
    var k = kod + ":" + (kisi | 0); if (eklendi[k]) return; eklendi[k] = 1;
    api({ eventType: "friend_room", eventId: kod }).then(function (d) { if (d && d.added) yenile(true); }).catch(function () { delete eklendi[k]; });
  }

  // ---------------------------------------------------------------- görünüm
  function kartHtml(f, kod) {
    var g = gonderildi[kod + ":" + f.uid], durum = g === "…" ? "gidiyor" : (g ? "gitti" : "");
    var alt = g === "…" ? "Gönderiliyor…" : (g ? "✓ Gönderildi" : (f.on ? "● Davet et" : "Davet et"));
    var av = f.foto ? ' style="background-image:url(' + esc(JSON.stringify(f.foto)) + ')"' : ' style="background:' + renk(f.ad) + '"';
    return '<button class="ark-k' + (f.on ? " on" : "") + (durum ? " " + durum : "") + '" data-ark="davet" data-uid="' + esc(f.uid) + '" data-kod="' + esc(kod) + '" aria-label="' + esc(f.ad) + ' kişisine davet ve oda kodu gönder">' +
      '<span class="ark-av"' + av + ">" + (f.foto ? "" : esc(String(f.ad || "?").charAt(0).toUpperCase())) + "<i></i></span><b>" + esc(f.ad) + "</b><small>" + alt + "</small></button>";
  }
  function icHtml(kod) {
    if (!liste || !liste.length) {
      if (!liste && yukleniyor) return '<div class="ark-bos">Arkadaşların yükleniyor…</div>';
      if (!liste && hata) return '<div class="ark-bos">' + esc(hata) + ' <b data-ark="yenile" style="color:#ffe08a;cursor:pointer">Tekrar dene</b></div>';
      return '<div class="ark-bos">Henüz arkadaşın yok. <b>➕ Ekle</b> ile kullanıcı adından ya da sıralamadaki 👤+ ile istek gönder; kabul edince burada görünür. Birine dokun: oda kodu sesli bildirimle telefonuna gider.</div>';
    }
    return liste.map(function (f) { return kartHtml(f, kod); }).join("");
  }
  // Oda bekleme ekranına konacak kutu. buyuk: Canlı Salon sahnesi (tasarım pikseli).
  function kutu(kod, buyuk) {
    stil();
    kod = String(kod || "").toUpperCase();
    if (!liste || Date.now() - sonYenile > 15000) setTimeout(function () { yenile(false); }, 0);
    return '<div class="ark-kutu' + (buyuk ? " ark-buyuk" : "") + '" data-kod="' + esc(kod) + '">' +
      '<div class="ark-bas">👥 Arkadaşların<small>dokun: istek + kod tek tıkla</small><button data-ark="ekle">➕ Ekle</button></div>' +
      '<div class="ark-liste">' + icHtml(kod) + "</div></div>";
  }
  // Sıralamadan arkadaşlık isteği (sunucu: friend_request / friend_accept / friend_reject)
  var gelenIstek = [], gonderilen = {};
  function arkadasMi(u) { return (liste || []).some(function (x) { return x.uid === u; }); }
  function istekAt(u, ad) {
    if (gonderilen[u] || arkadasMi(u)) return;
    gonderilen[u] = 1; guncelle();
    api({ eventType: "friend_request", to: u, ad: String(ad || "").slice(0, 24) }).then(function (d) {
      if (d && d.accepted) { toast("✓ " + (ad || "Oyuncu") + " sana zaten istek göndermişti; kabul ettin, artık arkadaşsınız."); yenile(true); }
      else if (d && d.friend) { toast("✓ " + (ad || "Oyuncu") + " zaten arkadaşın."); yenile(true); }
      else if (d && d.sent === 0) toast("👥 İstek kaydedildi. " + (ad || "Oyuncu") + " kişisinin telefonu şu an bildirim almıyor; ARENA'yı açınca görecek.");
      else toast("👥 " + (ad || "Oyuncu") + " kişisine arkadaşlık isteği gönderildi.");
    }).catch(function (e) { delete gonderilen[u]; guncelle(); toast(e && e.message === "oturum" ? "Önce çevrimiçi ol." : ((e && e.veri && e.veri.error) || "İstek gönderilemedi, tekrar dene.")); });
  }
  function istekYanit(u, kabul) {
    var x = gelenIstek.filter(function (y) { return y.uid === u; })[0];
    gelenIstek = gelenIstek.filter(function (y) { return y.uid !== u; }); guncelle();
    api({ eventType: kabul ? "friend_accept" : "friend_reject", to: u }).then(function () {
      if (kabul) { toast("✓ " + ((x && x.ad) || "Oyuncu") + " artık arkadaşın."); yenile(true); }
    }).catch(function () { toast("İşlem yapılamadı, tekrar dene."); yenile(true); });
  }
  function guncelle() {
    try { document.dispatchEvent(new CustomEvent("arena-arkadas")); } catch (e) {}
    document.querySelectorAll(".ark-kutu").forEach(function (k) {
      var l = k.querySelector(".ark-liste"); if (!l) return;
      var h = icHtml(k.dataset.kod || ""); if (l.dataset.h !== h) { l.dataset.h = h; l.innerHTML = h; }
    });
  }

  // ---------------------------------------------------------------- eylemler
  function davet(uid, kod) {
    var k = kod + ":" + uid;
    if (gonderildi[k] === "…") return;
    var f = (liste || []).filter(function (x) { return x.uid === uid; })[0] || { ad: "Arkadaşın" };
    if (gonderildi[k] && Date.now() - gonderildi[k] < 20000) { toast("✓ " + f.ad + " kişisine davet az önce gitti."); return; }
    gonderildi[k] = "…"; guncelle();
    api({ eventType: "room_invite", eventId: kod, to: uid }).then(function (d) {
      if (d.already) { delete gonderildi[k]; guncelle(); toast(f.ad + " zaten odada."); return; }
      gonderildi[k] = Date.now(); guncelle();
      if (d.sent) toast("🔔 " + f.ad + " kişisine istek ve oda kodu (" + kod + ") gönderildi.");
      else toast(f.ad + " kişisinin telefonu bildirim almıyor. Kodu paylaşarak gönder: " + kod);
    }).catch(function (e) {
      delete gonderildi[k]; guncelle();
      if (e && e.durum === 429) { gonderildi[k] = Date.now(); guncelle(); toast("✓ " + f.ad + " kişisine davet az önce gitti."); return; }
      if (e && e.message === "oturum") { toast("Davet için çevrimiçi oturum gerekli."); return; }
      toast("Davet gönderilemedi" + (e && e.veri && e.veri.error ? ": " + e.veri.error : ". İnternetini kontrol et."));
    });
  }
  function eklePenceresi() {
    stil();
    var p = document.createElement("div"); p.className = "ark-perde";
    p.innerHTML = '<div class="ark-pen" role="dialog" aria-label="Arkadaş ekle"><h3>➕ Arkadaş ekle</h3><p>Arkadaşının ARENA kullanıcı adını yaz. İstek gider; kabul edince arkadaş olursunuz.</p>' +
      '<input maxlength="19" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="kullanici_adi"><div class="ark-iki"><button data-k="0">Vazgeç</button><button class="altin" data-k="1">Ekle</button></div></div>';
    var inp = p.querySelector("input");
    function kapat() { p.remove(); }
    function gonder() {
      var ad = String(inp.value || "").trim().replace(/^@/, "").toLowerCase();
      if (!/^[a-z][a-z0-9_]{2,17}$/.test(ad)) { toast("Kullanıcı adı geçersiz (3-18 karakter; a-z, 0-9, _)."); return; }
      api({ eventType: "friend_add", eventId: ad }).then(function (d) {
        kapat();
        if (d.accepted) toast("✓ @" + ad + " sana zaten istek göndermişti; artık arkadaşsınız.");
        else if (d.friend) toast("✓ @" + ad + " zaten arkadaşın.");
        else toast("👥 @" + ad + " kişisine arkadaşlık isteği gönderildi. Kabul edince arkadaş olacaksınız.");
        yenile(true);
      }).catch(function (e) { toast(e && e.message === "oturum" ? "Önce çevrimiçi ol." : ((e && e.veri && e.veri.error) || "Eklenemedi, tekrar dene.")); });
    }
    p.addEventListener("click", function (e) { if (e.target === p) { kapat(); return; } var b = e.target.closest("[data-k]"); if (!b) return; if (b.dataset.k === "1") gonder(); else kapat(); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); gonder(); } });
    document.body.appendChild(p);
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ark]"); if (!b) return;
    var a = b.dataset.ark;
    if (a === "davet") davet(b.dataset.uid, b.dataset.kod);
    else if (a === "ekle") eklePenceresi();
    else if (a === "yenile") yenile(true);
  });


  // ---------------------------------------------------------------- Arkadaşlar paneli
  var panelEl = null, silinen = {};
  function panelHtml() {
    var h = "";
    if (!kullanici()) return '<div class="arkp-kart"><div class="ark-bos">Arkadaş listesi için giriş yapmalısın (Profil → Giriş).</div></div>';
    if (gelenIstek.length) h += '<div class="arkp-kart"><h3><span>🔔 Arkadaşlık istekleri (' + gelenIstek.length + ")</span></h3>" + gelenIstek.map(function (x) {
      return '<div class="arkp-s"><span class="ark-av" style="background:' + renk(x.ad) + '">' + esc(String(x.ad || "?").charAt(0).toUpperCase()) + '</span><span class="ad"><b>' + esc(x.ad) +
        '</b><small>seni arkadaş olarak eklemek istiyor</small></span><button class="yesil" data-arkp="kabul" data-uid="' + esc(x.uid) + '">Kabul</button><button class="sil" data-arkp="red" data-uid="' + esc(x.uid) + '">Reddet</button></div>';
    }).join("") + "</div>";
    var l = (liste || []).filter(function (f) { return !silinen[f.uid]; });
    var on = l.filter(function (f) { return f.on; }).length;
    h += '<div class="arkp-kart"><h3><span>👥 Arkadaşların' + (l.length ? " (" + l.length + (on ? " · " + on + " çevrimiçi" : "") + ")" : "") + '</span><button data-ark="ekle">➕ Ekle</button></h3>';
    if (!l.length) {
      if (yukleniyor && !liste) h += '<div class="ark-bos">Arkadaşların yükleniyor…</div>';
      else if (hata) h += '<div class="ark-bos">' + esc(hata) + ' <b data-ark="yenile" style="color:#ffe08a;cursor:pointer">Tekrar dene</b></div>';
      else h += '<div class="ark-bos">Henüz arkadaşın yok. <b>➕ Ekle</b> ile kullanıcı adından ya da sıralamadaki 👤+ ile istek gönder; kabul edince burada görünür.</div>';
    } else h += l.map(function (f) {
      var av = f.foto ? ' style="background-image:url(' + esc(JSON.stringify(f.foto)) + ')"' : ' style="background:' + renk(f.ad) + '"';
      return '<div class="arkp-s' + (f.on ? " on" : "") + '"><span class="ark-av"' + av + ">" + (f.foto ? "" : esc(String(f.ad || "?").charAt(0).toUpperCase())) + '<i></i></span><span class="ad"><b>' + esc(f.ad) +
        "</b><small>" + (f.on ? "● Çevrimiçi" : "Çevrimdışı") + '</small></span><button class="yesil" data-arkp="oyna" data-uid="' + esc(f.uid) + '">🎮 Oyna</button><button class="sil" data-arkp="sil" data-uid="' + esc(f.uid) + '" aria-label="' + esc(f.ad) + ' arkadaşlıktan çıkar">✕</button></div>';
    }).join("");
    return h + "</div>";
  }
  function panelCiz() { if (!panelEl) return; var ic = panelEl.querySelector(".arkp-ic"), h = panelHtml(); if (ic.dataset.h !== h) { ic.dataset.h = h; ic.innerHTML = h; } }
  function panelKapat() { if (panelEl) { panelEl.remove(); panelEl = null; } }
  function panel() {
    stil();
    if (!panelEl) {
      panelEl = document.createElement("div"); panelEl.className = "arkp"; panelEl.setAttribute("role", "dialog"); panelEl.setAttribute("aria-label", "Arkadaşlar");
      panelEl.innerHTML = '<div class="arkp-ust"><h2>👥 Arkadaşlar<small>Arkadaşlarını gör, isteklere yanıt ver, birlikte oyna</small></h2><button class="arkp-x" data-arkp="kapat" aria-label="Kapat">✕</button></div><div class="arkp-ic"></div>';
      panelEl.addEventListener("click", function (e) {
        var b = e.target.closest("[data-arkp]"); if (!b) return;
        var a = b.dataset.arkp, u = b.dataset.uid;
        if (a === "kapat") panelKapat();
        else if (a === "kabul") istekYanit(u, true);
        else if (a === "red") istekYanit(u, false);
        else if (a === "oyna") { panelKapat(); if (window.ArenaOda) { window.ArenaOda.ac(); toast("Oyun seç, oda kur; sonra listeden arkadaşına dokunup davet et."); } else toast("Oyun Odası yüklenemedi."); }
        else if (a === "sil") {
          var f = (liste || []).filter(function (x) { return x.uid === u; })[0];
          if (!confirm(((f && f.ad) || "Bu oyuncu") + " arkadaş listenden çıkarılsın mı?")) return;
          silinen[u] = 1; panelCiz();
          api({ eventType: "friend_remove", to: u }).then(function () { toast("Arkadaşlıktan çıkarıldı."); return yenile(true); })
            .catch(function () { toast("Çıkarılamadı, tekrar dene."); }).then(function () { delete silinen[u]; guncelle(); });
        }
      });
      document.body.appendChild(panelEl);
    }
    panelCiz();
    yenile(true);
    return true;
  }
  document.addEventListener("arena-arkadas", panelCiz);

  // ---------------------------------------------------------------- paylaş
  function paylasEklentisi() {
    try {
      var C = window.Capacitor; if (!C) return null;
      if (typeof C.isPluginAvailable === "function" && !C.isPluginAvailable("Share")) return null;
      var p = C.Plugins && C.Plugins.Share; if (!p && typeof C.registerPlugin === "function") p = C.registerPlugin("Share");
      return p && typeof p.share === "function" ? p : null;
    } catch (e) { return null; }
  }
  function panoya(metin, kod) {
    try { navigator.clipboard.writeText(metin).then(function () { toast("Davet metni kopyalandı: " + kod); }, function () { toast("Oda kodu: " + kod); }); } catch (e) { toast("Oda kodu: " + kod); }
  }
  // Oda kodunu Android paylaşım menüsüyle gönder (WhatsApp, SMS, Telegram…)
  function paylas(kod, oyunAd) {
    kod = String(kod || "").toUpperCase();
    var metin = "🎲 ARENA'da " + (oyunAd || "oyun") + " masam hazır, gel birlikte oynayalım!\nOda kodu: " + kod +
      "\nARENA'da Kodla Katıl'a yaz ya da dokun: " + SITE + "#oda=" + kod;
    var baslik = "ARENA davet · " + kod;
    var P = paylasEklentisi();
    if (P) {
      P.share({ title: baslik, text: metin, dialogTitle: "Oda kodunu gönder" }).catch(function (e) {
        // kullanıcı menüyü kapattıysa bir şey yapma; eklenti hata verirse panoya
        if (!/cancel/i.test(String(e && (e.message || e)))) panoya(metin, kod);
      });
      return;
    }
    try { if (navigator.share) { navigator.share({ title: baslik, text: metin }).catch(function () {}); return; } } catch (e) {}
    // Eski APK (paylaşım eklentisi yok): WhatsApp'ı aç, metni ayrıca panoya da al
    panoya(metin, kod);
    try { window.open("https://wa.me/?text=" + encodeURIComponent(metin), "_blank"); } catch (e) {}
  }

  window.ArenaArkadas = { kutu: kutu, panel: panel, panelKapat: panelKapat, yenile: yenile, odadanEkle: odadanEkle, davet: davet, paylas: paylas, ekle: eklePenceresi,
    liste: function () { return (liste || []).slice(); },
    arkadasMi: arkadasMi, istekAt: istekAt, istekKabul: function (u) { istekYanit(u, true); }, istekRed: function (u) { istekYanit(u, false); },
    gelenIstekler: function () { return gelenIstek.slice(); }, gonderildi: function (u) { return !!gonderilen[u]; } };
})();
