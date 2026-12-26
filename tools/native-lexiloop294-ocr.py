"""Actual offline Android signed WebView: OCR/touch with real IME, no debug mutation."""
import subprocess,time,re,csv,io,unicodedata,difflib,json,os
from pathlib import Path
OUT=Path('native294-ocr');OUT.mkdir(exist_ok=True)
ANS=json.loads(Path('native293-answers.json').read_text())
def norm(s):
 s=unicodedata.normalize('NFKD',str(s).lower().replace('ı','i'));return ''.join(c for c in s if c.isalnum())
QS=[(norm(q),q) for q in ANS]
def adb(*a,check=True):return subprocess.run(['adb',*a],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=check).stdout.decode(errors='replace')
def snap(n):
 f=OUT/(n+'.png');f.write_bytes(subprocess.run(['adb','exec-out','screencap','-p'],stdout=subprocess.PIPE,check=True).stdout);return f
def ocr(n):
 f=snap(n);tsv=subprocess.run(['tesseract',str(f),'stdout','-l','tur+eng','--psm','11','tsv'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True).stdout.decode()
 words=[];grp={}
 for r in csv.DictReader(io.StringIO(tsv),delimiter='\t'):
  if r.get('level')!='5' or not r.get('text','').strip():continue
  try:x,y,w,h=[int(r[k]) for k in ('left','top','width','height')]
  except (ValueError,KeyError):continue
  e=(r['text'],x,y,x+w,y+h);words.append(e);grp.setdefault(tuple(r[k] for k in ('block_num','par_num','line_num')),[]).append(e)
 lines=[]
 for ws in grp.values():
  ws.sort(key=lambda v:v[1]);lines.append((' '.join(w[0] for w in ws),min(w[1] for w in ws),min(w[2] for w in ws),max(w[3] for w in ws),max(w[4] for w in ws)))
 lines.sort(key=lambda v:(v[2],v[1]));return words,lines
def find(page,label,threshold=.8):
 n=norm(label);scores=[]
 for w in page[0]+page[1]:
  v=norm(w[0]);q=difflib.SequenceMatcher(None,n,v).ratio()
  if q>=threshold:scores.append((q,w))
 return max(scores,key=lambda x:x[0])[1] if scores else None
def tap(e):adb('shell','input','tap',str((e[1]+e[3])//2),str((e[2]+e[4])//2))
def wait_label(label,name,timeout=30):
 end=time.time()+timeout
 while time.time()<end:
  page=ocr(name);a=find(page,label)
  if a:return a,page
  time.sleep(.35)
 raise RuntimeError('Cannot visually locate '+label+'; image saved '+name)
def keyboard():
 t=adb('shell','dumpsys','input_method');return bool(re.search(r'(?:mInputShown|mIsInputViewShown|isInputViewShown)\s*=\s*true',t,re.I))
def k_wait(want):
 for i in range(30):
  if keyboard()==want:return
  time.sleep(.25)
 snap('ime-state-failed');raise RuntimeError('Actual IME state not verified: '+str(want))
def open_game():
 l,page=wait_label('LexiLoop','home-visible');tap(l)
 l,page=wait_label('Hemen Oyna','lobby-visible');assert find(page,'Oda Kur') or find(page,'Kurallar'), 'Real LexiLoop lobby not visible';tap(l);time.sleep(.7)
 page=ocr('entered-game')
 if not keyboard():
  c=find(page,'Cevapla')
  if not c:raise RuntimeError('Actual direct gameplay Cevapla not visible')
  # Actual answer field is immediately above feedback/submit row.
  adb('shell','input','tap',str((c[1]+c[3])//2),str(c[2]-140))
 k_wait(True)
 a,page=wait_label('Cevapla','actual-ime-visible')
 assert find(page,'Pas') is not None and find(page,'Başla',threshold=.97) is None
 print('Actual signed LexiLoop direct gameplay and keyboard visible',flush=True)
 return page
def controls(page):
 a,b=find(page,'Pas',.9),find(page,'Cevapla',.84)
 if not (a and b):raise RuntimeError('Actual controls not visible')
 return a,b
def question(page):
 a,b=controls(page); top=min(a[2],b[2]); lines=[x for x in page[1] if x[4]<top and len(norm(x[0]))>3]
 # Only region between ring center and feedback/buttons; several wrapped lines may be separate blocks.
 candidates=[]
 for i,l in enumerate(lines):
  s=l[0];candidates.append(s)
  for j in range(i+1,min(len(lines),i+4)):
   if lines[j][2]-lines[j-1][4]>90:break
   s+=' '+lines[j][0];candidates.append(s)
 best=(0,None,None)
 for x in candidates:
  k=norm(x)
  if len(k)<8:continue
  for nq,q in QS:
   if len(k)<len(nq)*.65 or len(k)>len(nq)*1.45:continue
   ratio=difflib.SequenceMatcher(None,k,nq).ratio()
   if ratio>best[0]:best=(ratio,q,x)
 if best[0]<.76:raise RuntimeError('Actual question OCR uncertain: '+repr(best))
 return best[1],best[0]
def close_enough(a,b):return all(abs(x-y)<=12 for x,y in zip(a[1:],b[1:]))
def score(page):
 for x in page[0]+page[1]:
  m=re.search(r'(?<![0-9])([0-9]{1,2})\s*[/|]\s*28(?![0-9])',x[0]);
  if m and int(m.group(1))<=28:return int(m.group(1))
 return None
# Isolated emulator keyboard setting, not a real user device.
adb('shell','settings','put','secure','show_ime_with_hard_keyboard','1')
page=open_game();base=controls(page);correct=0
for step in range(14):
 q,certainty=question(page);a=ANS[q];ascii=next((x for x in a if re.fullmatch(r'[A-Za-z0-9 ]+',x)),None)
 if ascii is None:
  tap(controls(page)[0]);time.sleep(.3);page=ocr('native-pass-'+str(step));continue
 adb('shell','input','text',ascii.replace(' ','%s'));tap(controls(page)[1]);time.sleep(.25)
 new=ocr('native-answer-'+str(step));q2,certainty2=question(new)
 if q2==q:
  time.sleep(1.4);new=ocr('native-answer-settled-'+str(step));q2,certainty2=question(new)
 assert q2!=q,'Real question did not advance'
 assert all(close_enough(x,y) for x,y in zip(controls(new),base)),'Fixed card buttons moved on actual Android IME'
 # Correctness requires positive visible feedback (not just question advance).
 feedback=find(new,'Doğru!',.83);wrong=find(new,'Doğru cevap',.9)
 if feedback:wrong=wrong or next((z for z in new[0] if norm(z[0])=='cevap' and abs(z[2]-feedback[2])<35 and abs(z[1]-feedback[1])<350),None)
 before_score,after_score=score(page),score(new)
 assert (feedback and not wrong) or (before_score is not None and after_score==before_score+1),'Answer not visibly marked correct'
 if before_score is not None and after_score is not None:assert after_score==before_score+1,'Visible correct count did not increase'
 k_wait(True);correct+=1;page=new;print('Actual native correct answer',correct,'OCR confidence',round(certainty,2),flush=True)
 if correct>=3:break
assert correct>=3,'Three native true correct transitions were not verified'
snap('actual-ime-after-three')
adb('shell','input','keyevent','4');k_wait(False);time.sleep(.5)
_,p=wait_label('LexiLoop','actual-native-back-home');assert find(p,'Cevapla',.87) is None
print('PASS physical Android Back directly exits actual LexiLoop while keyboard visible',flush=True)
page=open_game();k_wait(True)
wm=adb('shell','wm','size');w,h=map(int,re.findall(r'(\d+)x(\d+)',wm)[-1])
adb('shell','input','tap',str(w//2),str(int(h*.035)));k_wait(False);time.sleep(.5)
_,p=wait_label('LexiLoop','actual-app-back-home');assert find(p,'Cevapla',.87) is None
print('PASS actual ARENA header directly exits LexiLoop while keyboard visible',flush=True)
