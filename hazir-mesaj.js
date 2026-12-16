/* hazir-mesaj.js — çevrimiçi odalarda yalnızca hazır mesajlar (2026-12-17).
   Google Play kullanıcı içeriği kuralı: serbest yazılı sohbet şikâyet ve engelleme ister. ARENA'da serbest yazı
   kapatıldı; oyuncular yalnızca bu listedeki mesajları gönderir ve görür. Eski sürümlerden gelen serbest metinler
   ekrana hiç yazılmaz. Canlı Salon (canli-salon.js) ve masa oyunları (masa-gercek.js) bunu kullanır.
   Testler: tests/hazir-mesaj.test.js */
(function (global) {
  "use strict";
  var SALON = ["Selam 👋", "Bol şans 🍀", "Güzel hamle 👏", "Hadi bakalım 😄", "Şansa bak 🎲", "Tebrikler 🏆"];
  var MASA = ["Selam 👋", "Bol şans!", "Güzel hamle 👏", "Hadi sıra sende ⏳", "Okey nerede? 😄", "Teşekkürler 🙏"];
  var SISTEM = ["Oyun başladı! 🎲", "Rövanş başladı! 🔁"];
  var TUMU = {};
  SALON.concat(MASA, SISTEM).forEach(function (m) { TUMU[m] = true; });
  function gecerli(m) { return typeof m === "string" && Object.prototype.hasOwnProperty.call(TUMU, m.trim()); }
  var api = { SALON: SALON.slice(), MASA: MASA.slice(), SISTEM: SISTEM.slice(), gecerli: gecerli };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.ArenaHazirMesaj = api;
})(typeof window !== "undefined" ? window : globalThis);
