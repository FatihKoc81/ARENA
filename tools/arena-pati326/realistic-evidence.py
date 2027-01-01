"""Real local Chromium game capture, comparisons and input checks. No external services or music in MP4."""
import functools,http.server,json,subprocess,sys,threading,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',38413),functools.partial(H,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
records=[]
with sync_playwright() as p:
    chromium=shutil.which('google-chrome') or shutil.which('chromium')
    b=p.chromium.launch(executable_path=chromium,headless=True,args=['--disable-dev-shm-usage','--mute-audio'])
    for tag,folder in [('once','baseline'),('sonra','current')]:
        kw={'viewport':{'width':960,'height':432},'device_scale_factor':1.5,'has_touch':True,'is_mobile':True}
        if tag=='sonra':
            kw.update(record_video_dir=str(out/'video'),record_video_size={'width':960,'height':432})
        c=b.new_context(**kw)
        page=c.new_page();errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        url=f'http://127.0.0.1:38413/{folder}/super-pati.html'
        page.goto(url,wait_until='domcontentloaded')
        page.wait_for_function('window.SuperPati && SuperPati.TOPLAM===20')
        page.wait_for_timeout(800);page.screenshot(path=str(out/f'{tag}-menu.png'),scale='css')
        page.get_by_role('button',name='TEK OYUNCU',exact=False).first.click()
        page.wait_for_function("SuperPati.durum().durum==='oyun'")
        page.wait_for_timeout(400);page.screenshot(path=str(out/f'{tag}-oyun.png'),scale='css')
        res=page.evaluate("""async()=>{const t0=performance.now();let tlast=t0,d=[],xmax=0,ymin=999;SuperPati.tus.sag=true;SuperPati.tus.kos=true;return await new Promise(resolve=>{function run(t){const s=SuperPati.durum(),o=SuperPati.oyuncu();if(t>tlast)d.push(t-tlast);tlast=t;xmax=Math.max(xmax,s.x);ymin=Math.min(ymin,s.y);const yakin=SuperPati.varlik().some(v=>v.canli&&v.x>s.x&&v.x<s.x+80);SuperPati.tus.zipla=yakin||(!o.yer&&o.vy<0)||s.x>984&&s.x<1110;if(t-t0<8400){requestAnimationFrame(run);return}SuperPati.tus.sag=SuperPati.tus.kos=SuperPati.tus.zipla=false;d.sort((a,b)=>a-b);resolve({fps:+(d.length*1000/(t-t0)).toFixed(2),p95:+d[Math.floor(d.length*.95)].toFixed(2),xmax,ymin,s,kare:d.length})}requestAnimationFrame(run)})}""")
        page.screenshot(path=str(out/f'{tag}-hareket.png'),scale='css')
        res.update(error=errors,tag=tag);records.append(res);print('PATI_CAPTURE',json.dumps(res,ensure_ascii=False),flush=True)
        assert res['xmax']>330 and res['ymin']<125 and not errors
        c.close()
    # Real separate render in all five worlds; this fixture explicitly opens locked levels for visual inspection only.
    c=b.new_context(viewport={'width':960,'height':432},device_scale_factor=1.5,has_touch=True,is_mobile=True)
    page=c.new_page(); page.goto('http://127.0.0.1:38413/current/super-pati.html')
    page.wait_for_function('window.SuperPati && SuperPati.TOPLAM===20')
    for w in range(5):
        page.evaluate(f'SuperPati.basla({w*4})')
        page.wait_for_function("SuperPati.durum().durum==='oyun'")
        page.wait_for_timeout(300); page.screenshot(path=str(out/f'dunya-{w+1}.png'),scale='css')
    c.close()
    # Actual browser touch event path, not direct game state injection.
    c=b.new_context(viewport={'width':960,'height':432},has_touch=True,is_mobile=True)
    page=c.new_page();page.goto('http://127.0.0.1:38413/current/super-pati.html')
    page.wait_for_function('window.SuperPati && SuperPati.TOPLAM===20')
    page.get_by_role('button',name='TEK OYUNCU',exact=False).first.click()
    page.wait_for_function("SuperPati.durum().durum==='oyun' && SuperPati.oyuncu().yer")
    cdp=c.new_cdp_session(page)
    point=page.locator('#sag').bounding_box();x0=page.evaluate('SuperPati.durum().x')
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':point['x']+point['width']/2,'y':point['y']+point['height']/2,'id':1}]})
    page.wait_for_function('SuperPati.dokun.sag')
    page.wait_for_timeout(350)
    x1=page.evaluate('SuperPati.durum().x')
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.wait_for_function('!SuperPati.dokun.sag')
    assert x1>x0+8,(x0,x1)
    page.wait_for_function('SuperPati.oyuncu().yer')
    y0=page.evaluate('SuperPati.durum().y');point=page.locator('#zipla').bounding_box()
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':point['x']+point['width']/2,'y':point['y']+point['height']/2,'id':2}]})
    page.wait_for_function('SuperPati.dokun.zipla')
    page.wait_for_timeout(200); y1=page.evaluate('SuperPati.durum().y')
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert y1<y0-8,(y0,y1)
    print('PATI_TOUCH_PASS',x0,x1,y0,y1,flush=True);records.append({'touch':'pass','x':[x0,x1],'y':[y0,y1]})
    c.close()
    # Synthetic Gamepad API in browser, not claimed as a physical device.
    c=b.new_context(viewport={'width':960,'height':432})
    page=c.new_page()
    page.add_init_script("""window.testPad={id:'Verification Gamepad',index:0,connected:false,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>testPad.connected?[testPad]:[]});""")
    page.goto('http://127.0.0.1:38413/current/super-pati.html')
    page.wait_for_function('window.SuperPati && SuperPati.TOPLAM===20')
    page.get_by_role('button',name='TEK OYUNCU',exact=False).first.click()
    page.wait_for_function("SuperPati.durum().durum==='oyun' && SuperPati.oyuncu().yer")
    x0=page.evaluate('SuperPati.durum().x')
    page.evaluate('testPad.connected=true;testPad.axes[0]=1')
    page.wait_for_function('SuperPati.durum().kolModu && SuperPati.kolD.sag')
    page.wait_for_timeout(350);x1=page.evaluate('SuperPati.durum().x')
    page.evaluate('testPad.axes[0]=0')
    page.wait_for_function('!SuperPati.kolD.sag && SuperPati.oyuncu().yer')
    y0=page.evaluate('SuperPati.durum().y')
    page.evaluate('testPad.buttons[0].pressed=true;testPad.buttons[0].value=1')
    page.wait_for_function('SuperPati.kolD.zipla')
    page.wait_for_timeout(200);y1=page.evaluate('SuperPati.durum().y')
    page.evaluate('testPad.buttons[0].pressed=false;testPad.buttons[0].value=0;testPad.connected=false')
    assert x1>x0+8 and y1<y0-8,(x0,x1,y0,y1)
    page.wait_for_function('!SuperPati.durum().kolModu')
    print('PATI_SYNTHETIC_GAMEPAD_PASS',x0,x1,y0,y1,flush=True);records.append({'synthetic_gamepad':'pass','x':[x0,x1],'y':[y0,y1]})
    c.close();b.close()
for kind in ['menu','oyun','hareket']:
    a=Image.open(out/f'once-{kind}.png').convert('RGB');b=Image.open(out/f'sonra-{kind}.png').convert('RGB')
    comp=Image.new('RGB',(a.width*2,a.height+40),'#162633');d=ImageDraw.Draw(comp)
    d.text((15,13),'ONCE: Test326',fill='white');d.text((a.width+15,13),'SONRA: gercekci dal',fill='white')
    comp.paste(a,(0,40));comp.paste(b,(a.width,40));comp.save(out/f'karsilastirma-{kind}.jpg',quality=93)
v=next((out/'video').glob('*.webm'))
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-ss','2','-i',str(v),'-t','10','-an','-c:v','libx264','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'super-pati-oynanis.mp4')],check=True)
(out/'metrics.json').write_text(json.dumps(records,indent=2,ensure_ascii=False))
