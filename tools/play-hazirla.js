// Google Play (AAB) hazırlığı. android.yml'de "play" seçilince, APK adımlarından sonra çalışır.
// APK güncelleyicisini çıkarır (Play kendi dışında güncellemeye izin vermez), hedef sürümü Android 16 (API 36) yapar.
const fs = require("fs"), path = require("path");
const oku = f => fs.readFileSync(f, "utf8"), yaz = (f, s) => fs.writeFileSync(f, s);
function degis(f, kural, yeni) {
  const s = oku(f), y = s.replace(kural, yeni);
  if (y === s) throw new Error(f + " içinde bulunamadı: " + kural);
  yaz(f, y);
}
const id = JSON.parse(oku("capacitor.config.json")).appId;

// 1) Web: Play işareti (guncelleme.js, ekonomi.js, menu.js, hesap.js bunu okur)
const WEB = "android/app/src/main/assets/public";
degis(WEB + "/index.html", /<head>/i, "<head>\n<script>window.ARENA_PLAY=true;</script>");
fs.rmSync(WEB + "/worker.js", { force: true });

// 2) Yerel APK güncelleyicisi
const SRC = "android/app/src/main/java/" + id.split(".").join("/");
for (const f of ["ArenaUpdaterPlugin", "ArenaDownloadReceiver", "ArenaInstallActivity", "ArenaUpdateProvider"]) fs.rmSync(path.join(SRC, f + ".java"));
fs.rmSync("android/app/src/main/res/xml/arena_update_paths.xml");
degis(SRC + "/MainActivity.java", /import [\w.]+\.ArenaUpdaterPlugin;\n/, "");
degis(SRC + "/MainActivity.java", /\s*registerPlugin\(ArenaUpdaterPlugin\.class\);/, "");
const MF = "android/app/src/main/AndroidManifest.xml";
degis(MF, /\s*<uses-permission android:name="android\.permission\.REQUEST_INSTALL_PACKAGES"\/>/, "");
degis(MF, /\s*<receiver android:name="\.ArenaDownloadReceiver"[\s\S]*?<\/receiver>/, "");
degis(MF, /\s*<activity android:name="\.ArenaInstallActivity"[^>]*\/>/, "");
degis(MF, /\s*<provider android:name="\.ArenaUpdateProvider"[\s\S]*?<\/provider>/, "");
// API 36'da geri tuşu eski yolla gelmez; mevcut geri tuşu davranışı korunsun
degis(MF, /<application/, '<application android:enableOnBackInvokedCallback="false"');

// 3) Android 16 (API 36) ve onu destekleyen derleme araçları
degis("android/variables.gradle", /compileSdkVersion = \d+/, "compileSdkVersion = 36");
// Play otomatik koruma (automatic protection) en az API 24 ister; APK sürümü 23'te kalır
degis("android/variables.gradle", /minSdkVersion = \d+/, "minSdkVersion = 24");
degis("android/variables.gradle", /targetSdkVersion = \d+/, "targetSdkVersion = 36");
degis("android/build.gradle", /com\.android\.tools\.build:gradle:[\d.]+/, "com.android.tools.build:gradle:8.9.1");
degis("android/gradle/wrapper/gradle-wrapper.properties", /gradle-[\d.]+-(all|bin)\.zip/, "gradle-8.11.1-bin.zip");
yaz("android/app/build.gradle", oku("android/app/build.gradle") + "\nandroid { lint { checkReleaseBuilds false } }\n");
// Billing client readiness. Both checkout build gates default OFF; no flag is changed by this script.
if (id !== "com.fatihkoc.arena.mobile") throw Error("Unexpected ARENA Play package");
if (!oku(MF).includes('com.android.vending.BILLING')) degis(MF, /<application/, '<uses-permission android:name="com.android.vending.BILLING" />\n<application');
fs.copyFileSync("tools/ArenaBillingPlugin.java",path.join(SRC,"ArenaBillingPlugin.java"));
degis(SRC + "/MainActivity.java", /super\.onCreate\(savedInstanceState\);/, "registerPlugin(ArenaBillingPlugin.class);\n        super.onCreate(savedInstanceState);");
yaz("android/app/build.gradle", oku("android/app/build.gradle") + "\ndependencies { implementation 'com.android.billingclient:billing:8.0.0' }\n");
degis(WEB + "/index.html", /<\/head>/i, '<script src="arena-solo-market.js"></script><script src="arena-billing-license.js"></script></head>');
// Preserve verified Play1442 demo-only consent behavior; normal APK ads.js is untouched.
fs.copyFileSync("tools/arena-play-ads.js",WEB+"/ads.js");
require("./arena-ad-consent-install.cjs");
console.log("Play sürümü hazır:", id);
