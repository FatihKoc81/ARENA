// Separate verified solo Milyoner. No client scoring, wagers, rankings,
// ads-reward balance, free-game chips, or local paid grants.
(function(){
 if(!window.ARENA_PLAY)return;
 var ctx=null,snapshot=null,pending=null,busy=false,notice="",back=null,visible=false;
 function esc(x){return String(x??"").replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));}
 function integer(v,min,max){return Number.isSafeInteger(v)&&v>=min&&v<=max;}
 function id(v){return typeof v==="string"&&v.length>=1&&v.length<=200;}
 function validate(data,mode){
  if(!data||data.testOnly!==(mode==="license")||data.ok!==true||!["gold","diamonds","continues","goldDebt","diamondsDebt"].every(k=>integer(data[k],0,Number.MAX_SAFE_INTEGER)))throw Error("invalid_solo_state");
  var r=data.run;if(r===null)return data;
  if(!r||!id(r.runId)||!["active","lost","won","expired"].includes(r.phase)||!integer(r.lives,0,3)||!integer(r.correct,0,15)||r.goal!==15)throw Error("invalid_solo_run");
  if(r.phase==="active"){
   var q=r.question;if(!q||!id(q.id)||typeof q.text!=="string"||q.text.length<1||q.text.length>1000||!Array.isArray(q.options)||q.options.length!==4||!q.options.every(x=>typeof x==="string"&&x.length>=1&&x.length<=300))throw Error("invalid_solo_question");
  }else if(r.question!==null)throw Error("unexpected_question");
  if(r.phase==="lost"&&!id(r.lossId))throw Error("invalid_solo_loss");
  if(r.lastResult!=null&&(typeof r.lastResult.correct!=="boolean"||typeof r.lastResult.answer!=="string"||r.lastResult.answer.length>300))throw Error("invalid_solo_result");
  return data;
 }
 function valid(c=ctx){return !!c&&ctx===c&&c.valid();}
 function title(){return "Milyoner · Güvenli tek kişilik";}
 function balance(){var w=snapshot;return !w?"":(ctx.mode==="license"?"Ayrı test bakiyesi: ":"Güvenli satın alınmış bakiye: ")+w.gold+" altın · "+w.diamonds+" elmas · "+w.continues+" devam hakkı"+(w.goldDebt||w.diamondsDebt?" · İade düzeltmesi bekliyor.":"");}
 function close(){visible=false;if(back)back();}
 function button(t,f,c){return {t,f,c:c||""};}
 function show(body,ops){window.Ekonomi.sor(title(),body,ops);}
 function render(){
  if(!visible)return;
  if(!valid()){show("Hesap değişti veya bağlantı doğrulanamadı.",[button("Kapat",close,"gri")]);return;}
  var msg=notice?esc(notice)+"<br>":"";
  if(busy){show(msg+"Sunucu doğrulaması bekleniyor…",[button("Kapat",close,"gri")]);return;}
  if(pending){
   show(msg+"İsteğin kesin sonucu alınmadı. Yeniden dene aynı işlem olarak sunucuya iletilir; otomatik ücret veya hak kullanımı yapılmaz.",[button("Aynı isteği yeniden dene",()=>void submit()),button("Kapat",close,"gri")]);return;
  }
  if(!snapshot){show(msg+"Oyun durumu alınamadı.",[button("Yeniden denetle",()=>void load()),button("Kapat",close,"gri")]);return;}
  var w=snapshot,r=w.run,ops=[],body=msg;
  if(r?.lastResult)body+="<b>"+(r.lastResult.correct?"Doğru cevap!":"Yanlış cevap. Doğru: "+esc(r.lastResult.answer))+"</b><br>";
  if(!r){body+="15 doğru cevap hedefi · 3 can. Bu ayrı tek kişilik oyun ücretsiz başlar; ödül, bahis veya sıralama yok.<br>";ops.push(button("Ücretsiz başla",()=>action("/solo/start",{previousRunId:null})));}
  else if(r.phase==="active"){
   body+="<b>Doğru: "+r.correct+"/15 · Can: "+r.lives+"/3</b><br><br>"+esc(r.question.text)+"<br>";
   r.question.options.forEach((x,i)=>ops.push(button("ABCD"[i]+". "+x,()=>action("/solo/answer",{runId:r.runId,questionId:r.question.id,choice:i}))));
  }else if(r.phase==="lost"){
   body+="<b>Canların bitti. Doğru: "+r.correct+"/15.</b><br>";
   if(w.continues>0&&!w.goldDebt&&!w.diamondsDebt)ops.push(button("1 devam hakkı kullan",()=>confirm("Bu kayıp için yalnız 1 güvenli devam hakkı kullanılacak.",()=>action("/solo/continue",{runId:r.runId,lossId:r.lossId}))));
   ops.push(button("Ücretsiz yeni oyun",()=>action("/solo/start",{previousRunId:r.runId})));
   ops.push(button("Güvenli devam hakları",exchangeMenu));
  }else{
   body+=r.phase==="won"?"<b>15 doğru! Güvenli tek kişilik oyunu tamamladın.</b><br>":"Oturumun süresi doldu.<br>";
   ops.push(button("Ücretsiz yeni oyun",()=>action("/solo/start",{previousRunId:r.runId})));
  }
  if(!r||r.phase!=="lost")ops.push(button("Güvenli devam hakları",exchangeMenu));
  body+="<br><small>"+esc(balance())+"</small>";
  ops.push(button("Kapat",close,"gri"));show(body,ops);
 }
 function confirm(message,fn){
  if(!valid()||busy||pending)return;
  show(esc(message),[button("Onayla",()=>{if(valid()&&!pending&&!busy)fn();}),button("Vazgeç",render,"gri")]);
 }
 function exchangeMenu(){
  if(!valid()||!snapshot||pending||busy)return;var w=snapshot,ops=[];
  if(!w.goldDebt&&!w.diamondsDebt){
   if(w.gold>=200)ops.push(button("5 devam hakkı · 200 altın",()=>confirm("Yalnız güvenli bakiyeden 200 altın ile 5 devam hakkı alınacak.",()=>action("/solo/exchange",{item:"continue_5"}))));
   if(w.gold>=500)ops.push(button("15 devam hakkı · 500 altın",()=>confirm("Yalnız güvenli bakiyeden 500 altın ile 15 devam hakkı alınacak.",()=>action("/solo/exchange",{item:"continue_15"}))));
   if(w.diamonds>=5)ops.push(button("5 elmas → 250 altın",()=>confirm("Yalnız güvenli bakiyeden 5 elmas 250 altına çevrilecek.",()=>action("/solo/exchange",{item:"diamond_to_gold"}))));
  }
  ops.push(button("Oyuna dön",render));ops.push(button("Kapat",close,"gri"));
  show(esc(balance())+"<br>Bu haklar yalnız bu güvenli tek kişilik oyunda kullanılır. Başka oyun, bahis, nakit veya sıralama ile bağlantısı yok.",ops);
 }
 async function load(){
  var c=ctx;if(!valid(c)||busy||pending)return;busy=true;notice="";render();
  try{var x=validate(await c.request("/solo/state"),c.mode);if(!valid(c))return;snapshot=x;c.update(x);}
  catch{if(valid(c))notice="Sunucu oyun durumu doğrulanamadı; hiçbir hak kullanılmadı.";}
  finally{if(valid(c)){busy=false;render();}}
 }
 function action(path,body){
  if(!valid()||busy||pending)return;
  try{pending={path,body:{...body,actionId:crypto.randomUUID()}};}catch{notice="Güvenli işlem kimliği oluşturulamadı.";render();return;}
  void submit();
 }
 async function submit(){
  var c=ctx,p=pending;if(!valid(c)||busy||!p)return;busy=true;notice="";render();
  try{var x=validate(await c.request(p.path,p.body),c.mode);if(!valid(c)||pending!==p)return;snapshot=x;pending=null;c.update(x);}
  catch(e){
   if(!valid(c)||pending!==p)return;
   if(e.status===400||e.status===401||e.status===403||e.status===409){pending=null;notice="Sunucu durumu değişmiş olabilir. Oyun durumunu yeniden denetle.";snapshot=null;}
   else notice="İşlem doğrulanamadı. Aynı isteği yeniden dene; yeni harcama oluşturma.";
  }finally{if(valid(c)){busy=false;render();}}
 }
 window.ArenaSoloMarket={open:function(context,returnToMarket){
  if(!context||!context.valid())return;
  if(!ctx||ctx.key!==context.key){ctx=context;snapshot=null;pending=null;busy=false;notice="";}else if(!busy)ctx=context;
  visible=true;back=returnToMarket||null;if(pending||busy)render();else void load();
 }};
})();
