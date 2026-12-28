#!/usr/bin/env python3
"""Patch only MainActivity's controller dispatch/lifecycle and add a small native bridge.
Usage: python ... Base319.apk output.dex apktool.jar android.jar /path/to/d8 helper.java
Requires Java 17 javac. The exact base classes13 and apktool jar are pinned in this script.
"""
from pathlib import Path
from hashlib import sha256
import subprocess, tempfile, sys, zipfile, os, re, shutil

EXPECTED='9a5a5c247e02d40e8b289eb4f33d658e054f6cd01a30847156525bbb987b31a0'
APK_SHA='a9e24a80418e0ae9f88f05ff82e388f8eccffa02707dff25ede96cc4596e23c3'
TOOL='66cf4524a4a45a7f56567d08b2c9b6ec237bcdd78cee69fd4a59c8a0243aeafa'
src,out,apktool,android,d8,helper=map(lambda x:Path(x).resolve(),sys.argv[1:7])
assert sha256(src.read_bytes()).hexdigest()==APK_SHA,"wrong immutable Test319"
assert sha256(apktool.read_bytes()).hexdigest()==TOOL,"wrong apktool version"
def once(s,a,b):
    assert s.count(a)==1,repr(a);return s.replace(a,b,1)
def run(*a):subprocess.run(list(map(str,a)),check=True)
def apkt(*a):run('java','-jar',apktool,*a)
def hashes(p):return {str(x.relative_to(p)):sha256(x.read_bytes()).hexdigest() for x in p.rglob('*.smali')}
def method(s,name):
    m=re.search(r'(?ms)^\.method [^\n]* '+re.escape(name)+r'\([^\n]*\n.*?^\.end method',s)
    assert m,name
    return m.group()
def build_mini(base,manifest,resources,dex):
    with zipfile.ZipFile(base,'w') as z:
        z.writestr('AndroidManifest.xml',manifest)
        z.writestr('resources.arsc',resources)
        z.writestr('classes.dex',dex)
methods="""

# Native controller dispatch. Android sends BUTTON_* keys to Activity even when
# WebView Gamepad API only registers joystick axes. Preserve normal system keys.
.method public dispatchKeyEvent(Landroid/view/KeyEvent;)Z
    .locals 1
    invoke-static {p0, p1}, Lcom/fatihkoc/arena/mobile/ArenaNativePadBridge;->key(Landroid/app/Activity;Landroid/view/KeyEvent;)Z
    move-result v0
    if-eqz v0, :normal
    return v0
    :normal
    invoke-super {p0, p1}, Lcom/getcapacitor/BridgeActivity;->dispatchKeyEvent(Landroid/view/KeyEvent;)Z
    move-result v0
    return v0
.end method

.method public dispatchGenericMotionEvent(Landroid/view/MotionEvent;)Z
    .locals 1
    invoke-static {p0, p1}, Lcom/fatihkoc/arena/mobile/ArenaNativePadBridge;->motion(Landroid/app/Activity;Landroid/view/MotionEvent;)Z
    move-result v0
    if-eqz v0, :normal
    return v0
    :normal
    invoke-super {p0, p1}, Lcom/getcapacitor/BridgeActivity;->dispatchGenericMotionEvent(Landroid/view/MotionEvent;)Z
    move-result v0
    return v0
.end method

.method public onPause()V
    .locals 1
    const/4 v0, 0x0
    invoke-static {p0, v0}, Lcom/fatihkoc/arena/mobile/ArenaNativePadBridge;->focus(Landroid/app/Activity;Z)V
    invoke-super {p0}, Lcom/getcapacitor/BridgeActivity;->onPause()V
    return-void
.end method

.method public onDestroy()V
    .locals 0
    invoke-static {p0}, Lcom/fatihkoc/arena/mobile/ArenaNativePadBridge;->detach(Landroid/app/Activity;)V
    invoke-super {p0}, Lcom/getcapacitor/BridgeActivity;->onDestroy()V
    return-void
.end method
"""
with tempfile.TemporaryDirectory(prefix='arena320-',dir=out.parent) as tmp:
    d=Path(tmp);base=d/'base.apk';decoded=d/'decoded'
    with zipfile.ZipFile(src) as z:
        manifest=z.read('AndroidManifest.xml');resources=z.read('resources.arsc');old=z.read('classes13.dex')
    assert sha256(old).hexdigest()==EXPECTED
    build_mini(base,manifest,resources,old)
    apkt('d','-r','-f',base,'-o',decoded)
    smali=decoded/'smali';p=smali/'com/fatihkoc/arena/mobile/MainActivity.smali'
    before=hashes(smali);original=p.read_text()
    m=method(original,'onCreate')
    new=once(m,'    :goto_0\n    return-void', '''    :goto_0
    :pad_try_start
    invoke-virtual {p0}, Lcom/fatihkoc/arena/mobile/MainActivity;->getBridge()Lcom/getcapacitor/Bridge;
    move-result-object v0
    invoke-virtual {v0}, Lcom/getcapacitor/Bridge;->getWebView()Landroid/webkit/WebView;
    move-result-object v0
    invoke-static {p0, v0}, Lcom/fatihkoc/arena/mobile/ArenaNativePadBridge;->attach(Landroid/app/Activity;Landroid/webkit/WebView;)V
    :pad_try_end
    .catch Ljava/lang/Exception; {:pad_try_start .. :pad_try_end} :pad_catch
    goto :pad_done
    :pad_catch
    move-exception v0
    :pad_done
    return-void''')
    s=once(original,m,new)
    m=method(s,'onWindowFocusChanged')
    new=once(m,'    invoke-super {p0, p1}, Lcom/getcapacitor/BridgeActivity;->onWindowFocusChanged(Z)V','''    invoke-super {p0, p1}, Lcom/getcapacitor/BridgeActivity;->onWindowFocusChanged(Z)V
    invoke-static {p0, p1}, Lcom/fatihkoc/arena/mobile/ArenaNativePadBridge;->focus(Landroid/app/Activity;Z)V''')
    s=once(s,m,new)
    m=method(s,'onResume')
    n=once(m,'.locals 0','.locals 1')
    n=once(n,'    invoke-direct {p0}, Lcom/fatihkoc/arena/mobile/MainActivity;->arenaTamEkran()V','''    invoke-direct {p0}, Lcom/fatihkoc/arena/mobile/MainActivity;->arenaTamEkran()V
    invoke-virtual {p0}, Landroid/app/Activity;->hasWindowFocus()Z
    move-result v0
    invoke-static {p0, v0}, Lcom/fatihkoc/arena/mobile/ArenaNativePadBridge;->focus(Landroid/app/Activity;Z)V''')
    s=once(s,m,n)
    for name in ['dispatchKeyEvent','dispatchGenericMotionEvent','onPause','onDestroy']:
        assert not re.search(r'^\.method [^\n]* '+name+r'\(',original,re.M),name
    s+=methods
    for name in ['arenaTamEkran','arenaTamEkranKur','lambda$arenaTamEkranKur$0','<init>']:
        assert method(original,name)==method(s,name),name
    p.write_text(s)

    cls=d/'compiled';cls.mkdir();dexout=d/'helperdex';dexout.mkdir()
    run('javac','-source','8','-target','8','-cp',android,'-d',cls,helper)
    helperjar=d/'helper.jar'
    with zipfile.ZipFile(helperjar,'w') as z:
        for x in sorted(cls.rglob('*.class')):z.write(x,x.relative_to(cls).as_posix())
    assert any(cls.rglob('ArenaNativePadBridge.class'))
    # D8 launch executable in CI; Java -cp d8.jar fallback supports our local SDK.
    d8cmd=['java','-cp',d8,'com.android.tools.r8.D8'] if d8.suffix=='.jar' else [d8]
    run(*d8cmd,'--release','--min-api','24','--lib',android,'--output',dexout,helperjar)
    assert list(dexout.glob('*.dex'))==[dexout/'classes.dex'],'unexpected helper multidex'
    helperapk=d/'helper.apk';helperdec=d/'helperdec'
    build_mini(helperapk,manifest,resources,(dexout/'classes.dex').read_bytes())
    apkt('d','-r','-f',helperapk,'-o',helperdec)
    added=[]
    for f in (helperdec/'smali').rglob('*.smali'):
        rel=f.relative_to(helperdec/'smali')
        assert str(rel).startswith('com/fatihkoc/arena/mobile/ArenaNativePadBridge'),str(rel)
        target=smali/rel;assert not target.exists()
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(f,target);added.append(str(rel))
    assert len(added)>=2,added
    after=hashes(smali)
    assert set(after)-set(before)==set(added)
    assert [k for k in before if before[k]!=after[k]]==['com/fatihkoc/arena/mobile/MainActivity.smali']
    rebuilt=d/'rebuilt.apk'
    apkt('b',decoded,'-o',rebuilt)
    with zipfile.ZipFile(rebuilt) as z:newdex=z.read('classes.dex')
    out.write_bytes(newdex)
    # Round-trip disassembly verifies class membership and no code changes to
    # previously compiled app-specific classes (including strict TTS/billing).
    verifyapk=d/'verify.apk';verifydec=d/'verifydec'
    build_mini(verifyapk,manifest,resources,newdex)
    apkt('d','-r','-f',verifyapk,'-o',verifydec)
    verified=hashes(verifydec/'smali')
    assert set(verified)==set(after)
    assert all(before[k]==verified[k] for k in before if not k.endswith('/MainActivity.smali')), 'unrelated class changed after assembly'
    check=(verifydec/'smali/com/fatihkoc/arena/mobile/MainActivity.smali').read_text()
    for name in ['dispatchKeyEvent','dispatchGenericMotionEvent','onPause','onDestroy']:
        assert 'ArenaNativePadBridge' in method(check,name),name
    print('PASS native MainActivity only +',len(added),'controller helper classes; TTS, billing and prior classes byte-identical in canonical disassembly')
    print('New classes13.dex SHA256',sha256(newdex).hexdigest())
