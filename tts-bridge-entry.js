// Android APK/AAB: tek ses yolu. İngilizce varsayılan motora geri düşülmez.
(() => {
  const cap = window.Capacitor;
  if (!cap || cap.getPlatform?.() !== "android") return;
  const plugin = cap.Plugins?.ArenaSes;
  if (!plugin) return;
  const erkekHz = 165;
  let sira = 0, liste, yukleme, denenenSes;
  function hazirla() {
    if (!yukleme) {
      yukleme = plugin.sesler().then((r) => {
        liste = (r?.sesler || []).filter((v) => v.kurulu !== false);
        window.ArenaTTS.erkekVar = liste.some((v) => v.f0 > 0 && v.f0 < erkekHz);
        return liste;
      }).catch(() => { yukleme = undefined; });
    }
    return yukleme;
  }
  async function speak(text, profil) {
    const no = sira;
    if (!liste) {
      let timer;
      try { await Promise.race([hazirla(), new Promise((r) => { timer = setTimeout(r, 1800); })]); }
      finally { clearTimeout(timer); }
    }
    if (no !== sira) return true;
    const sesler = liste || [];
    const erkek = profil === "male";
    const eslesen = sesler.filter((v) => v.f0 > 0 && (v.f0 < erkekHz) === erkek);
    const hazirAday = denenenSes && eslesen.find((v) => v.ad === denenenSes[profil || "default"]);
    const adaylar = [...new Set([hazirAday, ...eslesen, ...sesler].filter(Boolean).map((v) => v.ad))].slice(0, 4);
    if (!adaylar.length) adaylar.push(null); // native köprü yine yalnızca Türkçe ses seçer
    for (const ses of adaylar) {
      if (no !== sira) return true;
      try {
        const sonuc = await plugin.konus({ metin: text, ses, hiz: 0.9 });
        if (no !== sira) return true;
        if (sonuc?.tamam === true) {
          if (ses) (denenenSes ||= {})[profil || "default"] = ses;
          return true;
        }
      } catch (e) { /* yalnızca sıradaki Türkçe adayı dene */ }
    }
    return false;
  }
  window.ArenaTTS = { erkekVar: false, hazirla, speak, stop: async () => { sira++; await plugin.dur(); } };
  setTimeout(hazirla, 1500);
})();
