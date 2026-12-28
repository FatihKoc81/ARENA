#!/usr/bin/env bash
set -euo pipefail
pkg=com.fatihkoc.arena.mediationlab
mkdir -p evidence
adb shell cmd connectivity airplane-mode enable || true
adb shell svc wifi disable
adb shell svc data disable
adb shell wm size 1080x2400
adb shell wm density 440
adb install -r tools/arena-mediation-lab/app/build/outputs/apk/debug/app-debug.apk
adb shell pm clear "$pkg"
adb logcat -c
adb shell am start -W -n "$pkg/.LabActivity"
sleep 4
adb shell uiautomator dump /sdcard/lab.xml >/dev/null
adb pull /sdcard/lab.xml evidence/lab-initial.xml
adb exec-out screencap -p > evidence/lab-initial.png
python - <<'PY'
import xml.etree.ElementTree as E
r=E.parse('evidence/lab-initial.xml')
s='\n'.join(n.get('text','') for n in r.iter('node'))
assert 'AdMob SDK: 25.6.0' in s,s
assert 'Unity SDK: 4.22.0' in s,s
assert 'Unity adapter (API): 4.22.0' in s,s
assert 'Unity test modu: AÇIK' in s,s
assert 'UMP reklam izni: YOK' in s and 'Örnek yükleme çağrısı: 0' in s,s
n=next(n for n in r.iter('node') if 'Google örnek reklamı yükle' in n.get('text',''))
import re,subprocess
x1,y1,x2,y2=map(int,re.findall(r'\d+',n.get('bounds')))
subprocess.run(['adb','shell','input','tap',str((x1+x2)//2),str((y1+y2)//2)],check=True)
PY
sleep 2
adb shell uiautomator dump /sdcard/lab.xml >/dev/null
adb pull /sdcard/lab.xml evidence/lab-blocked.xml
adb exec-out screencap -p > evidence/lab-blocked.png
adb logcat -d -s ArenaUnityLab:I AndroidRuntime:E > evidence/lab.log
grep -F 'ENGELLENDİ: UMP izni ve Unity test modu gerekli.' evidence/lab-blocked.xml
grep -F 'Örnek yükleme çağrısı: 0' evidence/lab-blocked.xml
grep -F 'Unity başlatıldı: HAYIR' evidence/lab-blocked.xml
grep -F 'GMA başlatıldı: HAYIR' evidence/lab-blocked.xml
! grep -F 'FATAL EXCEPTION' evidence/lab.log
echo "PASS actual Android lab SDK versions, Unity test flag, no network ad load before consent; no click/show/reward."
