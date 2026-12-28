#!/usr/bin/env python3
"""Only add store navigation and device-local preferred Google TTS engine to exact ARENA native voice plugin."""
import hashlib, pathlib, subprocess, sys, tempfile, zipfile
EXPECTED='aac05104b9bd5f66b3ec312d10aac49c99bddb9110ac9dfb822550792f7de659'
TOOL='66cf4524a4a45a7f56567d08b2c9b6ec237bcdd78cee69fd4a59c8a0243aeafa'
src,out,jar=map(pathlib.Path,sys.argv[1:4]);src=src.resolve();out=out.resolve();jar=jar.resolve()
assert hashlib.sha256(jar.read_bytes()).hexdigest()==TOOL
def once(s,a,b):
 assert s.count(a)==1,repr(a);return s.replace(a,b,1)
def execute(*a):subprocess.run(['java','-jar',str(jar),*map(str,a)],check=True)
def hashes(p):return {str(x.relative_to(p)):hashlib.sha256(x.read_bytes()).hexdigest() for x in p.rglob('*.smali')}
with tempfile.TemporaryDirectory(prefix='arena316-') as tmp:
 d=pathlib.Path(tmp);mini=d/'mini.apk';dec=d/'decoded'
 with zipfile.ZipFile(src) as zi,zipfile.ZipFile(mini,'w') as zo:
  data=zi.read('classes13.dex');assert hashlib.sha256(data).hexdigest()==EXPECTED
  for n in ['AndroidManifest.xml','resources.arsc']:zo.writestr(n,zi.read(n))
  zo.writestr('classes.dex',data)
 execute('d','-r','-f',mini,'-o',dec)
 p=dec/'smali/com/fatihkoc/arena/mobile/ArenaSesPlugin.smali';before=hashes(dec/'smali');original=p.read_text()
 s=once(original,'.field private tts:Landroid/speech/tts/TextToSpeech;','.field private tts:Landroid/speech/tts/TextToSpeech;\n\n.field private volatile secilenMotor:Ljava/lang/String;')
 a=s.index('.method public load()V');b=s.index('.end method',a)+len('.end method')
 m=s[a:b];m=once(m,'.locals 3','.locals 4')
 m=once(m,'    invoke-direct {v0, v1, v2}, Landroid/speech/tts/TextToSpeech;-><init>(Landroid/content/Context;Landroid/speech/tts/TextToSpeech$OnInitListener;)V','''    invoke-static {v1}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->googleMotorVar(Landroid/content/Context;)Z
    move-result v3
    if-eqz v3, :device_default
    const-string v3, "com.google.android.tts"
    goto :engine_ready
    :device_default
    const/4 v3, 0x0
    :engine_ready
    iput-object v3, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->secilenMotor:Ljava/lang/String;
    invoke-direct {v0, v1, v2, v3}, Landroid/speech/tts/TextToSpeech;-><init>(Landroid/content/Context;Landroid/speech/tts/TextToSpeech$OnInitListener;Ljava/lang/String;)V''')
 s=s[:a]+m+s[b:]
 a=s.index('.method private synthetic lambda$load$0(I)V');b=s.index('.end method',a)+len('.end method')
 m=s[a:b];m=once(m,'.locals 3','.locals 5')
 m=once(m,'    new-instance v2, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin$1;','''    new-instance v2, Ljava/util/Locale;
    const-string v3, "tr"
    const-string v4, "TR"
    invoke-direct {v2, v3, v4}, Ljava/util/Locale;-><init>(Ljava/lang/String;Ljava/lang/String;)V
    :try_start_tr_init
    invoke-virtual {v1, v2}, Landroid/speech/tts/TextToSpeech;->setLanguage(Ljava/util/Locale;)I
    :try_end_tr_init
    .catch Ljava/lang/Exception; {:try_start_tr_init .. :try_end_tr_init} :tr_init_error
    goto :tr_init_listener
    :tr_init_error
    move-exception v2
    :tr_init_listener
    new-instance v2, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin$1;''')
 s=s[:a]+m+s[b:]
 helpers="""
.method public static googleMotorVar(Landroid/content/Context;)Z
    .locals 4
    const/4 v0, 0x0
    :try_start_google
    new-instance v1, Landroid/content/Intent;
    const-string v2, "android.intent.action.TTS_SERVICE"
    invoke-direct {v1, v2}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V
    const-string v2, "com.google.android.tts"
    invoke-virtual {v1, v2}, Landroid/content/Intent;->setPackage(Ljava/lang/String;)Landroid/content/Intent;
    invoke-virtual {p0}, Landroid/content/Context;->getPackageManager()Landroid/content/pm/PackageManager;
    move-result-object v2
    invoke-virtual {v2, v1, v0}, Landroid/content/pm/PackageManager;->queryIntentServices(Landroid/content/Intent;I)Ljava/util/List;
    move-result-object v3
    if-eqz v3, :google_done
    invoke-interface {v3}, Ljava/util/List;->isEmpty()Z
    move-result v3
    if-nez v3, :google_done
    const/4 v0, 0x1
    :try_end_google
    .catch Ljava/lang/Exception; {:try_start_google .. :try_end_google} :google_fail
    goto :google_done
    :google_fail
    move-exception v1
    :google_done
    return v0
.end method

.method public static magazaIntent(Z)Landroid/content/Intent;
    .locals 4
    if-eqz p0, :web_url
    const-string v0, "market://details?id=com.google.android.tts"
    goto :make_intent
    :web_url
    const-string v0, "https://play.google.com/store/apps/details?id=com.google.android.tts"
    :make_intent
    invoke-static {v0}, Landroid/net/Uri;->parse(Ljava/lang/String;)Landroid/net/Uri;
    move-result-object v1
    new-instance v2, Landroid/content/Intent;
    const-string v3, "android.intent.action.VIEW"
    invoke-direct {v2, v3, v1}, Landroid/content/Intent;-><init>(Ljava/lang/String;Landroid/net/Uri;)V
    if-eqz p0, :flags
    const-string v3, "com.android.vending"
    invoke-virtual {v2, v3}, Landroid/content/Intent;->setPackage(Ljava/lang/String;)Landroid/content/Intent;
    :flags
    const/high16 v3, 0x10000000
    invoke-virtual {v2, v3}, Landroid/content/Intent;->addFlags(I)Landroid/content/Intent;
    return-object v2
.end method

.method public paketiAc(Lcom/getcapacitor/PluginCall;)V
    .locals 3
    .annotation runtime Lcom/getcapacitor/PluginMethod;
    .end annotation
    :try_start_market
    const/4 v0, 0x1
    invoke-static {v0}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->magazaIntent(Z)Landroid/content/Intent;
    move-result-object v1
    invoke-virtual {p0}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->getContext()Landroid/content/Context;
    move-result-object v2
    invoke-virtual {v2, v1}, Landroid/content/Context;->startActivity(Landroid/content/Intent;)V
    :try_end_market
    .catch Ljava/lang/Exception; {:try_start_market .. :try_end_market} :fallback_web
    goto :opened
    :fallback_web
    move-exception v0
    :try_start_web
    const/4 v0, 0x0
    invoke-static {v0}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->magazaIntent(Z)Landroid/content/Intent;
    move-result-object v1
    invoke-virtual {p0}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->getContext()Landroid/content/Context;
    move-result-object v2
    invoke-virtual {v2, v1}, Landroid/content/Context;->startActivity(Landroid/content/Intent;)V
    :try_end_web
    .catch Ljava/lang/Exception; {:try_start_web .. :try_end_web} :unavailable
    :opened
    invoke-virtual {p1}, Lcom/getcapacitor/PluginCall;->resolve()V
    return-void
    :unavailable
    move-exception v0
    const-string v0, "STORE_UNAVAILABLE"
    invoke-virtual {p1, v0}, Lcom/getcapacitor/PluginCall;->reject(Ljava/lang/String;)V
    return-void
.end method

.method public yenile(Lcom/getcapacitor/PluginCall;)V
    .locals 4
    .annotation runtime Lcom/getcapacitor/PluginMethod;
    .end annotation
    iget-boolean v0, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->baslatildi:Z
    if-eqz v0, :list_voices
    :restart_engine
    const/4 v0, 0x0
    iput-boolean v0, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->hazir:Z
    iput-boolean v0, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->baslatildi:Z
    :try_start_restart
    iget-object v2, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->tts:Landroid/speech/tts/TextToSpeech;
    if-eqz v2, :new_engine
    invoke-virtual {v2}, Landroid/speech/tts/TextToSpeech;->stop()I
    invoke-virtual {v2}, Landroid/speech/tts/TextToSpeech;->shutdown()V
    :new_engine
    invoke-virtual {p0}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->load()V
    :try_end_restart
    .catch Ljava/lang/Exception; {:try_start_restart .. :try_end_restart} :restart_error
    :list_voices
    invoke-virtual {p0, p1}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->sesler(Lcom/getcapacitor/PluginCall;)V
    return-void
    :restart_error
    move-exception v3
    const/4 v0, 0x1
    iput-boolean v0, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->baslatildi:Z
    const-string v3, "Ses motoru acilamadi."
    invoke-virtual {p1, v3}, Lcom/getcapacitor/PluginCall;->reject(Ljava/lang/String;)V
    return-void
.end method
"""
 # Preserve strict konus/turkceUygun and every existing method except load and its initialization callback verbatim.
 new=s+helpers
 for name in ['konus','turkceUygun']:
  import re
  f=lambda x:re.search(r'(?ms)^\.method [^\n]* '+name+r'\([^\n]*\n.*?^\.end method',x).group()
  assert f(original)==f(new)
 p.write_text(new);after=hashes(dec/'smali')
 assert set(before)==set(after) and [k for k in before if before[k]!=after[k]]==['com/fatihkoc/arena/mobile/ArenaSesPlugin.smali']
 execute('b',dec,'-o',d/'rebuilt.apk')
 with zipfile.ZipFile(d/'rebuilt.apk') as z:out.write_bytes(z.read('classes.dex'))
 print('PASS only ArenaSesPlugin engine selection and external store navigation patch; strict native speech methods byte-identical as smali; DEX SHA256',hashlib.sha256(out.read_bytes()).hexdigest())
