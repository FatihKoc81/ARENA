"""Actual APK UI and Android IME; no network or user account. Fail if real IME unavailable."""
import subprocess,time,re,xml.etree.ElementTree as ET,json,os,sys
from pathlib import Path
OUT=Path('native293-qa');OUT.mkdir(exist_ok=True)
ans=json.loads(Path('native293-answers.json').read_text())
PKG='com.fatihkoc.arena.mobile.test'
def adb(*args,check=True): return subprocess.run(['adb',*args],check=check,stdout=subprocess.PIPE,stderr=subprocess.PIPE).stdout.decode(errors='replace')
def snap(name): (OUT/(name+'.png')).write_bytes(subprocess.run(['adb','exec-out','screencap','-p'],check=True,stdout=subprocess.PIPE).stdout)
def dump():
 for _ in range(4):
  try:
   adb('shell','uiautomator','dump','--compressed','/sdcard/arena-qa293.xml');raw=adb('shell','cat','/sdcard/arena-qa293.xml');return ET.fromstring(raw[raw.index('<?xml'):])
  except Exception:time.sleep(.4)
 raise RuntimeError('Android UI tree unavailable')
def label(n):return ' '.join((n.get('text',''),n.get('content-desc',''))).strip()
def rect(n):return tuple(map(int,re.findall(r'\d+',n.get('bounds',''))))
def find(tree,word,exact=False):
 for n in tree.iter('node'):
  s=label(n);r=rect(n)
  if len(r)==4 and r[2]>r[0] and r[3]>r[1] and (s==word if exact else word.lower() in s.lower()):return n
 return None
def tap(n):
 a,b,c,d=rect(n);adb('shell','input','tap',str((a+c)//2),str((b+d)//2))
def wait_find(word,seconds=20,exact=False):
 t=time.time()+seconds
 while time.time()<t:
  q=dump();n=find(q,word,exact)
  if n is not None:return n
  time.sleep(.3)
 snap('failed-'+re.sub(r'[^A-Za-z0-9]','-',word)[:24]);raise RuntimeError('Missing Android UI '+word)
def keyboard_open():
 t=adb('shell','dumpsys','input_method');return bool(re.search(r'(?:mInputShown|mIsInputViewShown|isInputViewShown)\s*=\s*true',t,re.I))
def wait_keyboard(want=True):
 for _ in range(24):
  if keyboard_open()==want:return
  time.sleep(.25)
 snap('ime-failed');raise RuntimeError('Actual Android IME state not verified: expected '+str(want))
def open_game():
 # Offline welcome, if present: use local guest mode only, no Google identity.
 tr=dump();n=find(tr,'Got it',exact=True)
 if n is not None:tap(n);time.sleep(.7);print('Dismissed Android first-run full-screen system tutorial',flush=True);tr=dump()
 elif find(tr,'Viewing full screen') is not None:
  wm=adb('shell','wm','size');w,h=map(int,re.findall(r'(\d+)x(\d+)',wm)[-1]);adb('shell','input','tap',str(int(w*.79)),str(int(h*.244)));time.sleep(.7);tr=dump()
 n=find(tr,'Misafir Olarak Devam Et')
 if n is not None:tap(n);time.sleep(.8)
 for _ in range(8):
  tr=dump();dialog=find(tr,'Got it')
  if dialog is not None:
   tap(dialog);time.sleep(.55);adb('shell','settings','put','secure','immersive_mode_confirmations','confirmed');time.sleep(.7);tr=dump()
  n=find(tr,'LexiLoop',exact=True)
  if n is None:n=find(tr,'LexiLoop')
  if n is not None:tap(n);break
  for text in ('Oyunlar','Bilgi Oyunları'):
   n=find(tr,text)
   if n is not None:tap(n);time.sleep(.3);break
  else:adb('shell','input','swipe','500','1500','500','600','350')
 else:
  snap('missing-lexiloop');print('Visible synthetic emulator accessibility labels:',[label(n) for n in tr.iter('node') if label(n)],flush=True);raise RuntimeError('LexiLoop tile inaccessible')
 snap('lexi-lobby');tap(wait_find('Hemen Oyna'));time.sleep(1);snap('lexi-entered')
 tr=dump();assert find(tr,'28 harf, 240 saniye') is None,'redundant intro still visible'
 field=find(tr,'Cevap',exact=True)
 if field is None:field=find(tr,'Cevap')
 if field is not None:tap(field)
 wait_keyboard(True);wait_find('Cevapla');print('Actual IME open and real LexiLoop game visible',flush=True)
def question(tree):
 for n in tree.iter('node'):
  q=n.get('text','').strip()
  if q in ans:return q
  q=n.get('content-desc','').strip()
  if q in ans:return q
 return None
def game_geom(tree):
 a=find(tree,'Pas',exact=True);b=find(tree,'Cevapla',exact=True);assert a is not None and b is not None
 return rect(a),rect(b)
# Emulator may have hardware-keyboard option; enable actual system soft keyboard.
adb('shell','settings','put','secure','show_ime_with_hard_keyboard','1')
open_game();base=game_geom(dump());snap('lexi-ime-before')
correct=0
for step in range(14):
 tree=dump();q=question(tree)
 if not q:
  snap('native-question-missing');print('Native question labels:',[label(n) for n in tree.iter('node') if label(n)],flush=True);raise RuntimeError('Real question not exposed via Android UI')
 a=ans[q];v=next((x for x in a if re.fullmatch(r'[A-Za-z0-9 ]+',x)),None)
 if v is None:tap(wait_find('Pas',exact=True));continue
 adb('shell','input','text',v.replace(' ','%s'));tap(wait_find('Cevapla',exact=True));time.sleep(.3)
 tree2=dump();assert question(tree2)!=q,'Correct answer did not advance';assert game_geom(tree2)==base,'Card/action bounds moved between genuine questions';wait_keyboard(True);correct+=1
 if correct>=3:break
assert correct>=3,'Need 3 genuine native correct answers';snap('lexi-ime-after');print('Actual Android IME: consecutive answers and fixed Pas/Cevapla bounds',base,flush=True)
# Actual physical back while IME is showing. Must leave game in one press, not just close IME.
adb('shell','input','keyevent','4');wait_keyboard(False);time.sleep(.5)
assert find(dump(),'Cevapla',exact=True) is None,'Physical Android Back only dismissed IME, did not exit LexiLoop';wait_find('LexiLoop');snap('lexi-native-back-home');print('PASS physical Android Back directly exits LexiLoop with IME open',flush=True)
open_game();wait_keyboard(True)
# Real app header click (ARENA logo), rather than second hardware back.
wm=adb('shell','wm','size');dims=re.findall(r'(\d+)x(\d+)',wm)[-1];w,h=map(int,dims)
# Use accessible ARENA header where present; otherwise center of fixed top bar.
tr=dump();header=find(tr,'ARENA',exact=True)
if header is not None:tap(header)
else:adb('shell','input','tap',str(w//2),str(int(h*.035)))
wait_keyboard(False);time.sleep(.5);assert find(dump(),'Cevapla',exact=True) is None,'App header back did not exit';wait_find('LexiLoop');snap('lexi-app-back-home');print('PASS application header exits with actual IME open',flush=True)
