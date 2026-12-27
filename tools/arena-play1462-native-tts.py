from pathlib import Path
import hashlib, re, sys
p=Path(sys.argv[1]);d=p/'smali/com/fatihkoc/arena/mobile'
def once(s,a,b):
 assert s.count(a)==1,repr(a)
 return s.replace(a,b,1)
tts=d/'ArenaSesPlugin.smali'; ads=d/'ArenaClosedDemoAdsPlugin.smali'
before={str(x.relative_to(p)):hashlib.sha256(x.read_bytes()).hexdigest() for x in (p/'smali').rglob('*.smali')}
s=tts.read_text();a=s.index('.method public konus(');b=s.index('.end method',a)+len('.end method');m=s[a:b]
assert 'TR_VOICE_UNAVAILABLE' not in s and 'turkceUygun' not in s
m=once(m,'    .locals 6\n','    .locals 7\n')
m=once(m,'    monitor-enter p0\n','    move-object v6, v1\n\n    monitor-enter p0\n')
m=once(m,'    invoke-virtual {v1, v4}, Landroid/speech/tts/TextToSpeech;->setVoice(Landroid/speech/tts/Voice;)I\n','''    invoke-static {v4}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->turkceUygun(Landroid/speech/tts/Voice;)Z
    move-result v5
    if-eqz v5, :tr_reject
    invoke-virtual {v1, v4}, Landroid/speech/tts/TextToSpeech;->setVoice(Landroid/speech/tts/Voice;)I
    move-result v5
    if-nez v5, :tr_reject
''')
m=once(m,'    :cond_2\n    iget-object v1, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->tts:Landroid/speech/tts/TextToSpeech;\n','''    :cond_2
    if-nez v6, :tr_reject
    iget-object v1, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->tts:Landroid/speech/tts/TextToSpeech;
''')
m=once(m,'    invoke-virtual {v1, v3}, Landroid/speech/tts/TextToSpeech;->setLanguage(Ljava/util/Locale;)I\n','''    invoke-virtual {v1, v3}, Landroid/speech/tts/TextToSpeech;->setLanguage(Ljava/util/Locale;)I
    move-result v5
    if-ltz v5, :tr_reject
''')
m=once(m,'    :goto_0\n    iget-object v1, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->tts:Landroid/speech/tts/TextToSpeech;\n','''    :goto_0
    iget-object v1, p0, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->tts:Landroid/speech/tts/TextToSpeech;
    invoke-virtual {v1}, Landroid/speech/tts/TextToSpeech;->getVoice()Landroid/speech/tts/Voice;
    move-result-object v3
    invoke-static {v3}, Lcom/fatihkoc/arena/mobile/ArenaSesPlugin;->turkceUygun(Landroid/speech/tts/Voice;)Z
    move-result v5
    if-eqz v5, :tr_reject
    if-eqz v6, :tr_ready
    invoke-virtual {v3}, Landroid/speech/tts/Voice;->getName()Ljava/lang/String;
    move-result-object v4
    invoke-virtual {v6, v4}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v5
    if-eqz v5, :tr_reject
    :tr_ready
''')
m=once(m,'    :goto_2\n    monitor-exit p0\n','''    :tr_reject
    const-string v0, "TR_VOICE_UNAVAILABLE"
    invoke-virtual {p1, v0}, Lcom/getcapacitor/PluginCall;->reject(Ljava/lang/String;)V
    monitor-exit p0
    return-void

    :goto_2
    monitor-exit p0
''')
helper="\n.method public static turkceUygun(Landroid/speech/tts/Voice;)Z\n    .locals 3\n    const/4 v0, 0x0\n    if-eqz p0, :tr_no\n    invoke-virtual {p0}, Landroid/speech/tts/Voice;->getLocale()Ljava/util/Locale;\n    move-result-object v1\n    if-eqz v1, :tr_no\n    invoke-virtual {v1}, Ljava/util/Locale;->getLanguage()Ljava/lang/String;\n    move-result-object v1\n    const-string v2, \"tr\"\n    invoke-virtual {v2, v1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z\n    move-result v1\n    if-eqz v1, :tr_no\n    invoke-virtual {p0}, Landroid/speech/tts/Voice;->getFeatures()Ljava/util/Set;\n    move-result-object v1\n    if-eqz v1, :tr_yes\n    const-string v2, \"notInstalled\"\n    invoke-interface {v1, v2}, Ljava/util/Set;->contains(Ljava/lang/Object;)Z\n    move-result v1\n    if-nez v1, :tr_no\n    :tr_yes\n    const/4 v0, 0x1\n    :tr_no\n    return v0\n.end method\n"
assert helper.startswith('\n.method public static turkceUygun')
tts.write_text(s[:a]+m+s[b:]+helper)
old=ads.read_text();new=once(old,'    const-wide/16 v4, 0x5b5\n','    const-wide/16 v4, 0x5b6\n');new=once(new,'    const-string v2, "1.0.302-closed-test"\n','    const-string v2, "1.0.303-closed-test"\n')
ads.write_text(new)
after={str(x.relative_to(p)):hashlib.sha256(x.read_bytes()).hexdigest() for x in (p/'smali').rglob('*.smali')}
assert set(before)==set(after)
assert {x for x in before if before[x]!=after[x]}=={str(tts.relative_to(p)),str(ads.relative_to(p))}
print('PASS only two classes and narrow TTS function/version-gate literals changed')
