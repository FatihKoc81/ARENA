#!/usr/bin/env python3
"""Patch only the owned ARENA native voice guard in exact baseline classes13; no other APK entries."""
import hashlib, pathlib, re, subprocess, sys, tempfile, zipfile
EXPECTED='c98f584521913e8bccc979d0d6681bd01a873733d89d137ee3eb17770f405492'
TOOL='66cf4524a4a45a7f56567d08b2c9b6ec237bcdd78cee69fd4a59c8a0243aeafa'
src,out,jar=map(pathlib.Path,sys.argv[1:4]); src=src.resolve();out=out.resolve();jar=jar.resolve()
assert hashlib.sha256(jar.read_bytes()).hexdigest()==TOOL
def once(s,a,b):
 assert s.count(a)==1,repr(a)
 return s.replace(a,b,1)
def execute(*a):subprocess.run(['java','-jar',str(jar),*map(str,a)],check=True)
def hashfiles(path):return {str(p.relative_to(path)):hashlib.sha256(p.read_bytes()).hexdigest() for p in path.rglob('*.smali')}
with tempfile.TemporaryDirectory(prefix='arena-tr-') as d:
 d=pathlib.Path(d);mini=d/'mini.apk';dec=d/'decoded'
 with zipfile.ZipFile(src) as zi,zipfile.ZipFile(mini,'w') as zo:
  data=zi.read('classes13.dex');assert hashlib.sha256(data).hexdigest()==EXPECTED,'unexpected native DEX lineage'
  for n in ['AndroidManifest.xml','resources.arsc']:zo.writestr(n,zi.read(n))
  zo.writestr('classes.dex',data)
 execute('d','-r','-f',mini,'-o',dec)
 p=dec/'smali/com/fatihkoc/arena/mobile/ArenaSesPlugin.smali'; before=hashfiles(dec/'smali'); original=p.read_text()
 a=original.index('.method public konus(Lcom/getcapacitor/PluginCall;)V');b=original.index('.end method',a)+len('.end method');m=original[a:b]
 # Explicit requested voice: reject wrong locale/uninstalled voice before setVoice and on failure.
 m=once(m,'    invoke-virtual {v5, v6}, Landroid/speech/tts/TextToSpeech;->setVoice(Landroid/speech/tts/Voice;)I\n','''    invoke-static {v6}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->turkceUygun(Landroid/speech/tts/Voice;)Z
    move-result v7
    if-eqz v7, :tr_reject
    invoke-virtual {v5, v6}, Landroid/speech/tts/TextToSpeech;->setVoice(Landroid/speech/tts/Voice;)I
    move-result v7
    if-nez v7, :tr_reject
''')
 # Reject disappeared named voices, rather than select a possibly unrelated default.
 m=once(m,'    if-nez v3, :cond_3\n','    if-nez v3, :cond_3\n    if-nez v1, :tr_reject\n')
 # Locale return matters: negative means unsupported / missing data.
 m=once(m,'    invoke-virtual {v4, v5}, Landroid/speech/tts/TextToSpeech;->setLanguage(Ljava/util/Locale;)I\n','''    invoke-virtual {v4, v5}, Landroid/speech/tts/TextToSpeech;->setLanguage(Ljava/util/Locale;)I
    move-result v4
    if-ltz v4, :tr_reject
''')
 # Check selected current voice immediately before any audible utterance, even when setLanguage reported success.
 m=once(m,'    :cond_3\n    iget-object v4, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->tts:Landroid/speech/tts/TextToSpeech;\n','''    :cond_3
    iget-object v4, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->tts:Landroid/speech/tts/TextToSpeech;
    invoke-virtual {v4}, Landroid/speech/tts/TextToSpeech;->getVoice()Landroid/speech/tts/Voice;
    move-result-object v5
    invoke-static {v5}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->turkceUygun(Landroid/speech/tts/Voice;)Z
    move-result v6
    if-eqz v6, :tr_reject
    if-eqz v1, :tr_ready
    invoke-virtual {v5}, Landroid/speech/tts/Voice;->getName()Ljava/lang/String;
    move-result-object v6
    invoke-virtual {v1, v6}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v7
    if-eqz v7, :tr_reject
    :tr_ready
''')
 # Put reject after normal return, but retain monitor cleanup and catchall region.
 m=once(m,'    :goto_3\n    monitor-exit p0\n','''    :tr_reject
    const-string v4, "TR_VOICE_UNAVAILABLE"
    invoke-virtual {p1, v4}, Lcom/getcapacitor/PluginCall;->reject(Ljava/lang/String;)V
    monitor-exit p0
    return-void

    :goto_3
    monitor-exit p0
''')
 # Avoid misleading F0 cache: measuring a Turkish voice must also check selection; synthesizeToFile never plays.
 helper="""
.method public static turkceUygun(Landroid/speech/tts/Voice;)Z
    .locals 3
    const/4 v0, 0x0
    if-eqz p0, :tr_no
    invoke-virtual {p0}, Landroid/speech/tts/Voice;->getLocale()Ljava/util/Locale;
    move-result-object v1
    if-eqz v1, :tr_no
    invoke-virtual {v1}, Ljava/util/Locale;->getLanguage()Ljava/lang/String;
    move-result-object v1
    const-string v2, "tr"
    invoke-virtual {v2, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-eqz v1, :tr_no
    invoke-virtual {p0}, Landroid/speech/tts/Voice;->getFeatures()Ljava/util/Set;
    move-result-object v1
    if-eqz v1, :tr_yes
    const-string v2, "notInstalled"
    invoke-interface {v1, v2}, Ljava/util/Set;->contains(Ljava/lang/Object;)Z
    move-result v1
    if-nez v1, :tr_no
    :tr_yes
    const/4 v0, 0x1
    :tr_no
    return v0
.end method
"""
 new=original[:a]+m+original[b:]+helper;p.write_text(new)
 after=hashfiles(dec/'smali');assert set(before)==set(after)
 assert [k for k in before if before[k]!=after[k]]==['com/fatihkoc/arena/mobile/ArenaSesPlugin.smali']
 execute('b',dec,'-o',d/'rebuilt.apk')
 with zipfile.ZipFile(d/'rebuilt.apk') as z:out.write_bytes(z.read('classes.dex'))
 # Decode the result again; ensure class set and all unrelated method text are identical (debug line labels can be renumbered).
 with zipfile.ZipFile(d/'check.apk','w') as z: 
  with zipfile.ZipFile(src) as zi:
   for n in ['AndroidManifest.xml','resources.arsc']:z.writestr(n,zi.read(n))
  z.writestr('classes.dex',out.read_bytes())
 execute('d','-r','-f',d/'check.apk','-o',d/'checked')
 assert set(hashfiles(d/'checked/smali'))==set(before)
 verify=(d/'checked/smali/com/fatihkoc/arena/mobile/ArenaSesPlugin.smali').read_text()
 assert 'TR_VOICE_UNAVAILABLE' in verify and 'turkceUygun' in verify and '->getVoice()' in verify
 print('PASS exact baseline DEX guard; unchanged class set; patched DEX SHA256',hashlib.sha256(out.read_bytes()).hexdigest())

