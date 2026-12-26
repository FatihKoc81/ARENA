/* Central settings: local Gamepad Plus selection, no scoring or profile changes. */
(()=>{'use strict';
const games=[['tankBattleCity','Tank Savaşı'],['superPati','Süper Pati'],['tetrisPro','Tetrix'],['snake','Yılan Oyunu']];
let layer=null,page='settings',returnFocus=null,iframeReturn=false,returnLobby=null;
function close(){if(!layer)return false;layer.remove();layer=null;try{returnFocus?.focus()}catch(_){}return true}
function el(t,c,s){const e=document.createElement(t);if(c)e.className=c;if(s)e.textContent=s;return e}
function draw(){layer.replaceChildren();const panel=el('section','ags-panel');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',page==='settings'?'Ayarlar':'Gamepad Plus');const header=el('header','ags-head'),back=el('button','ags-back','‹'),h=el('h2','',page==='settings'?'Ayarlar':'Gamepad Plus');back.setAttribute('aria-label','Geri');back.onclick=geri;header.append(back,h);panel.append(header);
 const add=(id,title,sub,fn)=>{const b=el('button','ags-row');b.dataset.ags=id;const t=el('span','');t.append(el('strong','',title),el('small','',sub));b.append(t,el('span','ags-chevron','›'));b.onclick=fn;panel.append(b)};
 if(page==='settings'){add('account','Hesap ve profil','Hesap ayarları',()=>{close();window.ArenaHub?.account()});add('gamepad','Gamepad Plus','Aynı cihazda iki ayrı oyun kolu',()=>{page='gamepad';draw()})}
 else {panel.append(el('p','ags-note','İki ayrı oyun kolu bağlayın. Oynamak istediğiniz oyunu seçin.'));games.forEach(([key,name])=>add(key,name,'Yerel · 2 oyuncu',()=>launch(key)))}
 layer.append(panel);back.focus({preventScroll:true})}
 function open(lobby){if(!layer){returnFocus=document.activeElement;layer=el('div','ags-layer');layer.id='arenaGamepadSettings';document.body.append(layer)}returnLobby=games.some(([key])=>key===lobby)?lobby:null;page=returnLobby?'gamepad':'settings';draw();return true}
 function geri(){if(!layer)return false;if(page==='gamepad'&&!returnLobby){page='settings';draw();return true}close();return true}
 function launch(key){if(!games.some(([id])=>id===key))return;const source=returnLobby;close();if(source&&window.ArenaOyunGiris?.acik()){window.ArenaOyunGiris.kapatForLaunch()}
 const restore=()=>{if(source)window.ArenaOyunGiris?.ac(source);open(source);page='gamepad';draw()};
 if(key==='tankBattleCity'||key==='superPati'){iframeReturn=true;returnLobby=source;if(!window.ArenaTankBattleCity?.acLocal(key)){iframeReturn=false;restore()}}
 else if(!window.ArenaTetrixSnakeDuo?.open(key==='tetrisPro'?'tetrix':'snake',{onClose:restore})){restore()}}
 window.addEventListener('arena:game-close',()=>{if(!iframeReturn)return;iframeReturn=false;const source=returnLobby;setTimeout(()=>{if(source)window.ArenaOyunGiris?.ac(source);open(source);page='gamepad';draw()},60)});
 document.addEventListener('keydown',e=>{if(layer&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();geri()}},true);
 document.addEventListener('anasayfa',()=>{iframeReturn=false;close()});
 const style=el('style','','.ags-layer{position:fixed;inset:0;z-index:100150;display:flex;justify-content:center;align-items:center;background:#030916dc;padding:16px;box-sizing:border-box}.ags-panel{width:min(100%,430px);max-height:100%;overflow:auto;box-sizing:border-box;background:linear-gradient(135deg,#102337,#081226);color:#fff;border:1px solid #44647d;border-radius:20px;padding:16px;box-shadow:0 14px 45px #000a}.ags-head{display:flex;align-items:center;gap:15px;margin-bottom:10px}.ags-head h2{font-size:22px;margin:0}.ags-back{font-size:30px;line-height:1;background:#1b3956;color:#fff;border:1px solid #486d90;border-radius:12px;width:44px;height:44px}.ags-row{display:flex;width:100%;min-height:60px;align-items:center;justify-content:space-between;text-align:left;background:#112943;color:#fff;border:1px solid #365472;border-radius:12px;margin:8px 0;padding:10px 14px;box-sizing:border-box}.ags-row strong{display:block;font-size:16px}.ags-row small{display:block;color:#bfcee0;font-size:12px;margin-top:4px}.ags-chevron{font-size:27px;color:#8cd5d5}.ags-note{font-size:14px;line-height:1.45;color:#c9dcf0;margin:5px 0 14px}.ags-panel button:focus-visible{outline:3px solid #e7c965;outline-offset:2px}');
 document.head.append(style);window.ArenaGamepadSettings=Object.freeze({open,geri,close,active:()=>!!layer,supports:id=>games.some(([g])=>g===id)});
})();
