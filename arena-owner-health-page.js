(function(){
 "use strict";
 const login=document.getElementById("login"),check=document.getElementById("check"),result=document.getElementById("result"),account=document.getElementById("account");
 const target="https://arena-bildirim.fatihkoc7.workers.dev/billing/owner/v1/publisher-health";
 const tell=s=>result.textContent=s;
 let user=null,busy=false,epoch=0;
 function repaint(){login.hidden=false;login.textContent=user&&!user.isAnonymous?"Google hesabını değiştir":"Google ile giriş";check.disabled=busy||!user||user.isAnonymous;account.textContent=user&&!user.isAnonymous?"Bu cihazdaki Google/Firebase hesabı: "+(typeof user.email==="string"&&user.email?user.email:"E-posta görüntülenemedi"):"Google hesabı seçilmedi.";}
 if(!["https://arenagame.com.tr","https://www.arenagame.com.tr"].includes(location.origin)){tell("Yetkili ARENA adresinden açın. Ödeme kapalı.");return;}
 try{if(!firebase.apps.length)firebase.initializeApp(window.FIREBASE_CONFIG);const auth=firebase.auth();
  auth.onAuthStateChanged(u=>{epoch++;user=u||null;repaint();tell(u&&!u.isAnonymous?"Google oturumu hazır. Ücretsiz bağlantı kontrolünü başlatabilirsiniz.":"Hesap sahibinin Google hesabıyla giriş yapın.");});
  login.addEventListener("click",async()=>{try{const provider=new firebase.auth.GoogleAuthProvider();provider.setCustomParameters({prompt:"select_account"});await auth.signInWithPopup(provider);}catch{tell("Google girişi tamamlanamadı. ARENA hesabınızla yeniden deneyin.");}});
  check.addEventListener("click",async()=>{
   if(busy||!user||user.isAnonymous)return;
   const u=user,e=epoch;busy=true;repaint();tell("Google bağlantısı kontrol ediliyor…");
   try{
    const token=await u.getIdToken(true);if(e!==epoch||auth.currentUser?.uid!==u.uid)return;
    const r=await fetch(target,{method:"GET",headers:{Authorization:"Bearer "+token},redirect:"error",cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(60000)});
    if(e!==epoch||auth.currentUser?.uid!==u.uid)return;
    if(!r.ok){tell(r.status===429?"Kısa süre sonra tekrar deneyin. Ödeme kapalı.":"Bağlantı denetimi kapalı veya bu hesap yetkili değil. Ödeme kapalı.");return;}
    const d=await r.json();if(e!==epoch||auth.currentUser?.uid!==u.uid)return;
    if(d.checkoutEnabled!==false||typeof d.oauth!=="boolean"||typeof d.publisher!=="boolean"||!Number.isInteger(d.publisherStatus)){tell("Denetim sonucu doğrulanamadı. Ödeme kapalı.");return;}
    if(d.ok===true&&d.oauth===true&&d.publisher===true&&d.publisherStatus>=200&&d.publisherStatus<300)tell("Google bağlantısı doğrulandı. Ödeme kapalı.");
    else if(!d.oauth)tell("Google kimlik doğrulaması tamamlanamadı. Ödeme kapalı.");
    else tell("Google Publisher bağlantısı başarısız."+(d.publisherStatus>=200&&d.publisherStatus<=599?" HTTP "+d.publisherStatus+".":"")+" Ödeme kapalı.");
   }catch{if(e===epoch)tell("Bağlantı kontrolü tamamlanamadı. Ödeme kapalı.");}
   finally{busy=false;repaint();}
  });
 }catch{tell("ARENA oturumu başlatılamadı. Ödeme kapalı.");}
})();
