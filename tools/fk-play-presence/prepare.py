import sys,zipfile,hashlib,shutil,re,json
from pathlib import Path
root=Path('android/app/src/main/assets')
native=Path('android/app/src/main/java/com/fatihkoc/arena/mobile')
tools=Path('tools/fk-play-presence')
base=Path(sys.argv[1]); assert hashlib.sha256(base.read_bytes()).hexdigest()=='3f539708a540baeb2a7c73466d5adc418f6541f8f2751289718da78a0aab8edc'
def once(s,a,b):
 assert s.count(a)==1,(a,s.count(a))
 return s.replace(a,b)
with zipfile.ZipFile(base) as z:
 shutil.rmtree(root/'public')
 for n in z.namelist():
  if n.startswith('base/assets/public/') and not n.endswith('/'):
   p=root/n.removeprefix('base/assets/');p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(z.read(n))
 for n in ['capacitor.config.json','capacitor.plugins.json','native-bridge.js']:
  (root/n).write_bytes(z.read('base/assets/'+n))
 p=root/'public'
 # The previous release's native sample gate intentionally remains old-version restricted; no ad/reward change.
 for n in ['index.html','arena-closed-1457.html']:
  f=p/n;s=f.read_text();assert s.count('arenaBuild=1463')>0
  f.write_text(s.replace('arenaBuild=1463','arenaBuild=1464').replace('arena-owner-boot-1457.js?v=1463','arena-owner-boot-1457.js?v=1464').replace('arena-render-quality.js?v=1463','arena-render-quality.js?v=1464'))
 f=p/'arena-owner-boot-1457.js';f.write_text(once(f.read_text(),"build:1463,version:'1.0.304-closed-test'","build:1464,version:'1.0.305-closed-test'"))
 f=p/'sw.js';f.write_text(once(f.read_text(),'arena-render1463','arena-presence1464'))
 f=p/'arena-gamepad-settings.js';s=f.read_text()
 old="add('render','Oyun çözünürlüğü',({low:'Düşük',medium:'Orta',high:'Yüksek'})[window.ArenaRenderQuality.get()],()=>{page='render';draw()})"
 new=old+";add('fkPlayPresence','Anonim kullanım ölçümü','İsteğe bağlı · Varsayılan kapalı',async()=>{const f=window.Capacitor?.Plugins?.FkPlayPresence;try{if(!f||!(await f.available()).available){alert('Kullanım ölçümü bu sürümde etkin değil.');return}await f.show()}catch(_){alert('Kullanım ölçümü açılamadı.')}})"
 f.write_text(once(s,old,new))
 assert (p/'ads.js').read_bytes()==z.read('base/assets/public/ads.js')
 # No test binary/web assets, no other game/account/billing change.
 changed={n for n in z.namelist() if n.startswith('base/assets/public/') and not n.endswith('/') and (root/n.removeprefix('base/assets/')).read_bytes()!=z.read(n)}
 assert changed=={'base/assets/public/'+n for n in ['index.html','arena-closed-1457.html','arena-owner-boot-1457.js','sw.js','arena-gamepad-settings.js']}
# Add isolated named SDK; preserve existing default FirebaseApp and native consent/billing plugins.
g=Path('android/app/build.gradle');r=Path('android/build.gradle')
x=r.read_text()
assert 'dependencies {' in x
if 'org.jetbrains.kotlin:kotlin-gradle-plugin:' in x:x=re.sub(r'org.jetbrains.kotlin:kotlin-gradle-plugin:[0-9.]+','org.jetbrains.kotlin:kotlin-gradle-plugin:2.4.0',x)
else:x=x.replace('dependencies {',"dependencies {\n        classpath 'org.jetbrains.kotlin:kotlin-gradle-plugin:2.4.0'",1)
r.write_text(x)
s=g.read_text();s=re.sub(r'versionCode\s+\d+','versionCode 1464',s,count=1);s=re.sub(r'versionName\s+"[^"]+"','versionName "1.0.305-closed-test"',s,count=1)
s+="\napply plugin: 'kotlin-android'\nandroid { kotlinOptions { jvmTarget = '17' }; compileOptions { sourceCompatibility JavaVersion.VERSION_17; targetCompatibility JavaVersion.VERSION_17 } }\ndependencies { implementation 'com.google.firebase:firebase-auth:24.0.1'; implementation 'com.google.firebase:firebase-database:22.0.0'; implementation 'com.google.firebase:firebase-appcheck-playintegrity:19.0.0'; implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0' }\n"
g.write_text(s)
m=Path('android/app/src/main/AndroidManifest.xml');v=m.read_text();assert 'REQUEST_INSTALL_PACKAGES' not in v
v=once(v,'<application','<application android:name="com.fatihkoc.arena.mobile.FkPlayPresenceApplication"');m.write_text(v)
main=native/'MainActivity.java';s=main.read_text();assert 'registerPlugin(ArenaBillingPlugin.class);' in s
main.write_text(once(s,'registerPlugin(ArenaBillingPlugin.class);','registerPlugin(ArenaBillingPlugin.class);\n        registerPlugin(FkPlayPresencePlugin.class);'))
for n in ['FkPlayPresencePlugin.java','FkPlayPresenceApplication.java']:shutil.copyfile(tools/n,native/n)
dest=Path('android/app/src/main/java/com/fk/playpresence');dest.mkdir(parents=True,exist_ok=True)
for n in ['FkPlayPresence.kt','PlayPresenceEngine.kt']:shutil.copyfile(tools/n,dest/n)
# Preserve the production 1462/1463 native Turkish voice fail-closed behavior, from the previously patched method.
tts=native/'ArenaSesPlugin.java';s=tts.read_text();a=s.index('boolean bulundu = false;');b=s.index('tts.setSpeechRate',a)
s=s[:a]+'''                if (ses != null) {
                  boolean found=false;
                  Set<Voice> vs=tts.getVoices();
                  if(vs!=null) for(Voice v:vs) if(v.getName().equals(ses)) {
                    if(!turkceUygun(v)||tts.setVoice(v)!=TextToSpeech.SUCCESS){call.reject("TR_VOICE_UNAVAILABLE");return;}
                    found=true;break;
                  }
                  if(!found){call.reject("TR_VOICE_UNAVAILABLE");return;}
                }else if(tts.setLanguage(new Locale("tr","TR"))<0){call.reject("TR_VOICE_UNAVAILABLE");return;}
                Voice current=tts.getVoice();
                if(!turkceUygun(current)||(ses!=null&&!ses.equals(current.getName()))){call.reject("TR_VOICE_UNAVAILABLE");return;}
'''+s[b:]
s=s.replace('@PluginMethod public void dur(PluginCall call) {','''            public static boolean turkceUygun(Voice v) { return v!=null&&v.getLocale()!=null&&"tr".equals(v.getLocale().getLanguage())&&(v.getFeatures()==null||!v.getFeatures().contains("notInstalled")); }

            @PluginMethod public void dur(PluginCall call) {''')
assert 'public static boolean turkceUygun' in s;tts.write_text(s)
print('PASS exact 1463 public assets copied; only version/cache/optional measurement UI changed. Native source rebuilt from verified 1457 generation + equivalent Turkish protection.')
