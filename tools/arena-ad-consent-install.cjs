'use strict';
// Run after cap sync and after other MainActivity setup, before packaging demo APK/AAB.
// Intentionally demo only; does not alter any repository source config or store listing.
const fs = require('node:fs');
const path = require('node:path');
const id = require('../capacitor.config.json').appId;
if (id !== 'com.fatihkoc.arena.mobile') throw new Error('Unexpected Android Java namespace');
const dir = path.join('android','app','src','main','java',...id.split('.'));
const main = path.join(dir,'MainActivity.java');
const manifest = 'android/app/src/main/AndroidManifest.xml', gradle = 'android/app/build.gradle';
const demo = 'ca-app-pub-3940256099942544~3347511713';
let m = fs.readFileSync(main,'utf8'), g=fs.readFileSync(gradle,'utf8'), x=fs.readFileSync(manifest,'utf8');
const src=fs.readFileSync(path.join(__dirname,'ArenaAdConsentPlugin.java'),'utf8');
if (!m.includes('registerPlugin(ArenaAdConsentPlugin.class)')) {
  const mark='super.onCreate(savedInstanceState);';
  if (!m.includes(mark)) throw new Error('Missing MainActivity.onCreate bridge registration point');
  m=m.replace(mark,'registerPlugin(ArenaAdConsentPlugin.class);\n        '+mark);
}
if (!g.includes('com.google.android.ump:user-messaging-platform:')) {
  if (!/dependencies\s*\{/.test(g)) throw new Error('Gradle dependencies block missing');
  g=g.replace(/dependencies\s*\{/, "$&\n    implementation 'com.google.android.ump:user-messaging-platform:2.2.0'");
}
const appIdTag=/<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value="[^"]+"\s*\/>/g;
const matches=x.match(appIdTag) || [];
if (matches.length!==1) throw new Error('Expected exactly one AdMob APPLICATION_ID meta-data tag');
x=x.replace(appIdTag,'<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="'+demo+'"/>');
fs.writeFileSync(path.join(dir,'ArenaAdConsentPlugin.java'),src);
fs.writeFileSync(main,m);fs.writeFileSync(gradle,g);fs.writeFileSync(manifest,x);
console.log('ARENA demo AdMob App ID and fail-closed UMP bridge installed.');
