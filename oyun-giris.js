/* Oyun giriş ekranı (sahip 2026-12-16: Bilardo, Mangala, Kart Partisi, Helix Drop, Renk Yolu için tasarım görseli, "Bunları uygula").
   Üstte oyunun sahibin görselinden kesilmiş afişi (geri + ayarlar görselin içinde, üstlerine görünmez düğme), altta üç mod düğmesi ve
   Sıralama / Kurallar / Başarımlar. Düğmeler yalnız gerçekten var olan modları çalıştırır; online modu olmayan oyunlarda "Yakında".
   Sahip 2026-12-19: bütün oyunlar bu girişten açılır. Afişi olmayan oyunlarda kart resmi + ad. Modlar yalnız iki:
   "Hemen Oyna" (iki kişilik oyunlarda yakın seviyeli gerçek rakip arar, 10 sn'de bulamazsa seçilen zorlukta bot; tek kişilik
   oyunlarda doğrudan başlar) ve "Oda Kur" (kodlu oda, arkadaş daveti). Ayrı "Bota Karşı" / "Online" seçeneği yok.
   Üstte Kolay / Orta / Zor / Çok zor seçimi (zorluk.js). Masa oyunları (Okey, 101, Tavla, Batak) kendi salon lobisini kullanır. */
(function () {
  "use strict";
  if (window.ArenaOyunGiris) return;
  var V = "1";
  // bot: bota karşı mod var; solo: tek kişilik; online: gerçek online mod var
  var OYUN = {
    okbulmaca: { ad: "Ok Labirenti", arka: "#10143a", tur: "solo", genel: true, kural: "Önü açık oka veya çizgisine dokun; ok kendi yönünde yılan gibi dışarı çıkar.<br>Başka bir ok yolu kapatıyorsa kırmızı yanar ve bir can azalır.<br>Her zorlukta ayrı 1000 bölüm vardır. İlerledikçe tahta, oklar ve çözüm karmaşıklığı artar. İki parmakla yakınlaştır veya uzaklaştır." },
    ipUstasi: { ad: "İp Ustası", arka: "#4b2d17", tur: "solo", genel: true, soloOnly: true, kural: "Renkli iplerin uçlarını sürükleyerek ya da önce uca, sonra boş yuvaya dokunarak taşı. Hiçbir ip bir diğerini kesmemeli. İpucu, geri al ve yeniden başlat düğmeleri vardır. 1000 bölümlük serüvende ip ve düğüm karmaşıklığı ilerledikçe artar; her bölüm çözülebilir ve ilerleme yerel kaydedilir." },
    bilardo: { ad: "Bilardo", arka: "#010e19", tur: "bot", kural: "8 top bilardo: bota karşı ya da online iki kişi.<br>Nişan için hedef topa dokun ya da parmağını masada kaydır; vurmak için soldaki ıstakayı aşağı çekip bırak. Sağ üstteki beyaz toptan vuruş noktasını seç, soldaki ıstaka standına dokunup ıstakanı değiştir.<br>İlk soktuğun tür (düz renkli ya da çizgili) senin grubun olur; önce kendi topuna vurmalısın.<br>Kendi toplarını bitirince siyah 8'i sok. Siyah erken girerse kaybedersin." },
    mangala: { ad: "Mangala", arka: "#16060d", tur: "bot", kural: "Türk mangalası: bota karşı ya da online iki kişi.<br>Kendi kuyularından birine dokun; taşlar sırayla birer birer dağıtılır.<br>Oyun bitince hazinesinde en çok taş olan kazanır." },
    kartParti: { ad: "Kart Partisi", arka: "#10051a", tur: "bot", kural: "3 bota karşı ya da online iki kişi.<br>Ortadaki kartın rengini ya da sayısını eşle.<br>+2, +4, yön ve engel kartlarıyla rakiplerini zorla; renk kartı rengi seçtirir.<br>Elindeki kartları ilk bitiren kazanır." },
    kuleZipla: { ad: "Helix Drop", arka: "#060a1c", tur: "solo", kural: "Kuleyi parmağınla sağa sola döndür.<br>Top boşluklardan aşağı düşsün; kırmızı katlara değerse oyun biter.<br>Dibe ulaşınca sonraki seviyeye geçersin.<br>Online: herkes aynı kuleyle aynı anda başlar, en yüksek puan kazanır." },
    renkYolu: { ad: "Renk Yolu", arka: "#090816", tur: "solo", kural: "Aynı renkteki iki noktayı parmağınla birbirine bağla.<br>1000 bölümlük serüvende tahta büyür, renk ve yol karmaşıklığı artar; tüm kareler dolduğunda bölüm biter.<br>Online: herkese aynı bölümler gelir, süre bitince en çok bölüm çözen kazanır." }
  };
  // Kendi girişi olan ya da tek ekranlı oyunlar bu ekranı kullanmaz
  var HARIC = { okey: 1, yuzbir: 1, batak: 1, canliSalon: 1, milyoner: 1, bilgiDuellosu: 1, tankBattleCity: 1, superPati: 1 };
  // Gerçek iki kişilik (sıra tabanlı) maçı olan oyunlar: Hemen Oyna rakip arar
  var RAKIP = { xox: 1, connectFour: 1, checkers: 1, satranc: 1, mangala: 1, kartParti: 1, bilardo: 1 };
  var root = null, sec = null, kodAcik = false, launchEpoch=0;
  function bilgi(id) {
    var o = OYUN[id]; if (o) return o;
    var d = (H().defs || {})[id]; if (!d) return null;
    return { ad: d.name, ikon: d.icon || "🎮", arka: "#0a0f24", tur: RAKIP[id] ? "rakip" : "solo", kural: id === "passaparola" ? "28 harf, orta zorlukta 240 saniye. Her harfin sorusunu bil, bilemezsen pas geç; pas geçilenlere sonra tekrar dönersin." : (d.desc || ""), genel: true };
  }

  function H() { return window.ArenaHub || {}; }
  function oku(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } }
  function pencere(baslik, mesaj) {
    if (window.Ekonomi && window.Ekonomi.sor) window.Ekonomi.sor(baslik, mesaj, [{ t: "Tamam", c: "gri", f: function () {} }]);
    else alert(baslik + "\n\n" + String(mesaj).replace(/<br>/g, "\n").replace(/<[^>]+>/g, ""));
  }
  function yakinda(n) { pencere(n, "Bu oyunda bu mod henüz yok; sonraki geliştirme aşamasında açılacak.<br>Şimdilik tek başına oynayabilirsin."); }

  var IKON = {
    oyna: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="#fff"/></svg>',
    robot: '<svg viewBox="0 0 48 48"><rect x="22" y="3" width="4" height="7" rx="2" fill="#bfe3ff"/><circle cx="24" cy="4" r="3" fill="#bfe3ff"/><rect x="7" y="11" width="34" height="27" rx="9" fill="#d9efff"/><rect x="12" y="17" width="24" height="14" rx="6" fill="#123a66"/><circle cx="19" cy="24" r="3" fill="#53e3ff"/><circle cx="29" cy="24" r="3" fill="#53e3ff"/><rect x="2" y="19" width="5" height="11" rx="2.5" fill="#9cc9ef"/><rect x="41" y="19" width="5" height="11" rx="2.5" fill="#9cc9ef"/></svg>',
    grup: '<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="7" fill="#ffe2a1"/><path d="M11 38c0-8 6-13 13-13s13 5 13 13z" fill="#ffe2a1"/><circle cx="10" cy="19" r="5" fill="#d9ae61"/><path d="M1 36c0-6 4-10 9-10 2 0 4 .5 5 1.5-3 2.5-5 6-5 10z" fill="#d9ae61"/><circle cx="38" cy="19" r="5" fill="#d9ae61"/><path d="M47 36c0-6-4-10-9-10-2 0-4 .5-5 1.5 3 2.5 5 6 5 10z" fill="#d9ae61"/></svg>',
    kisi: '<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="8" fill="#d9efff"/><path d="M9 40c0-9 7-15 15-15s15 6 15 15z" fill="#d9efff"/></svg>',
    sira: '<svg viewBox="0 0 48 48"><defs><linearGradient id="ogA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#e59a12"/></linearGradient></defs><rect x="6" y="24" width="10" height="18" rx="2" fill="url(#ogA)"/><rect x="19" y="8" width="10" height="34" rx="2" fill="url(#ogA)"/><rect x="32" y="17" width="10" height="25" rx="2" fill="url(#ogA)"/></svg>',
    kitap: '<svg viewBox="0 0 48 48"><path d="M4 10c7-2 14-1 19 3v27c-5-4-12-5-19-3z" fill="#ffd34d"/><path d="M44 10c-7-2-14-1-19 3v27c5-4 12-5 19-3z" fill="#f2b21e"/><path d="M8 15c4-1 8 0 11 2M8 20c4-1 8 0 11 2M8 25c4-1 8 0 11 2M29 17c3-2 7-3 11-2M29 22c3-2 7-3 11-2M29 27c3-2 7-3 11-2" stroke="#9a5b00" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    kupa: '<svg viewBox="0 0 48 48"><path d="M14 5h20v11c0 7-4 12-10 12S14 23 14 16z" fill="#ffc21a"/><path d="M14 8H6c0 7 4 11 9 11M34 8h8c0 7-4 11-9 11" stroke="#ffc21a" stroke-width="3.2" fill="none"/><rect x="21" y="27" width="6" height="8" fill="#e59a12"/><rect x="14" y="35" width="20" height="7" rx="2" fill="#ffc21a"/></svg>'
  };

  function css() {
    if (document.getElementById("ogCss")) return;
    var s=document.createElement("link"); s.id="ogCss";s.rel="stylesheet";s.href="oyun-giris.css?v=entry290";document.head.appendChild(s);
  }
  function esc(v){return String(v||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function ciz() {
    var o=bilgi(sec), d=(H().defs||{})[sec]||{}, art=window.ArenaEntryArt.scene(sec);
    var btn=function(k,label,icon,cl){return '<button class="og-mod '+cl+'" data-og="'+k+'"><span class="og-symbol">'+icon+'</span><span>'+label+'</span>'+(k==="kur"&&!window.ArenaOda?"<i>YAKINDA</i>":"")+"</button>";};
    var zr=window.ArenaZorluk&&window.ArenaZorluk.var(sec)?'<div class="og-zr"><div class="og-zr-baslik">ZORLUK</div>'+window.ArenaZorluk.html(sec)+'</div>':"";
    var key='<svg viewBox="0 0 24 24"><circle cx="8" cy="9" r="4" fill="none" stroke="#f8d486" stroke-width="3"/><path d="m11 12 9 9m-3-3 3-3m-6 0 3-3" fill="none" stroke="#f8d486" stroke-width="2.5" stroke-linecap="round"/></svg>';
    var kod=kodAcik?'<div class="og-kodk"><input id="ogKod" maxlength="5" placeholder="KOD" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Oda kodu"><button data-og="katil">Katıl</button></div>':'<button class="og-kod" data-og="kod"><span class="og-symbol">'+key+'</span><span>Kodla odaya katıl</span></button>';
    var img=art.fullImage||art.image, scene=art.svg+(img?'<img aria-hidden="true" class="'+(art.fullImage?"og-full-scene":"og-scene-img")+'" src="'+img+'" alt="">':"");
    root.innerHTML='<div class="og-scene" aria-hidden="true">'+scene+'</div><div class="og-shade"></div><div class="og-ic" lang="tr"><div class="og-top"><button class="og-nav" data-og="geri" aria-label="Geri">‹</button>'+(!o.genel||window.ArenaGamepadSettings?.supports(sec)?'<button class="og-nav" data-og="ayar" aria-label="Ayarlar">⚙</button>':"")+'</div><div class="og-title"><h2>'+esc(o.ad)+'</h2><p>'+esc(d.desc||o.kural.split("<br>")[0])+'</p></div><div class="og-spacer"></div><div class="og-alt">'+zr+'<div class="og-modlar">'+btn("oyna","Hemen Oyna",IKON.oyna,"og-primary")+(o.soloOnly?"":btn("kur","Oda Kur",IKON.grup,"")+kod)+'</div><div class="og-kareler"'+(o.soloOnly?' style="grid-template-columns:repeat(2,minmax(0,1fr))"':"")+'>'+(o.soloOnly?"":'<button class="og-kare" data-og="sira">'+IKON.sira+'<span>Sıralama</span></button>')+'<button class="og-kare" data-og="kural">'+IKON.kitap+'<span>Kurallar</span></button><button class="og-kare" data-og="basari">'+IKON.kupa+'<span>Başarımlar</span></button></div></div></div>';
  }

  function basarim() {
    var o = bilgi(sec), s;
    if (sec === "okbulmaca" && window.ArenaBulmacaEk && typeof window.ArenaBulmacaEk.okProgress==="function") {
      var md=window.ArenaZorluk?window.ArenaZorluk.al("okbulmaca"):2, pr=window.ArenaBulmacaEk.okProgress(md);
      var lev=Math.min(1000,Math.max(1,Number(pr.level)||1)), comp=Math.min(1000,Math.max(0,Number(pr.completed)||0));
      s="Zorluk: <b>"+esc(window.ArenaZorluk?window.ArenaZorluk.ad(md):"Orta")+"</b><br>Seviye: <b>"+lev+" / 1000</b><br>Tamamlanan: <b>"+comp+" / 1000</b>"+(Number(pr.record)>1000?"<br>Önceki seri kaydı: <b>"+Number(pr.record)+"</b>":"");
    } else if (sec === "ipUstasi") {
      var rp=oku("arenaIpUstasi_v1",{})||{}, rr=rp.records||{}, vals=Object.values(rr).filter(Number.isInteger);
      var lv=Math.min(1000,Math.max(1,Number(rp.level)||1)), done=Object.keys(rr).map(function(k){return Number(k.split(":").pop());}).filter(function(n){return Number.isInteger(n)&&n>=1&&n<=1000;});
      var onceki=Number(rp.legacyHighestLevel)||Number(rp.level)||1;
      s="Ulaştığın bölüm: <b>"+lv+" / 1000</b><br>Tamamlanan kayıtlı bölüm: <b>"+new Set(done).size+"</b><br>En az hamle: <b>"+(vals.length?Math.min.apply(null,vals):"—")+"</b>"+(done.includes(1000)?"<br>Son bölüm tamamlandı!":"")+(onceki>1000?"<br>Önceki seri rekorun: <b>"+onceki+"</b>":"");
    } else if (o.genel) {
      var op = window.ArenaEslesme ? window.ArenaEslesme.oyunPuani(sec) : 0;
      s = "Bu oyundaki puanın: <b>" + op + "</b>" + (window.ArenaZorluk && window.ArenaZorluk.var(sec) ? "<br>Seçili zorluk: <b>" + window.ArenaZorluk.ad(window.ArenaZorluk.al(sec)) + "</b>" : "");
    }
    else if (sec === "bilardo" || sec === "mangala") { s = oku(sec === "bilardo" ? "arena_bl_skor" : "arena_mg_skor", [0, 0]); s = "Kazandığın: <b>" + (s[0] | 0) + "</b><br>Botun kazandığı: <b>" + (s[1] | 0) + "</b>"; }
    else if (sec === "kartParti") { s = oku("arena_kp_stat", { o: 0, k: 0 }); s = "Oynanan el: <b>" + (s.o | 0) + "</b><br>Kazandığın: <b>" + (s.k | 0) + "</b>"; }
    else if (sec === "kuleZipla") s = "En yüksek puan: <b>" + (oku("arena_kz_en", 0) | 0) + "</b><br>Ulaştığın seviye: <b>" + (oku("arena_kz_sev", 1) | 0) + "</b>";
    else if (sec === "renkYolu") {var rn=Number(oku("arena_ry_sev",1))||1;s=rn>1000?"<b>1000 bölüm tamamlandı!</b>":"Ulaştığın bölüm: <b>"+Math.min(1000,Math.max(1,Math.floor(rn)))+" / 1000</b>";}
    pencere("🏆 " + o.ad + " · Başarımlar", s);
  }

  function oyunaGec(f) { kapat(true); var token=++launchEpoch; setTimeout(function () { if(token!==launchEpoch)return; try { f(); } catch (e) { console.error("Oyun girişi:", e); } }, 30); }
  function oynaBot() {
    var id = sec; oyunaGec(function () { var h = H(); if (h.launchGame) h.launchGame(id); });
  }
  function eylem(k, b) {
    var o = bilgi(sec);
    if(o.soloOnly && ["kur","kod","katil","sira"].includes(k)) return;
    if (k === "geri") return kapat();
    if (k === "ayar") { if(window.ArenaGamepadSettings?.supports(sec))return window.ArenaGamepadSettings.open(sec); var h = H(); if (h.account) h.account(); return; }
    if (k === "sira") { var h2 = H(); if (h2.league) h2.league(); return; }
    if (k === "kural") return pencere("📖 " + o.ad + " · Kurallar", o.kural);
    if (k === "basari") return basarim();
    if (k === "zr") { if (window.ArenaZorluk) window.ArenaZorluk.ayarla(sec, b.dataset.zr); ciz(); return; }
    if (k === "kod") { kodAcik = true; ciz(); var i = root.querySelector("#ogKod"); if (i) try { i.focus(); } catch (e) {} return; }
    if (k === "katil") {
      var v = (root.querySelector("#ogKod") || {}).value || "";
      if (!window.ArenaOda) return yakinda("Odaya katıl");
      if (String(v).replace(/[^A-Za-z0-9]/g, "").length !== 5) return pencere("Oda kodu", "Oda kodu 5 karakter olmalı.");
      return oyunaGec(function () { window.ArenaOda.katil(v); });
    }
    // Hemen Oyna: iki kişilik oyunda yakın seviyeli rakip, 10 sn'de yoksa bot; tek kişilik oyunda doğrudan başlar
    if (k === "oyna") {
      if (RAKIP[sec] && window.ArenaOda && window.ArenaOda.hizli) {
        var id = sec;
        return oyunaGec(function () { window.ArenaOda.hizli(id, function () { var h = H(); if (h.launchGame) h.launchGame(id); }, function () { ac(id); }); });
      }
      return oynaBot();
    }
    // Oda Kur: kodlu oda, kodu paylaş / arkadaş davet et
    if (k === "kur") {
      if (!window.ArenaOda) return yakinda("Oda Kur");
      var id2 = sec;
      return oyunaGec(function () { window.ArenaOda.kurKod(id2, function () {}, function () {}); });
    }
  }

  function removed304(id) { return id==="blokbulmaca" || id==="halkalar"; }
  function ac(id) {
    if (removed304(id) || !(OYUN[id] || (!HARIC[id] && (H().defs || {})[id]))) return false;
    css();
    if (!root) {
      root = document.createElement("div"); root.id = "ogEkran"; document.body.appendChild(root);
      root.addEventListener("click", function (e) { var z = e.target.closest("[data-zr]"); if (z && root.contains(z)) { e.preventDefault(); eylem("zr", z); return; } var b = e.target.closest("[data-og]"); if (!b || !root.contains(b)) return; e.preventDefault(); eylem(b.dataset.og, b); });
    }
    sec = id; kodAcik = false; ciz(); root.classList.add("ac");
    try { window.scrollTo(0, 0); } catch (e) {}
    return true;
  }
  function acik() { return !!(root && root.classList.contains("ac")); }
  function kapat(oyunaGecis) {
    if(!oyunaGecis)launchEpoch++;
    if (!acik()) return false;
    root.classList.remove("ac"); root.innerHTML = "";
    if (!oyunaGecis) { var h = H(); if (h.goHome) h.goHome(); }
    return true;
  }
  document.addEventListener("anasayfa", function () { launchEpoch++; if (acik()) kapat(true); });
  window.ArenaOyunGiris = { ac: ac, acik: acik, var: function (id) { return !removed304(id) && !!(OYUN[id] || (!HARIC[id] && (H().defs || {})[id])); }, kapatForLaunch: function(){return kapat(true)}, kapat: function () { return kapat(); }, geri: function () { return kapat(); } };
})();
